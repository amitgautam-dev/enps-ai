import { Client } from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || process.env.USER || 'amitgautam',
  password: process.env.DB_PASSWORD || 'Ingiyf2009', // Default password for PostgreSQL
  database: process.env.DB_NAME || 'enps_ai',
};

async function seedData() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Create default organization
    const orgResult = await client.query(
      `INSERT INTO organizations (id, name, primary_color, status, plan, max_users)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [uuidv4(), 'Acme Corporation', '#3b82f6', 'active', 'enterprise', 1000]
    );

    let orgId;
    if (orgResult.rows.length > 0) {
      orgId = orgResult.rows[0].id;
      console.log('✅ Created organization:', orgId);
    } else {
      // Get existing organization
      const existingOrg = await client.query('SELECT id FROM organizations LIMIT 1');
      if (existingOrg.rows.length > 0) {
        orgId = existingOrg.rows[0].id;
        console.log('⚠️  Using existing organization:', orgId);
      } else {
        throw new Error('Failed to get organization ID');
      }
    }

    // Create departments
    const departments = [
      { name: 'Executive', description: 'Executive leadership' },
      { name: 'Human Resources', description: 'HR operations' },
      { name: 'Engineering', description: 'Software development' },
      { name: 'Sales', description: 'Sales and business development' },
      { name: 'Marketing', description: 'Marketing and communications' },
    ];

    const deptIds = {};
    for (const dept of departments) {
      const deptResult = await client.query(
        `INSERT INTO departments (id, organization_id, name, description)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT DO NOTHING
         RETURNING id, name`,
        [uuidv4(), orgId, dept.name, dept.description]
      );
      if (deptResult.rows.length > 0) {
        deptIds[dept.name] = deptResult.rows[0].id;
        console.log(`✅ Created department: ${dept.name}`);
      } else {
        const existing = await client.query(
          'SELECT id FROM departments WHERE organization_id = $1 AND name = $2',
          [orgId, dept.name]
        );
        if (existing.rows.length > 0) {
          deptIds[dept.name] = existing.rows[0].id;
        }
      }
    }

    // Create teams
    const teams = [
      { name: 'HR Operations', department: 'Human Resources', description: 'Core HR operations' },
      { name: 'Frontend Team', department: 'Engineering', description: 'Frontend development' },
      { name: 'Enterprise Sales', department: 'Sales', description: 'Enterprise sales' },
    ];

    const teamIds = {};
    for (const team of teams) {
      const deptId = deptIds[team.department];
      if (!deptId) continue;

      const teamResult = await client.query(
        `INSERT INTO teams (id, organization_id, department_id, name, description)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT DO NOTHING
         RETURNING id, name`,
        [uuidv4(), orgId, deptId, team.name, team.description]
      );
      if (teamResult.rows.length > 0) {
        teamIds[team.name] = teamResult.rows[0].id;
        console.log(`✅ Created team: ${team.name}`);
      } else {
        const existing = await client.query(
          'SELECT id FROM teams WHERE organization_id = $1 AND name = $2',
          [orgId, team.name]
        );
        if (existing.rows.length > 0) {
          teamIds[team.name] = existing.rows[0].id;
        }
      }
    }

    // Create users
    const users = [
      {
        email: 'admin@company.com',
        name: 'Admin User',
        role: 'admin',
        department: 'Executive',
        password: 'admin123',
      },
      {
        email: 'ceo@company.com',
        name: 'CEO',
        role: 'ceo',
        department: 'Executive',
        password: 'ceo123',
      },
      {
        email: 'hr@company.com',
        name: 'HR Manager',
        role: 'hr',
        department: 'Human Resources',
        team: 'HR Operations',
        password: 'hr123',
        isDepartmentManager: true,
      },
      {
        email: 'manager@company.com',
        name: 'Team Manager',
        role: 'manager',
        department: 'Engineering',
        team: 'Frontend Team',
        password: 'manager123',
        isTeamManager: true,
      },
      {
        email: 'employee@company.com',
        name: 'Employee User',
        role: 'employee',
        department: 'Engineering',
        team: 'Frontend Team',
        password: 'employee123',
      },
    ];

    for (const userData of users) {
      const passwordHash = await bcrypt.hash(userData.password, 12);
      const deptId = deptIds[userData.department];
      const teamId = userData.team ? teamIds[userData.team] : null;

      const userResult = await client.query(
        `INSERT INTO users (id, organization_id, email, name, password_hash, role, 
                           department_id, team_id, is_department_manager, is_team_manager, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         ON CONFLICT (organization_id, email) DO UPDATE SET
           password_hash = EXCLUDED.password_hash,
           is_department_manager = EXCLUDED.is_department_manager,
           is_team_manager = EXCLUDED.is_team_manager
         RETURNING id, email`,
        [
          uuidv4(),
          orgId,
          userData.email.toLowerCase(),
          userData.name,
          passwordHash,
          userData.role,
          deptId,
          teamId,
          userData.isDepartmentManager || false,
          userData.isTeamManager || false,
          'active',
        ]
      );
      if (userResult.rows.length > 0) {
        console.log(`✅ Created/Updated user: ${userData.email}`);
      }
    }

    // Update department managers
    const hrManagerResult = await client.query(
      `UPDATE departments SET manager_id = (
        SELECT id FROM users WHERE organization_id = $1 AND email = 'hr@company.com'
      ) WHERE organization_id = $1 AND name = 'Human Resources'`,
      [orgId]
    );

    console.log('🎉 Seed data created successfully!');
    console.log('\n📝 Default login credentials:');
    console.log('   Admin:    admin@company.com / admin123');
    console.log('   CEO:      ceo@company.com / ceo123');
    console.log('   HR:       hr@company.com / hr123');
    console.log('   Manager:  manager@company.com / manager123');
    console.log('   Employee: employee@company.com / employee123');

  } catch (error) {
    console.error('❌ Error seeding data:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

seedData();

