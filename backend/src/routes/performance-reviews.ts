import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authenticateToken, extractOrganization, requireAdminOrHR } from '../lib/middleware';
import { query } from '../lib/database';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// Configure multer for evidence file uploads
const evidenceUploadsDir = path.join(process.cwd(), 'uploads', 'performance-reviews');
if (!fs.existsSync(evidenceUploadsDir)) {
  fs.mkdirSync(evidenceUploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, evidenceUploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max
  },
});

// ==================== TEMPLATES ====================

/**
 * GET /api/performance-reviews/templates
 * Get all performance review templates for the organization with KRAs
 */
router.get('/templates', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, organization_id, name, description, created_by, is_active, created_at, updated_at
       FROM performance_review_templates
       WHERE organization_id = $1
       ORDER BY created_at DESC`,
      [req.organizationId]
    );

    // For each template, get KRAs with KPIs
    const templatesWithKras = await Promise.all(
      result.rows.map(async (template) => {
        const krasResult = await query(
          `SELECT k.id, k.name, k.description, k.weight, k.order_index,
                  COALESCE(
                    json_agg(
                      json_build_object(
                        'id', kpi.id,
                        'name', kpi.name,
                        'description', kpi.description,
                        'weight', kpi.weight,
                        'order_index', kpi.order_index
                      ) ORDER BY kpi.order_index
                    ) FILTER (WHERE kpi.id IS NOT NULL),
                    '[]'::json
                  ) as kpis
           FROM performance_review_kras k
           LEFT JOIN performance_review_kpis kpi ON k.id = kpi.kra_id
           WHERE k.template_id = $1
           GROUP BY k.id, k.name, k.description, k.weight, k.order_index
           ORDER BY k.order_index`,
          [template.id]
        );

        return {
          ...template,
          kras: krasResult.rows,
        };
      })
    );

    res.json(templatesWithKras);
  } catch (error) {
    console.error('Get templates error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/performance-reviews/templates/:id
 * Get a specific template with KRAs and KPIs
 */
router.get('/templates/:id', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { id } = req.params;

    // Get template
    const templateResult = await query(
      `SELECT id, organization_id, name, description, created_by, is_active, created_at, updated_at
       FROM performance_review_templates
       WHERE id = $1 AND organization_id = $2`,
      [id, req.organizationId]
    );

    if (templateResult.rows.length === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }

    const template = templateResult.rows[0];

    // Get KRAs with KPIs
    const krasResult = await query(
      `SELECT k.id, k.name, k.description, k.weight, k.order_index,
              COALESCE(
                json_agg(
                  json_build_object(
                    'id', kpi.id,
                    'name', kpi.name,
                    'description', kpi.description,
                    'weight', kpi.weight,
                    'order_index', kpi.order_index
                  ) ORDER BY kpi.order_index
                ) FILTER (WHERE kpi.id IS NOT NULL),
                '[]'::json
              ) as kpis
       FROM performance_review_kras k
       LEFT JOIN performance_review_kpis kpi ON k.id = kpi.kra_id
       WHERE k.template_id = $1
       GROUP BY k.id, k.name, k.description, k.weight, k.order_index
       ORDER BY k.order_index`,
      [id]
    );

    // Process KRAs to ensure kpis is always an array
    template.kras = krasResult.rows.map((kra: any) => ({
      id: kra.id,
      name: kra.name,
      description: kra.description,
      weight: kra.weight,
      order_index: kra.order_index,
      kpis: Array.isArray(kra.kpis) ? kra.kpis : (kra.kpis ? JSON.parse(kra.kpis) : [])
    }));

    res.json(template);
  } catch (error) {
    console.error('Get template error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/performance-reviews/templates
 * Create a new template
 */
router.post('/templates', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { name, description, kras } = req.body;
    const userId = req.user?.id;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Template name is required' });
    }

    // Check if template with same name exists
    const existing = await query(
      'SELECT id FROM performance_review_templates WHERE organization_id = $1 AND name = $2',
      [req.organizationId, name.trim()]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Template with this name already exists' });
    }

    // Create template
    const templateResult = await query(
      `INSERT INTO performance_review_templates (organization_id, name, description, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.organizationId, name.trim(), description || null, userId]
    );

    const template = templateResult.rows[0];

    // Create KRAs and KPIs
    if (kras && Array.isArray(kras)) {
      for (const kra of kras) {
        const kraResult = await query(
          `INSERT INTO performance_review_kras (template_id, name, description, weight, order_index)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [template.id, kra.name, kra.description || null, kra.weight || 0, kra.order_index || 0]
        );

        const createdKra = kraResult.rows[0];

        if (kra.kpis && Array.isArray(kra.kpis)) {
          for (const kpi of kra.kpis) {
            await query(
              `INSERT INTO performance_review_kpis (kra_id, name, description, weight, order_index)
               VALUES ($1, $2, $3, $4, $5)`,
              [createdKra.id, kpi.name, kpi.description || null, kpi.weight || 0, kpi.order_index || 0]
            );
          }
        }
      }
    }

    // Fetch complete template with KRAs and KPIs
    const completeTemplate = await query(
      `SELECT k.id, k.name, k.description, k.weight, k.order_index,
              COALESCE(
                json_agg(
                  json_build_object(
                    'id', kpi.id,
                    'name', kpi.name,
                    'description', kpi.description,
                    'weight', kpi.weight,
                    'order_index', kpi.order_index
                  ) ORDER BY kpi.order_index
                ) FILTER (WHERE kpi.id IS NOT NULL),
                '[]'::json
              ) as kpis
       FROM performance_review_kras k
       LEFT JOIN performance_review_kpis kpi ON k.id = kpi.kra_id
       WHERE k.template_id = $1
       GROUP BY k.id, k.name, k.description, k.weight, k.order_index
       ORDER BY k.order_index`,
      [template.id]
    );

    template.kras = completeTemplate.rows;

    res.status(201).json(template);
  } catch (error) {
    console.error('Create template error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PATCH /api/performance-reviews/templates/:id
 * Update a template
 */
router.patch('/templates/:id', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, is_active, kras } = req.body;

    // Check if template exists
    const existing = await query(
      'SELECT id FROM performance_review_templates WHERE id = $1 AND organization_id = $2',
      [id, req.organizationId]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }

    // Update template
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramIndex++}`);
      values.push(name.trim());
    }
    if (description !== undefined) {
      updates.push(`description = $${paramIndex++}`);
      values.push(description);
    }
    if (is_active !== undefined) {
      updates.push(`is_active = $${paramIndex++}`);
      values.push(is_active);
    }

    if (updates.length > 0) {
      values.push(id, req.organizationId);
      await query(
        `UPDATE performance_review_templates
         SET ${updates.join(', ')}
         WHERE id = $${paramIndex++} AND organization_id = $${paramIndex++}`,
        values
      );
    }

    // Update KRAs and KPIs if provided
    if (kras && Array.isArray(kras)) {
      // Delete existing KRAs (cascade will delete KPIs)
      await query(
        'DELETE FROM performance_review_kras WHERE template_id = $1',
        [id]
      );

      // Insert new KRAs and KPIs
      for (const kra of kras) {
        const kraResult = await query(
          `INSERT INTO performance_review_kras (template_id, name, description, weight, order_index)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [id, kra.name, kra.description || null, kra.weight || 0, kra.order_index || 0]
        );

        const createdKra = kraResult.rows[0];

        if (kra.kpis && Array.isArray(kra.kpis)) {
          for (const kpi of kra.kpis) {
            await query(
              `INSERT INTO performance_review_kpis (kra_id, name, description, weight, order_index)
               VALUES ($1, $2, $3, $4, $5)`,
              [createdKra.id, kpi.name, kpi.description || null, kpi.weight || 0, kpi.order_index || 0]
            );
          }
        }
      }
    }

    // Fetch updated template
    const templateResult = await query(
      `SELECT id, organization_id, name, description, created_by, is_active, created_at, updated_at
       FROM performance_review_templates
       WHERE id = $1 AND organization_id = $2`,
      [id, req.organizationId]
    );

    const template = templateResult.rows[0];

    const krasResult = await query(
      `SELECT k.id, k.name, k.description, k.weight, k.order_index,
              COALESCE(
                json_agg(
                  json_build_object(
                    'id', kpi.id,
                    'name', kpi.name,
                    'description', kpi.description,
                    'weight', kpi.weight,
                    'order_index', kpi.order_index
                  ) ORDER BY kpi.order_index
                ) FILTER (WHERE kpi.id IS NOT NULL),
                '[]'::json
              ) as kpis
       FROM performance_review_kras k
       LEFT JOIN performance_review_kpis kpi ON k.id = kpi.kra_id
       WHERE k.template_id = $1
       GROUP BY k.id, k.name, k.description, k.weight, k.order_index
       ORDER BY k.order_index`,
      [id]
    );

    template.kras = krasResult.rows;

    res.json(template);
  } catch (error) {
    console.error('Update template error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/performance-reviews/templates/:id
 * Delete a template
 */
router.delete('/templates/:id', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM performance_review_templates WHERE id = $1 AND organization_id = $2 RETURNING id',
      [id, req.organizationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }

    res.json({ message: 'Template deleted successfully' });
  } catch (error) {
    console.error('Delete template error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== SCHEDULES ====================

/**
 * GET /api/performance-reviews/schedules
 * Get all performance review schedules
 */
router.get('/schedules', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const user = req.user;
    const userId = user?.id;
    const userRole = user?.role;

    let whereClause = 'WHERE s.organization_id = $1';
    const params: any[] = [req.organizationId];
    let paramIndex = 2;

    // Employees can only see their own schedules
    if (userRole === 'employee' && userId) {
      whereClause += ` AND s.employee_id = $${paramIndex++}`;
      params.push(userId);
    }

    const result = await query(
      `SELECT s.id, s.organization_id, s.employee_id, s.template_id, s.frequency,
              s.start_date, s.end_date, s.reporting_manager_id, s.hr_manager_id,
              s.is_active, s.created_by, s.created_at, s.updated_at,
              u.name as employee_name, u.email as employee_email,
              t.name as template_name,
              rm.name as reporting_manager_name,
              hr.name as hr_manager_name
       FROM performance_review_schedules s
       LEFT JOIN users u ON s.employee_id = u.id
       LEFT JOIN performance_review_templates t ON s.template_id = t.id
       LEFT JOIN users rm ON s.reporting_manager_id = rm.id
       LEFT JOIN users hr ON s.hr_manager_id = hr.id
       ${whereClause}
       ORDER BY s.created_at DESC`,
      params
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Get schedules error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/performance-reviews/schedules
 * Create a new schedule
 */
router.post('/schedules', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { employee_id, template_id, frequency, start_date, end_date, reporting_manager_id, hr_manager_id } = req.body;
    const userId = req.user?.id;

    if (!employee_id || !template_id || !frequency || !start_date) {
      return res.status(400).json({ error: 'Employee, template, frequency, and start date are required' });
    }

    if (!['monthly', 'quarterly', 'half_yearly', 'annually'].includes(frequency)) {
      return res.status(400).json({ error: 'Invalid frequency' });
    }

    // Validate employee belongs to organization
    const employeeCheck = await query(
      'SELECT id FROM users WHERE id = $1 AND organization_id = $2',
      [employee_id, req.organizationId]
    );
    if (employeeCheck.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid employee' });
    }

    // Validate template belongs to organization
    const templateCheck = await query(
      'SELECT id FROM performance_review_templates WHERE id = $1 AND organization_id = $2',
      [template_id, req.organizationId]
    );
    if (templateCheck.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid template' });
    }

    const result = await query(
      `INSERT INTO performance_review_schedules
       (organization_id, employee_id, template_id, frequency, start_date, end_date, reporting_manager_id, hr_manager_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [req.organizationId, employee_id, template_id, frequency, start_date, end_date || null, reporting_manager_id || null, hr_manager_id || null, userId]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create schedule error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PATCH /api/performance-reviews/schedules/:id
 * Update a schedule
 */
router.patch('/schedules/:id', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { id } = req.params;
    const { frequency, start_date, end_date, reporting_manager_id, hr_manager_id, is_active } = req.body;

    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (frequency !== undefined) {
      updates.push(`frequency = $${paramIndex++}`);
      values.push(frequency);
    }
    if (start_date !== undefined) {
      updates.push(`start_date = $${paramIndex++}`);
      values.push(start_date);
    }
    if (end_date !== undefined) {
      updates.push(`end_date = $${paramIndex++}`);
      values.push(end_date);
    }
    if (reporting_manager_id !== undefined) {
      updates.push(`reporting_manager_id = $${paramIndex++}`);
      values.push(reporting_manager_id);
    }
    if (hr_manager_id !== undefined) {
      updates.push(`hr_manager_id = $${paramIndex++}`);
      values.push(hr_manager_id);
    }
    if (is_active !== undefined) {
      updates.push(`is_active = $${paramIndex++}`);
      values.push(is_active);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(id, req.organizationId);
    const result = await query(
      `UPDATE performance_review_schedules
       SET ${updates.join(', ')}
       WHERE id = $${paramIndex++} AND organization_id = $${paramIndex++}
       RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Schedule not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Update schedule error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/performance-reviews/schedules/:id
 * Delete a schedule
 */
router.delete('/schedules/:id', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM performance_review_schedules WHERE id = $1 AND organization_id = $2 RETURNING id',
      [id, req.organizationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Schedule not found' });
    }

    res.json({ message: 'Schedule deleted successfully' });
  } catch (error) {
    console.error('Delete schedule error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== REVIEWS ====================

/**
 * GET /api/performance-reviews
 * Get all performance reviews (filtered by role)
 */
router.get('/', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const user = req.user;
    const userId = user?.id;
    const userRole = user?.role;

    let whereClause = 'WHERE r.organization_id = $1';
    const params: any[] = [req.organizationId];
    let paramIndex = 2;

    // Filter based on role
    if (userRole === 'employee' && userId) {
      whereClause += ` AND r.employee_id = $${paramIndex++}`;
      params.push(userId);
    } else if (userRole === 'manager' && userId) {
      // Managers see reviews for their direct reports
      whereClause += ` AND EXISTS (
        SELECT 1 FROM performance_review_schedules s
        WHERE s.id = r.schedule_id AND s.reporting_manager_id = $${paramIndex++}
      )`;
      params.push(userId);
    } else if (userRole === 'hr' && userId) {
      // HR sees reviews where they are the HR manager
      whereClause += ` AND EXISTS (
        SELECT 1 FROM performance_review_schedules s
        WHERE s.id = r.schedule_id AND s.hr_manager_id = $${paramIndex++}
      )`;
      params.push(userId);
    }
    // CEO and Admin see all reviews

    const result = await query(
      `SELECT r.id, r.schedule_id, r.organization_id, r.employee_id, r.template_id,
              r.review_period_start, r.review_period_end, r.status,
              r.employee_submitted_at, r.manager_submitted_at, r.hr_submitted_at, r.ceo_submitted_at,
              r.completed_at, r.created_at, r.updated_at,
              u.name as employee_name, u.email as employee_email,
              t.name as template_name
       FROM performance_reviews r
       LEFT JOIN users u ON r.employee_id = u.id
       LEFT JOIN performance_review_templates t ON r.template_id = t.id
       ${whereClause}
       ORDER BY r.created_at DESC`,
      params
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Get reviews error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/performance-reviews/:id
 * Get a specific review with all assessments
 */
router.get('/:id', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;
    const userId = user?.id;
    const userRole = user?.role;

    // Get review
    const reviewResult = await query(
      `SELECT r.*, u.name as employee_name, u.email as employee_email,
              t.name as template_name,
              s.reporting_manager_id, s.hr_manager_id
       FROM performance_reviews r
       LEFT JOIN users u ON r.employee_id = u.id
       LEFT JOIN performance_review_templates t ON r.template_id = t.id
       LEFT JOIN performance_review_schedules s ON r.schedule_id = s.id
       WHERE r.id = $1 AND r.organization_id = $2`,
      [id, req.organizationId]
    );

    if (reviewResult.rows.length === 0) {
      return res.status(404).json({ error: 'Review not found' });
    }

    const review = reviewResult.rows[0];

    // Check access permissions
    // Admin and CEO can view all reviews
    if (userRole === 'admin' || userRole === 'ceo') {
      // Allow access - no restrictions
    } else if (userRole === 'employee' && review.employee_id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    } else if (userRole === 'manager' && review.reporting_manager_id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    } else if (userRole === 'hr' && review.hr_manager_id !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get all assessments with evidence
    const assessmentsResult = await query(
      `SELECT a.id, a.review_id, a.kpi_id, a.assessor_role, a.assessor_id, a.score, a.comments, a.submitted_at,
              kpi.name as kpi_name, kpi.description as kpi_description,
              kpi.kra_id, kra.name as kra_name,
              COALESCE(
                json_agg(
                  json_build_object(
                    'id', e.id,
                    'file_name', e.file_name,
                    'file_path', e.file_path,
                    'file_type', e.file_type,
                    'file_size', e.file_size,
                    'uploaded_at', e.uploaded_at
                  )
                ) FILTER (WHERE e.id IS NOT NULL),
                '[]'::json
              ) as evidence
       FROM performance_review_assessments a
       LEFT JOIN performance_review_kpis kpi ON a.kpi_id = kpi.id
       LEFT JOIN performance_review_kras kra ON kpi.kra_id = kra.id
       LEFT JOIN performance_review_evidence e ON a.id = e.assessment_id
       WHERE a.review_id = $1
       GROUP BY a.id, a.review_id, a.kpi_id, a.assessor_role, a.assessor_id, a.score, a.comments, a.submitted_at,
                kpi.name, kpi.description, kpi.kra_id, kra.name
       ORDER BY kra.name, kpi.name, a.assessor_role`,
      [id]
    );

    review.assessments = assessmentsResult.rows;

    res.json(review);
  } catch (error) {
    console.error('Get review error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/performance-reviews
 * Create a new review instance (typically auto-created from schedule, but can be manual)
 */
router.post('/', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { schedule_id, review_period_start, review_period_end } = req.body;

    if (!schedule_id || !review_period_start || !review_period_end) {
      return res.status(400).json({ error: 'Schedule ID and review period dates are required' });
    }

    // Get schedule details
    const scheduleResult = await query(
      'SELECT * FROM performance_review_schedules WHERE id = $1 AND organization_id = $2',
      [schedule_id, req.organizationId]
    );

    if (scheduleResult.rows.length === 0) {
      return res.status(404).json({ error: 'Schedule not found' });
    }

    const schedule = scheduleResult.rows[0];

    const result = await query(
      `INSERT INTO performance_reviews
       (schedule_id, organization_id, employee_id, template_id, review_period_start, review_period_end, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'employee_pending')
       RETURNING *`,
      [schedule_id, req.organizationId, schedule.employee_id, schedule.template_id, review_period_start, review_period_end]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/performance-reviews/:id/assessments
 * Submit assessment (employee, manager, HR, or CEO)
 */
router.post('/:id/assessments', authenticateToken, extractOrganization, upload.array('evidence', 10), async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;
    const userId = user?.id;
    const userRole = user?.role;
    
    // Parse assessments from FormData (it comes as a JSON string)
    let assessments;
    if (typeof req.body.assessments === 'string') {
      assessments = JSON.parse(req.body.assessments);
    } else {
      assessments = req.body.assessments;
    }

    if (!assessments || !Array.isArray(assessments)) {
      return res.status(400).json({ error: 'Assessments array is required' });
    }

    // Get review
    const reviewResult = await query(
      `SELECT r.*, s.reporting_manager_id, s.hr_manager_id
       FROM performance_reviews r
       LEFT JOIN performance_review_schedules s ON r.schedule_id = s.id
       WHERE r.id = $1 AND r.organization_id = $2`,
      [id, req.organizationId]
    );

    if (reviewResult.rows.length === 0) {
      return res.status(404).json({ error: 'Review not found' });
    }

    const review = reviewResult.rows[0];

    // Determine assessor role and validate
    let assessorRole: string;
    let nextStatus: string;

    if (userRole === 'employee' && review.employee_id === userId) {
      assessorRole = 'employee';
      nextStatus = 'manager_pending';
    } else if (userRole === 'manager' && review.reporting_manager_id === userId) {
      assessorRole = 'manager';
      nextStatus = 'hr_pending';
    } else if (userRole === 'hr' && review.hr_manager_id === userId) {
      assessorRole = 'hr';
      nextStatus = 'ceo_pending';
    } else if (userRole === 'ceo') {
      assessorRole = 'ceo';
      nextStatus = 'completed';
    } else {
      return res.status(403).json({ error: 'You do not have permission to submit this assessment' });
    }

    // Validate current status
    const validStatuses: Record<string, string[]> = {
      employee: ['pending', 'employee_pending'],
      manager: ['employee_submitted', 'manager_pending'],
      hr: ['manager_submitted', 'hr_pending'],
      ceo: ['hr_submitted', 'ceo_pending'],
    };

    if (!validStatuses[assessorRole]?.includes(review.status)) {
      return res.status(400).json({ error: `Review is not in the correct status for ${assessorRole} assessment` });
    }

    // Store assessment IDs mapped by KPI ID for file association
    const assessmentIdsByKpi: Record<string, string> = {};

    // Insert/update assessments
    for (const assessment of assessments) {
      const { kpi_id, score, comments } = assessment;

      if (!kpi_id) continue;

      // Check if assessment already exists
      const existing = await query(
        'SELECT id FROM performance_review_assessments WHERE review_id = $1 AND kpi_id = $2 AND assessor_role = $3',
        [id, kpi_id, assessorRole]
      );

      let assessmentId: string;
      if (existing.rows.length > 0) {
        // Update existing
        assessmentId = existing.rows[0].id;
        await query(
          `UPDATE performance_review_assessments
           SET score = $1, comments = $2, submitted_at = CURRENT_TIMESTAMP
           WHERE id = $3`,
          [score || null, comments || null, assessmentId]
        );
      } else {
        // Insert new
        const assessmentResult = await query(
          `INSERT INTO performance_review_assessments
           (review_id, kpi_id, assessor_role, assessor_id, score, comments)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING id`,
          [id, kpi_id, assessorRole, userId, score || null, comments || null]
        );
        assessmentId = assessmentResult.rows[0].id;
      }
      
      assessmentIdsByKpi[kpi_id] = assessmentId;
    }

    // Handle file uploads - associate files with assessments
    // For now, we'll associate all files with all assessments
    // A more sophisticated implementation could map files to specific KPIs via field names
    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      const assessmentIds = Object.values(assessmentIdsByKpi);
      for (const file of req.files as Express.Multer.File[]) {
        // Associate file with the first assessment (or all if needed)
        // In a production system, you might want to use field names to map files to KPIs
        if (assessmentIds.length > 0) {
          await query(
            `INSERT INTO performance_review_evidence
             (assessment_id, file_name, file_path, file_type, file_size, uploaded_by)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [assessmentIds[0], file.originalname, file.path, file.mimetype, file.size, userId]
          );
        }
      }
    }

    // Update review status and timestamps
    const statusField = `${assessorRole}_submitted_at`;
    await query(
      `UPDATE performance_reviews
       SET status = $1, ${statusField} = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
       ${assessorRole === 'ceo' ? ', completed_at = CURRENT_TIMESTAMP' : ''}
       WHERE id = $2`,
      [nextStatus, id]
    );

    res.json({ message: 'Assessment submitted successfully', status: nextStatus });
  } catch (error) {
    console.error('Submit assessment error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== DASHBOARDS ====================

/**
 * GET /api/performance-reviews/dashboard/:role
 * Get dashboard data based on user role
 */
router.get('/dashboard/:role', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { role } = req.params;
    const user = req.user;
    const userId = user?.id;

    if (role !== user?.role) {
      return res.status(403).json({ error: 'Role mismatch' });
    }

    let dashboardData: any = {
      pendingReviews: [],
      completedReviews: [],
      allReviews: [],
      stats: { total: 0, pending: 0, completed: 0 }
    };

    switch (role) {
      case 'employee':
        // Employee sees their pending and completed reviews
        const employeeReviews = await query(
          `SELECT r.id, r.status, r.review_period_start, r.review_period_end, t.name as template_name
           FROM performance_reviews r
           LEFT JOIN performance_review_templates t ON r.template_id = t.id
           WHERE r.employee_id = $1 AND r.organization_id = $2
           ORDER BY r.created_at DESC
           LIMIT 10`,
          [userId, req.organizationId]
        );
        const pending = employeeReviews.rows.filter((r: any) => r.status.includes('employee') || r.status === 'pending');
        const completed = employeeReviews.rows.filter((r: any) => r.status === 'completed');
        dashboardData = {
          pendingReviews: pending,
          completedReviews: completed,
          allReviews: employeeReviews.rows,
          stats: {
            total: employeeReviews.rows.length,
            pending: pending.length,
            completed: completed.length,
          }
        };
        break;

      case 'manager':
        // Manager sees reviews for their direct reports
        const managerReviews = await query(
          `SELECT r.id, r.status, r.review_period_start, r.review_period_end,
                  u.name as employee_name, t.name as template_name
           FROM performance_reviews r
           LEFT JOIN performance_review_schedules s ON r.schedule_id = s.id
           LEFT JOIN users u ON r.employee_id = u.id
           LEFT JOIN performance_review_templates t ON r.template_id = t.id
           WHERE s.reporting_manager_id = $1 AND r.organization_id = $2
           ORDER BY r.created_at DESC
           LIMIT 20`,
          [userId, req.organizationId]
        );
        const managerPending = managerReviews.rows.filter((r: any) => r.status.includes('manager') || r.status === 'pending');
        const managerCompleted = managerReviews.rows.filter((r: any) => r.status === 'completed');
        dashboardData = {
          pendingReviews: managerPending,
          completedReviews: managerCompleted,
          allReviews: managerReviews.rows,
          stats: {
            total: managerReviews.rows.length,
            pending: managerPending.length,
            completed: managerCompleted.length,
          }
        };
        break;

      case 'hr':
        // HR sees all reviews in their organization
        const hrReviews = await query(
          `SELECT r.id, r.status, r.review_period_start, r.review_period_end,
                  u.name as employee_name, t.name as template_name
           FROM performance_reviews r
           LEFT JOIN users u ON r.employee_id = u.id
           LEFT JOIN performance_review_templates t ON r.template_id = t.id
           WHERE r.organization_id = $1
           ORDER BY r.created_at DESC
           LIMIT 50`,
          [req.organizationId]
        );
        const hrPending = hrReviews.rows.filter((r: any) => r.status.includes('hr') || r.status === 'pending');
        const hrCompleted = hrReviews.rows.filter((r: any) => r.status === 'completed');
        dashboardData = {
          pendingReviews: hrPending,
          completedReviews: hrCompleted,
          allReviews: hrReviews.rows,
          stats: {
            total: hrReviews.rows.length,
            pending: hrPending.length,
            completed: hrCompleted.length,
          }
        };
        break;

      case 'ceo':
      case 'admin':
        // CEO/Admin sees all reviews
        const allReviews = await query(
          `SELECT r.id, r.status, r.review_period_start, r.review_period_end,
                  u.name as employee_name, t.name as template_name
           FROM performance_reviews r
           LEFT JOIN users u ON r.employee_id = u.id
           LEFT JOIN performance_review_templates t ON r.template_id = t.id
           WHERE r.organization_id = $1
           ORDER BY r.created_at DESC`,
          [req.organizationId]
        );
        dashboardData = {
          allReviews: allReviews.rows,
          stats: {
            total: allReviews.rows.length,
            pending: allReviews.rows.filter((r: any) => !r.status.includes('completed')).length,
            completed: allReviews.rows.filter((r: any) => r.status === 'completed').length,
          },
        };
        break;
    }

    res.json(dashboardData);
  } catch (error) {
    console.error('Get dashboard error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ==================== REPORTS ====================

/**
 * GET /api/performance-reviews/reports/employee/:employeeId
 * Get performance report for a specific employee
 */
router.get('/reports/employee/:employeeId', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { employeeId } = req.params;
    const user = req.user;
    const userId = user?.id;
    const userRole = user?.role;

    // Check access
    if (userRole === 'employee' && employeeId !== userId) {
      return res.status(403).json({ error: 'Access denied' });
    }

    // Get all completed reviews for employee
    const reviewsResult = await query(
      `SELECT r.*, t.name as template_name
       FROM performance_reviews r
       LEFT JOIN performance_review_templates t ON r.template_id = t.id
       WHERE r.employee_id = $1 AND r.organization_id = $2 AND r.status = 'completed'
       ORDER BY r.review_period_end DESC`,
      [employeeId, req.organizationId]
    );

    // Get average scores per KPI across all reviews
    const scoresResult = await query(
      `SELECT kpi.id, kpi.name, kpi.description, kra.name as kra_name,
              AVG(CASE WHEN a.assessor_role = 'employee' THEN a.score END) as avg_employee_score,
              AVG(CASE WHEN a.assessor_role = 'manager' THEN a.score END) as avg_manager_score,
              AVG(CASE WHEN a.assessor_role = 'hr' THEN a.score END) as avg_hr_score,
              AVG(CASE WHEN a.assessor_role = 'ceo' THEN a.score END) as avg_ceo_score,
              AVG(a.score) as avg_overall_score
       FROM performance_review_kpis kpi
       LEFT JOIN performance_review_kras kra ON kpi.kra_id = kra.id
       LEFT JOIN performance_review_assessments a ON kpi.id = a.kpi_id
       LEFT JOIN performance_reviews r ON a.review_id = r.id
       WHERE r.employee_id = $1 AND r.organization_id = $2 AND r.status = 'completed'
       GROUP BY kpi.id, kpi.name, kpi.description, kra.name
       ORDER BY kra.name, kpi.name`,
      [employeeId, req.organizationId]
    );

    res.json({
      reviews: reviewsResult.rows,
      kpiScores: scoresResult.rows,
    });
  } catch (error) {
    console.error('Get employee report error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
