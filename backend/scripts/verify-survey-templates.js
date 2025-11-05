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

async function verifyTemplates() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database\n');

    // Check templates
    const templatesResult = await client.query(`
      SELECT id, title, category, is_active, usage_count 
      FROM survey_templates 
      ORDER BY category, title
    `);

    console.log(`📊 Total Templates: ${templatesResult.rows.length}\n`);
    
    console.log('Survey Templates:');
    console.log('─'.repeat(80));
    templatesResult.rows.forEach((template, index) => {
      console.log(`${index + 1}. ${template.title}`);
      console.log(`   Category: ${template.category} | Active: ${template.is_active} | Usage: ${template.usage_count}`);
    });

    // Check questions per template
    const questionsResult = await client.query(`
      SELECT 
        st.title,
        COUNT(stq.id) as question_count
      FROM survey_templates st
      LEFT JOIN survey_template_questions stq ON st.id = stq.template_id
      GROUP BY st.id, st.title
      ORDER BY st.category, st.title
    `);

    console.log('\n─'.repeat(80));
    console.log('\nQuestions per Template:');
    questionsResult.rows.forEach((row) => {
      console.log(`  ${row.title}: ${row.question_count} question(s)`);
    });

    // Summary stats
    const statsResult = await client.query(`
      SELECT 
        COUNT(*) as total_templates,
        COUNT(*) FILTER (WHERE is_active = true) as active_templates,
        COUNT(DISTINCT category) as unique_categories,
        SUM(usage_count) as total_usage
      FROM survey_templates
    `);

    console.log('\n─'.repeat(80));
    console.log('\nSummary Statistics:');
    const stats = statsResult.rows[0];
    console.log(`  Total Templates: ${stats.total_templates}`);
    console.log(`  Active Templates: ${stats.active_templates}`);
    console.log(`  Unique Categories: ${stats.unique_categories}`);
    console.log(`  Total Usage Count: ${stats.total_usage || 0}`);

    await client.end();
    console.log('\n✅ Verification completed!');
  } catch (error) {
    console.error('❌ Error verifying templates:', error.message);
    await client.end().catch(() => {});
    process.exit(1);
  }
}

verifyTemplates();

