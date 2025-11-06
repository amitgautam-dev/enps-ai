import { Client } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || process.env.USER || 'amitgautam',
  password: process.env.DB_PASSWORD || 'Ingiyf2009',
  database: process.env.DB_NAME || 'enps_ai',
};

async function checkUserLocations() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    const orgResult = await client.query('SELECT id FROM organizations LIMIT 1');
    const orgId = orgResult.rows[0].id;

    // Check the actual query that the API uses
    const result = await client.query(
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
      [orgId]
    );

    console.log('\n📊 Users and their locations:');
    console.log('================================\n');
    
    for (const row of result.rows) {
      console.log(`User: ${row.name} (${row.email})`);
      console.log(`  location_id: ${row.location_id || 'NULL'}`);
      console.log(`  location_name: ${row.location_name || 'NULL'}`);
      console.log(`  department_name: ${row.department_name || 'NULL'}`);
      console.log(`  team_name: ${row.team_name || 'NULL'}`);
      console.log('');
    }

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await client.end();
  }
}

checkUserLocations();

