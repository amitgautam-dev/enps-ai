import express from 'express';
import { authenticateUser, generateAccessToken, getUserById } from '../lib/auth-service';
import { authenticateToken } from '../lib/middleware';
import { query } from '../lib/database';

const router = express.Router();

/**
 * POST /api/auth/login
 * Login with email and password
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await authenticateUser(email, password);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateAccessToken(user);

    const userResult = await getUserById(user.id);
    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organizationId,
        department: userResult?.department,
        departmentId: userResult?.departmentId,
        team: userResult?.team,
        teamId: userResult?.teamId,
        location: userResult?.location,
        locationId: userResult?.locationId,
        isDepartmentManager: userResult?.isDepartmentManager || false,
        isTeamManager: userResult?.isTeamManager || false,
      },
      token,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/auth/me
 * Get current authenticated user
 */
router.get('/me', authenticateToken, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const user = await getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organizationId,
      department: user.department,
      departmentId: user.departmentId,
      team: user.team,
      teamId: user.teamId,
      location: user.location,
      locationId: user.locationId,
      isDepartmentManager: user.isDepartmentManager || false,
      isTeamManager: user.isTeamManager || false,
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

