import OpenAI from 'openai';
import { query } from './database';
import { AITokenService } from './ai-token-service';

const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
}) : null;

const tokenService = new AITokenService();

export interface SentimentAnalysis {
  score: number; // -1 to 1
  label: 'positive' | 'neutral' | 'negative';
  themes: string[];
  keywords: string[];
}

export interface AIInsight {
  type: 'attrition_risk' | 'engagement_drop' | 'culture_issue' | 'department_trend';
  title: string;
  description: string;
  severity: 'low' | 'medium' | 'high';
  recommendations: string[];
  metrics?: Record<string, any>;
}

/**
 * Analyze sentiment of survey response text
 */
export async function analyzeSentiment(
  text: string,
  organizationId?: string,
  userId?: string | null
): Promise<SentimentAnalysis> {
  if (!openai) {
    // Fallback to simple sentiment
    const lowercaseText = text.toLowerCase();
    let score = 0;
    let label: 'positive' | 'neutral' | 'negative' = 'neutral';

    const positiveWords = ['good', 'great', 'excellent', 'love', 'happy', 'satisfied', 'improved', 'better'];
    const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'unhappy', 'dissatisfied', 'worse', 'poor'];

    const positiveCount = positiveWords.filter(word => lowercaseText.includes(word)).length;
    const negativeCount = negativeWords.filter(word => lowercaseText.includes(word)).length;

    if (positiveCount > negativeCount) {
      score = 0.3;
      label = 'positive';
    } else if (negativeCount > positiveCount) {
      score = -0.3;
      label = 'negative';
    }

    return {
      score,
      label,
      themes: [],
      keywords: [],
    };
  }

  try {
    const model = 'gpt-4o-mini';
    const completion = await openai.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: 'You are a sentiment analysis expert. Analyze the sentiment of employee survey feedback. Return ONLY valid JSON with: score (-1 to 1), label (positive/neutral/negative), themes (array of key themes), keywords (array of important keywords).',
        },
        {
          role: 'user',
          content: `Analyze this employee feedback: "${text}"`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
    });

    // Record token usage
    if (organizationId && completion.usage) {
      const promptTokens = completion.usage.prompt_tokens || 0;
      const completionTokens = completion.usage.completion_tokens || 0;
      const cost = AITokenService.calculateCost(model, promptTokens, completionTokens);
      
      await tokenService.recordTokenUsage(
        organizationId,
        userId || null,
        'sentiment_analysis',
        model,
        promptTokens,
        completionTokens,
        cost
      ).catch(err => console.error('Error recording token usage:', err));
    }

    const analysis = JSON.parse(completion.choices[0].message.content || '{}');
    return {
      score: analysis.score ?? 0,
      label: analysis.label ?? 'neutral',
      themes: analysis.themes ?? [],
      keywords: analysis.keywords ?? [],
    };
  } catch (error) {
    console.error('OpenAI sentiment analysis error:', error);
    // Return neutral as fallback
    return {
      score: 0,
      label: 'neutral',
      themes: [],
      keywords: [],
    };
  }
}

/**
 * Generate AI insights based on survey data
 */
