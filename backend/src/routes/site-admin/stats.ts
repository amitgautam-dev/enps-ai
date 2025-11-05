import express from 'express';
import { authenticateSiteAdmin } from '../../lib/middleware';
import { query } from '../../lib/database';

const router = express.Router();

/**
 * GET /api/site-admin/stats
 * Get system-wide statistics
 */
router.get('/', authenticateSiteAdmin, async (req, res) => {
  try {
    const [orgsResult, usersResult, surveysResult, responsesResult] = await Promise.all([
      query('SELECT COUNT(*) as count FROM organizations WHERE status = $1', ['active']),
      query('SELECT COUNT(*) as count FROM users WHERE status = $1', ['active']),
      query('SELECT COUNT(*) as count FROM surveys'),
      query('SELECT COUNT(*) as count FROM survey_responses'),
    ]);

    const total_tenants = parseInt(orgsResult.rows[0].count);
    const active_tenants = total_tenants;
    const total_users = parseInt(usersResult.rows[0].count);
    const total_surveys = parseInt(surveysResult.rows[0].count);
    const total_responses = parseInt(responsesResult.rows[0].count);

    // Calculate revenue (mock for now - you'd integrate with payment system)
    const total_revenue = 0;

    res.json({
      total_tenants,
      active_tenants,
      total_users,
      total_surveys,
      total_responses,
      total_revenue,
    });
  } catch (error) {
    console.error('Error fetching system stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

