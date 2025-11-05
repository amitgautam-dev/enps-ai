import express from 'express';
import { authenticateToken, extractOrganization } from '../lib/middleware';
import { query } from '../lib/database';
import { generateInsights } from '../lib/ai-service';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

/**
 * GET /api/insights
 * Get all insights for the organization
 * Generates new AI insights if none exist or if older than 24 hours
 */
router.get('/', authenticateToken, extractOrganization, async (req, res) => {
  try {
    // Check if we have recent insights
    const existingResult = await query(
      `SELECT created_at
       FROM insights
       WHERE organization_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [req.organizationId]
    );

    const shouldGenerate = existingResult.rows.length === 0 || 
      (Date.now() - new Date(existingResult.rows[0].created_at).getTime()) > 24 * 60 * 60 * 1000;

    if (shouldGenerate) {
      // Generate new insights using AI
      const aiInsights = await generateInsights(req.organizationId);

      // Save insights to database
      for (const insight of aiInsights) {
        await query(
          `INSERT INTO insights (id, organization_id, type, title, description, severity, recommendations, metrics)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
           ON CONFLICT DO NOTHING`,
          [
            uuidv4(),
            req.organizationId,
            insight.type,
            insight.title,
            insight.description,
            insight.severity,
            insight.recommendations,
            insight.metrics ? JSON.stringify(insight.metrics) : '{}',
          ]
        );
      }
    }

    // Return all insights
    const result = await query(
      `SELECT id, organization_id, type, title, description, severity, 
              recommendations, metrics, created_at
       FROM insights
       WHERE organization_id = $1
       ORDER BY 
         CASE severity
           WHEN 'high' THEN 1
           WHEN 'medium' THEN 2
           WHEN 'low' THEN 3
         END,
         created_at DESC`,
      [req.organizationId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Get insights error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/insights/:id
 * Get a specific insight
 */
router.get('/:id', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT id, organization_id, type, title, description, severity, 
              recommendations, metrics, created_at
       FROM insights
       WHERE id = $1 AND organization_id = $2`,
      [id, req.organizationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Insight not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get insight error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

