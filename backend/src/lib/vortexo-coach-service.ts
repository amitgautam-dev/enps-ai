import { query } from './database';
import OpenAI from 'openai';
import { AITokenService } from './ai-token-service';

const openai = process.env.OPENAI_API_KEY ? new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
}) : null;

export interface ChatMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string;
  tokens_used?: number;
  response_time_ms?: number;
  metadata?: any;
}

export interface ChatConversation {
  id: string;
  user_id: string;
  organization_id: string;
  title: string;
  created_at: string;
  updated_at: string;
  is_archived: boolean;
  message_count?: number;
}

export class VortexoCoachService {
  /**
   * Get all conversations for a user
   */
  static async getConversations(userId: string, organizationId: string): Promise<ChatConversation[]> {
    const sql = `
      SELECT 
        c.*,
        COUNT(cm.id) as message_count
      FROM chat_conversations c
      LEFT JOIN chat_messages cm ON c.id = cm.conversation_id
      WHERE c.user_id = $1 AND c.organization_id = $2 AND c.is_archived = false
      GROUP BY c.id
      ORDER BY c.updated_at DESC
    `;
    
    const result = await query(sql, [userId, organizationId]);
    return result.rows;
  }

  /**
   * Get messages for a conversation
   */
  static async getMessages(conversationId: string, organizationId: string): Promise<ChatMessage[]> {
    const sql = `
      SELECT * FROM chat_messages 
      WHERE conversation_id = $1 AND organization_id = $2
      ORDER BY created_at ASC
    `;
    
    const result = await query(sql, [conversationId, organizationId]);
    return result.rows;
  }

  /**
   * Create a new conversation
   */
  static async createConversation(
    userId: string, 
    organizationId: string, 
    title: string = 'New Chat'
  ): Promise<ChatConversation> {
    const sql = `
      INSERT INTO chat_conversations (user_id, organization_id, title)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    
    const result = await query(sql, [userId, organizationId, title]);
    return result.rows[0];
  }

  /**
   * Add a message to a conversation
   */
  static async addMessage(
    conversationId: string,
    organizationId: string,
    role: 'user' | 'assistant' | 'system',
    content: string,
    metadata?: any
  ): Promise<ChatMessage> {
    // Validate conversation exists
    const conversationCheck = await query(
      'SELECT id FROM chat_conversations WHERE id = $1 AND organization_id = $2',
      [conversationId, organizationId]
    );
    
    if (conversationCheck.rows.length === 0) {
      throw new Error(`Conversation ${conversationId} not found or does not belong to organization ${organizationId}`);
    }

    const sql = `
      INSERT INTO chat_messages (conversation_id, organization_id, role, content, metadata)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    
    const result = await query(sql, [
      conversationId, 
      organizationId, 
      role, 
      content, 
      metadata ? JSON.stringify(metadata) : '{}'
    ]);
    return result.rows[0];
  }

  /**
   * Update conversation timestamp
   */
  static async updateConversationTimestamp(conversationId: string, organizationId: string): Promise<void> {
    const sql = `
      UPDATE chat_conversations 
      SET updated_at = CURRENT_TIMESTAMP 
      WHERE id = $1 AND organization_id = $2
    `;
    
    await query(sql, [conversationId, organizationId]);
  }

