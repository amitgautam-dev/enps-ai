import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, AuthUser } from './auth-service';
import { verifyAccessToken as verifySiteAdminToken, SiteAdminUser } from './site-admin-auth-service';
import { query } from './database';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      siteAdmin?: SiteAdminUser;
      organizationId?: string;
    }
  }
}

/**
 * Authentication middleware - verifies JWT token
 */
export function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  const user = verifyAccessToken(token);
  if (!user) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }

  req.user = user;
  req.organizationId = user.organizationId;
  next();
}

/**
 * Site admin authentication middleware
 */
export function authenticateSiteAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  const siteAdmin = verifySiteAdminToken(token);
  if (!siteAdmin) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }

  req.siteAdmin = siteAdmin;
  next();
}

/**
 * Extract organization ID from authenticated user
 * This ensures all queries are scoped to the user's organization
 */
export function extractOrganization(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  req.organizationId = req.user.organizationId;
  next();
}

/**
 * Require specific roles
 */
export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
}

/**
 * Require admin, HR, or CEO role
 */
export function requireAdminOrHR(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  if (!['admin', 'hr', 'ceo'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Admin, HR, or CEO role required' });
  }

  next();
}
