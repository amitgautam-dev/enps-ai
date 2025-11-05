import { Client } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || process.env.USER || 'amitgautam',
  password: process.env.DB_PASSWORD || 'Ingiyf2009',
  database: process.env.DB_NAME || 'enps_ai',
};

async function migrateSurveyTemplateCategories() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Drop the existing constraint
    console.log('📝 Dropping existing category constraint...');
    await client.query(`
      ALTER TABLE survey_templates 
      DROP CONSTRAINT IF EXISTS survey_templates_category_check
    `);

    // Add new constraint with all categories (existing + new)
    console.log('📝 Adding updated category constraint with new categories...');
    await client.query(`
      ALTER TABLE survey_templates 
      ADD CONSTRAINT survey_templates_category_check 
      CHECK (category IN (
        'core-enps',
        'pulse',
        'onboarding',
        'exit',
        'manager-effectiveness',
        'culture-values',
        'benefits-compensation',
        'work-life-balance',
        'diversity-inclusion',
        'remote-work',
        'training-development',
        'annual-engagement',
        'quarterly-checkin',
        'team-department',
        'communication',
        'change-management',
        'innovation',
        'recognition',
        'technology-tools',
        'wellness',
        'strategy-vision',
        'leadership-trust',
        'retention-risk',
        'collaboration',
        'performance-management',
        'career-development',
        'employee-voice',
        'productivity',
        'community',
        'hybrid-work-policy',
        'workplace-safety',
        'information-security',
        'sexual-harassment',
        'harassment-discrimination',
        'compliance-ethics',
        'physical-security',
        'womens-safety',
        'incident-reporting',
        'ai-adoption',
        'ai-assistants',
        'ai-strategy',
        'job-security',
        'developer-experience',
        'automation',
        'digital-transformation',
        'future-of-work',
        'sustainability',
        'burnout-prevention',
        'autonomy',
        'communication-overload',
        'meeting-effectiveness',
        'tool-integration',
        'career-transparency'
      ))
    `);

    console.log('✅ Successfully migrated survey template categories!');
  } catch (error) {
    console.error('❌ Error migrating categories:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

migrateSurveyTemplateCategories();

