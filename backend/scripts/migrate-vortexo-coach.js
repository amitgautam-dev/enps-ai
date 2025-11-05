/**
 * Migration script to add Vortexo Coach AI Chat support
 * Adds:
 * - chat_conversations table
 * - chat_messages table
 * - ai_access_permissions table
 * - Updates ai_token_usage constraint to include vortexo_coach
 */

import { Client } from 'pg';
import dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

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

    // Read the schema file
    const schemaPath = join(__dirname, '../database/vortexo-coach-schema.sql');
    const schemaSQL = readFileSync(schemaPath, 'utf8');

    console.log('📄 Executing Vortexo Coach schema...');
    
    // Execute the schema SQL
    await client.query(schemaSQL);

    await client.query('COMMIT');
    console.log('🎉 Migration completed successfully!');
    console.log('✅ Created chat_conversations table');
    console.log('✅ Created chat_messages table');
    console.log('✅ Created ai_access_permissions table');
    console.log('✅ Updated ai_token_usage constraint to include vortexo_coach');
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

