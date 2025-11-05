import pg from 'pg';
import bcrypt from 'bcrypt';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import 'dotenv/config';

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || 'amitgautam',
  password: process.env.DB_PASSWORD || 'Ingiyf2009',
  database: process.env.DB_NAME || 'enps_ai',
});

async function seedSiteAdmin() {
  try {
    console.log('🌱 Seeding site admin user...');

    // Hash password
    const passwordHash = await bcrypt.hash('siteadmin123', 12);

    // Insert site admin user
    const result = await pool.query(
      `INSERT INTO site_admin_users (email, name, password_hash, role, status)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash, updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      ['siteadmin@enps-ai.com', 'Site Administrator', passwordHash, 'super_admin', 'active']
    );

    if (result.rows.length > 0) {
      console.log('✅ Site admin user created/updated:', result.rows[0].email);
    }

    // Insert default system settings
    const defaultSettings = [
      {
        key: 'site_name',
        value: JSON.stringify({ value: 'eNPS AI' }),
        description: 'Site name',
      },
      {
        key: 'site_description',
        value: JSON.stringify({ value: 'AI-driven Employee Net Promoter Score Platform' }),
        description: 'Site description',
      },
      {
        key: 'support_email',
        value: JSON.stringify({ value: 'support@enps-ai.com' }),
        description: 'Support email address',
      },
      {
        key: 'max_file_size',
        value: JSON.stringify({ value: 10 }),
        description: 'Maximum file upload size in MB',
      },
      {
        key: 'allowed_file_types',
        value: JSON.stringify({ value: ['pdf', 'doc', 'docx', 'jpg', 'png'] }),
        description: 'Allowed file types for uploads',
      },
      {
        key: 'session_timeout',
        value: JSON.stringify({ value: 24 }),
        description: 'Session timeout in hours',
      },
      {
        key: 'maintenance_mode',
        value: JSON.stringify({ value: false }),
        description: 'Maintenance mode flag',
      },
      {
        key: 'registration_enabled',
        value: JSON.stringify({ value: true }),
        description: 'Whether new tenant registration is enabled',
      },
      {
        key: 'email_verification_required',
        value: JSON.stringify({ value: true }),
        description: 'Whether email verification is required',
      },
      {
        key: 'default_tenant_plan',
        value: JSON.stringify({ value: 'basic' }),
        description: 'Default plan for new tenants',
      },
    ];

    for (const setting of defaultSettings) {
      await pool.query(
        `INSERT INTO system_settings (setting_key, setting_value, description)
         VALUES ($1, $2, $3)
         ON CONFLICT (setting_key) DO UPDATE
         SET setting_value = EXCLUDED.setting_value, updated_at = CURRENT_TIMESTAMP`,
        [setting.key, setting.value, setting.description]
      );
    }

    console.log('✅ Default system settings created/updated');

    console.log('\n✅ Site admin seeding completed!');
    console.log('📧 Email: siteadmin@enps-ai.com');
    console.log('🔑 Password: siteadmin123');

    await pool.end();
  } catch (error) {
    console.error('❌ Error seeding site admin:', error);
    await pool.end();
    process.exit(1);
  }
}

seedSiteAdmin();