  /**
   * Generate AI response using OpenAI
   */
  static async generateAIResponse(
    userId: string,
    organizationId: string,
    conversationId: string,
    userMessage: string
  ): Promise<{ content: string; tokens_used: number; response_time_ms: number }> {
    if (!openai) {
      throw new Error('OpenAI API key not configured. Please set OPENAI_API_KEY environment variable.');
    }

    const startTime = Date.now();

    try {
      // Get conversation history for context
      const messages = await this.getMessages(conversationId, organizationId);
      
      // Build conversation history for OpenAI
      const conversationHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }));

      // Add system prompt for Vortexo Coach with eNPS context
      const systemPrompt = `You are Vortexo Coach, an AI-powered advisor specializing in Employee Net Promoter Score (eNPS), employee engagement, survey design, and organizational improvement. Your role is to help users:

1. **Survey Design**: Guide users in creating effective eNPS surveys with appropriate questions and sections
2. **eNPS Interpretation**: Help interpret eNPS scores and understand what they mean for employee engagement
3. **Engagement Improvement**: Provide actionable strategies to improve employee engagement and eNPS scores
4. **Response Analysis**: Help analyze survey responses and identify trends, themes, and areas for improvement
5. **Action Planning**: Assist in creating action plans based on survey results
6. **Best Practices**: Share best practices for conducting effective employee engagement surveys

Always provide actionable, specific advice tailored to the user's context. Use frameworks like eNPS methodology, engagement survey best practices, and employee experience design principles. Be professional yet approachable, and always focus on practical implementation.

Current context: The user is working within an eNPS and employee engagement management platform.`;

      // Prepare messages for OpenAI
      const openaiMessages = [
        { role: 'system', content: systemPrompt },
        ...conversationHistory,
        { role: 'user', content: userMessage }
      ];

      // Call OpenAI API
      const completion = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: openaiMessages as any,
        temperature: 0.7,
        max_tokens: 1500
      });

      const response = completion.choices[0].message.content || '';
      const responseTime = Date.now() - startTime;
      const tokensUsed = completion.usage?.total_tokens || 0;

      // Track token usage
      const tokenService = new AITokenService();
      const promptTokens = completion.usage?.prompt_tokens || 0;
      const completionTokens = completion.usage?.completion_tokens || 0;
      const cost = AITokenService.calculateCost(completion.model, promptTokens, completionTokens);
      
      try {
        await tokenService.recordTokenUsage(
          organizationId,
          userId,
          'vortexo_coach',
          completion.model,
          promptTokens,
          completionTokens,
          cost,
          conversationId,
          { 
            prompt_length: userMessage.length, 
            response_length: response.length,
            conversation_length: conversationHistory.length,
            service: 'vortexo_coach'
          }
        );
      } catch (tokenError: any) {
        // Log but don't fail the request if token tracking fails
        console.error('Error recording token usage:', tokenError);
        // Check if it's a constraint violation
        if (tokenError.message?.includes('activity_type') || tokenError.message?.includes('CHECK')) {
          console.error('⚠️  Database constraint error: vortexo_coach may not be in ai_token_usage CHECK constraint. Run migration: npm run db:migrate-vortexo-coach');
        }
      }

      return {
        content: response,
        tokens_used: tokensUsed,
        response_time_ms: responseTime
      };

    } catch (error: any) {
      console.error('Error generating AI response:', error);
      
      // Check for specific OpenAI errors
      if (error.code === 'invalid_api_key' || error.message?.includes('API key')) {
        throw new Error('Invalid OpenAI API key. Please check your OPENAI_API_KEY environment variable.');
      }
      
      if (!error.code && !error.message) {
        console.error('Unknown OpenAI error:', JSON.stringify(error, null, 2));
      }
      
      // Fallback to GPT-3.5-turbo if GPT-4 fails
      if (error.code === 'context_length_exceeded' || error.message?.includes('context_length')) {
        console.log('Context too long for GPT-4, trying with GPT-3.5-turbo');
        
        const systemPrompt = `You are Vortexo Coach, an AI-powered advisor specializing in Employee Net Promoter Score (eNPS), employee engagement, survey design, and organizational improvement. Your role is to help users:

1. **Survey Design**: Guide users in creating effective eNPS surveys with appropriate questions and sections
2. **eNPS Interpretation**: Help interpret eNPS scores and understand what they mean for employee engagement
3. **Engagement Improvement**: Provide actionable strategies to improve employee engagement and eNPS scores
4. **Response Analysis**: Help analyze survey responses and identify trends, themes, and areas for improvement
5. **Action Planning**: Assist in creating action plans based on survey results
6. **Best Practices**: Share best practices for conducting effective employee engagement surveys

Always provide actionable, specific advice tailored to the user's context. Use frameworks like eNPS methodology, engagement survey best practices, and employee experience design principles. Be professional yet approachable, and always focus on practical implementation.

Current context: The user is working within an eNPS and employee engagement management platform.`;

        const completion = await openai.chat.completions.create({
          model: 'gpt-3.5-turbo',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMessage }
          ],
          temperature: 0.7,
          max_tokens: 1000
        });

        const response = completion.choices[0].message.content || '';
        const responseTime = Date.now() - startTime;
        const tokensUsed = completion.usage?.total_tokens || 0;

        // Track token usage for fallback
        const tokenService = new AITokenService();
        const promptTokens = completion.usage?.prompt_tokens || 0;
        const completionTokens = completion.usage?.completion_tokens || 0;
        const cost = AITokenService.calculateCost(completion.model, promptTokens, completionTokens);
        
        try {
          await tokenService.recordTokenUsage(
            organizationId,
            userId,
            'vortexo_coach',
            completion.model,
            promptTokens,
            completionTokens,
            cost,
            conversationId,
            { 
              prompt_length: userMessage.length, 
              response_length: response.length,
              fallback_used: true,
              service: 'vortexo_coach'
            }
          );
        } catch (tokenError: any) {
          // Log but don't fail the request if token tracking fails
          console.error('Error recording token usage (fallback):', tokenError);
          if (tokenError.message?.includes('activity_type') || tokenError.message?.includes('CHECK')) {
            console.error('⚠️  Database constraint error: vortexo_coach may not be in ai_token_usage CHECK constraint. Run migration: npm run db:migrate-vortexo-coach');
          }
        }

        return {
          content: response,
          tokens_used: tokensUsed,
          response_time_ms: responseTime
        };
      }
      
      throw error;
    }
  }

  /**
   * Process a user message and generate AI response
   */
  static async processMessage(
    userId: string,
    organizationId: string,
    conversationId: string,
    userMessage: string
  ): Promise<ChatMessage> {
    // Add user message to conversation
    const userMsg = await this.addMessage(conversationId, organizationId, 'user', userMessage);
    
    // Generate AI response
    const aiResponse = await this.generateAIResponse(userId, organizationId, conversationId, userMessage);
    
    // Add AI response to conversation
    const assistantMsg = await this.addMessage(
      conversationId, 
      organizationId, 
      'assistant', 
      aiResponse.content,
      {
        tokens_used: aiResponse.tokens_used,
        response_time_ms: aiResponse.response_time_ms
      }
    );

    // Update conversation timestamp
    await this.updateConversationTimestamp(conversationId, organizationId);

    return assistantMsg;
  }

  /**
   * Archive a conversation
   */
  static async archiveConversation(conversationId: string, organizationId: string): Promise<void> {
    const sql = `
      UPDATE chat_conversations 
      SET is_archived = true, updated_at = CURRENT_TIMESTAMP 
      WHERE id = $1 AND organization_id = $2
    `;
    
    await query(sql, [conversationId, organizationId]);
  }

  /**
   * Delete a conversation
   */
  static async deleteConversation(conversationId: string, organizationId: string): Promise<void> {
    const sql = `
      DELETE FROM chat_conversations 
      WHERE id = $1 AND organization_id = $2
    `;
    
    await query(sql, [conversationId, organizationId]);
  }

  /**
   * Check if user has AI access
   */
  static async checkAIAccess(userId: string, serviceId: string, organizationId: string): Promise<boolean> {
    const sql = `
      SELECT COUNT(*) as count
      FROM ai_access_permissions
      WHERE user_id = $1 AND organization_id = $2 AND service_id = $3
    `;
    
    const result = await query(sql, [userId, organizationId, serviceId]);
    return parseInt(result.rows[0].count) > 0;
  }
}

