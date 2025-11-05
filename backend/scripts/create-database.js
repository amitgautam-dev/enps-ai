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
  password: process.env.DB_PASSWORD || 'Ingiyf2009', // Default password for PostgreSQL
  database: 'postgres', // Connect to default postgres database first
};

async function createDatabase() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to PostgreSQL');

    const dbName = process.env.DB_NAME || 'enps_ai';
    
    // Check if database exists
    const checkDbQuery = `
      SELECT 1 FROM pg_database WHERE datname = $1
    `;
    const dbExists = await client.query(checkDbQuery, [dbName]);

    if (dbExists.rows.length > 0) {
      console.log(`⚠️  Database '${dbName}' already exists`);
      const answer = process.argv.includes('--force') || process.argv.includes('-f');
      if (!answer) {
        console.log('   Use --force or -f to drop and recreate it');
        await client.end();
        return;
      }
      // Drop existing database
      await client.query(`DROP DATABASE ${dbName}`);
      console.log(`🗑️  Dropped existing database '${dbName}'`);
    }

    // Create database
    await client.query(`CREATE DATABASE ${dbName}`);
    console.log(`✅ Created database '${dbName}'`);

    await client.end();

    // Now connect to the new database and run schema
    const schemaClient = new Client({
      ...dbConfig,
      database: dbName,
    });

    await schemaClient.connect();
    console.log(`✅ Connected to database '${dbName}'`);

    // Read and execute main schema file
    const schemaPath = path.join(__dirname, '../database/schema.sql');
    const schemaSQL = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('📄 Executing main schema...');
    await schemaClient.query(schemaSQL);
    console.log('✅ Main schema executed successfully');

    // Read and execute site-admin schema file
    const siteAdminSchemaPath = path.join(__dirname, '../database/site-admin-schema.sql');
    if (fs.existsSync(siteAdminSchemaPath)) {
      const siteAdminSchemaSQL = fs.readFileSync(siteAdminSchemaPath, 'utf8');
      console.log('📄 Executing site-admin schema...');
      await schemaClient.query(siteAdminSchemaSQL);
      console.log('✅ Site-admin schema executed successfully');
    }

    // Read and execute survey-templates schema file
    const surveyTemplatesSchemaPath = path.join(__dirname, '../database/survey-templates-schema.sql');
    if (fs.existsSync(surveyTemplatesSchemaPath)) {
      const surveyTemplatesSchemaSQL = fs.readFileSync(surveyTemplatesSchemaPath, 'utf8');
      console.log('📄 Executing survey-templates schema...');
      await schemaClient.query(surveyTemplatesSchemaSQL);
      console.log('✅ Survey-templates schema executed successfully');
    }

    await schemaClient.end();
    console.log('🎉 Database setup completed!');

  } catch (error) {
    console.error('❌ Error setting up database:', error.message);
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

createDatabase();

