/**
 * Migration script to add survey sections support
 * Adds:
 * - survey_sections table
 * - cover_message and thank_you_message columns to surveys
 * - end_date column to surveys
 * - section_id column to custom_questions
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

    console.log('Creating survey_sections table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS survey_sections (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        survey_id UUID NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
        title VARCHAR(500) NOT NULL,
        description TEXT,
        order_index INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(survey_id, order_index)
      )
    `);
    console.log('✅ survey_sections table created');

    console.log('Adding cover_message, thank_you_message, and end_date to surveys...');
    await client.query(`
      ALTER TABLE surveys
      ADD COLUMN IF NOT EXISTS cover_message TEXT,
      ADD COLUMN IF NOT EXISTS thank_you_message TEXT,
      ADD COLUMN IF NOT EXISTS end_date TIMESTAMP WITH TIME ZONE
    `);
    console.log('✅ Added new columns to surveys table');

    console.log('Adding section_id to custom_questions...');
    await client.query(`
      ALTER TABLE custom_questions
      ADD COLUMN IF NOT EXISTS section_id UUID REFERENCES survey_sections(id) ON DELETE CASCADE
    `);
    console.log('✅ Added section_id column to custom_questions');

    console.log('Creating indexes...');
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_survey_sections_survey_id ON survey_sections(survey_id);
      CREATE INDEX IF NOT EXISTS idx_survey_sections_order ON survey_sections(survey_id, order_index);
      CREATE INDEX IF NOT EXISTS idx_custom_questions_section_id ON custom_questions(section_id);
    `);
    console.log('✅ Created indexes');

    console.log('Creating trigger for survey_sections updated_at...');
    await client.query(`
      CREATE TRIGGER update_survey_sections_updated_at 
        BEFORE UPDATE ON survey_sections 
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    `);
    console.log('✅ Created trigger');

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

