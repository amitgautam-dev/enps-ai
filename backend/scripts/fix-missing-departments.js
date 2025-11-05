import { Client } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'enps_ai',
  user: process.env.DB_USER || process.env.USER || 'amitgautam',
  password: process.env.DB_PASSWORD || 'Ingiyf2009',
};

async function fixMissingDepartments() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    await client.query('BEGIN');

    // Find all submitted responses and check if department_id needs to be fixed
    // We'll update responses where:
    // 1. department_id is NULL but user has a department_id
    // 2. department_id exists but doesn't match a valid department in the organization
    const allResponses = await client.query(`
      SELECT sr.id, sr.user_id, sr.department_id, sr.organization_id,
             u.department_id as user_dept_id,
             u.team_id as user_team_id,
             u.location_id as user_location_id,
             d.id as dept_exists
      FROM survey_responses sr
      LEFT JOIN users u ON sr.user_id = u.id
      LEFT JOIN departments d ON sr.department_id = d.id AND d.organization_id = sr.organization_id
      WHERE sr.status = 'submitted'
    `);

    console.log(`Checking ${allResponses.rows.length} submitted responses`);

    let fixed = 0;
    for (const response of allResponses.rows) {
      let needsUpdate = false;
      const updates = {
        department_id: response.department_id,
        team_id: response.team_id || null,
        location_id: response.location_id || null,
      };

      // Fix department_id
      if (response.user_dept_id) {
        // If response doesn't have department_id, or it doesn't match a valid department, use user's
        if (!response.department_id || !response.dept_exists) {
          // Verify user's department exists in the organization
          const deptCheck = await client.query(
            'SELECT id FROM departments WHERE id = $1 AND organization_id = $2',
            [response.user_dept_id, response.organization_id]
          );
          if (deptCheck.rows.length > 0) {
            updates.department_id = response.user_dept_id;
            needsUpdate = true;
          }
        }
      }

      // Fix team_id if missing
      if (response.user_team_id && !response.team_id) {
        const teamCheck = await client.query(
          'SELECT id FROM teams WHERE id = $1 AND organization_id = $2',
          [response.user_team_id, response.organization_id]
        );
        if (teamCheck.rows.length > 0) {
          updates.team_id = response.user_team_id;
          needsUpdate = true;
        }
      }

      // Fix location_id if missing
      if (response.user_location_id && !response.location_id) {
        const locationCheck = await client.query(
          'SELECT id FROM locations WHERE id = $1 AND organization_id = $2',
          [response.user_location_id, response.organization_id]
        );
        if (locationCheck.rows.length > 0) {
          updates.location_id = response.user_location_id;
          needsUpdate = true;
        }
      }

      if (needsUpdate) {
        await client.query(
          `UPDATE survey_responses 
           SET department_id = $1, team_id = $2, location_id = $3 
           WHERE id = $4`,
          [updates.department_id, updates.team_id, updates.location_id, response.id]
        );
        fixed++;
        console.log(`  Fixed response ${response.id}: dept=${updates.department_id || 'NULL'}, team=${updates.team_id || 'NULL'}, location=${updates.location_id || 'NULL'}`);
      }
    }

    console.log(`✅ Fixed ${fixed} responses`);

    await client.query('COMMIT');
    console.log('🎉 Migration completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('❌ Migration failed:', error.message);
    throw error;
  } finally {
    await client.end();
  }
}

fixMissingDepartments().catch((error) => {
  console.error(error);
  process.exit(1);
});

