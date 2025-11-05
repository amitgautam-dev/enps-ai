import express from 'express';
import { authenticateToken, extractOrganization, requireAdminOrHR } from '../lib/middleware';
import { query } from '../lib/database';

const router = express.Router();

/**
 * GET /api/organization/users
 * Get all users in the organization
 */
router.get('/users', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const result = await query(
      `SELECT u.id, u.email, u.name, u.role, u.status,
              u.department_id, u.team_id, u.location_id,
              u.is_department_manager, u.is_team_manager,
              d.name as department_name,
              t.name as team_name,
              l.name as location_name,
              u.created_at
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN teams t ON u.team_id = t.id
       LEFT JOIN locations l ON u.location_id = l.id
       WHERE u.organization_id = $1
       ORDER BY u.name ASC`,
      [req.organizationId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/organization/departments
 * Get all departments in the organization
 */
router.get('/departments', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const result = await query(
      `SELECT d.id, d.name, d.description, d.manager_id,
              u.name as manager_name,
              COUNT(u2.id)::int as total_users,
              d.created_at
       FROM departments d
       LEFT JOIN users u ON d.manager_id = u.id
       LEFT JOIN users u2 ON u2.department_id = d.id
       WHERE d.organization_id = $1
       GROUP BY d.id, u.name
       ORDER BY d.name ASC`,
      [req.organizationId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Get departments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/organization/teams
 * Get all teams in the organization
 */
router.get('/teams', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const result = await query(
      `SELECT t.id, t.name, t.description, t.department_id, t.manager_id,
              d.name as department_name,
              u.name as manager_name,
              COUNT(u2.id)::int as total_users,
              t.created_at
       FROM teams t
       LEFT JOIN departments d ON t.department_id = d.id
       LEFT JOIN users u ON t.manager_id = u.id
       LEFT JOIN users u2 ON u2.team_id = t.id
       WHERE t.organization_id = $1
       GROUP BY t.id, d.name, u.name
       ORDER BY t.name ASC`,
      [req.organizationId]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Get teams error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/organizations/current
 * Get current organization details
 */
router.get('/current', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const result = await query(
      'SELECT id, name, logo, primary_color, created_at FROM organizations WHERE id = $1',
      [req.organizationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Organization not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get organization error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

