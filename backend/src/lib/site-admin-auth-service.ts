import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from './database';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const SITE_ADMIN_JWT_SECRET = process.env.SITE_ADMIN_JWT_SECRET || JWT_SECRET + '-site-admin';
const ACCESS_TOKEN_EXPIRES_IN = '24h';
const REFRESH_TOKEN_EXPIRES_IN = '7d';

export interface SiteAdminUser {
  id: string;
  email: string;
  name: string;
  role: 'super_admin' | 'admin';
  status: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
}

/**
 * Compare password with hash
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Generate access token for site admin
 */
export function generateAccessToken(user: SiteAdminUser): string {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      type: 'site_admin',
    },
    SITE_ADMIN_JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRES_IN }
  );
}

/**
 * Generate refresh token for site admin
 */
export function generateRefreshToken(user: SiteAdminUser): string {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      type: 'site_admin_refresh',
    },
    SITE_ADMIN_JWT_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRES_IN }
  );
}

/**
 * Verify access token
 */
export function verifyAccessToken(token: string): SiteAdminUser | null {
  try {
    const decoded = jwt.verify(token, SITE_ADMIN_JWT_SECRET) as any;
    if (decoded.type !== 'site_admin') {
      return null;
    }
    return {
      id: decoded.id,
      email: decoded.email,
      name: decoded.name,
      role: decoded.role,
      status: 'active',
    };
  } catch (error) {
    return null;
  }
}

/**
 * Verify refresh token
 */
export function verifyRefreshToken(token: string): { id: string; email: string } | null {
  try {
    const decoded = jwt.verify(token, SITE_ADMIN_JWT_SECRET) as any;
    if (decoded.type !== 'site_admin_refresh') {
      return null;
    }
    return {
      id: decoded.id,
      email: decoded.email,
    };
  } catch (error) {
    return null;
  }
}

/**
 * Authenticate site admin user with email and password
 */
export async function authenticateSiteAdmin(email: string, password: string): Promise<SiteAdminUser | null> {
  try {
    const result = await query(
      `SELECT id, email, name, password_hash, role, status
       FROM site_admin_users
       WHERE email = $1 AND status = 'active'`,
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const user = result.rows[0];

    // Verify password
    const passwordMatch = await comparePassword(password, user.password_hash);
    if (!passwordMatch) {
      return null;
    }

    // Update last login
    await query(
      `UPDATE site_admin_users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [user.id]
    );

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
    };
  } catch (error) {
    console.error('Site admin authentication error:', error);
    return null;
  }
}

/**
 * Get site admin user by ID
 */
export async function getSiteAdminById(userId: string): Promise<SiteAdminUser | null> {
  try {
    const result = await query(
      `SELECT id, email, name, role, status
       FROM site_admin_users
       WHERE id = $1 AND status = 'active'`,
      [userId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const user = result.rows[0];
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      status: user.status,
    };
  } catch (error) {
    console.error('Error getting site admin user:', error);
    return null;
  }
}

/**
 * Get current site admin user from token
 */
export async function getCurrentSiteAdmin(token: string): Promise<SiteAdminUser | null> {
  const user = verifyAccessToken(token);
  if (!user) {
    return null;
  }
  return getSiteAdminById(user.id);
}

/**
 * Login site admin user
 */
export async function login(credentials: LoginCredentials): Promise<{
  user: SiteAdminUser;
  accessToken: string;
  refreshToken: string;
} | null> {
  const user = await authenticateSiteAdmin(credentials.email, credentials.password);
  if (!user) {
    return null;
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  return {
    user,
    accessToken,
    refreshToken,
  };
}

/**
 * Refresh access token
 */
export async function refreshToken(refreshToken: string): Promise<{
  accessToken: string;
  refreshToken: string;
} | null> {
  const decoded = verifyRefreshToken(refreshToken);
  if (!decoded) {
    return null;
  }

  const user = await getSiteAdminById(decoded.id);
  if (!user) {
    return null;
  }

  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
}

/**
 * Logout site admin (invalidate refresh token - for future implementation)
 */
export async function logout(refreshToken: string): Promise<void> {
  // For now, we'll rely on token expiration
  // In production, you might want to maintain a blacklist of tokens
  return Promise.resolve();
}

