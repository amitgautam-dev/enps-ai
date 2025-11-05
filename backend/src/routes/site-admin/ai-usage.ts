import express from 'express';
import { authenticateSiteAdmin } from '../../lib/middleware';
import { query } from '../../lib/database';

const router = express.Router();

/**
 * GET /api/site-admin/ai-usage
 * Get AI token usage statistics
 */
router.get('/', authenticateSiteAdmin, async (req, res) => {
  try {
    const { tenantId, startDate, endDate, timePeriod } = req.query;

    let whereConditions = ['1=1'];
    const params: any[] = [];
    let paramIndex = 1;

    // Filter by tenant
    if (tenantId && tenantId !== 'all') {
      whereConditions.push(`organization_id = $${paramIndex}`);
      params.push(tenantId);
      paramIndex++;
    }

    // Filter by date range
    if (timePeriod) {
      const now = new Date();
      let start: Date;
      
      switch (timePeriod) {
        case 'last_7_days':
          start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'last_30_days':
          start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          break;
        case 'last_90_days':
          start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
          break;
        default:
          start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      }
      
      whereConditions.push(`created_at >= $${paramIndex}`);
      params.push(start.toISOString());
      paramIndex++;
    } else {
      if (startDate) {
        whereConditions.push(`created_at >= $${paramIndex}`);
        params.push(startDate);
        paramIndex++;
      }
      if (endDate) {
        whereConditions.push(`created_at <= $${paramIndex}`);
        params.push(endDate);
        paramIndex++;
      }
    }

    // Get overall stats
    const overallResult = await query(
      `SELECT 
        COUNT(*) as total_requests,
        SUM(total_tokens) as total_tokens,
        SUM(cost_usd) as total_cost_usd
      FROM ai_token_usage
      WHERE ${whereConditions.join(' AND ')}`,
      params
    );

    // Get breakdown by activity
    const byActivityResult = await query(
      `SELECT 
        activity_type,
        COUNT(*) as requests,
        SUM(total_tokens) as tokens,
        SUM(cost_usd) as cost
      FROM ai_token_usage
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY activity_type`,
      params
    );

    // Get breakdown by user (top users)
    const byUserResult = await query(
      `SELECT 
        u.id,
        u.name,
        u.email,
        COUNT(*) as requests,
        SUM(atu.total_tokens) as tokens,
        SUM(atu.cost_usd) as cost
      FROM ai_token_usage atu
      JOIN users u ON u.id = atu.user_id
      WHERE ${whereConditions.join(' AND ')} AND atu.user_id IS NOT NULL
      GROUP BY u.id, u.name, u.email
      ORDER BY tokens DESC
      LIMIT 20`,
      params
    );

    // Get breakdown by model
    const byModelResult = await query(
      `SELECT 
        model,
        COUNT(*) as requests,
        SUM(total_tokens) as tokens,
        SUM(cost_usd) as cost
      FROM ai_token_usage
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY model`,
      params
    );

    const by_activity: Record<string, any> = {};
    byActivityResult.rows.forEach((row: any) => {
      by_activity[row.activity_type] = {
        requests: parseInt(row.requests),
        tokens: parseInt(row.tokens) || 0,
        cost: parseFloat(row.cost) || 0,
      };
    });

    const by_user: Record<string, any> = {};
    byUserResult.rows.forEach((row: any) => {
      by_user[row.id] = {
        id: row.id,
        name: row.name,
        email: row.email,
        requests: parseInt(row.requests),
        tokens: parseInt(row.tokens) || 0,
        cost: parseFloat(row.cost) || 0,
      };
    });

    const by_model: Record<string, any> = {};
    byModelResult.rows.forEach((row: any) => {
      by_model[row.model] = {
        requests: parseInt(row.requests),
        tokens: parseInt(row.tokens) || 0,
        cost: parseFloat(row.cost) || 0,
      };
    });

    res.json({
      total_requests: parseInt(overallResult.rows[0].total_requests) || 0,
      total_tokens: parseInt(overallResult.rows[0].total_tokens) || 0,
      total_cost_usd: parseFloat(overallResult.rows[0].total_cost_usd) || 0,
      by_activity,
      by_user,
      by_model,
    });
  } catch (error) {
    console.error('Error fetching AI usage:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/site-admin/ai-user-stats
 * Get user-level AI usage statistics
 */
router.get('/user-stats', authenticateSiteAdmin, async (req, res) => {
  try {
    const { tenantId, startDate, endDate } = req.query;

    let whereConditions = ['atu.user_id IS NOT NULL'];
    const params: any[] = [];
    let paramIndex = 1;

    if (tenantId && tenantId !== 'all') {
      whereConditions.push(`atu.organization_id = $${paramIndex}`);
      params.push(tenantId);
      paramIndex++;
    }

    if (startDate) {
      whereConditions.push(`atu.created_at >= $${paramIndex}`);
      params.push(startDate);
      paramIndex++;
    }

    if (endDate) {
      whereConditions.push(`atu.created_at <= $${paramIndex}`);
      params.push(endDate);
      paramIndex++;
    }

    const result = await query(
      `SELECT 
        u.id,
        u.name,
        u.email,
        u.role,
        COUNT(DISTINCT atu.id) as total_requests,
        SUM(atu.total_tokens) as total_tokens,
        SUM(atu.cost_usd) as total_cost_usd,
        COUNT(DISTINCT atu.activity_type) as activity_types_used,
        MAX(atu.created_at) as last_activity
      FROM ai_token_usage atu
      JOIN users u ON u.id = atu.user_id
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY u.id, u.name, u.email, u.role
      ORDER BY total_tokens DESC
      LIMIT 100`,
      params
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching AI user stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

