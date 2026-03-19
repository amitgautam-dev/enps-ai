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

async function checkTemplates() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    const result = await client.query(
      `SELECT t.id, t.name, COUNT(DISTINCT k.id) as kra_count, COUNT(DISTINCT kpi.id) as kpi_count
       FROM performance_review_templates t
       LEFT JOIN performance_review_kras k ON t.id = k.template_id
       LEFT JOIN performance_review_kpis kpi ON k.id = kpi.kra_id
       GROUP BY t.id, t.name
       ORDER BY t.name`
    );

    console.log('\n📋 Templates and their KRAs/KPIs:');
    result.rows.forEach(row => {
      console.log(`  ${row.name}: ${row.kra_count} KRAs, ${row.kpi_count} KPIs`);
    });

    await client.end();
  } catch (error) {
    console.error('❌ Error:', error.message);
    await client.end().catch(() => {});
    process.exit(1);
  }
}

checkTemplates();

