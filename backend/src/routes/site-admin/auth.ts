import express from 'express';
import { login, refreshToken, logout, getCurrentSiteAdmin } from '../../lib/site-admin-auth-service';
import { authenticateSiteAdmin } from '../../lib/middleware';

const router = express.Router();

/**
 * POST /api/site-admin/auth/login
 * Login site admin
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const result = await login({ email, password });
    if (!result) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json(result);
  } catch (error) {
    console.error('Site admin login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/site-admin/auth/refresh
 * Refresh access token
 */
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return res.status(400).json({ error: 'Refresh token is required' });
    }

    const result = await refreshToken(token);
    if (!result) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    res.json(result);
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * POST /api/site-admin/auth/logout
 * Logout site admin
 */
router.post('/logout', async (req, res) => {
  try {
    const { refreshToken: token } = req.body;
    if (token) {
      await logout(token);
    }
    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /api/site-admin/auth/me
 * Get current site admin user
 */
router.get('/me', authenticateSiteAdmin, async (req, res) => {
  try {
    const token = req.headers['authorization']?.split(' ')[1] || '';
    const user = await getCurrentSiteAdmin(token);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;

