/**
 * Migration script to add paused and stopped statuses to surveys
 * Updates the status CHECK constraint to include 'paused' and 'stopped'
 */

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

async function migrate() {
  const client = new Client(dbConfig);
  
  try {
    await client.connect();
    console.log('✅ Connected to database');

    await client.query('BEGIN');

    console.log('Dropping existing status constraint...');
    // First, find and drop the existing constraint
    const constraintResult = await client.query(`
      SELECT constraint_name 
      FROM information_schema.table_constraints 
      WHERE table_name = 'surveys' 
      AND constraint_type = 'CHECK' 
      AND constraint_name LIKE '%status%'
    `);

    if (constraintResult.rows.length > 0) {
      for (const row of constraintResult.rows) {
        await client.query(`
          ALTER TABLE surveys 
          DROP CONSTRAINT IF EXISTS ${row.constraint_name}
        `);
        console.log(`✅ Dropped constraint: ${row.constraint_name}`);
      }
    } else {
      // Try common constraint names
      await client.query(`
        ALTER TABLE surveys 
        DROP CONSTRAINT IF EXISTS surveys_status_check
      `);
      console.log('✅ Attempted to drop constraint (may not exist)');
    }

    console.log('Adding new status constraint with paused and stopped...');
    await client.query(`
      ALTER TABLE surveys
      ADD CONSTRAINT surveys_status_check 
      CHECK (status IN ('draft', 'scheduled', 'active', 'paused', 'stopped', 'closed'))
    `);
    console.log('✅ Added new status constraint with paused and stopped');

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

migrate().catch((error) => {
  console.error(error);
  process.exit(1);
});

