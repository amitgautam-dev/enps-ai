/**
 * Migration script to add indexes for locations table
 * Adds indexes for better query performance on location-related queries
 */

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

async function migrate() {
  const client = new Client(dbConfig);
  
  try {
    await client.connect();
    console.log('✅ Connected to database');

    await client.query('BEGIN');

    console.log('Checking if locations table exists...');
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'locations'
      )
    `);

    if (!tableCheck.rows[0].exists) {
      console.log('⚠️  Locations table does not exist. Creating it...');
      await client.query(`
        CREATE TABLE IF NOT EXISTS locations (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
          name VARCHAR(255) NOT NULL,
          address TEXT,
          city VARCHAR(255),
          state VARCHAR(255),
          country VARCHAR(255) DEFAULT 'USA',
          postal_code VARCHAR(20),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(organization_id, name)
        )
      `);
      console.log('✅ Created locations table');
    } else {
      console.log('✅ Locations table already exists');
    }

    console.log('Checking for existing indexes...');
    const indexCheck = await client.query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE tablename = 'locations'
    `);

    const existingIndexes = indexCheck.rows.map(row => row.indexname);

    // Add index on organization_id if it doesn't exist
    if (!existingIndexes.some(idx => idx.includes('organization_id'))) {
      console.log('Adding index on organization_id...');
      await client.query(`
        CREATE INDEX IF NOT EXISTS idx_locations_organization_id 
        ON locations(organization_id)
      `);
      console.log('✅ Added index idx_locations_organization_id');
    } else {
      console.log('✅ Index on organization_id already exists');
    }

    // Add index on users.location_id if it doesn't exist
    console.log('Checking for users.location_id index...');
    const usersIndexCheck = await client.query(`
      SELECT indexname 
      FROM pg_indexes 
      WHERE tablename = 'users' AND indexname LIKE '%location%'
    `);

    if (usersIndexCheck.rows.length === 0) {
      console.log('Adding index on users.location_id...');
      await client.query(`
        CREATE INDEX IF NOT EXISTS idx_users_location_id 
        ON users(location_id)
      `);
      console.log('✅ Added index idx_users_location_id');
    } else {
      console.log('✅ Index on users.location_id already exists');
    }

    // Ensure updated_at trigger exists
    console.log('Checking for updated_at trigger...');
    const triggerCheck = await client.query(`
      SELECT trigger_name 
      FROM information_schema.triggers 
      WHERE event_object_table = 'locations' 
      AND trigger_name = 'update_locations_updated_at'
    `);

    if (triggerCheck.rows.length === 0) {
      console.log('Creating updated_at trigger function if it doesn\'t exist...');
      await client.query(`
        CREATE OR REPLACE FUNCTION update_updated_at_column()
        RETURNS TRIGGER AS $$
        BEGIN
            NEW.updated_at = CURRENT_TIMESTAMP;
            RETURN NEW;
        END;
        $$ language 'plpgsql'
      `);

      console.log('Adding updated_at trigger...');
      await client.query(`
        CREATE TRIGGER update_locations_updated_at 
        BEFORE UPDATE ON locations 
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()
      `);
      console.log('✅ Added updated_at trigger');
    } else {
      console.log('✅ updated_at trigger already exists');
    }

    await client.query('COMMIT');
    console.log('🎉 Migration completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('❌ Migration failed:', error.message);
    throw error;
  } finally {
    await client.end();
  }
}

migrate().catch((error) => {
  console.error(error);
  process.exit(1);
});

