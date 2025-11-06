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

    // Get location breakdown
    const locationBreakdownResult = await query(
      `SELECT 
        l.name as location,
        COUNT(CASE WHEN sr.enps_score >= 9 THEN 1 END) as promoters,
        COUNT(CASE WHEN sr.enps_score BETWEEN 7 AND 8 THEN 1 END) as passives,
        COUNT(CASE WHEN sr.enps_score <= 6 THEN 1 END) as detractors,
        COUNT(sr.id)::int as response_count
      FROM locations l
      LEFT JOIN survey_responses sr ON sr.location_id = l.id 
        AND sr.organization_id = $1
        AND sr.submitted_at >= NOW() - INTERVAL '30 days'
      WHERE l.organization_id = $1
      GROUP BY l.id, l.name
      HAVING COUNT(sr.id) > 0
      ORDER BY l.name`,
      [req.organizationId]
    );

    const locationBreakdown = locationBreakdownResult.rows.map((loc) => {
      const total = loc.response_count;
      const enps = total > 0
        ? Math.round((loc.promoters / total * 100) - (loc.detractors / total * 100))
        : 0;
      const responseRate = 0; // Would need total employees per location to calculate
      const sentimentScore = 0.65; // Placeholder - would calculate from sentiment_analysis table

      return {
        location: loc.location,
        enps,
        responseRate,
        sentimentScore,
        responseCount: loc.response_count,
      };
    });

    // Get team breakdown
    const teamBreakdownResult = await query(
      `SELECT 
        t.name as team,
        COUNT(CASE WHEN sr.enps_score >= 9 THEN 1 END) as promoters,
        COUNT(CASE WHEN sr.enps_score BETWEEN 7 AND 8 THEN 1 END) as passives,
        COUNT(CASE WHEN sr.enps_score <= 6 THEN 1 END) as detractors,
        COUNT(sr.id)::int as response_count
      FROM teams t
      LEFT JOIN survey_responses sr ON sr.team_id = t.id 
        AND sr.organization_id = $1
        AND sr.submitted_at >= NOW() - INTERVAL '30 days'
      WHERE t.organization_id = $1
      GROUP BY t.id, t.name
      HAVING COUNT(sr.id) > 0
      ORDER BY t.name`,
      [req.organizationId]
    );

    const teamBreakdown = teamBreakdownResult.rows.map((team) => {
      const total = team.response_count;
      const enps = total > 0
        ? Math.round((team.promoters / total * 100) - (team.detractors / total * 100))
        : 0;
      const responseRate = 0; // Would need total employees per team to calculate
      const sentimentScore = 0.65; // Placeholder - would calculate from sentiment_analysis table

      return {
        team: team.team,
        enps,
        responseRate,
        sentimentScore,
        responseCount: team.response_count,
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
      locationBreakdown,
      teamBreakdown,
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

/**
 * GET /api/analytics/sentiment-analysis
 * Get sentiment analysis statistics for the organization
 * Returns the latest snapshot if available, otherwise calculates fresh data
 */
router.get('/sentiment-analysis', authenticateToken, extractOrganization, async (req, res) => {
  try {
    // Check for existing snapshot (only use if it has data)
    const snapshotResult = await query(
      `SELECT positive, neutral, negative, total, average_score, trend, themes, created_at
       FROM sentiment_analysis_snapshots
       WHERE organization_id = $1
         AND total > 0
       ORDER BY created_at DESC
       LIMIT 1`,
      [req.organizationId]
    );

    // If snapshot exists with data, return it
    if (snapshotResult.rows.length > 0) {
      const snapshot = snapshotResult.rows[0];
      res.json({
        positive: parseInt(snapshot.positive) || 0,
        neutral: parseInt(snapshot.neutral) || 0,
        negative: parseInt(snapshot.negative) || 0,
        total: parseInt(snapshot.total) || 0,
        averageScore: parseFloat(snapshot.average_score) || 0,
        trend: parseFloat(snapshot.trend) || 0,
        themes: snapshot.themes || [],
        snapshotDate: snapshot.created_at,
      });
      return;
    }

    // No snapshot exists, calculate fresh data
    const currentResult = await query(
      `SELECT 
        COUNT(CASE WHEN sa.label = 'positive' THEN 1 END) as positive,
        COUNT(CASE WHEN sa.label = 'neutral' THEN 1 END) as neutral,
        COUNT(CASE WHEN sa.label = 'negative' THEN 1 END) as negative,
        COUNT(sa.id) as total,
        COALESCE(AVG(sa.score), 0) as average_score
      FROM sentiment_analysis sa
      JOIN survey_responses sr ON sa.response_id = sr.id
      WHERE sr.organization_id = $1
        AND sr.status = 'submitted'
        AND sa.analyzed_at >= NOW() - INTERVAL '30 days'`,
      [req.organizationId]
    );

    const previousResult = await query(
      `SELECT 
        COUNT(CASE WHEN sa.label = 'positive' THEN 1 END) as positive,
        COUNT(sa.id) as total
      FROM sentiment_analysis sa
      JOIN survey_responses sr ON sa.response_id = sr.id
      WHERE sr.organization_id = $1
        AND sr.status = 'submitted'
        AND sa.analyzed_at >= NOW() - INTERVAL '60 days'
        AND sa.analyzed_at < NOW() - INTERVAL '30 days'`,
      [req.organizationId]
    );

    const current = currentResult.rows[0] || { positive: 0, neutral: 0, negative: 0, total: 0, average_score: 0 };
    const previous = previousResult.rows[0] || { positive: 0, total: 0 };

    const currentPositivePct = current.total > 0 ? (current.positive / current.total) : 0;
    const previousPositivePct = previous.total > 0 ? (previous.positive / previous.total) : 0;
    const trend = currentPositivePct - previousPositivePct;

    const themesResult = await query(
      `SELECT 
        UNNEST(sa.themes) as theme,
        COUNT(*) as count
      FROM sentiment_analysis sa
      JOIN survey_responses sr ON sa.response_id = sr.id
      WHERE sr.organization_id = $1
        AND sr.status = 'submitted'
        AND sa.analyzed_at >= NOW() - INTERVAL '30 days'
        AND sa.themes IS NOT NULL
        AND array_length(sa.themes, 1) > 0
      GROUP BY theme
      ORDER BY count DESC
      LIMIT 10`,
      [req.organizationId]
    );

    const themes = themesResult.rows.map(row => row.theme);

    res.json({
      positive: parseInt(current.positive) || 0,
      neutral: parseInt(current.neutral) || 0,
      negative: parseInt(current.negative) || 0,
      total: parseInt(current.total) || 0,
      averageScore: parseFloat(current.average_score) || 0,
      trend: trend || 0,
      themes: themes || [],
    });
  } catch (error) {
    console.error('Get sentiment analysis error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/analytics/predictive-analytics
 * Get predictive analytics data for the organization
 * Returns the latest snapshot if available, otherwise calculates fresh data
 */
router.get('/predictive-analytics', authenticateToken, extractOrganization, async (req, res) => {
  try {
    // Check for existing snapshot (only use if it has meaningful data)
    const snapshotResult = await query(
      `SELECT at_risk, retention_rate, growth, predictions, insights, created_at
       FROM predictive_analytics_snapshots
       WHERE organization_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [req.organizationId]
    );

    // If snapshot exists, return it (even if empty - it's a valid snapshot)
    if (snapshotResult.rows.length > 0) {
      const snapshot = snapshotResult.rows[0];
      const predictions = Array.isArray(snapshot.predictions) 
        ? snapshot.predictions 
        : (typeof snapshot.predictions === 'string' ? JSON.parse(snapshot.predictions) : []);
      
      res.json({
        atRisk: parseInt(snapshot.at_risk) || 0,
        retentionRate: parseInt(snapshot.retention_rate) || 100,
        growth: parseInt(snapshot.growth) || 0,
        predictions: predictions || [],
        insights: snapshot.insights || [],
        snapshotDate: snapshot.created_at,
      });
      return;
    }

    // No snapshot exists, calculate fresh data
    // Calculate attrition risk by department
    const attritionRiskResult = await query(
      `SELECT 
        d.name as department,
        COUNT(CASE WHEN sr.enps_score <= 6 THEN 1 END) as low_scores,
        COUNT(sr.id) as total_responses,
        ROUND(
          (COUNT(CASE WHEN sr.enps_score <= 6 THEN 1 END)::decimal / NULLIF(COUNT(sr.id), 0)) * 100
        ) as risk_percentage,
        CASE 
          WHEN (COUNT(CASE WHEN sr.enps_score <= 6 THEN 1 END)::decimal / NULLIF(COUNT(sr.id), 0)) >= 0.5 THEN 'High'
          WHEN (COUNT(CASE WHEN sr.enps_score <= 6 THEN 1 END)::decimal / NULLIF(COUNT(sr.id), 0)) >= 0.3 THEN 'Medium'
          ELSE 'Low'
        END as risk_level
      FROM survey_responses sr
      LEFT JOIN departments d ON sr.department_id = d.id
      WHERE sr.organization_id = $1
        AND sr.status = 'submitted'
        AND sr.submitted_at >= NOW() - INTERVAL '90 days'
        AND sr.enps_score IS NOT NULL
      GROUP BY d.id, d.name
      HAVING COUNT(sr.id) >= 1
      ORDER BY risk_percentage DESC
      LIMIT 10`,
      [req.organizationId]
    );

    // Calculate overall stats
    const overallStatsResult = await query(
      `SELECT 
        COUNT(CASE WHEN sr.enps_score <= 6 THEN 1 END) as at_risk_count,
        COUNT(sr.id) as total_responses,
        COUNT(DISTINCT sr.user_id) as unique_respondents
      FROM survey_responses sr
      WHERE sr.organization_id = $1
        AND sr.submitted_at >= NOW() - INTERVAL '90 days'
        AND sr.enps_score IS NOT NULL
        AND sr.status = 'submitted'`,
      [req.organizationId]
    );

    const overall = overallStatsResult.rows[0] || { at_risk_count: 0, total_responses: 0, unique_respondents: 0 };
    const atRiskCount = parseInt(overall.at_risk_count) || 0;
    const totalResponses = parseInt(overall.total_responses) || 0;
    const uniqueRespondents = parseInt(overall.unique_respondents) || 0;

    // Calculate retention rate (inverse of risk)
    const retentionRate = totalResponses > 0 
      ? Math.round(((totalResponses - atRiskCount) / totalResponses) * 100)
      : 100;

    // Calculate growth (comparing current vs previous period)
    const currentPeriodResult = await query(
      `SELECT COUNT(DISTINCT sr.user_id) as respondents
       FROM survey_responses sr
      WHERE sr.organization_id = $1
        AND sr.status = 'submitted'
        AND sr.submitted_at >= NOW() - INTERVAL '30 days'`,
      [req.organizationId]
    );

    const previousPeriodResult = await query(
      `SELECT COUNT(DISTINCT sr.user_id) as respondents
       FROM survey_responses sr
      WHERE sr.organization_id = $1
        AND sr.status = 'submitted'
        AND sr.submitted_at >= NOW() - INTERVAL '60 days'
        AND sr.submitted_at < NOW() - INTERVAL '30 days'`,
      [req.organizationId]
    );

    const currentRespondents = parseInt(currentPeriodResult.rows[0]?.respondents) || 0;
    const previousRespondents = parseInt(previousPeriodResult.rows[0]?.respondents) || 0;
    const growth = previousRespondents > 0 
      ? Math.round(((currentRespondents - previousRespondents) / previousRespondents) * 100)
      : 0;

    // Build predictions array
    const predictions = attritionRiskResult.rows.map(row => {
      const riskPercentage = parseInt(row.risk_percentage) || 0;
      const employeesAtRisk = Math.ceil((parseInt(row.low_scores) || 0) * 1.2); // Estimate based on low scores
      
      // Determine trend (simplified - would need historical comparison for real trend)
      const trend = riskPercentage >= 50 ? 'increasing' : riskPercentage >= 30 ? 'stable' : 'decreasing';

      return {
        type: 'attrition_risk',
        department: row.department || 'Unknown',
        riskLevel: row.risk_level || 'Low',
        probability: riskPercentage,
        employeesAtRisk: employeesAtRisk,
        trend: trend,
      };
    });

    // Get key insights
    const insights = [];
    if (atRiskCount > 0) {
      const topRisk = predictions[0];
      if (topRisk && topRisk.riskLevel === 'High') {
        insights.push(`${topRisk.department} team shows increasing risk indicators`);
      }
    }
    if (retentionRate >= 80) {
      insights.push('Overall retention forecast is positive');
    }
    if (growth > 0) {
      insights.push('Engagement stabilizing after recent initiatives');
    }

    res.json({
      atRisk: atRiskCount,
      retentionRate: retentionRate,
      growth: growth,
      predictions: predictions,
      insights: insights.length > 0 ? insights : [
        'No significant risk indicators detected',
        'Continue monitoring engagement trends',
      ],
    });
  } catch (error) {
    console.error('Get predictive analytics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

