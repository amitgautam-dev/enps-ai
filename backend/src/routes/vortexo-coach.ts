import express from 'express';
import { authenticateToken, extractOrganization } from '../lib/middleware';
import { VortexoCoachService } from '../lib/vortexo-coach-service';
import { query } from '../lib/database';

const router = express.Router();

// Check if user has Vortexo Coach access
router.get('/ai-access-check/vortexo-coach', authenticateToken, extractOrganization, async (req: any, res) => {
  try {
    const userId = req.user.id;
    const organizationId = req.organizationId;

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    const hasAccess = await VortexoCoachService.checkAIAccess(userId, 'vortexo-coach', organizationId);
    res.json({ hasAccess });
  } catch (error: any) {
    console.error('Error checking AI access:', error);
    res.status(500).json({ error: 'Failed to check AI access' });
  }
});

// Get all conversations for a user
router.get('/chat-conversations', authenticateToken, extractOrganization, async (req: any, res) => {
  try {
    const userId = req.user.id;
    const organizationId = req.organizationId;

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    // Check if user has Vortexo Coach access
    const hasAccess = await VortexoCoachService.checkAIAccess(userId, 'vortexo-coach', organizationId);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied. Vortexo Coach access required.' });
    }

    const conversations = await VortexoCoachService.getConversations(userId, organizationId);
    res.json(conversations);
  } catch (error: any) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// Create a new conversation
router.post('/chat-conversations', authenticateToken, extractOrganization, async (req: any, res) => {
  try {
    const { title } = req.body;
    const userId = req.user.id;
    const organizationId = req.organizationId;

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    // Check if user has Vortexo Coach access
    const hasAccess = await VortexoCoachService.checkAIAccess(userId, 'vortexo-coach', organizationId);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied. Vortexo Coach access required.' });
    }

    const conversation = await VortexoCoachService.createConversation(userId, organizationId, title || 'New Chat');
    res.json(conversation);
  } catch (error: any) {
    console.error('Error creating conversation:', error);
    res.status(500).json({ error: 'Failed to create conversation' });
  }
});

// Get messages for a conversation
router.get('/chat-messages/:conversationId', authenticateToken, extractOrganization, async (req: any, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;
    const organizationId = req.organizationId;

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    // Check if user has Vortexo Coach access
    const hasAccess = await VortexoCoachService.checkAIAccess(userId, 'vortexo-coach', organizationId);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied. Vortexo Coach access required.' });
    }

    const messages = await VortexoCoachService.getMessages(conversationId, organizationId);
    res.json(messages);
  } catch (error: any) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Send a message and get AI response
router.post('/chat-messages', authenticateToken, extractOrganization, async (req: any, res) => {
  try {
    const { conversation_id, message } = req.body;
    const userId = req.user.id;
    const organizationId = req.organizationId;

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    if (!conversation_id || !message) {
      return res.status(400).json({ error: 'Conversation ID and message are required' });
    }

    // Check if user has Vortexo Coach access
    const hasAccess = await VortexoCoachService.checkAIAccess(userId, 'vortexo-coach', organizationId);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied. Vortexo Coach access required.' });
    }

    const aiResponse = await VortexoCoachService.processMessage(userId, organizationId, conversation_id, message);
    res.json(aiResponse);
  } catch (error: any) {
    console.error('Error processing message:', error);
    const errorMessage = error?.message || 'Failed to process message';
    res.status(500).json({ 
      error: errorMessage,
      details: process.env.NODE_ENV === 'development' ? error?.stack : undefined
    });
  }
});

// Archive a conversation
router.put('/chat-conversations/:conversationId/archive', authenticateToken, extractOrganization, async (req: any, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;
    const organizationId = req.organizationId;

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    // Check if user has Vortexo Coach access
    const hasAccess = await VortexoCoachService.checkAIAccess(userId, 'vortexo-coach', organizationId);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied. Vortexo Coach access required.' });
    }

    await VortexoCoachService.archiveConversation(conversationId, organizationId);
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error archiving conversation:', error);
    res.status(500).json({ error: 'Failed to archive conversation' });
  }
});

// Delete a conversation
router.delete('/chat-conversations/:conversationId', authenticateToken, extractOrganization, async (req: any, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;
    const organizationId = req.organizationId;

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    // Check if user has Vortexo Coach access
    const hasAccess = await VortexoCoachService.checkAIAccess(userId, 'vortexo-coach', organizationId);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Access denied. Vortexo Coach access required.' });
    }

    await VortexoCoachService.deleteConversation(conversationId, organizationId);
    res.json({ success: true });
  } catch (error: any) {
    console.error('Error deleting conversation:', error);
    res.status(500).json({ error: 'Failed to delete conversation' });
  }
});

// Get AI Access Permissions for an organization
router.get('/ai-access-permissions', authenticateToken, extractOrganization, async (req: any, res) => {
  try {
    const organizationId = req.organizationId;
    if (!organizationId) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    const result = await query(
      `SELECT aap.id, aap.service_id, aap.user_id, u.name as user_name, u.email as user_email, aap.granted_by, aap.granted_at
       FROM ai_access_permissions aap
       JOIN users u ON aap.user_id = u.id
       WHERE aap.organization_id = $1
       ORDER BY aap.service_id, u.name`,
      [organizationId]
    );
    res.json(result.rows);
  } catch (error: any) {
    console.error('Error fetching AI access permissions:', error);
    res.status(500).json({ error: 'Failed to fetch AI access permissions' });
  }
});

// Update AI Access Permissions for an organization
router.put('/ai-access-permissions', authenticateToken, extractOrganization, async (req: any, res) => {
  try {
    const { permissions } = req.body;
    const organizationId = req.organizationId;
    const currentUserId = req.user.id;

    if (!organizationId) {
      return res.status(400).json({ error: 'Organization not found' });
    }

    if (!Array.isArray(permissions)) {
      return res.status(400).json({ error: 'Permissions must be an array' });
    }

    // Validate permissions structure
    for (const p of permissions) {
      if (!p.userId || !p.service) {
        return res.status(400).json({ error: 'Each permission must have userId and service' });
      }
    }

    await query('BEGIN');

    try {
      // Delete all existing permissions for the organization
      await query(
        'DELETE FROM ai_access_permissions WHERE organization_id = $1',
        [organizationId]
      );

      // Insert new permissions
      for (const p of permissions) {
        await query(
          `INSERT INTO ai_access_permissions (user_id, organization_id, service_id, granted_by, granted_at)
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
           ON CONFLICT (user_id, organization_id, service_id) DO UPDATE
           SET granted_by = $4, granted_at = CURRENT_TIMESTAMP`,
          [p.userId, organizationId, p.service, p.grantedBy || currentUserId]
        );
      }

      await query('COMMIT');
      res.json({ success: true, message: 'AI access permissions updated successfully' });
    } catch (error: any) {
      await query('ROLLBACK');
      throw error;
    }
  } catch (error: any) {
    console.error('Error updating AI access permissions:', error);
    res.status(500).json({ error: error.message || 'Failed to update AI access permissions' });
  }
});

export default router;

