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

async function removeDuplicateTemplateQuestions() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Get all templates
    const templatesResult = await client.query(
      'SELECT id, title FROM survey_templates ORDER BY title'
    );

    console.log(`\n📋 Processing ${templatesResult.rows.length} templates...\n`);

    let totalDuplicatesDeleted = 0;
    let templatesWithDuplicates = 0;

    for (const template of templatesResult.rows) {
      // Get all questions for this template
      const questionsResult = await client.query(
        `SELECT id, question, type, required, options, order_index, created_at
         FROM survey_template_questions
         WHERE template_id = $1
         ORDER BY order_index, created_at`,
        [template.id]
      );

      if (questionsResult.rows.length === 0) {
        continue;
      }

      // Find duplicates by normalized question text (case-insensitive, trimmed)
      const questionMap = new Map();
      const duplicates = [];

      for (const question of questionsResult.rows) {
        const normalizedQuestion = question.question.trim().toLowerCase();
        
        if (!questionMap.has(normalizedQuestion)) {
          questionMap.set(normalizedQuestion, [question]);
        } else {
          questionMap.get(normalizedQuestion).push(question);
        }
      }

      // Find groups with duplicates
      for (const [normalizedQuestion, questions] of questionMap.entries()) {
        if (questions.length > 1) {
          duplicates.push(questions);
        }
      }

      if (duplicates.length > 0) {
        templatesWithDuplicates++;
        let templateDuplicateCount = 0;

        console.log(`\n📝 Template: "${template.title}"`);
        console.log(`   Total questions: ${questionsResult.rows.length}`);

        for (const duplicateGroup of duplicates) {
          // Sort by order_index first, then created_at to keep the first one
          duplicateGroup.sort((a, b) => {
            if (a.order_index !== b.order_index) {
              return a.order_index - b.order_index;
            }
            return new Date(a.created_at) - new Date(b.created_at);
          });

          const keepQuestion = duplicateGroup[0];
          const deleteQuestions = duplicateGroup.slice(1);

          console.log(`   ⚠️  Duplicate question: "${keepQuestion.question.substring(0, 60)}..."`);
          console.log(`      Keeping: ${keepQuestion.id} (order: ${keepQuestion.order_index})`);
          console.log(`      Deleting: ${deleteQuestions.map(q => q.id).join(', ')}`);

          // Delete duplicate questions
          for (const questionToDelete of deleteQuestions) {
            await client.query(
              'DELETE FROM survey_template_questions WHERE id = $1',
              [questionToDelete.id]
            );
            templateDuplicateCount++;
            totalDuplicatesDeleted++;
          }
        }

        console.log(`   ✅ Deleted ${templateDuplicateCount} duplicate question(s)`);
      }
    }

    console.log(`\n🎉 Successfully processed ${templatesResult.rows.length} templates!`);
    console.log(`   Templates with duplicates: ${templatesWithDuplicates}`);
    console.log(`   Total duplicate questions deleted: ${totalDuplicatesDeleted}`);

  } catch (error) {
    console.error('❌ Error removing duplicate questions:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

removeDuplicateTemplateQuestions();

