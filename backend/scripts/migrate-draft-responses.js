/**
 * Migration script to add draft/in-progress response support
 * Adds status field to survey_responses to track draft vs submitted responses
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

    console.log('Adding status column to survey_responses...');
    await client.query(`
      ALTER TABLE survey_responses
      ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'submitted' 
      CHECK (status IN ('draft', 'submitted'))
    `);
    console.log('✅ Added status column');

    console.log('Updating existing responses to submitted status...');
    await client.query(`
      UPDATE survey_responses 
      SET status = 'submitted' 
      WHERE status IS NULL OR status = ''
    `);
    console.log('✅ Updated existing responses');

    console.log('Adding saved_at column for tracking draft saves...');
    await client.query(`
      ALTER TABLE survey_responses
      ADD COLUMN IF NOT EXISTS saved_at TIMESTAMP WITH TIME ZONE
    `);
    console.log('✅ Added saved_at column');

    console.log('Adding index for draft responses lookup...');
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_survey_responses_status 
      ON survey_responses(survey_id, user_id, status)
      WHERE status = 'draft'
    `);
    console.log('✅ Created index for draft responses');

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

