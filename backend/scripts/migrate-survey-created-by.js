/**
 * Migration script to add created_by column to surveys table
 * Records the user_id of who created each survey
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

    // Check if column already exists
    const columnCheck = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'surveys' 
      AND column_name = 'created_by'
    `);

    if (columnCheck.rows.length > 0) {
      console.log('✅ Column created_by already exists, skipping migration');
      await client.query('COMMIT');
      return;
    }

    console.log('Adding created_by column to surveys table...');
    await client.query(`
      ALTER TABLE surveys
      ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL
    `);
    console.log('✅ Added created_by column to surveys table');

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






