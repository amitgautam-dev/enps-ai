/**
 * Migration script to add cover_media column to surveys table
 * Allows surveys to have cover images or videos
 */

import { Client } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'enps_ai',
  user: process.env.DB_USER || process.env.USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
};

async function migrate() {
  const client = new Client(dbConfig);
  
  try {
    console.log('🔄 Starting cover_media migration...');
    
    await client.connect();
    console.log('✅ Connected to database');

    // Check if column already exists
    const checkResult = await client.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'surveys' AND column_name = 'cover_media'
    `);

    if (checkResult.rows.length > 0) {
      console.log('✅ cover_media column already exists');
      return;
    }

    // Add cover_media column
    await client.query(`
      ALTER TABLE surveys 
      ADD COLUMN cover_media TEXT
    `);

    console.log('✅ Successfully added cover_media column to surveys table');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await client.end();
  }
}

migrate()
  .then(() => {
    console.log('✅ Migration complete');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Migration error:', error);
    process.exit(1);
  });