export async function generateInsights(organizationId: string): Promise<AIInsight[]> {
  if (!openai) {
    return [{
      type: 'culture_issue',
      title: 'OpenAI API Key Required',
      description: 'Please configure your OpenAI API key to enable AI insights.',
      severity: 'low',
      recommendations: ['Add OPENAI_API_KEY to your .env file'],
    }];
  }

  try {
    // Get recent survey responses with sentiment analysis
    const responsesResult = await query(
      `SELECT 
        sr.enps_score,
        sr.submitted_at,
        d.name as department_name,
        sa.score as sentiment_score,
        sa.label as sentiment_label,
        sa.themes
       FROM survey_responses sr
       LEFT JOIN sentiment_analysis sa ON sr.id = sa.response_id
       LEFT JOIN departments d ON sr.department_id = d.id
       WHERE sr.organization_id = $1
         AND sr.submitted_at >= NOW() - INTERVAL '90 days'
       ORDER BY sr.submitted_at DESC
       LIMIT 100`,
      [organizationId]
    );

    // Get feedback text separately
    const feedbackResult = await query(
      `SELECT sra.answer_text
       FROM survey_responses sr
       JOIN survey_response_answers sra ON sr.id = sra.response_id
       WHERE sr.organization_id = $1
         AND sr.submitted_at >= NOW() - INTERVAL '90 days'
         AND sra.answer_text IS NOT NULL
         AND sra.answer_text != ''
       LIMIT 50`,
      [organizationId]
    );

    if (responsesResult.rows.length === 0) {
      return [];
    }

    // Calculate metrics
    const validScores = responsesResult.rows.filter(r => r.enps_score !== null);
    const avgENPS = validScores.length > 0 
      ? validScores.reduce((sum, r) => sum + (r.enps_score || 0), 0) / validScores.length
      : 0;
    
    const sentimentScores = responsesResult.rows
      .filter(r => r.sentiment_score !== null)
      .map(r => parseFloat(r.sentiment_score || '0'));
    const avgSentiment = sentimentScores.length > 0
      ? sentimentScores.reduce((sum, s) => sum + s, 0) / sentimentScores.length
      : 0;

    // Prepare context for AI
    const context = {
      totalResponses: responsesResult.rows.length,
      averageENPS: Math.round(avgENPS),
      averageSentiment: avgSentiment,
      lowScoreCount: responsesResult.rows.filter(r => r.enps_score && r.enps_score <= 6).length,
      departments: [...new Set(responsesResult.rows.map(r => r.department_name).filter(Boolean))],
      themes: responsesResult.rows.flatMap(r => (r.themes || [])).slice(0, 10),
      sampleFeedback: feedbackResult.rows.slice(0, 5).map(r => r.answer_text).join(' '),
    };

    const model = 'gpt-4o-mini';
    const completion = await openai.chat.completions.create({
      model,
      messages: [
        {
          role: 'system',
          content: `You are an HR analytics expert. Analyze employee engagement survey data and generate actionable insights. 
Return ONLY valid JSON array with insights. Each insight should have: type (attrition_risk/engagement_drop/culture_issue/department_trend), 
title, description, severity (low/medium/high), recommendations (array of strings), and optional metrics object.`,
        },
        {
          role: 'user',
          content: `Analyze this survey data and generate insights:
${JSON.stringify(context, null, 2)}

Generate 2-4 insights focusing on areas that need attention. Be specific and actionable.`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
    });

    // Record token usage
    if (completion.usage) {
      const promptTokens = completion.usage.prompt_tokens || 0;
      const completionTokens = completion.usage.completion_tokens || 0;
      const cost = AITokenService.calculateCost(model, promptTokens, completionTokens);
      
      await tokenService.recordTokenUsage(
        organizationId,
        null, // AI insights are organization-level
        'ai_insights',
        model,
        promptTokens,
        completionTokens,
        cost
      ).catch(err => console.error('Error recording token usage:', err));
    }

    const response = JSON.parse(completion.choices[0].message.content || '{}');
    const insights = response.insights || response || [];

    // Ensure it's an array
    return Array.isArray(insights) ? insights : [insights];
  } catch (error) {
    console.error('OpenAI insight generation error:', error);
    return [{
      type: 'culture_issue',
      title: 'Error Generating Insights',
      description: 'Failed to generate AI insights. Please try again later.',
      severity: 'low',
      recommendations: ['Check OpenAI API key configuration', 'Review server logs for details'],
    }];
  }
}

/**
 * Analyze survey responses and generate sentiment analysis
 */
export async function analyzeSurveyResponses(surveyId: string, organizationId: string): Promise<void> {
  try {
    // Get responses with text answers that haven't been analyzed
    const responsesResult = await query(
      `SELECT sr.id, sr.user_id, sra.answer_text
       FROM survey_responses sr
       JOIN survey_response_answers sra ON sr.id = sra.response_id
       LEFT JOIN sentiment_analysis sa ON sr.id = sa.response_id
       WHERE sr.survey_id = $1 
         AND sr.organization_id = $2
         AND sra.answer_text IS NOT NULL
         AND sra.answer_text != ''
         AND sa.id IS NULL
       LIMIT 50`,
      [surveyId, organizationId]
    );

    for (const response of responsesResult.rows) {
      if (!response.answer_text) continue;

      const analysis = await analyzeSentiment(response.answer_text, organizationId, response.user_id || null);

      // Store sentiment analysis (check if exists first to avoid duplicates)
      const existingCheck = await query(
        'SELECT id FROM sentiment_analysis WHERE response_id = $1',
        [response.id]
      );

      if (existingCheck.rows.length === 0) {
        await query(
          `INSERT INTO sentiment_analysis (response_id, score, label, themes, keywords)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            response.id,
            analysis.score,
            analysis.label,
            analysis.themes,
            analysis.keywords,
          ]
        );
      } else {
        // Update existing analysis
        await query(
          `UPDATE sentiment_analysis 
           SET score = $1, label = $2, themes = $3, keywords = $4, analyzed_at = CURRENT_TIMESTAMP
           WHERE response_id = $5`,
          [
            analysis.score,
            analysis.label,
            analysis.themes,
            analysis.keywords,
            response.id,
          ]
        );
      }
    }
  } catch (error) {
    console.error('Error analyzing survey responses:', error);
    throw error;
  }
}

