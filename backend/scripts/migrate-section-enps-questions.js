/**
 * Migration script to create custom_question entries for section eNPS questions
 * for existing surveys that don't have them yet
 */

import { Client } from 'pg';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';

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

    // Find all sections with eNPS questions that don't have a corresponding custom_question
    const sectionsResult = await client.query(`
      SELECT s.id as section_id, s.survey_id, s.enps_question
      FROM survey_sections s
      WHERE s.enps_question IS NOT NULL 
        AND s.enps_question != ''
        AND NOT EXISTS (
          SELECT 1 
          FROM custom_questions cq 
          WHERE cq.section_id = s.id 
            AND cq.order_index = -1
        )
    `);

    console.log(`Found ${sectionsResult.rows.length} sections needing eNPS question entries`);

    let createdCount = 0;
    for (const section of sectionsResult.rows) {
      const questionId = uuidv4();
      await client.query(
        `INSERT INTO custom_questions (id, survey_id, section_id, question, type, required, order_index)
         VALUES ($1, $2, $3, $4, 'rating', true, -1)`,
        [
          questionId,
          section.survey_id,
          section.section_id,
          section.enps_question,
        ]
      );
      createdCount++;
      console.log(`  Created eNPS question for section ${section.section_id}`);
    }

    console.log(`✅ Created ${createdCount} section eNPS question entries`);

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

