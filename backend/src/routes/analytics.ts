import express from 'express';
import { authenticateToken, extractOrganization } from '../lib/middleware';
import { query } from '../lib/database';
import { AITokenService } from '../lib/ai-token-service';

const router = express.Router();
const tokenService = new AITokenService();

/**
 * GET /api/analytics/dashboard
 * Get dashboard metrics
 */
router.get('/dashboard', authenticateToken, extractOrganization, async (req, res) => {
  try {
    // Get current eNPS score
    const enpsResult = await query(
      `WITH scores AS (
        SELECT 
          COUNT(CASE WHEN enps_score >= 9 THEN 1 END) as promoters,
          COUNT(CASE WHEN enps_score BETWEEN 7 AND 8 THEN 1 END) as passives,
          COUNT(CASE WHEN enps_score <= 6 THEN 1 END) as detractors,
          COUNT(*) as total
        FROM survey_responses
        WHERE organization_id = $1
          AND submitted_at >= NOW() - INTERVAL '30 days'
      )
      SELECT 
        CASE 
          WHEN total > 0 THEN ROUND((promoters::decimal / total * 100) - (detractors::decimal / total * 100))
          ELSE 0
        END as current_enps,
        promoters, passives, detractors, total
      FROM scores`,
      [req.organizationId]
    );

    // Get previous period eNPS
    const previousEnpsResult = await query(
      `WITH scores AS (
        SELECT 
          COUNT(CASE WHEN enps_score >= 9 THEN 1 END) as promoters,
          COUNT(CASE WHEN enps_score BETWEEN 7 AND 8 THEN 1 END) as passives,
          COUNT(CASE WHEN enps_score <= 6 THEN 1 END) as detractors,
          COUNT(*) as total
        FROM survey_responses
        WHERE organization_id = $1
          AND submitted_at >= NOW() - INTERVAL '60 days'
          AND submitted_at < NOW() - INTERVAL '30 days'
      )
      SELECT 
        CASE 
          WHEN total > 0 THEN ROUND((promoters::decimal / total * 100) - (detractors::decimal / total * 100))
          ELSE 0
        END as previous_enps
      FROM scores`,
      [req.organizationId]
    );

    const currentENPS = enpsResult.rows[0]?.current_enps || 0;
    const previousENPS = previousEnpsResult.rows[0]?.previous_enps || 0;

    // Get total responses
    const totalResponsesResult = await query(
      `SELECT COUNT(*)::int as total_responses
       FROM survey_responses
       WHERE organization_id = $1
         AND submitted_at >= NOW() - INTERVAL '30 days'`,
      [req.organizationId]
    );

    // Get active surveys
    const activeSurveysResult = await query(
      `SELECT COUNT(*)::int as active_surveys
       FROM surveys
       WHERE organization_id = $1 AND status = 'active'`,
      [req.organizationId]
    );

    // Get department breakdown
    const departmentBreakdownResult = await query(
      `SELECT 
        d.name as department,
        COUNT(CASE WHEN sr.enps_score >= 9 THEN 1 END) as promoters,
        COUNT(CASE WHEN sr.enps_score BETWEEN 7 AND 8 THEN 1 END) as passives,
        COUNT(CASE WHEN sr.enps_score <= 6 THEN 1 END) as detractors,
        COUNT(sr.id)::int as response_count
      FROM departments d
      LEFT JOIN survey_responses sr ON sr.department_id = d.id 
        AND sr.organization_id = $1
        AND sr.submitted_at >= NOW() - INTERVAL '30 days'
      WHERE d.organization_id = $1
      GROUP BY d.id, d.name
      HAVING COUNT(sr.id) > 0
      ORDER BY d.name`,
      [req.organizationId]
    );

    const departmentBreakdown = departmentBreakdownResult.rows.map((dept) => {
      const total = dept.response_count;
      const enps = total > 0
        ? Math.round((dept.promoters / total * 100) - (dept.detractors / total * 100))
        : 0;
      const responseRate = 0; // Would need total employees per department to calculate
      const sentimentScore = 0.65; // Placeholder - would calculate from sentiment_analysis table

      return {
        department: dept.department,
        enps,
        responseRate,
        sentimentScore,
        responseCount: dept.response_count,
      };
    });

    // Calculate trend
    let trend: 'up' | 'down' | 'stable' = 'stable';
    if (currentENPS > previousENPS) {
      trend = 'up';
    } else if (currentENPS < previousENPS) {
      trend = 'down';
    }

    // Placeholder for at-risk employees (would come from insights)
    const atRiskEmployees = 0;

    res.json({
      currentENPS,
      previousENPS,
      trend,
      responseRate: 0, // Would need total employees to calculate
      totalResponses: totalResponsesResult.rows[0]?.total_responses || 0,
      activeSurveys: activeSurveysResult.rows[0]?.active_surveys || 0,
      atRiskEmployees,
      departmentBreakdown,
    });
  } catch (error) {
    console.error('Get dashboard metrics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/analytics/enps
 * Get eNPS score (optionally filtered by survey)
 */
router.get('/enps', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { surveyId } = req.query;

    let queryText = `
      WITH scores AS (
        SELECT 
          COUNT(CASE WHEN enps_score >= 9 THEN 1 END) as promoters,
          COUNT(CASE WHEN enps_score BETWEEN 7 AND 8 THEN 1 END) as passives,
          COUNT(CASE WHEN enps_score <= 6 THEN 1 END) as detractors,
          COUNT(*) as total
        FROM survey_responses
        WHERE organization_id = $1
    `;
    const params: any[] = [req.organizationId];

    if (surveyId) {
      queryText += ' AND survey_id = $2';
      params.push(surveyId);
    }

    queryText += `
      )
      SELECT 
        CASE 
          WHEN total > 0 THEN ROUND((promoters::decimal / total * 100) - (detractors::decimal / total * 100))
          ELSE 0
        END as score,
        promoters, passives, detractors, total,
        CURRENT_TIMESTAMP as calculated_at
      FROM scores
    `;

    const result = await query(queryText, params);

    if (result.rows.length === 0 || result.rows[0].total === 0) {
      return res.json({
        organizationId: req.organizationId,
        surveyId: surveyId || null,
        score: 0,
        promoters: 0,
        passives: 0,
        detractors: 0,
        totalResponses: 0,
        calculatedAt: new Date().toISOString(),
      });
    }

    const row = result.rows[0];
    res.json({
      organizationId: req.organizationId,
      surveyId: surveyId || null,
      score: row.score,
      promoters: row.promoters,
      passives: row.passives,
      detractors: row.detractors,
      totalResponses: row.total,
      calculatedAt: row.calculated_at,
    });
  } catch (error) {
    console.error('Get eNPS score error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/analytics/enps-trend
 * Get eNPS trend data over time (monthly)
 */
router.get('/enps-trend', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { months = '6' } = req.query; // Default to 6 months
    const monthsBack = parseInt(months as string);

    const trendResult = await query(
      `WITH monthly_scores AS (
        SELECT 
          DATE_TRUNC('month', submitted_at) as month,
          COUNT(CASE WHEN enps_score >= 9 THEN 1 END) as promoters,
          COUNT(CASE WHEN enps_score BETWEEN 7 AND 8 THEN 1 END) as passives,
          COUNT(CASE WHEN enps_score <= 6 THEN 1 END) as detractors,
          COUNT(*) as total
        FROM survey_responses
        WHERE organization_id = $1
          AND status = 'submitted'
          AND submitted_at >= NOW() - INTERVAL '${monthsBack} months'
        GROUP BY DATE_TRUNC('month', submitted_at)
        ORDER BY month ASC
      )
      SELECT 
        TO_CHAR(month, 'Mon YYYY') as month_label,
        TO_CHAR(month, 'YYYY-MM') as month_sort,
        CASE 
          WHEN total > 0 THEN ROUND((promoters::decimal / total * 100) - (detractors::decimal / total * 100))
          ELSE 0
        END as enps,
        total as response_count
      FROM monthly_scores
      ORDER BY month_sort ASC`,
      [req.organizationId]
    );

    res.json(trendResult.rows);
  } catch (error) {
    console.error('Get eNPS trend error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/analytics/ai-usage
 * Get AI token usage statistics for the organization
 */
router.get('/ai-usage', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const stats = await tokenService.getTokenUsageStats(req.organizationId!);
    res.json(stats);
  } catch (error) {
    console.error('Error fetching AI usage stats:', error);
    res.status(500).json({ error: 'Failed to fetch AI usage statistics' });
  }
});

export default router;

