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

const ORGANIZATION_ID = '03055dad-d64c-47bb-ba2b-dddaa300e458';

async function deleteOrganization() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to PostgreSQL database');

    // Start transaction
    await client.query('BEGIN');

    console.log(`\n🗑️  Deleting organization ${ORGANIZATION_ID} and all related data...\n`);

    // Delete in order to respect foreign key constraints
    // Tables with ON DELETE CASCADE will be automatically deleted when we delete the organization,
    // but we'll delete explicitly to show what's being removed

    // 1. Delete chat messages (references chat_conversations)
    const chatMessagesResult = await client.query(
      `DELETE FROM chat_messages WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${chatMessagesResult.rowCount} chat messages`);

    // 2. Delete chat conversations
    const chatConversationsResult = await client.query(
      `DELETE FROM chat_conversations WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${chatConversationsResult.rowCount} chat conversations`);

    // 3. Delete AI access permissions
    const aiAccessResult = await client.query(
      `DELETE FROM ai_access_permissions WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${aiAccessResult.rowCount} AI access permissions`);

    // 4. Delete survey response answers (references survey_responses)
    const surveyResponseAnswersResult = await client.query(
      `DELETE FROM survey_response_answers 
       WHERE response_id IN (
         SELECT id FROM survey_responses WHERE organization_id = $1
       )`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${surveyResponseAnswersResult.rowCount} survey response answers`);

    // 5. Delete sentiment analysis (references survey_responses)
    const sentimentAnalysisResult = await client.query(
      `DELETE FROM sentiment_analysis 
       WHERE response_id IN (
         SELECT id FROM survey_responses WHERE organization_id = $1
       )`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${sentimentAnalysisResult.rowCount} sentiment analysis records`);

    // 6. Delete survey responses
    const surveyResponsesResult = await client.query(
      `DELETE FROM survey_responses WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${surveyResponsesResult.rowCount} survey responses`);

    // 7. Delete custom questions (references surveys)
    const customQuestionsResult = await client.query(
      `DELETE FROM custom_questions 
       WHERE survey_id IN (
         SELECT id FROM surveys WHERE organization_id = $1
       )`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${customQuestionsResult.rowCount} custom questions`);

    // 8. Delete surveys
    const surveysResult = await client.query(
      `DELETE FROM surveys WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${surveysResult.rowCount} surveys`);

    // 9. Delete insights
    const insightsResult = await client.query(
      `DELETE FROM insights WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${insightsResult.rowCount} insights`);

    // 10. Delete AI token usage
    const aiTokenUsageResult = await client.query(
      `DELETE FROM ai_token_usage WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${aiTokenUsageResult.rowCount} AI token usage records`);

    // 11. Delete analytics snapshots
    const sentimentSnapshotsResult = await client.query(
      `DELETE FROM sentiment_analysis_snapshots WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${sentimentSnapshotsResult.rowCount} sentiment analysis snapshots`);

    const predictiveSnapshotsResult = await client.query(
      `DELETE FROM predictive_analytics_snapshots WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${predictiveSnapshotsResult.rowCount} predictive analytics snapshots`);

    // 12. Delete user invitations
    const userInvitationsResult = await client.query(
      `DELETE FROM user_invitations WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${userInvitationsResult.rowCount} user invitations`);

    // 13. Delete teams (will cascade from departments, but delete explicitly)
    const teamsResult = await client.query(
      `DELETE FROM teams WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${teamsResult.rowCount} teams`);

    // 14. Delete departments
    const departmentsResult = await client.query(
      `DELETE FROM departments WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${departmentsResult.rowCount} departments`);

    // 15. Delete locations
    const locationsResult = await client.query(
      `DELETE FROM locations WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${locationsResult.rowCount} locations`);

    // 16. Delete users (this will also clean up manager references in departments/teams)
    const usersResult = await client.query(
      `DELETE FROM users WHERE organization_id = $1`,
      [ORGANIZATION_ID]
    );
    console.log(`   ✅ Deleted ${usersResult.rowCount} users`);

    // 17. Finally, delete the organization itself
    const organizationResult = await client.query(
      `DELETE FROM organizations WHERE id = $1`,
      [ORGANIZATION_ID]
    );

    if (organizationResult.rowCount === 0) {
      console.log(`\n⚠️  Organization ${ORGANIZATION_ID} not found`);
      await client.query('ROLLBACK');
    } else {
      console.log(`   ✅ Deleted organization: ${ORGANIZATION_ID}`);
      
      // Commit transaction
      await client.query('COMMIT');
      console.log(`\n🎉 Successfully deleted organization ${ORGANIZATION_ID} and all related data!`);
    }

    await client.end();
  } catch (error) {
    console.error('❌ Error deleting organization:', error);
    try {
      await client.query('ROLLBACK');
      console.log('   Transaction rolled back');
    } catch (rollbackError) {
      console.error('   Error rolling back transaction:', rollbackError);
    }
    await client.end().catch(() => {});
    process.exit(1);
  }
}

deleteOrganization();






