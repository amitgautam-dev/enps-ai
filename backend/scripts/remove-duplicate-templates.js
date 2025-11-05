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

async function removeDuplicateTemplates() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Find duplicates by title (case-insensitive)
    console.log('📝 Finding duplicate templates...');
    const duplicatesResult = await client.query(`
      SELECT 
        LOWER(TRIM(title)) as normalized_title,
        COUNT(*) as count,
        array_agg(id ORDER BY created_at) as ids,
        array_agg(title ORDER BY created_at) as titles
      FROM survey_templates
      GROUP BY LOWER(TRIM(title))
      HAVING COUNT(*) > 1
      ORDER BY normalized_title
    `);

    if (duplicatesResult.rows.length === 0) {
      console.log('✅ No duplicate templates found!');
      return;
    }

    console.log(`\n🔍 Found ${duplicatesResult.rows.length} duplicate template groups:\n`);

    let totalDeleted = 0;

    for (const row of duplicatesResult.rows) {
      const ids = row.ids;
      const titles = row.titles;
      const count = parseInt(row.count);

      console.log(`\n📋 Duplicate: "${titles[0]}"`);
      console.log(`   Found ${count} copies (IDs: ${ids.join(', ')})`);

      // Keep the first one (oldest by created_at), delete the rest
      const idsToDelete = ids.slice(1);
      
      console.log(`   Keeping: ${ids[0]} (oldest)`);
      console.log(`   Deleting: ${idsToDelete.join(', ')}`);

      // Delete associated questions first (due to foreign key constraint)
      for (const idToDelete of idsToDelete) {
        await client.query(
          'DELETE FROM survey_template_questions WHERE template_id = $1',
          [idToDelete]
        );
      }

      // Delete duplicate templates
      for (const idToDelete of idsToDelete) {
        await client.query(
          'DELETE FROM survey_templates WHERE id = $1',
          [idToDelete]
        );
        totalDeleted++;
      }

      console.log(`   ✅ Deleted ${idsToDelete.length} duplicate(s)`);
    }

    console.log(`\n🎉 Successfully deleted ${totalDeleted} duplicate template(s)!`);
    console.log(`   Kept ${duplicatesResult.rows.length} unique template(s)`);

  } catch (error) {
    console.error('❌ Error removing duplicates:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

removeDuplicateTemplates();

