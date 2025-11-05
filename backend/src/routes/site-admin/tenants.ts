import express from 'express';
import { authenticateSiteAdmin } from '../../lib/middleware';
import { query } from '../../lib/database';

const router = express.Router();

/**
 * GET /api/site-admin/tenants
 * Get all tenants (organizations)
 */
router.get('/', authenticateSiteAdmin, async (req, res) => {
  try {
    const { status, plan, search } = req.query;
    
    let whereConditions = [];
    let params: any[] = [];
    let paramIndex = 1;

    if (status && status !== 'all') {
      whereConditions.push(`status = $${paramIndex}`);
      params.push(status);
      paramIndex++;
    }

    if (plan && plan !== 'all') {
      whereConditions.push(`plan = $${paramIndex}`);
      params.push(plan);
      paramIndex++;
    }

    if (search) {
      whereConditions.push(`(name ILIKE $${paramIndex} OR email ILIKE $${paramIndex} OR subdomain ILIKE $${paramIndex})`);
      params.push(`%${search}%`);
      paramIndex++;
    }

    const whereClause = whereConditions.length > 0 
      ? `WHERE ${whereConditions.join(' AND ')}`
      : '';

    const result = await query(
      `SELECT 
        o.id,
        o.name,
        o.domain,
        o.subdomain,
        o.status,
        o.plan,
        o.max_users,
        o.created_at,
        COUNT(DISTINCT u.id) as user_count,
        COUNT(DISTINCT s.id) as survey_count
      FROM organizations o
      LEFT JOIN users u ON u.organization_id = o.id
      LEFT JOIN surveys s ON s.organization_id = o.id
      ${whereClause}
      GROUP BY o.id
      ORDER BY o.created_at DESC`,
      params
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching tenants:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/site-admin/tenants/:id
 * Get single tenant by ID
 */
router.get('/:id', authenticateSiteAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      `SELECT 
        o.*,
        COUNT(DISTINCT u.id) as user_count,
        COUNT(DISTINCT s.id) as survey_count,
        COUNT(DISTINCT sr.id) as response_count
      FROM organizations o
      LEFT JOIN users u ON u.organization_id = o.id
      LEFT JOIN surveys s ON s.organization_id = o.id
      LEFT JOIN survey_responses sr ON sr.organization_id = o.id
      WHERE o.id = $1
      GROUP BY o.id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error fetching tenant:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/site-admin/tenants
 * Create new tenant
 */
router.post('/', authenticateSiteAdmin, async (req, res) => {
  try {
    const { name, domain, subdomain, plan, max_users, status } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    // Check if subdomain or domain already exists
    if (subdomain) {
      const existing = await query(
        'SELECT id FROM organizations WHERE subdomain = $1',
        [subdomain]
      );
      if (existing.rows.length > 0) {
        return res.status(400).json({ error: 'Subdomain already exists' });
      }
    }

    if (domain) {
      const existing = await query(
        'SELECT id FROM organizations WHERE domain = $1',
        [domain]
      );
      if (existing.rows.length > 0) {
        return res.status(400).json({ error: 'Domain already exists' });
      }
    }

    const result = await query(
      `INSERT INTO organizations (name, domain, subdomain, plan, max_users, status)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [name, domain || null, subdomain || null, plan || 'basic', max_users || 10, status || 'active']
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Error creating tenant:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PUT /api/site-admin/tenants/:id
 * Update tenant
 */
router.put('/:id', authenticateSiteAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, domain, subdomain, plan, max_users, status, settings } = req.body;

    const updates: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (name) {
      updates.push(`name = $${paramIndex++}`);
      params.push(name);
    }
    if (domain !== undefined) {
      updates.push(`domain = $${paramIndex++}`);
      params.push(domain || null);
    }
    if (subdomain !== undefined) {
      updates.push(`subdomain = $${paramIndex++}`);
      params.push(subdomain || null);
    }
    if (plan) {
      updates.push(`plan = $${paramIndex++}`);
      params.push(plan);
    }
    if (max_users) {
      updates.push(`max_users = $${paramIndex++}`);
      params.push(max_users);
    }
    if (status) {
      updates.push(`status = $${paramIndex++}`);
      params.push(status);
    }
    if (settings) {
      updates.push(`settings = $${paramIndex++}`);
      params.push(JSON.stringify(settings));
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    params.push(id);
    updates.push(`updated_at = CURRENT_TIMESTAMP`);

    const result = await query(
      `UPDATE organizations 
       SET ${updates.join(', ')}
       WHERE id = $${paramIndex}
       RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error updating tenant:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/site-admin/tenants/:id
 * Delete tenant (soft delete by setting status to cancelled)
 */
router.delete('/:id', authenticateSiteAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      `UPDATE organizations 
       SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING *`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    res.json({ message: 'Tenant cancelled successfully' });
  } catch (error) {
    console.error('Error cancelling tenant:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/site-admin/tenants/check-subdomain/:subdomain
 * Check if subdomain is available
 */
router.get('/check-subdomain/:subdomain', authenticateSiteAdmin, async (req, res) => {
  try {
    const { subdomain } = req.params;

    const result = await query(
      'SELECT id FROM organizations WHERE subdomain = $1',
      [subdomain]
    );

    res.json({ available: result.rows.length === 0 });
  } catch (error) {
    console.error('Error checking subdomain:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/site-admin/tenants-for-tickets
 * Get simplified tenant list for ticket assignment
 */
router.get('/tenants-for-tickets', authenticateSiteAdmin, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, name, status
       FROM organizations
       ORDER BY name ASC`
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching tenants for tickets:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

