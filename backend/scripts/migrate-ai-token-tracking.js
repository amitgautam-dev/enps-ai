import { Client } from 'pg';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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

    const schemaPath = path.join(__dirname, '../database/ai-token-tracking-schema.sql');
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');

    console.log('📄 Executing AI Token Tracking schema...');
    await client.query(schemaSQL);
    console.log('🎉 Migration completed successfully!');

    // Verify table creation
    const tableChecks = [
      'ai_token_usage',
      'ai_usage_summary',
      'ai_usage_limits',
      'ai_usage_alerts'
    ];
    
    for (const table of tableChecks) {
      const res = await client.query(
        `SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = '${table}')`
      );
      if (res.rows[0].exists) {
        console.log(`✅ Created/verified ${table} table`);
      } else {
        throw new Error(`❌ Failed to create ${table} table`);
      }
    }

    // Verify view creation
    const viewChecks = [
      'ai_usage_dashboard',
      'ai_usage_monthly_summary'
    ];
    
    for (const view of viewChecks) {
      const res = await client.query(
        `SELECT EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = '${view}')`
      );
      if (res.rows[0].exists) {
        console.log(`✅ Created/verified ${view} view`);
      } else {
        console.warn(`⚠️  View ${view} might not have been created. Check manually.`);
      }
    }

    await client.query('COMMIT');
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

