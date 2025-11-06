import express from 'express';
import { authenticateToken, extractOrganization } from '../lib/middleware';
import { query } from '../lib/database';
import { generateInsights } from '../lib/ai-service';
import { VortexoCoachService } from '../lib/vortexo-coach-service';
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
 * GET /api/insights/ai-access-check/:serviceId
 * Check if user has AI access for a specific service
 */
router.get('/ai-access-check/:serviceId', authenticateToken, extractOrganization, async (req: any, res) => {
  try {
    const userId = req.user.id;
    const organizationId = req.organizationId;
    const { serviceId } = req.params;

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    const hasAccess = await VortexoCoachService.checkAIAccess(userId, serviceId, organizationId);
    res.json({ hasAccess });
  } catch (error: any) {
    console.error('Error checking AI access:', error);
    res.status(500).json({ error: 'Failed to check AI access' });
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

/**
 * POST /api/insights/generate/ai-insights
 * Manually generate AI insights (requires ai-insights access)
 */
router.post('/generate/ai-insights', authenticateToken, extractOrganization, async (req: any, res) => {
  try {
    const userId = req.user.id;
    const organizationId = req.organizationId;

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    // Check AI access
    const hasAccess = await VortexoCoachService.checkAIAccess(userId, 'ai-insights', organizationId);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied. You do not have permission to generate AI insights.' });
    }

    // Generate new insights using AI
    const aiInsights = await generateInsights(organizationId);

    // Delete old insights and save new ones
    await query('DELETE FROM insights WHERE organization_id = $1', [organizationId]);

    for (const insight of aiInsights) {
      await query(
        `INSERT INTO insights (id, organization_id, type, title, description, severity, recommendations, metrics)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          uuidv4(),
          organizationId,
          insight.type,
          insight.title,
          insight.description,
          insight.severity,
          insight.recommendations,
          insight.metrics ? JSON.stringify(insight.metrics) : '{}',
        ]
      );
    }

    res.json({ success: true, message: 'AI insights generated successfully', count: aiInsights.length });
  } catch (error: any) {
    console.error('Generate AI insights error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate AI insights' });
  }
});

/**
 * POST /api/insights/generate/sentiment-analysis
 * Manually generate sentiment analysis snapshot (requires sentiment-analysis access)
 */
router.post('/generate/sentiment-analysis', authenticateToken, extractOrganization, async (req: any, res) => {
  try {
    const userId = req.user.id;
    const organizationId = req.organizationId;

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    // Check AI access
    const hasAccess = await VortexoCoachService.checkAIAccess(userId, 'sentiment-analysis', organizationId);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied. You do not have permission to generate sentiment analysis.' });
    }

    // Calculate current period sentiment stats (last 30 days)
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
      [organizationId]
    );

    // Get previous period sentiment stats (30-60 days ago)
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
      [organizationId]
    );

    const current = currentResult.rows[0] || { positive: 0, neutral: 0, negative: 0, total: 0, average_score: 0 };
    const previous = previousResult.rows[0] || { positive: 0, total: 0 };

    // Calculate trend (percentage change in positive sentiment)
    const currentPositivePct = current.total > 0 ? (current.positive / current.total) : 0;
    const previousPositivePct = previous.total > 0 ? (previous.positive / previous.total) : 0;
    const trend = currentPositivePct - previousPositivePct;

    // Get top themes from sentiment analysis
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
      [organizationId]
    );

    const themes = themesResult.rows.map(row => row.theme);

    // Save or update snapshot
    await query(
      `INSERT INTO sentiment_analysis_snapshots (
        organization_id, positive, neutral, negative, total, average_score, trend, themes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      ON CONFLICT (organization_id) 
      DO UPDATE SET 
        positive = EXCLUDED.positive,
        neutral = EXCLUDED.neutral,
        negative = EXCLUDED.negative,
        total = EXCLUDED.total,
        average_score = EXCLUDED.average_score,
        trend = EXCLUDED.trend,
        themes = EXCLUDED.themes,
        updated_at = CURRENT_TIMESTAMP`,
      [
        organizationId,
        parseInt(current.positive) || 0,
        parseInt(current.neutral) || 0,
        parseInt(current.negative) || 0,
        parseInt(current.total) || 0,
        parseFloat(current.average_score) || 0,
        trend || 0,
        themes || [],
      ]
    );

    res.json({ 
      success: true, 
      message: 'Sentiment analysis snapshot generated successfully',
      data: {
        positive: parseInt(current.positive) || 0,
        neutral: parseInt(current.neutral) || 0,
        negative: parseInt(current.negative) || 0,
        total: parseInt(current.total) || 0,
        averageScore: parseFloat(current.average_score) || 0,
        trend: trend || 0,
        themes: themes || [],
      }
    });
  } catch (error: any) {
    console.error('Generate sentiment analysis error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate sentiment analysis' });
  }
});

/**
 * POST /api/insights/generate/predictive-analytics
 * Manually generate predictive analytics snapshot (requires predictive-analytics access)
 */
router.post('/generate/predictive-analytics', authenticateToken, extractOrganization, async (req: any, res) => {
  try {
    const userId = req.user.id;
    const organizationId = req.organizationId;

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    // Check AI access
    const hasAccess = await VortexoCoachService.checkAIAccess(userId, 'predictive-analytics', organizationId);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied. You do not have permission to generate predictive analytics.' });
    }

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
      [organizationId]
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
      [organizationId]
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
      [organizationId]
    );

    const previousPeriodResult = await query(
      `SELECT COUNT(DISTINCT sr.user_id) as respondents
       FROM survey_responses sr
      WHERE sr.organization_id = $1
        AND sr.status = 'submitted'
        AND sr.submitted_at >= NOW() - INTERVAL '60 days'
        AND sr.submitted_at < NOW() - INTERVAL '30 days'`,
      [organizationId]
    );

    const currentRespondents = parseInt(currentPeriodResult.rows[0]?.respondents) || 0;
    const previousRespondents = parseInt(previousPeriodResult.rows[0]?.respondents) || 0;
    const growth = previousRespondents > 0 
      ? Math.round(((currentRespondents - previousRespondents) / previousRespondents) * 100)
      : 0;

    // Build predictions array
    const predictions = attritionRiskResult.rows.map(row => {
      const riskPercentage = parseInt(row.risk_percentage) || 0;
      const employeesAtRisk = Math.ceil((parseInt(row.low_scores) || 0) * 1.2);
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
    if (insights.length === 0) {
      insights.push('No significant risk indicators detected');
      insights.push('Continue monitoring engagement trends');
    }

    // Save or update snapshot
    await query(
      `INSERT INTO predictive_analytics_snapshots (
        organization_id, at_risk, retention_rate, growth, predictions, insights
      ) VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (organization_id) 
      DO UPDATE SET 
        at_risk = EXCLUDED.at_risk,
        retention_rate = EXCLUDED.retention_rate,
        growth = EXCLUDED.growth,
        predictions = EXCLUDED.predictions,
        insights = EXCLUDED.insights,
        updated_at = CURRENT_TIMESTAMP`,
      [
        organizationId,
        atRiskCount,
        retentionRate,
        growth,
        JSON.stringify(predictions),
        insights,
      ]
    );

    res.json({ 
      success: true, 
      message: 'Predictive analytics snapshot generated successfully',
      data: {
        atRisk: atRiskCount,
        retentionRate: retentionRate,
        growth: growth,
        predictions: predictions,
        insights: insights,
      }
    });
  } catch (error: any) {
    console.error('Generate predictive analytics error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate predictive analytics' });
  }
});

export default router;

