/**
 * Seed script for locations
 * Creates sample locations for the organization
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

async function seedLocations() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Get organization
    const orgResult = await client.query('SELECT id FROM organizations LIMIT 1');
    if (orgResult.rows.length === 0) {
      console.error('❌ No organization found. Please run seed-data.js first.');
      process.exit(1);
    }
    const orgId = orgResult.rows[0].id;
    console.log(`✅ Using organization: ${orgId}`);

    // Create locations
    const locations = [
      {
        name: 'San Francisco, CA',
        address: '123 Market Street',
        city: 'San Francisco',
        state: 'California',
        country: 'USA',
        postalCode: '94105',
      },
      {
        name: 'New York, NY',
        address: '456 Broadway',
        city: 'New York',
        state: 'New York',
        country: 'USA',
        postalCode: '10013',
      },
      {
        name: 'Austin, TX',
        address: '789 Congress Avenue',
        city: 'Austin',
        state: 'Texas',
        country: 'USA',
        postalCode: '78701',
      },
      {
        name: 'Seattle, WA',
        address: '321 Pike Street',
        city: 'Seattle',
        state: 'Washington',
        country: 'USA',
        postalCode: '98101',
      },
      {
        name: 'Boston, MA',
        address: '654 Newbury Street',
        city: 'Boston',
        state: 'Massachusetts',
        country: 'USA',
        postalCode: '02116',
      },
    ];

    const locationIds = {};
    for (const location of locations) {
      const locationResult = await client.query(
        `INSERT INTO locations (id, organization_id, name, address, city, state, country, postal_code)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (organization_id, name) DO UPDATE SET
           address = EXCLUDED.address,
           city = EXCLUDED.city,
           state = EXCLUDED.state,
           country = EXCLUDED.country,
           postal_code = EXCLUDED.postal_code
         RETURNING id, name`,
        [
          uuidv4(),
          orgId,
          location.name,
          location.address,
          location.city,
          location.state,
          location.country,
          location.postalCode,
        ]
      );
      if (locationResult.rows.length > 0) {
        locationIds[location.name] = locationResult.rows[0].id;
        console.log(`✅ Created/Updated location: ${location.name}`);
      } else {
        // Get existing location
        const existing = await client.query(
          'SELECT id FROM locations WHERE organization_id = $1 AND name = $2',
          [orgId, location.name]
        );
        if (existing.rows.length > 0) {
          locationIds[location.name] = existing.rows[0].id;
          console.log(`⚠️  Location already exists: ${location.name}`);
        }
      }
    }

    // Optionally assign locations to users
    console.log('\n📝 Assigning locations to users...');
    
    // Assign San Francisco location to most users
    const sfLocationId = locationIds['San Francisco, CA'];
    if (sfLocationId) {
      const sfUsers = await client.query(
        `UPDATE users 
         SET location_id = $1 
         WHERE organization_id = $2 
         AND email IN ('admin@company.com', 'hr@company.com', 'manager@company.com', 'employee@company.com')
         AND location_id IS NULL`,
        [sfLocationId, orgId]
      );
      if (sfUsers.rowCount > 0) {
        console.log(`✅ Assigned ${sfUsers.rowCount} users to San Francisco, CA`);
      }
    }

    // Assign New York location to CEO
    const nyLocationId = locationIds['New York, NY'];
    if (nyLocationId) {
      const nyUsers = await client.query(
        `UPDATE users 
         SET location_id = $1 
         WHERE organization_id = $2 
         AND email = 'ceo@company.com'
         AND location_id IS NULL`,
        [nyLocationId, orgId]
      );
      if (nyUsers.rowCount > 0) {
        console.log(`✅ Assigned CEO to New York, NY`);
      }
    }

    // Get location user counts
    console.log('\n📊 Location summary:');
    const locationStats = await client.query(
      `SELECT l.name, COUNT(u.id) as user_count
       FROM locations l
       LEFT JOIN users u ON u.location_id = l.id
       WHERE l.organization_id = $1
       GROUP BY l.id, l.name
       ORDER BY l.name`,
      [orgId]
    );

    for (const stat of locationStats.rows) {
      console.log(`   ${stat.name}: ${stat.user_count} users`);
    }

    console.log('\n🎉 Location seed data created successfully!');

  } catch (error) {
    console.error('❌ Error seeding locations:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

seedLocations();

