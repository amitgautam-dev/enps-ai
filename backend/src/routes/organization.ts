import express from 'express';
import { authenticateToken, extractOrganization, requireAdminOrHR } from '../lib/middleware';
import { query } from '../lib/database';
import { hashPassword } from '../lib/auth-service';
import crypto from 'crypto';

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

    // Transform the result to match the frontend type (camelCase)
    const users = result.rows.map(row => ({
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      status: row.status,
      departmentId: row.department_id,
      teamId: row.team_id,
      locationId: row.location_id,
      isDepartmentManager: row.is_department_manager,
      isTeamManager: row.is_team_manager,
      departmentName: row.department_name,
      teamName: row.team_name,
      locationName: row.location_name,
      createdAt: row.created_at,
    }));

    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/organization/users
 * Create a new user
 */
router.post('/users', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { name, email, password, role, departmentId, teamId, locationId, isDepartmentManager, isTeamManager } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Name is required' });
    }

    if (!email || !email.trim()) {
      return res.status(400).json({ error: 'Email is required' });
    }

    if (!password || !password.trim()) {
      return res.status(400).json({ error: 'Password is required' });
    }

    if (!role || !['admin', 'ceo', 'hr', 'manager', 'employee'].includes(role)) {
      return res.status(400).json({ error: 'Valid role is required' });
    }

    // Validate department belongs to organization if provided
    if (departmentId) {
      const deptCheck = await query(
        'SELECT id FROM departments WHERE id = $1 AND organization_id = $2',
        [departmentId, req.organizationId]
      );
      if (deptCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid department selected' });
      }
    }

    // Validate team belongs to organization if provided
    if (teamId) {
      const teamCheck = await query(
        'SELECT id FROM teams WHERE id = $1 AND organization_id = $2',
        [teamId, req.organizationId]
      );
      if (teamCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid team selected' });
      }
    }

    // Validate location belongs to organization if provided
    if (locationId) {
      const locationCheck = await query(
        'SELECT id FROM locations WHERE id = $1 AND organization_id = $2',
        [locationId, req.organizationId]
      );
      if (locationCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid location selected' });
      }
    }

    // Hash password
    const passwordHash = await hashPassword(password.trim());

    const result = await query(
      `INSERT INTO users (id, organization_id, email, name, password_hash, role, 
                        department_id, team_id, location_id, 
                        is_department_manager, is_team_manager, status)
       VALUES (uuid_generate_v4(), $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'active')
       RETURNING id, email, name, role, department_id, team_id, location_id, 
                 is_department_manager, is_team_manager, created_at`,
      [
        req.organizationId,
        email.toLowerCase().trim(),
        name.trim(),
        passwordHash,
        role,
        departmentId || null,
        teamId || null,
        locationId || null,
        isDepartmentManager || false,
        isTeamManager || false,
      ]
    );

    // Get the created user with department, team, and location names
    const userResult = await query(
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
       WHERE u.id = $1`,
      [result.rows[0].id]
    );

    const user = userResult.rows[0];
    res.status(201).json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      departmentId: user.department_id,
      teamId: user.team_id,
      locationId: user.location_id,
      isDepartmentManager: user.is_department_manager,
      isTeamManager: user.is_team_manager,
      departmentName: user.department_name,
      teamName: user.team_name,
      locationName: user.location_name,
      createdAt: user.created_at,
    });
  } catch (error: any) {
    if (error.code === '23505') { // Unique violation
      return res.status(409).json({ error: 'A user with this email already exists' });
    }
    console.error('Create user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PATCH /api/organization/users/:id
 * Update a user
 */
router.patch('/users/:id', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, password, role, departmentId, teamId, locationId, isDepartmentManager, isTeamManager, status } = req.body;

    // Verify user belongs to organization
    const userCheck = await query(
      'SELECT id FROM users WHERE id = $1 AND organization_id = $2',
      [id, req.organizationId]
    );

    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Validate department belongs to organization if provided
    if (departmentId !== undefined && departmentId !== null) {
      const deptCheck = await query(
        'SELECT id FROM departments WHERE id = $1 AND organization_id = $2',
        [departmentId, req.organizationId]
      );
      if (deptCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid department selected' });
      }
    }

    // Validate team belongs to organization if provided
    if (teamId !== undefined && teamId !== null) {
      const teamCheck = await query(
        'SELECT id FROM teams WHERE id = $1 AND organization_id = $2',
        [teamId, req.organizationId]
      );
      if (teamCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid team selected' });
      }
    }

    // Validate location belongs to organization if provided
    if (locationId !== undefined && locationId !== null) {
      const locationCheck = await query(
        'SELECT id FROM locations WHERE id = $1 AND organization_id = $2',
        [locationId, req.organizationId]
      );
      if (locationCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid location selected' });
      }
    }

    // Build update query dynamically
    const updates = [];
    const values = [];
    let paramIndex = 1;

    if (name !== undefined) {
      if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Name cannot be empty' });
      }
      updates.push(`name = $${paramIndex}`);
      values.push(name.trim());
      paramIndex++;
    }

    if (email !== undefined) {
      if (!email || !email.trim()) {
        return res.status(400).json({ error: 'Email cannot be empty' });
      }
      updates.push(`email = $${paramIndex}`);
      values.push(email.toLowerCase().trim());
      paramIndex++;
    }

    if (password !== undefined && password.trim()) {
      const passwordHash = await hashPassword(password.trim());
      updates.push(`password_hash = $${paramIndex}`);
      values.push(passwordHash);
      paramIndex++;
    }

    if (role !== undefined) {
      if (!['admin', 'ceo', 'hr', 'manager', 'employee'].includes(role)) {
        return res.status(400).json({ error: 'Invalid role' });
      }
      updates.push(`role = $${paramIndex}`);
      values.push(role);
      paramIndex++;
    }

    if (departmentId !== undefined) {
      updates.push(`department_id = $${paramIndex}`);
      values.push(departmentId || null);
      paramIndex++;
    }

    if (teamId !== undefined) {
      updates.push(`team_id = $${paramIndex}`);
      values.push(teamId || null);
      paramIndex++;
    }

    if (locationId !== undefined) {
      updates.push(`location_id = $${paramIndex}`);
      values.push(locationId || null);
      paramIndex++;
    }

    if (isDepartmentManager !== undefined) {
      updates.push(`is_department_manager = $${paramIndex}`);
      values.push(isDepartmentManager || false);
      paramIndex++;
    }

    if (isTeamManager !== undefined) {
      updates.push(`is_team_manager = $${paramIndex}`);
      values.push(isTeamManager || false);
      paramIndex++;
    }

    if (status !== undefined) {
      updates.push(`status = $${paramIndex}`);
      values.push(status);
      paramIndex++;
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(id, req.organizationId);

    await query(
      `UPDATE users 
       SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $${paramIndex} AND organization_id = $${paramIndex + 1}`,
      values
    );

    // Handle role updates when isDepartmentManager flag changes
    if (isDepartmentManager !== undefined) {
      if (isDepartmentManager) {
        // If setting as department manager, update role to 'manager' if currently 'employee'
        await query(
          `UPDATE users 
           SET role = 'manager'
           WHERE id = $1 AND organization_id = $2 AND role = 'employee'`,
          [id, req.organizationId]
        );
      } else {
        // If removing department manager flag, check if they're still a manager elsewhere
        const stillManager = await query(
          `SELECT COUNT(*) as count FROM (
             SELECT manager_id FROM departments WHERE manager_id = $1 AND organization_id = $2
             UNION
             SELECT manager_id FROM teams WHERE manager_id = $1 AND organization_id = $2
           ) as manager_roles`,
          [id, req.organizationId]
        );
        
        // If they're no longer a manager anywhere, revert to 'employee' if currently 'manager'
        if (parseInt(stillManager.rows[0].count) === 0) {
          await query(
            `UPDATE users 
             SET role = 'employee'
             WHERE id = $1 AND organization_id = $2 AND role = 'manager'`,
            [id, req.organizationId]
          );
        }
      }
    }

    // Handle role updates when isTeamManager flag changes
    if (isTeamManager !== undefined) {
      if (isTeamManager) {
        // If setting as team manager, update role to 'manager' if currently 'employee'
        await query(
          `UPDATE users 
           SET role = 'manager'
           WHERE id = $1 AND organization_id = $2 AND role = 'employee'`,
          [id, req.organizationId]
        );
      } else {
        // If removing team manager flag, check if they're still a manager elsewhere
        const stillManager = await query(
          `SELECT COUNT(*) as count FROM (
             SELECT manager_id FROM departments WHERE manager_id = $1 AND organization_id = $2
             UNION
             SELECT manager_id FROM teams WHERE manager_id = $1 AND organization_id = $2
           ) as manager_roles`,
          [id, req.organizationId]
        );
        
        // If they're no longer a manager anywhere, revert to 'employee' if currently 'manager'
        if (parseInt(stillManager.rows[0].count) === 0) {
          await query(
            `UPDATE users 
             SET role = 'employee'
             WHERE id = $1 AND organization_id = $2 AND role = 'manager'`,
            [id, req.organizationId]
          );
        }
      }
    }

    // Get the updated user with department, team, and location names
    const userResult = await query(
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
       WHERE u.id = $1`,
      [id]
    );

    const user = userResult.rows[0];
    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
      departmentId: user.department_id,
      teamId: user.team_id,
      locationId: user.location_id,
      isDepartmentManager: user.is_department_manager,
      isTeamManager: user.is_team_manager,
      departmentName: user.department_name,
      teamName: user.team_name,
      locationName: user.location_name,
      createdAt: user.created_at,
    });
  } catch (error: any) {
    if (error.code === '23505') { // Unique violation
      return res.status(409).json({ error: 'A user with this email already exists' });
    }
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/organization/users/invite
 * Create user invitation(s)
 * Supports single or bulk invitations
 */
router.post('/users/invite', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { invitations } = req.body; // Array of invitation objects
    const invitedBy = req.user?.id;

    if (!invitations || !Array.isArray(invitations) || invitations.length === 0) {
      return res.status(400).json({ error: 'At least one invitation is required' });
    }

    if (invitations.length > 100) {
      return res.status(400).json({ error: 'Maximum 100 invitations can be sent at once' });
    }

    const results = [];
    const errors = [];

    for (const invitation of invitations) {
      try {
        const { email, name, role, departmentId, teamId, locationId, isDepartmentManager, isTeamManager } = invitation;

        if (!email || !email.trim()) {
          errors.push({ email: email || 'unknown', error: 'Email is required' });
          continue;
        }

        if (!role || !['admin', 'ceo', 'hr', 'manager', 'employee'].includes(role)) {
          errors.push({ email, error: 'Valid role is required' });
          continue;
        }

        // Check if user already exists
        const existingUser = await query(
          'SELECT id FROM users WHERE email = $1 AND organization_id = $2',
          [email.toLowerCase().trim(), req.organizationId]
        );

        if (existingUser.rows.length > 0) {
          errors.push({ email, error: 'User with this email already exists' });
          continue;
        }

        // Check for existing pending invitation
        const existingInvitation = await query(
          'SELECT id FROM user_invitations WHERE email = $1 AND organization_id = $2 AND status = $3',
          [email.toLowerCase().trim(), req.organizationId, 'pending']
        );

        if (existingInvitation.rows.length > 0) {
          errors.push({ email, error: 'Pending invitation already exists for this email' });
          continue;
        }

        // Validate department belongs to organization if provided
        if (departmentId) {
          const deptCheck = await query(
            'SELECT id FROM departments WHERE id = $1 AND organization_id = $2',
            [departmentId, req.organizationId]
          );
          if (deptCheck.rows.length === 0) {
            errors.push({ email, error: 'Invalid department selected' });
            continue;
          }
        }

        // Validate team belongs to organization if provided
        if (teamId) {
          const teamCheck = await query(
            'SELECT id FROM teams WHERE id = $1 AND organization_id = $2',
            [teamId, req.organizationId]
          );
          if (teamCheck.rows.length === 0) {
            errors.push({ email, error: 'Invalid team selected' });
            continue;
          }
        }

        // Validate location belongs to organization if provided
        if (locationId) {
          const locationCheck = await query(
            'SELECT id FROM locations WHERE id = $1 AND organization_id = $2',
            [locationId, req.organizationId]
          );
          if (locationCheck.rows.length === 0) {
            errors.push({ email, error: 'Invalid location selected' });
            continue;
          }
        }

        // Generate secure invitation token
        const invitationToken = crypto.randomBytes(32).toString('hex');
        
        // Set expiration to 7 days from now
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + 7);

        const result = await query(
          `INSERT INTO user_invitations 
           (organization_id, email, name, role, department_id, team_id, location_id,
            is_department_manager, is_team_manager, invitation_token, invited_by, expires_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
           RETURNING id, email, name, role, department_id, team_id, location_id,
                     is_department_manager, is_team_manager, status, created_at, expires_at`,
          [
            req.organizationId,
            email.toLowerCase().trim(),
            name?.trim() || null,
            role,
            departmentId || null,
            teamId || null,
            locationId || null,
            isDepartmentManager || false,
            isTeamManager || false,
            invitationToken,
            invitedBy,
            expiresAt,
          ]
        );

        const invitation = result.rows[0];

        // TODO: Send invitation email
        // For now, we'll just log it. In production, integrate with email service
        console.log(`📧 Invitation email would be sent to: ${email}`);
        console.log(`🔗 Invitation link: ${process.env.FRONTEND_URL || 'http://localhost:5173'}/accept-invitation?token=${invitationToken}`);

        results.push({
          id: invitation.id,
          email: invitation.email,
          name: invitation.name,
          role: invitation.role,
          status: invitation.status,
          expiresAt: invitation.expires_at,
        });
      } catch (error: any) {
        console.error(`Error creating invitation for ${invitation.email}:`, error);
        errors.push({ email: invitation.email || 'unknown', error: error.message || 'Failed to create invitation' });
      }
    }

    res.status(201).json({
      success: results.length,
      failed: errors.length,
      invitations: results,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('Invite users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/organization/users/invitations
 * Get all invitations for the organization
 */
router.get('/users/invitations', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;

    let queryText = `
      SELECT ui.id, ui.email, ui.name, ui.role, ui.status,
             ui.department_id, ui.team_id, ui.location_id,
             ui.is_department_manager, ui.is_team_manager,
             ui.expires_at, ui.accepted_at, ui.created_at,
             u.name as invited_by_name,
             d.name as department_name,
             t.name as team_name,
             l.name as location_name
      FROM user_invitations ui
      LEFT JOIN users u ON ui.invited_by = u.id
      LEFT JOIN departments d ON ui.department_id = d.id
      LEFT JOIN teams t ON ui.team_id = t.id
      LEFT JOIN locations l ON ui.location_id = l.id
      WHERE ui.organization_id = $1
    `;

    const values = [req.organizationId];
    let paramIndex = 2;

    if (status) {
      queryText += ` AND ui.status = $${paramIndex}`;
      values.push(status);
      paramIndex++;
    }

    queryText += ` ORDER BY ui.created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    values.push(parseInt(limit as string), parseInt(offset as string));

    const result = await query(queryText, values);

    // Also get count
    let countQuery = `
      SELECT COUNT(*)::int as total
      FROM user_invitations
      WHERE organization_id = $1
    `;
    const countValues = [req.organizationId];

    if (status) {
      countQuery += ` AND status = $2`;
      countValues.push(status);
    }

    const countResult = await query(countQuery, countValues);

    const invitations = result.rows.map((row) => ({
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      status: row.status,
      departmentId: row.department_id,
      teamId: row.team_id,
      locationId: row.location_id,
      isDepartmentManager: row.is_department_manager,
      isTeamManager: row.is_team_manager,
      departmentName: row.department_name,
      teamName: row.team_name,
      locationName: row.location_name,
      expiresAt: row.expires_at,
      acceptedAt: row.accepted_at,
      createdAt: row.created_at,
      invitedByName: row.invited_by_name,
    }));

    res.json({
      invitations,
      total: countResult.rows[0].total,
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
    });
  } catch (error) {
    console.error('Get invitations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/organization/users/invitations/:id/resend
 * Resend an invitation
 */
router.post('/users/invitations/:id/resend', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { id } = req.params;

    const invitation = await query(
      `SELECT ui.*, u.name as invited_by_name
       FROM user_invitations ui
       LEFT JOIN users u ON ui.invited_by = u.id
       WHERE ui.id = $1 AND ui.organization_id = $2`,
      [id, req.organizationId]
    );

    if (invitation.rows.length === 0) {
      return res.status(404).json({ error: 'Invitation not found' });
    }

    const inv = invitation.rows[0];

    if (inv.status !== 'pending') {
      return res.status(400).json({ error: 'Can only resend pending invitations' });
    }

    // Check if expired
    if (new Date(inv.expires_at) < new Date()) {
      // Update to expired
      await query(
        'UPDATE user_invitations SET status = $1 WHERE id = $2',
        ['expired', id]
      );
      return res.status(400).json({ error: 'Invitation has expired' });
    }

    // TODO: Resend invitation email
    console.log(`📧 Resending invitation email to: ${inv.email}`);
    console.log(`🔗 Invitation link: ${process.env.FRONTEND_URL || 'http://localhost:5173'}/accept-invitation?token=${inv.invitation_token}`);

    res.json({ message: 'Invitation resent successfully', invitation: inv });
  } catch (error) {
    console.error('Resend invitation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * DELETE /api/organization/users/invitations/:id
 * Cancel an invitation
 */
router.delete('/users/invitations/:id', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      'UPDATE user_invitations SET status = $1 WHERE id = $2 AND organization_id = $3 AND status = $4 RETURNING id',
      ['cancelled', id, req.organizationId, 'pending']
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Invitation not found or already processed' });
    }

    res.json({ message: 'Invitation cancelled successfully' });
  } catch (error) {
    console.error('Cancel invitation error:', error);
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
              (SELECT COUNT(*)::int FROM users u2 WHERE u2.department_id = d.id) as total_users,
              d.created_at
       FROM departments d
       LEFT JOIN users u ON d.manager_id = u.id
       WHERE d.organization_id = $1
       ORDER BY d.name ASC`,
      [req.organizationId]
    );

    // Transform the result to match the frontend type (camelCase)
    const departments = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      description: row.description,
      managerId: row.manager_id,
      managerName: row.manager_name,
      totalUsers: row.total_users,
      createdAt: row.created_at,
    }));

    res.json(departments);
  } catch (error) {
    console.error('Get departments error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/organization/departments
 * Create a new department
 */
router.post('/departments', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { name, description, managerId } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Department name is required' });
    }

    // Validate manager belongs to organization if provided
    if (managerId) {
      const managerCheck = await query(
        'SELECT id FROM users WHERE id = $1 AND organization_id = $2',
        [managerId, req.organizationId]
      );
      if (managerCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid manager selected' });
      }
    }

    const result = await query(
      `INSERT INTO departments (id, organization_id, name, description, manager_id)
       VALUES (uuid_generate_v4(), $1, $2, $3, $4)
       RETURNING id, name, description, manager_id, created_at`,
      [req.organizationId, name.trim(), description?.trim() || null, managerId || null]
    );

    // Update user role to 'manager' if they're assigned as department manager and currently 'employee'
    if (managerId) {
      await query(
        `UPDATE users 
         SET role = 'manager', is_department_manager = true
         WHERE id = $1 AND organization_id = $2 AND role = 'employee'`,
        [managerId, req.organizationId]
      );
    }

    // Get the created department with manager name
    const deptResult = await query(
      `SELECT d.id, d.name, d.description, d.manager_id,
              u.name as manager_name,
              (SELECT COUNT(*)::int FROM users u2 WHERE u2.department_id = d.id) as total_users,
              d.created_at
       FROM departments d
       LEFT JOIN users u ON d.manager_id = u.id
       WHERE d.id = $1`,
      [result.rows[0].id]
    );

    // Transform the result to match the frontend type (camelCase)
    const department = {
      id: deptResult.rows[0].id,
      name: deptResult.rows[0].name,
      description: deptResult.rows[0].description,
      managerId: deptResult.rows[0].manager_id,
      managerName: deptResult.rows[0].manager_name,
      totalUsers: deptResult.rows[0].total_users,
      createdAt: deptResult.rows[0].created_at,
    };

    res.status(201).json(department);
  } catch (error) {
    if (error.code === '23505') { // Unique violation
      return res.status(409).json({ error: 'A department with this name already exists' });
    }
    console.error('Create department error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PATCH /api/organization/departments/:id
 * Update a department
 */
router.patch('/departments/:id', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, managerId } = req.body;

    // Verify department belongs to organization
    const deptCheck = await query(
      'SELECT id FROM departments WHERE id = $1 AND organization_id = $2',
      [id, req.organizationId]
    );

    if (deptCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Department not found' });
    }

    // Get current manager before update
    const currentDept = await query(
      'SELECT manager_id FROM departments WHERE id = $1 AND organization_id = $2',
      [id, req.organizationId]
    );
    const oldManagerId = currentDept.rows[0]?.manager_id;

    // Validate manager belongs to organization if provided
    if (managerId) {
      const managerCheck = await query(
        'SELECT id, role FROM users WHERE id = $1 AND organization_id = $2',
        [managerId, req.organizationId]
      );
      if (managerCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid manager selected' });
      }
    }

    // Build update query dynamically
    const updates = [];
    const values = [];
    let paramIndex = 1;

    if (name !== undefined) {
      if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Department name cannot be empty' });
      }
      updates.push(`name = $${paramIndex}`);
      values.push(name.trim());
      paramIndex++;
    }

    if (description !== undefined) {
      updates.push(`description = $${paramIndex}`);
      values.push(description?.trim() || null);
      paramIndex++;
    }

    if (managerId !== undefined) {
      updates.push(`manager_id = $${paramIndex}`);
      values.push(managerId || null);
      paramIndex++;
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(id, req.organizationId);

    await query(
      `UPDATE departments 
       SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $${paramIndex} AND organization_id = $${paramIndex + 1}`,
      values
    );

    // Handle role updates for managers
    if (managerId !== undefined) {
      // If assigning a new manager, update their role to 'manager' if they're 'employee'
      if (managerId) {
        await query(
          `UPDATE users 
           SET role = 'manager', is_department_manager = true
           WHERE id = $1 AND organization_id = $2 AND role = 'employee'`,
          [managerId, req.organizationId]
        );
      }

      // If removing a manager (old manager is being replaced or removed)
      if (oldManagerId && oldManagerId !== managerId) {
        // Check if the old manager is still a manager of any department or team
        const stillManager = await query(
          `SELECT COUNT(*) as count FROM (
             SELECT manager_id FROM departments WHERE manager_id = $1 AND organization_id = $2
             UNION
             SELECT manager_id FROM teams WHERE manager_id = $1 AND organization_id = $2
           ) as manager_roles`,
          [oldManagerId, req.organizationId]
        );
        
        // If they're no longer a manager anywhere, revert to 'employee' if they're currently 'manager'
        if (parseInt(stillManager.rows[0].count) === 0) {
          await query(
            `UPDATE users 
             SET role = 'employee', is_department_manager = false
             WHERE id = $1 AND organization_id = $2 AND role = 'manager'`,
            [oldManagerId, req.organizationId]
          );
        } else {
          // They're still a manager elsewhere, just remove the department manager flag
          await query(
            `UPDATE users 
             SET is_department_manager = false
             WHERE id = $1 AND organization_id = $2`,
            [oldManagerId, req.organizationId]
          );
        }
      }
    }

    // Get the updated department with manager name
    const deptResult = await query(
      `SELECT d.id, d.name, d.description, d.manager_id,
              u.name as manager_name,
              (SELECT COUNT(*)::int FROM users u2 WHERE u2.department_id = d.id) as total_users,
              d.created_at
       FROM departments d
       LEFT JOIN users u ON d.manager_id = u.id
       WHERE d.id = $1`,
      [id]
    );

    // Transform the result to match the frontend type (camelCase)
    const department = {
      id: deptResult.rows[0].id,
      name: deptResult.rows[0].name,
      description: deptResult.rows[0].description,
      managerId: deptResult.rows[0].manager_id,
      managerName: deptResult.rows[0].manager_name,
      totalUsers: deptResult.rows[0].total_users,
      createdAt: deptResult.rows[0].created_at,
    };

    res.json(department);
  } catch (error) {
    if (error.code === '23505') { // Unique violation
      return res.status(409).json({ error: 'A department with this name already exists' });
    }
    console.error('Update department error:', error);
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
              (SELECT COUNT(*)::int FROM users u2 WHERE u2.team_id = t.id) as total_users,
              t.created_at
       FROM teams t
       LEFT JOIN departments d ON t.department_id = d.id
       LEFT JOIN users u ON t.manager_id = u.id
       WHERE t.organization_id = $1
       ORDER BY t.name ASC`,
      [req.organizationId]
    );

    // Transform the result to match the frontend type (camelCase)
    const teams = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      description: row.description,
      departmentId: row.department_id,
      departmentName: row.department_name,
      managerId: row.manager_id,
      managerName: row.manager_name,
      totalUsers: row.total_users,
      createdAt: row.created_at,
    }));

    res.json(teams);
  } catch (error) {
    console.error('Get teams error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/organization/teams
 * Create a new team
 */
router.post('/teams', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { name, description, departmentId, managerId } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Team name is required' });
    }

    // Validate department belongs to organization if provided
    if (departmentId) {
      const deptCheck = await query(
        'SELECT id FROM departments WHERE id = $1 AND organization_id = $2',
        [departmentId, req.organizationId]
      );
      if (deptCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid department selected' });
      }
    }

    // Validate manager belongs to organization if provided
    if (managerId) {
      const managerCheck = await query(
        'SELECT id FROM users WHERE id = $1 AND organization_id = $2',
        [managerId, req.organizationId]
      );
      if (managerCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid manager selected' });
      }
    }

    const result = await query(
      `INSERT INTO teams (id, organization_id, name, description, department_id, manager_id)
       VALUES (uuid_generate_v4(), $1, $2, $3, $4, $5)
       RETURNING id, name, description, department_id, manager_id, created_at`,
      [req.organizationId, name.trim(), description?.trim() || null, departmentId || null, managerId || null]
    );

    // Update user role to 'manager' if they're assigned as team manager and currently 'employee'
    if (managerId) {
      await query(
        `UPDATE users 
         SET role = 'manager', is_team_manager = true
         WHERE id = $1 AND organization_id = $2 AND role = 'employee'`,
        [managerId, req.organizationId]
      );
    }

    // Get the created team with department and manager name
    const teamResult = await query(
      `SELECT t.id, t.name, t.description, t.department_id, t.manager_id,
              d.name as department_name,
              u.name as manager_name,
              (SELECT COUNT(*)::int FROM users u2 WHERE u2.team_id = t.id) as total_users,
              t.created_at
       FROM teams t
       LEFT JOIN departments d ON t.department_id = d.id
       LEFT JOIN users u ON t.manager_id = u.id
       WHERE t.id = $1`,
      [result.rows[0].id]
    );

    // Transform the result to match the frontend type (camelCase)
    const team = {
      id: teamResult.rows[0].id,
      name: teamResult.rows[0].name,
      description: teamResult.rows[0].description,
      departmentId: teamResult.rows[0].department_id,
      departmentName: teamResult.rows[0].department_name,
      managerId: teamResult.rows[0].manager_id,
      managerName: teamResult.rows[0].manager_name,
      totalUsers: teamResult.rows[0].total_users,
      createdAt: teamResult.rows[0].created_at,
    };

    res.status(201).json(team);
  } catch (error) {
    if (error.code === '23505') { // Unique violation
      return res.status(409).json({ error: 'A team with this name already exists in this department' });
    }
    console.error('Create team error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PATCH /api/organization/teams/:id
 * Update a team
 */
router.patch('/teams/:id', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, departmentId, managerId } = req.body;

    // Verify team belongs to organization
    const teamCheck = await query(
      'SELECT id, manager_id FROM teams WHERE id = $1 AND organization_id = $2',
      [id, req.organizationId]
    );

    if (teamCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Team not found' });
    }

    const oldManagerId = teamCheck.rows[0].manager_id;

    // Validate department belongs to organization if provided
    if (departmentId !== undefined && departmentId !== null) {
      const deptCheck = await query(
        'SELECT id FROM departments WHERE id = $1 AND organization_id = $2',
        [departmentId, req.organizationId]
      );
      if (deptCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid department selected' });
      }
    }

    // Validate manager belongs to organization if provided
    if (managerId !== undefined && managerId !== null) {
      const managerCheck = await query(
        'SELECT id FROM users WHERE id = $1 AND organization_id = $2',
        [managerId, req.organizationId]
      );
      if (managerCheck.rows.length === 0) {
        return res.status(400).json({ error: 'Invalid manager selected' });
      }
    }

    // Build update query dynamically
    const updates = [];
    const values = [];
    let paramIndex = 1;

    if (name !== undefined) {
      if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Team name cannot be empty' });
      }
      updates.push(`name = $${paramIndex}`);
      values.push(name.trim());
      paramIndex++;
    }

    if (description !== undefined) {
      updates.push(`description = $${paramIndex}`);
      values.push(description?.trim() || null);
      paramIndex++;
    }

    if (departmentId !== undefined) {
      updates.push(`department_id = $${paramIndex}`);
      values.push(departmentId || null);
      paramIndex++;
    }

    if (managerId !== undefined) {
      updates.push(`manager_id = $${paramIndex}`);
      values.push(managerId || null);
      paramIndex++;
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(id, req.organizationId);

    await query(
      `UPDATE teams 
       SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $${paramIndex} AND organization_id = $${paramIndex + 1}`,
      values
    );

    // Handle role updates for team managers
    if (managerId !== undefined) {
      // If assigning a new manager, update their role to 'manager' if they're 'employee'
      if (managerId) {
        await query(
          `UPDATE users 
           SET role = 'manager', is_team_manager = true
           WHERE id = $1 AND organization_id = $2 AND role = 'employee'`,
          [managerId, req.organizationId]
        );
      }

      // If removing a manager (old manager is being replaced or removed)
      if (oldManagerId && oldManagerId !== managerId) {
        // Check if the old manager is still a manager of any department or team
        const stillManager = await query(
          `SELECT COUNT(*) as count FROM (
             SELECT manager_id FROM departments WHERE manager_id = $1 AND organization_id = $2
             UNION
             SELECT manager_id FROM teams WHERE manager_id = $1 AND organization_id = $2
           ) as manager_roles`,
          [oldManagerId, req.organizationId]
        );
        
        // If they're no longer a manager anywhere, revert to 'employee' if they're currently 'manager'
        if (parseInt(stillManager.rows[0].count) === 0) {
          await query(
            `UPDATE users 
             SET role = 'employee', is_team_manager = false
             WHERE id = $1 AND organization_id = $2 AND role = 'manager'`,
            [oldManagerId, req.organizationId]
          );
        } else {
          // They're still a manager elsewhere, just remove the team manager flag
          await query(
            `UPDATE users 
             SET is_team_manager = false
             WHERE id = $1 AND organization_id = $2`,
            [oldManagerId, req.organizationId]
          );
        }
      }
    }

    // Get the updated team with department and manager name
    const teamResult = await query(
      `SELECT t.id, t.name, t.description, t.department_id, t.manager_id,
              d.name as department_name,
              u.name as manager_name,
              (SELECT COUNT(*)::int FROM users u2 WHERE u2.team_id = t.id) as total_users,
              t.created_at
       FROM teams t
       LEFT JOIN departments d ON t.department_id = d.id
       LEFT JOIN users u ON t.manager_id = u.id
       WHERE t.id = $1`,
      [id]
    );

    // Transform the result to match the frontend type (camelCase)
    const team = {
      id: teamResult.rows[0].id,
      name: teamResult.rows[0].name,
      description: teamResult.rows[0].description,
      departmentId: teamResult.rows[0].department_id,
      departmentName: teamResult.rows[0].department_name,
      managerId: teamResult.rows[0].manager_id,
      managerName: teamResult.rows[0].manager_name,
      totalUsers: teamResult.rows[0].total_users,
      createdAt: teamResult.rows[0].created_at,
    };

    res.json(team);
  } catch (error) {
    if (error.code === '23505') { // Unique violation
      return res.status(409).json({ error: 'A team with this name already exists in this department' });
    }
    console.error('Update team error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/organization/locations
 * Get all locations in the organization
 */
router.get('/locations', authenticateToken, extractOrganization, async (req, res) => {
  try {
    const result = await query(
      `SELECT l.id, l.name, l.address, l.city, l.state, l.country, l.postal_code,
              COUNT(u.id)::int as total_users,
              l.created_at
       FROM locations l
       LEFT JOIN users u ON u.location_id = l.id
       WHERE l.organization_id = $1
       GROUP BY l.id
       ORDER BY l.name ASC`,
      [req.organizationId]
    );

    // Transform the result to match the frontend type
    const locations = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      address: row.address,
      city: row.city,
      state: row.state,
      country: row.country,
      postalCode: row.postal_code,
      totalUsers: row.total_users,
      createdAt: row.created_at,
    }));

    res.json(locations);
  } catch (error) {
    console.error('Get locations error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/organization/locations
 * Create a new location
 */
router.post('/locations', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { name, address, city, state, country, postalCode } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Location name is required' });
    }

    // Normalize country code: 'USA' -> 'US' for consistency
    let countryCode = country?.trim() || 'US';
    if (countryCode === 'USA') {
      countryCode = 'US';
    }

    const result = await query(
      `INSERT INTO locations (id, organization_id, name, address, city, state, country, postal_code)
       VALUES (uuid_generate_v4(), $1, $2, $3, $4, $5, $6, $7)
       RETURNING id, name, address, city, state, country, postal_code, created_at`,
      [
        req.organizationId, 
        name.trim(), 
        address?.trim() || null, 
        city?.trim() || null, 
        state?.trim() || null, 
        countryCode,
        postalCode?.trim() || null
      ]
    );

    // Get the created location with user count
    const locationResult = await query(
      `SELECT l.id, l.name, l.address, l.city, l.state, l.country, l.postal_code,
              COUNT(u.id)::int as total_users,
              l.created_at
       FROM locations l
       LEFT JOIN users u ON u.location_id = l.id
       WHERE l.id = $1
       GROUP BY l.id`,
      [result.rows[0].id]
    );

    const location = locationResult.rows[0];
    res.status(201).json({
      id: location.id,
      name: location.name,
      address: location.address,
      city: location.city,
      state: location.state,
      country: location.country,
      postalCode: location.postal_code,
      totalUsers: location.total_users,
      createdAt: location.created_at,
    });
  } catch (error) {
    if (error.code === '23505') { // Unique violation
      return res.status(409).json({ error: 'A location with this name already exists' });
    }
    console.error('Create location error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * PATCH /api/organization/locations/:id
 * Update a location
 */
router.patch('/locations/:id', authenticateToken, extractOrganization, requireAdminOrHR, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, address, city, state, country, postalCode } = req.body;

    // Verify location belongs to organization
    const locationCheck = await query(
      'SELECT id FROM locations WHERE id = $1 AND organization_id = $2',
      [id, req.organizationId]
    );

    if (locationCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Location not found' });
    }

    // Build update query dynamically
    const updates = [];
    const values = [];
    let paramIndex = 1;

    if (name !== undefined) {
      if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Location name cannot be empty' });
      }
      updates.push(`name = $${paramIndex}`);
      values.push(name.trim());
      paramIndex++;
    }

    if (address !== undefined) {
      updates.push(`address = $${paramIndex}`);
      values.push(address?.trim() || null);
      paramIndex++;
    }

    if (city !== undefined) {
      updates.push(`city = $${paramIndex}`);
      values.push(city?.trim() || null);
      paramIndex++;
    }

    if (state !== undefined) {
      updates.push(`state = $${paramIndex}`);
      values.push(state?.trim() || null);
      paramIndex++;
    }

    if (country !== undefined) {
      // Normalize country code: 'USA' -> 'US' for consistency
      let countryCode = country?.trim() || 'US';
      if (countryCode === 'USA') {
        countryCode = 'US';
      }
      updates.push(`country = $${paramIndex}`);
      values.push(countryCode);
      paramIndex++;
    }

    if (postalCode !== undefined) {
      updates.push(`postal_code = $${paramIndex}`);
      values.push(postalCode?.trim() || null);
      paramIndex++;
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(id, req.organizationId);

    await query(
      `UPDATE locations 
       SET ${updates.join(', ')}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $${paramIndex} AND organization_id = $${paramIndex + 1}`,
      values
    );

    // Get the updated location with user count
    const locationResult = await query(
      `SELECT l.id, l.name, l.address, l.city, l.state, l.country, l.postal_code,
              COUNT(u.id)::int as total_users,
              l.created_at
       FROM locations l
       LEFT JOIN users u ON u.location_id = l.id
       WHERE l.id = $1
       GROUP BY l.id`,
      [id]
    );

    const location = locationResult.rows[0];
    res.json({
      id: location.id,
      name: location.name,
      address: location.address,
      city: location.city,
      state: location.state,
      country: location.country,
      postalCode: location.postal_code,
      totalUsers: location.total_users,
      createdAt: location.created_at,
    });
  } catch (error) {
    if (error.code === '23505') { // Unique violation
      return res.status(409).json({ error: 'A location with this name already exists' });
    }
    console.error('Update location error:', error);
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

