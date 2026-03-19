import { Client } from 'pg';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || process.env.USER || 'amitgautam',
  password: process.env.DB_PASSWORD || 'Ingiyf2009',
  database: process.env.DB_NAME || 'enps_ai',
};

async function applySchema() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Read and execute performance-reviews schema file
    const schemaPath = path.join(__dirname, '../database/performance-reviews-schema.sql');
    if (!fs.existsSync(schemaPath)) {
      console.error('❌ Schema file not found:', schemaPath);
      process.exit(1);
    }

    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    console.log('📄 Executing performance-reviews schema...');
    await client.query(schemaSQL);
    console.log('✅ Performance-reviews schema applied successfully');

    await client.end();
    console.log('🎉 Schema application completed!');
  } catch (error) {
    console.error('❌ Error applying schema:', error.message);
    if (error.message.includes('password') || error.message.includes('authentication')) {
      console.log('\n💡 Make sure you have:');
      console.log('   1. Created a .env file in the root directory');
      console.log('   2. Set DB_PASSWORD with your PostgreSQL password');
      console.log('   3. PostgreSQL is running and accessible');
    }
    await client.end().catch(() => {});
    process.exit(1);
  }
}

applySchema();
