import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from './database';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const ACCESS_TOKEN_EXPIRES_IN = '24h'; // Access token expires in 24 hours

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'ceo' | 'hr' | 'manager' | 'employee';
  organizationId: string;
  department?: string;
  departmentId?: string;
  team?: string;
  teamId?: string;
  location?: string;
  locationId?: string;
  isDepartmentManager?: boolean;
  isTeamManager?: boolean;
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
 * Compare a password with its hash
 */
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Generate an access token for a user
 */
export function generateAccessToken(user: AuthUser): string {
  const payload = {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    organizationId: user.organizationId,
    type: 'access'
  };

  return jwt.sign(payload, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRES_IN });
}

/**
 * Verify and decode an access token
 */
export function verifyAccessToken(token: string): AuthUser | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    if (decoded.type !== 'access') {
      return null;
    }
    return decoded as AuthUser;
  } catch (error) {
    return null;
  }
}

/**
 * Authenticate user with email and password
 */
export async function authenticateUser(email: string, password: string): Promise<AuthUser | null> {
  try {
    const result = await query(
      `SELECT u.id, u.email, u.name, u.password_hash, u.role, u.organization_id, 
              u.department_id, u.team_id, u.location_id, u.status,
              u.is_department_manager, u.is_team_manager,
              d.name as department_name, t.name as team_name, l.name as location_name
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN teams t ON u.team_id = t.id
       LEFT JOIN locations l ON u.location_id = l.id
       WHERE u.email = $1 AND u.status = 'active'`,
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const user = result.rows[0];

    // If no password hash, allow login (for development)
    if (!user.password_hash) {
      return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        organizationId: user.organization_id,
        department: user.department_name,
        team: user.team_name,
        location: user.location_name,
        isDepartmentManager: user.is_department_manager || false,
        isTeamManager: user.is_team_manager || false,
        status: user.status,
      };
    }

    // Verify password
    const passwordMatch = await comparePassword(password, user.password_hash);
    if (!passwordMatch) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      organizationId: user.organization_id,
      department: user.department_name,
      team: user.team_name,
      location: user.location_name,
      isDepartmentManager: user.is_department_manager || false,
      isTeamManager: user.is_team_manager || false,
      status: user.status,
    };
  } catch (error) {
    console.error('Authentication error:', error);
    return null;
  }
}

/**
 * Get user by ID
 */
export async function getUserById(userId: string): Promise<AuthUser | null> {
  try {
    const result = await query(
      `SELECT u.id, u.email, u.name, u.role, u.organization_id, 
              u.department_id, u.team_id, u.location_id, u.status,
              u.is_department_manager, u.is_team_manager,
              d.name as department_name, t.name as team_name, l.name as location_name
       FROM users u
       LEFT JOIN departments d ON u.department_id = d.id
       LEFT JOIN teams t ON u.team_id = t.id
       LEFT JOIN locations l ON u.location_id = l.id
       WHERE u.id = $1`,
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
      organizationId: user.organization_id,
      department: user.department_name,
      departmentId: user.department_id,
      team: user.team_name,
      teamId: user.team_id,
      location: user.location_name,
      locationId: user.location_id,
      isDepartmentManager: user.is_department_manager || false,
      isTeamManager: user.is_team_manager || false,
      status: user.status,
    };
  } catch (error) {
    console.error('Get user error:', error);
    return null;
  }
}

