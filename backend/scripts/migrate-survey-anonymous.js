/**
 * Migration script to add is_anonymous field to surveys table
 * Allows surveys to be marked as anonymous or non-anonymous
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

    console.log('Adding is_anonymous column to surveys...');
    await client.query(`
      ALTER TABLE surveys
      ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN DEFAULT true
    `);
    console.log('✅ Added is_anonymous column');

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

