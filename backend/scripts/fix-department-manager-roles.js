/**
 * Migration script to fix department manager roles
 * Updates users who are department managers but still have 'employee' role to 'manager'
 */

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

async function fixDepartmentManagerRoles() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Find all users who are department managers but have 'employee' role
    // They could be managers via:
    // 1. departments.manager_id pointing to them
    // 2. users.is_department_manager = true
    
    const result = await client.query(
      `SELECT DISTINCT u.id, u.email, u.name, u.role, u.is_department_manager,
              d.name as department_name
       FROM users u
       LEFT JOIN departments d ON d.manager_id = u.id
       WHERE u.organization_id = (SELECT id FROM organizations LIMIT 1)
         AND u.role = 'employee'
         AND (
           d.manager_id IS NOT NULL 
           OR u.is_department_manager = true
         )`,
      []
    );

    console.log(`\n📊 Found ${result.rows.length} department managers with 'employee' role:`);
    
    if (result.rows.length === 0) {
      console.log('✅ No users need to be updated.');
      return;
    }

    for (const user of result.rows) {
      console.log(`   - ${user.name} (${user.email}) - Department: ${user.department_name || 'N/A'}`);
    }

    // Update all these users to have 'manager' role
    const updateResult = await client.query(
      `UPDATE users u
       SET role = 'manager', is_department_manager = true
       WHERE u.organization_id = (SELECT id FROM organizations LIMIT 1)
         AND u.role = 'employee'
         AND (
           EXISTS (SELECT 1 FROM departments d WHERE d.manager_id = u.id)
           OR u.is_department_manager = true
         )
       RETURNING u.id, u.email, u.name, u.role`,
      []
    );

    console.log(`\n✅ Updated ${updateResult.rows.length} users to 'manager' role:`);
    for (const user of updateResult.rows) {
      console.log(`   - ${user.name} (${user.email}) → ${user.role}`);
    }

    // Also ensure users who are department managers have the flag set
    const flagResult = await client.query(
      `UPDATE users u
       SET is_department_manager = true
       WHERE u.organization_id = (SELECT id FROM organizations LIMIT 1)
         AND EXISTS (SELECT 1 FROM departments d WHERE d.manager_id = u.id)
         AND u.is_department_manager = false
       RETURNING u.id, u.email, u.name`,
      []
    );

    if (flagResult.rows.length > 0) {
      console.log(`\n✅ Set is_department_manager flag for ${flagResult.rows.length} users:`);
      for (const user of flagResult.rows) {
        console.log(`   - ${user.name} (${user.email})`);
      }
    }

    console.log('\n🎉 Migration completed successfully!');

  } catch (error) {
    console.error('❌ Error fixing department manager roles:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

fixDepartmentManagerRoles();






