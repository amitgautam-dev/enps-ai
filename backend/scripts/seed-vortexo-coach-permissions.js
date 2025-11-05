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

async function seedVortexoCoachPermissions() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    await client.query('BEGIN');

    // Get all admin users
    const adminUsers = await client.query(
      `SELECT id, organization_id, email, name
       FROM users
       WHERE role = 'admin' AND status = 'active'`
    );

    if (adminUsers.rows.length === 0) {
      console.log('⚠️  No admin users found in database');
      await client.query('COMMIT');
      return;
    }

    console.log(`📋 Found ${adminUsers.rows.length} admin user(s)`);

    // Grant Vortexo Coach access to all admin users
    let grantedCount = 0;
    for (const adminUser of adminUsers.rows) {
      try {
        const result = await client.query(
          `INSERT INTO ai_access_permissions (user_id, organization_id, service_id, granted_by, granted_at)
           VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
           ON CONFLICT (user_id, organization_id, service_id) DO UPDATE
           SET granted_by = $4, granted_at = CURRENT_TIMESTAMP
           RETURNING id`,
          [adminUser.id, adminUser.organization_id, 'vortexo-coach', adminUser.id]
        );

        if (result.rows.length > 0) {
          console.log(`✅ Granted Vortexo Coach access to: ${adminUser.email} (${adminUser.name})`);
          grantedCount++;
        }
      } catch (error) {
        console.error(`❌ Error granting access to ${adminUser.email}:`, error.message);
      }
    }

    // Also grant access to other AI services for admin users
    const aiServices = ['sentiment-analysis', 'ai-insights', 'predictive-analytics'];
    
    for (const serviceId of aiServices) {
      for (const adminUser of adminUsers.rows) {
        try {
          await client.query(
            `INSERT INTO ai_access_permissions (user_id, organization_id, service_id, granted_by, granted_at)
             VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
             ON CONFLICT (user_id, organization_id, service_id) DO NOTHING`,
            [adminUser.id, adminUser.organization_id, serviceId, adminUser.id]
          );
        } catch (error) {
          // Ignore errors for existing permissions
        }
      }
    }

    console.log(`✅ Granted access to other AI services for ${adminUsers.rows.length} admin user(s)`);

    await client.query('COMMIT');
    console.log(`\n🎉 Successfully granted Vortexo Coach access to ${grantedCount} admin user(s)!`);
    
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('❌ Error seeding Vortexo Coach permissions:', error);
    throw error;
  } finally {
    await client.end();
  }
}

seedVortexoCoachPermissions().catch((error) => {
  console.error(error);
  process.exit(1);
});

