import express from 'express';
import { authenticateSiteAdmin } from '../../lib/middleware';
import { query } from '../../lib/database';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

/**
 * GET /api/site-admin/survey-templates
 * Get all survey templates
 */
router.get('/', authenticateSiteAdmin, async (req, res) => {
  try {
    const { category, isActive } = req.query;

    let sql = `
      SELECT id, title, description, category, enps_question, 
             is_active, usage_count, created_at, updated_at
      FROM survey_templates
      WHERE 1=1
    `;
    const params: any[] = [];
    let paramIndex = 1;

    if (category) {
      sql += ` AND category = $${paramIndex}`;
      params.push(category);
      paramIndex++;
    }

    if (isActive !== undefined) {
      sql += ` AND is_active = $${paramIndex}`;
      params.push(isActive === 'true');
      paramIndex++;
    }

    sql += ` ORDER BY created_at DESC`;

    const result = await query(sql, params);

    // Get custom questions for each template
    const templatesWithQuestions = await Promise.all(
      result.rows.map(async (template) => {
        const questionsResult = await query(
          `SELECT id, question, type, required, options, order_index 
           FROM survey_template_questions 
           WHERE template_id = $1 
           ORDER BY order_index ASC`,
          [template.id]
        );
        return {
          ...template,
          customQuestions: questionsResult.rows,
        };
      })
    );

    res.json(templatesWithQuestions);
  } catch (error) {
    console.error('Get survey templates error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/site-admin/survey-templates/:id
 * Get a specific survey template
 */
router.get('/:id', authenticateSiteAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const templateResult = await query(
      `SELECT id, title, description, category, enps_question, 
              is_active, usage_count, created_at, updated_at
       FROM survey_templates
       WHERE id = $1`,
      [id]
    );

    if (templateResult.rows.length === 0) {
      return res.status(404).json({ error: 'Survey template not found' });
    }

    const template = templateResult.rows[0];

    // Get custom questions
    const questionsResult = await query(
      `SELECT id, question, type, required, options, order_index 
       FROM survey_template_questions 
       WHERE template_id = $1 
       ORDER BY order_index ASC`,
      [id]
    );

    res.json({
      ...template,
      customQuestions: questionsResult.rows,
    });
  } catch (error) {
    console.error('Get survey template error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/site-admin/survey-templates
 * Create a new survey template
 */
router.post('/', authenticateSiteAdmin, async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      enpsQuestion,
      customQuestions,
      isActive = true,
    } = req.body;

    if (!title || !category || !enpsQuestion) {
      return res.status(400).json({ 
        error: 'Title, category, and eNPS question are required' 
      });
    }

    const templateId = uuidv4();

    // Create template
    await query(
      `INSERT INTO survey_templates (id, title, description, category, enps_question, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [templateId, title, description || null, category, enpsQuestion, isActive]
    );

    // Create custom questions if provided
    if (customQuestions && Array.isArray(customQuestions)) {
      for (let i = 0; i < customQuestions.length; i++) {
        const q = customQuestions[i];
        await query(
          `INSERT INTO survey_template_questions 
           (id, template_id, question, type, required, options, order_index)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            uuidv4(),
            templateId,
            q.question,
            q.type,
            q.required || false,
            q.options || null,
            i,
          ]
        );
      }
    }

    // Get the created template with questions
    const result = await query(
      `SELECT id, title, description, category, enps_question, 
              is_active, usage_count, created_at, updated_at
       FROM survey_templates WHERE id = $1`,
      [templateId]
    );

    const questionsResult = await query(
      `SELECT id, question, type, required, options, order_index 
       FROM survey_template_questions 
       WHERE template_id = $1 
       ORDER BY order_index ASC`,
      [templateId]
    );

    res.status(201).json({
      ...result.rows[0],
      customQuestions: questionsResult.rows,
    });
  } catch (error) {
    console.error('Create survey template error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PATCH /api/site-admin/survey-templates/:id
 * Update a survey template
 */
router.patch('/:id', authenticateSiteAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      category,
      enpsQuestion,
      customQuestions,
      isActive,
    } = req.body;

    // Build update query dynamically
    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (title !== undefined) {
      updates.push(`title = $${paramIndex}`);
      params.push(title);
      paramIndex++;
    }
    if (description !== undefined) {
      updates.push(`description = $${paramIndex}`);
      params.push(description);
      paramIndex++;
    }
    if (category !== undefined) {
      updates.push(`category = $${paramIndex}`);
      params.push(category);
      paramIndex++;
    }
    if (enpsQuestion !== undefined) {
      updates.push(`enps_question = $${paramIndex}`);
      params.push(enpsQuestion);
      paramIndex++;
    }
    if (isActive !== undefined) {
      updates.push(`is_active = $${paramIndex}`);
      params.push(isActive);
      paramIndex++;
    }

    if (updates.length > 0) {
      params.push(id);
      await query(
        `UPDATE survey_templates 
         SET ${updates.join(', ')} 
         WHERE id = $${paramIndex}`,
        params
      );
    }

    // Update custom questions if provided
    if (customQuestions !== undefined) {
      // Delete existing questions
      await query(
        'DELETE FROM survey_template_questions WHERE template_id = $1',
        [id]
      );

      // Insert new questions
      if (Array.isArray(customQuestions)) {
        for (let i = 0; i < customQuestions.length; i++) {
          const q = customQuestions[i];
          await query(
            `INSERT INTO survey_template_questions 
             (id, template_id, question, type, required, options, order_index)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              uuidv4(),
              id,
              q.question,
              q.type,
              q.required || false,
              q.options || null,
              i,
            ]
          );
        }
      }
    }

    // Get updated template
    const result = await query(
      `SELECT id, title, description, category, enps_question, 
              is_active, usage_count, created_at, updated_at
       FROM survey_templates WHERE id = $1`,
      [id]
    );

    const questionsResult = await query(
      `SELECT id, question, type, required, options, order_index 
       FROM survey_template_questions 
       WHERE template_id = $1 
       ORDER BY order_index ASC`,
      [id]
    );

    res.json({
      ...result.rows[0],
      customQuestions: questionsResult.rows,
    });
  } catch (error) {
    console.error('Update survey template error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/site-admin/survey-templates/:id
 * Delete a survey template (soft delete by setting is_active to false)
 */
router.delete('/:id', authenticateSiteAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Soft delete by setting is_active to false
    await query(
      'UPDATE survey_templates SET is_active = false WHERE id = $1',
      [id]
    );

    res.json({ message: 'Survey template deactivated successfully' });
  } catch (error) {
    console.error('Delete survey template error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/site-admin/survey-templates/:id/increment-usage
 * Increment usage count for a template (called when template is used)
 */
router.post('/:id/increment-usage', async (req, res) => {
  try {
    const { id } = req.params;

    // Increment usage count
    await query(
      `UPDATE survey_templates 
       SET usage_count = usage_count + 1 
       WHERE id = $1`,
      [id]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('Increment template usage error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/site-admin/survey-templates/stats
 * Get statistics about survey templates
 */
router.get('/stats/overview', authenticateSiteAdmin, async (req, res) => {
  try {
    const statsResult = await query(`
      SELECT 
        COUNT(*) as total_templates,
        COUNT(*) FILTER (WHERE is_active = true) as active_templates,
        COUNT(*) FILTER (WHERE is_active = false) as inactive_templates,
        SUM(usage_count) as total_usage,
        COUNT(DISTINCT category) as unique_categories
      FROM survey_templates
    `);

    const categoryStatsResult = await query(`
      SELECT 
        category,
        COUNT(*) as template_count,
        SUM(usage_count) as total_usage
      FROM survey_templates
      WHERE is_active = true
      GROUP BY category
      ORDER BY total_usage DESC
    `);

    res.json({
      overview: statsResult.rows[0],
      byCategory: categoryStatsResult.rows,
    });
  } catch (error) {
    console.error('Get survey template stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

