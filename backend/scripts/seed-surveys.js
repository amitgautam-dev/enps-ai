/**
 * Seed script to create sample surveys
 */

import { Client } from 'pg';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || process.env.USER || 'amitgautam',
  password: process.env.DB_PASSWORD || 'Ingiyf2009',
  database: process.env.DB_NAME || 'enps_ai',
};

async function seedSurveys() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Get organization ID - try to find the one with CEO user first, or use the most recent
    const orgResult = await client.query(`
      SELECT DISTINCT o.id 
      FROM organizations o
      JOIN users u ON u.organization_id = o.id
      WHERE u.email = 'ceo@company.com'
      LIMIT 1
    `);
    
    let orgId;
    if (orgResult.rows.length > 0) {
      orgId = orgResult.rows[0].id;
      console.log(`✅ Found organization with CEO user: ${orgId}`);
    } else {
      // Fallback to first organization
      const fallbackResult = await client.query('SELECT id FROM organizations ORDER BY created_at ASC LIMIT 1');
      if (fallbackResult.rows.length === 0) {
        console.error('❌ No organization found. Please run seed-data.js first.');
        process.exit(1);
      }
      orgId = fallbackResult.rows[0].id;
      console.log(`✅ Using first organization: ${orgId}`);
    }
    
    // Check if survey already exists for this org
    const existingSurvey = await client.query(
      'SELECT id, status, title FROM surveys WHERE organization_id = $1 AND title = $2',
      [orgId, 'Q4 2025 Employee Engagement Survey']
    );
    
    if (existingSurvey.rows.length > 0) {
      console.log(`⚠️  Survey already exists: ${existingSurvey.rows[0].title} (status: ${existingSurvey.rows[0].status})`);
      console.log(`   Survey ID: ${existingSurvey.rows[0].id}`);
      
      // Update it to active if it's not
      if (existingSurvey.rows[0].status !== 'active') {
        await client.query(
          'UPDATE surveys SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          ['active', existingSurvey.rows[0].id]
        );
        console.log(`✅ Updated survey to active status`);
      }
      return;
    }

    // Create sample active survey
    const surveyId = uuidv4();
    const now = new Date();
    const scheduledAt = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // Started 7 days ago
    const endDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // Ends in 7 days

    const surveyResult = await client.query(
      `INSERT INTO surveys (
        id, organization_id, title, description, enps_question,
        status, scheduled_at, end_date, target_all_employees,
        created_at, updated_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      ON CONFLICT DO NOTHING
      RETURNING id`,
      [
        surveyId,
        orgId,
        'Q4 2025 Employee Engagement Survey',
        'Quarterly survey to measure employee satisfaction and engagement',
        'How likely are you to recommend this company as a place to work to a friend or colleague?',
        'active',
        scheduledAt.toISOString(),
        endDate.toISOString(),
        true, // Target all employees
        now.toISOString(),
        now.toISOString(),
      ]
    );

    if (surveyResult.rows.length > 0) {
      console.log(`✅ Created survey: Q4 2025 Employee Engagement Survey`);
      console.log(`   Survey ID: ${surveyId}`);
      console.log(`   Status: active`);
      console.log(`   Target: All employees`);
    } else {
      // Check if it already exists
      const existing = await client.query(
        'SELECT id, status FROM surveys WHERE title = $1 AND organization_id = $2',
        ['Q4 2025 Employee Engagement Survey', orgId]
      );
      if (existing.rows.length > 0) {
        console.log(`⚠️  Survey already exists: ${existing.rows[0].id} (status: ${existing.rows[0].status})`);
      }
    }

    console.log('🎉 Survey seeding completed!');
  } catch (error) {
    console.error('❌ Error seeding surveys:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

seedSurveys();

