/**
 * Migration script to add started_on column to surveys table
 * This column tracks when a survey was actually started (status changed to 'active')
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
      AND column_name = 'started_on'
    `);

    if (columnCheck.rows.length > 0) {
      console.log('⚠️  Column started_on already exists, skipping migration');
      await client.query('COMMIT');
      return;
    }

    console.log('Adding started_on column to surveys table...');
    await client.query(`
      ALTER TABLE surveys
      ADD COLUMN started_on TIMESTAMP WITH TIME ZONE
    `);
    console.log('✅ Added started_on column');

    // For existing active surveys, set started_on to scheduled_at if available, otherwise to created_at
    console.log('Setting started_on for existing active surveys...');
    await client.query(`
      UPDATE surveys
      SET started_on = COALESCE(scheduled_at, created_at)
      WHERE status = 'active' AND started_on IS NULL
    `);
    console.log('✅ Set started_on for existing active surveys');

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


