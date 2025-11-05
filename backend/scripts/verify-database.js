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

async function verifyDatabase() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database\n');

    // Get all tables
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);

    console.log('📋 Tables created:');
    tablesResult.rows.forEach((row, index) => {
      console.log(`   ${index + 1}. ${row.table_name}`);
    });

    // Get counts
    console.log('\n📊 Data counts:');
    
    const orgCount = await client.query('SELECT COUNT(*) FROM organizations');
    console.log(`   Organizations: ${orgCount.rows[0].count}`);

    const userCount = await client.query('SELECT COUNT(*) FROM users');
    console.log(`   Users: ${userCount.rows[0].count}`);

    const deptCount = await client.query('SELECT COUNT(*) FROM departments');
    console.log(`   Departments: ${deptCount.rows[0].count}`);

    const teamCount = await client.query('SELECT COUNT(*) FROM teams');
    console.log(`   Teams: ${teamCount.rows[0].count}`);

    const surveyCount = await client.query('SELECT COUNT(*) FROM surveys');
    console.log(`   Surveys: ${surveyCount.rows[0].count}`);

    // Get indexes
    const indexesResult = await client.query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE schemaname = 'public' 
      ORDER BY indexname
    `);

    console.log(`\n🔍 Indexes created: ${indexesResult.rows.length}`);
    indexesResult.rows.slice(0, 10).forEach(row => {
      console.log(`   - ${row.indexname}`);
    });
    if (indexesResult.rows.length > 10) {
      console.log(`   ... and ${indexesResult.rows.length - 10} more`);
    }

    console.log('\n✅ Database verification complete!');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

verifyDatabase();

