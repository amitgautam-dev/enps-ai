/**
 * Script to assign random locations to users
 * Assigns a random location to each user that doesn't have a location assigned
 */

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

function getRandomElement(array) {
  return array[Math.floor(Math.random() * array.length)];
}

async function assignRandomLocations() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Get organization
    const orgResult = await client.query('SELECT id FROM organizations LIMIT 1');
    if (orgResult.rows.length === 0) {
      console.error('❌ No organization found.');
      process.exit(1);
    }
    const orgId = orgResult.rows[0].id;
    console.log(`✅ Using organization: ${orgId}`);

    // Get all locations
    const locationsResult = await client.query(
      'SELECT id, name FROM locations WHERE organization_id = $1',
      [orgId]
    );

    if (locationsResult.rows.length === 0) {
      console.error('❌ No locations found. Please run seed-locations.js first.');
      process.exit(1);
    }

    const locations = locationsResult.rows;
    console.log(`✅ Found ${locations.length} locations:`);
    locations.forEach(loc => {
      console.log(`   - ${loc.name}`);
    });

    // Get all users (optionally only those without locations)
    const usersResult = await client.query(
      `SELECT id, name, email, location_id 
       FROM users 
       WHERE organization_id = $1
       ORDER BY name`,
      [orgId]
    );

    if (usersResult.rows.length === 0) {
      console.log('⚠️  No users found.');
      return;
    }

    console.log(`\n📝 Assigning random locations to ${usersResult.rows.length} users:`);

    let assignedCount = 0;
    for (const user of usersResult.rows) {
      // Randomly select a location
      const randomLocation = getRandomElement(locations);
      
      await client.query(
        'UPDATE users SET location_id = $1 WHERE id = $2',
        [randomLocation.id, user.id]
      );

      console.log(`   ✅ ${user.name} (${user.email}) → ${randomLocation.name}`);
      assignedCount++;
    }

    // Show summary
    console.log(`\n📊 Location assignment summary:`);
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

    console.log(`\n🎉 Successfully assigned random locations to ${assignedCount} users!`);

  } catch (error) {
    console.error('❌ Error assigning locations:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

assignRandomLocations();

