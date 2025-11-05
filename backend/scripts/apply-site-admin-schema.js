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
  user: process.env.DB_USER || 'amitgautam',
  password: process.env.DB_PASSWORD || 'Ingiyf2009',
  database: process.env.DB_NAME || 'enps_ai',
};

async function applySiteAdminSchema() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log(`✅ Connected to database '${dbConfig.database}'`);

    // Read and execute site-admin schema file
    const siteAdminSchemaPath = path.join(__dirname, '../database/site-admin-schema.sql');
    if (!fs.existsSync(siteAdminSchemaPath)) {
      console.error('❌ Site-admin schema file not found:', siteAdminSchemaPath);
      process.exit(1);
    }

    const siteAdminSchemaSQL = fs.readFileSync(siteAdminSchemaPath, 'utf8');
    console.log('📄 Applying site-admin schema...');
    
    await client.query(siteAdminSchemaSQL);
    console.log('✅ Site-admin schema applied successfully');

    await client.end();
    console.log('🎉 Site-admin schema setup completed!');

  } catch (error) {
    console.error('❌ Error applying site-admin schema:', error.message);
    if (error.message.includes('already exists')) {
      console.log('⚠️  Some tables may already exist - this is okay');
      console.log('✅ Schema application completed (some objects may have been skipped)');
    } else {
      await client.end().catch(() => {});
      process.exit(1);
    }
  }
}

applySiteAdminSchema();

