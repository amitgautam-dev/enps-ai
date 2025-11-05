import express from 'express';
import { authenticateSiteAdmin } from '../../lib/middleware';
import { query } from '../../lib/database';

const router = express.Router();

/**
 * GET /api/site-admin/tickets
 * Get all support tickets with filters
 */
router.get('/', authenticateSiteAdmin, async (req, res) => {
  try {
    const { tenantId, status, priority, type, search } = req.query;

    let whereConditions = ['1=1'];
    const params: any[] = [];
    let paramIndex = 1;

    if (tenantId && tenantId !== 'all') {
      whereConditions.push(`st.organization_id = $${paramIndex}`);
      params.push(tenantId);
      paramIndex++;
    }

    if (status && status !== 'all') {
      whereConditions.push(`st.status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }

    if (priority && priority !== 'all') {
      whereConditions.push(`st.priority = $${paramIndex}`);
      params.push(priority);
      paramIndex++;
    }

    if (type && type !== 'all') {
      whereConditions.push(`st.type = $${paramIndex}`);
      params.push(type);
      paramIndex++;
    }

    if (search) {
      whereConditions.push(`(st.title ILIKE $${paramIndex} OR st.description ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    const result = await query(
      `SELECT 
        st.*,
        o.name as tenant_name,
        u.name as user_name,
        u.email as user_email,
        sa.name as assigned_to_name,
        COUNT(DISTINCT stm.id) as message_count
      FROM support_tickets st
      LEFT JOIN organizations o ON o.id = st.organization_id
      LEFT JOIN users u ON u.id = st.user_id
      LEFT JOIN site_admin_users sa ON sa.id = st.assigned_to
      LEFT JOIN support_ticket_messages stm ON stm.ticket_id = st.id
      WHERE ${whereConditions.join(' AND ')}
      GROUP BY st.id, o.name, u.name, u.email, sa.name
      ORDER BY st.created_at DESC`,
      params
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching tickets:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/site-admin/tickets/:id
 * Get single ticket with messages
 */
router.get('/:id', authenticateSiteAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Get ticket details
    const ticketResult = await query(
      `SELECT 
        st.*,
        o.name as tenant_name,
        u.name as user_name,
        u.email as user_email,
        sa.name as assigned_to_name
      FROM support_tickets st
      LEFT JOIN organizations o ON o.id = st.organization_id
      LEFT JOIN users u ON u.id = st.user_id
      LEFT JOIN site_admin_users sa ON sa.id = st.assigned_to
      WHERE st.id = $1`,
      [id]
    );

    if (ticketResult.rows.length === 0) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    // Get messages
    const messagesResult = await query(
      `SELECT 
        stm.*,
        u.name as user_name,
        u.email as user_email,
        sa.name as admin_name
      FROM support_ticket_messages stm
      LEFT JOIN users u ON u.id = stm.user_id
      LEFT JOIN site_admin_users sa ON sa.id = stm.site_admin_id
      WHERE stm.ticket_id = $1
      ORDER BY stm.created_at ASC`,
      [id]
    );

    // Get attachments
    const attachmentsResult = await query(
      `SELECT * FROM support_ticket_attachments
       WHERE ticket_id = $1
       ORDER BY created_at ASC`,
      [id]
    );

    res.json({
      ...ticketResult.rows[0],
      messages: messagesResult.rows,
      attachments: attachmentsResult.rows,
    });
  } catch (error) {
    console.error('Error fetching ticket:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/site-admin/tickets/:id/messages
 * Add message to ticket
 */
router.post('/:id/messages', authenticateSiteAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { message, is_internal } = req.body;
    const siteAdminId = req.siteAdmin?.id;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const result = await query(
      `INSERT INTO support_ticket_messages (ticket_id, site_admin_id, message, is_internal)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [id, siteAdminId, message, is_internal || false]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error adding message:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/site-admin/tickets/:id
 * Update ticket
 */
router.put('/:id', authenticateSiteAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, priority, assigned_to, type } = req.body;

    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (status) {
      updates.push(`status = $${paramIndex++}`);
      params.push(status);
      
      if (status === 'resolved') {
        updates.push(`resolved_at = CURRENT_TIMESTAMP`);
      } else if (status === 'closed') {
        updates.push(`closed_at = CURRENT_TIMESTAMP`);
      }
    }

    if (priority) {
      updates.push(`priority = $${paramIndex++}`);
      params.push(priority);
    }

    if (assigned_to !== undefined) {
      updates.push(`assigned_to = $${paramIndex++}`);
      params.push(assigned_to || null);
    }

    if (type) {
      updates.push(`type = $${paramIndex++}`);
      params.push(type);
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(id);
    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    const result = await query(
      `UPDATE support_tickets 
       SET ${updates.join(', ')}
       WHERE id = $${paramIndex}
       RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating ticket:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/site-admin/tickets/stats
 * Get ticket statistics
 */
router.get('/stats', authenticateSiteAdmin, async (req, res) => {
  try {
    const result = await query(
      `SELECT 
        COUNT(*) FILTER (WHERE status = 'open') as open,
        COUNT(*) FILTER (WHERE status = 'in-progress') as "in-progress",
        COUNT(*) FILTER (WHERE status = 'resolved') as resolved,
        COUNT(*) FILTER (WHERE status = 'closed') as closed,
        COUNT(*) as total
      FROM support_tickets`
    );

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching ticket stats:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

