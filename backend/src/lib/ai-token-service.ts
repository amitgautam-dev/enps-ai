import { query } from './database';

export interface TokenUsageStats {
  total_requests: number;
  total_tokens: number;
  total_cost_usd: number;
  by_activity: Record<string, {
    requests: number;
    tokens: number;
    cost: number;
  }>;
}

export class AITokenService {
  /**
   * Record AI token usage for a specific activity
   */
  async recordTokenUsage(
    organizationId: string,
    userId: string | null,
    activityType: 'sentiment_analysis' | 'ai_insights' | 'predictive_analytics' | 'vortexo_coach',
    model: string,
    promptTokens: number,
    completionTokens: number,
    costUsd: number,
    requestId?: string,
    metadata?: Record<string, any>
  ): Promise<string> {
    const totalTokens = promptTokens + completionTokens;
    
    const result = await query(
      `INSERT INTO ai_token_usage (
        organization_id, user_id, activity_type, model, 
        prompt_tokens, completion_tokens, total_tokens, 
        cost_usd, request_id, metadata
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING id`,
      [
        organizationId,
        userId,
        activityType,
        model,
        promptTokens,
        completionTokens,
        totalTokens,
        costUsd,
        requestId || null,
        metadata ? JSON.stringify(metadata) : null
      ]
    );

    return result.rows[0].id;
  }

  /**
   * Get token usage statistics for an organization
   */
  async getTokenUsageStats(
    organizationId: string,
    startDate?: string,
    endDate?: string
  ): Promise<TokenUsageStats> {
    let whereClause = 'WHERE organization_id = $1';
    const params: any[] = [organizationId];
    let paramIndex = 2;

    if (startDate) {
      whereClause += ` AND created_at >= $${paramIndex}`;
      params.push(startDate);
      paramIndex++;
    }

    if (endDate) {
      whereClause += ` AND created_at <= $${paramIndex}`;
      params.push(endDate);
      paramIndex++;
    }

    const result = await query(
      `SELECT 
        COUNT(*) as total_requests,
        SUM(total_tokens) as total_tokens,
        SUM(cost_usd) as total_cost_usd,
        activity_type
      FROM ai_token_usage 
      ${whereClause}
      GROUP BY activity_type`,
      params
    );

    const stats: TokenUsageStats = {
      total_requests: 0,
      total_tokens: 0,
      total_cost_usd: 0,
      by_activity: {}
    };

    result.rows.forEach(row => {
      const requests = parseInt(row.total_requests) || 0;
      const tokens = parseInt(row.total_tokens) || 0;
      const cost = parseFloat(row.total_cost_usd) || 0;

      stats.total_requests += requests;
      stats.total_tokens += tokens;
      stats.total_cost_usd += cost;

      if (!stats.by_activity[row.activity_type]) {
        stats.by_activity[row.activity_type] = { requests: 0, tokens: 0, cost: 0 };
      }
      stats.by_activity[row.activity_type].requests += requests;
      stats.by_activity[row.activity_type].tokens += tokens;
      stats.by_activity[row.activity_type].cost += cost;
    });

    return stats;
  }

  /**
   * Get cost per token for different models
   */
  static getModelCostPerToken(model: string): { prompt: number; completion: number } {
    const costs: Record<string, { prompt: number; completion: number }> = {
      'gpt-4': { prompt: 0.00003, completion: 0.00006 },
      'gpt-4-turbo': { prompt: 0.00001, completion: 0.00003 },
      'gpt-4o-mini': { prompt: 0.00000015, completion: 0.0000006 },
      'gpt-3.5-turbo': { prompt: 0.0000015, completion: 0.000002 },
      'gpt-3.5-turbo-16k': { prompt: 0.000003, completion: 0.000004 }
    };

    return costs[model] || { prompt: 0.00000015, completion: 0.0000006 }; // Default to gpt-4o-mini
  }

  /**
   * Calculate cost for token usage
   */
  static calculateCost(
    model: string,
    promptTokens: number,
    completionTokens: number
  ): number {
    const costs = AITokenService.getModelCostPerToken(model);
    return (promptTokens * costs.prompt) + (completionTokens * costs.completion);
  }
}

