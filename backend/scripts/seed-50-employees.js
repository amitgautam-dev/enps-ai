/**
 * Seed script to add 50 more employees to ACME company
 * All users will have 'employee' role
 */

import { Client } from 'pg';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  user: process.env.DB_USER || process.env.USER || 'amitgautam',
  password: process.env.DB_PASSWORD || 'Ingiyf2009',
  database: process.env.DB_NAME || 'enps_ai',
};

// List of first names for generating realistic employee names
const firstNames = [
  'Alex', 'Jordan', 'Taylor', 'Morgan', 'Casey', 'Riley', 'Avery', 'Quinn',
  'Blake', 'Cameron', 'Dakota', 'Emery', 'Finley', 'Harper', 'Hayden', 'Jamie',
  'Kai', 'Logan', 'Micah', 'Noah', 'Parker', 'Reese', 'River', 'Rowan',
  'Sage', 'Skylar', 'Tatum', 'Willow', 'Zion', 'Addison', 'Bailey', 'Brooklyn',
  'Carter', 'Chloe', 'Dylan', 'Emma', 'Ethan', 'Grace', 'Hunter', 'Isabella',
  'Jackson', 'Liam', 'Mason', 'Mia', 'Olivia', 'Sophia', 'William', 'Zoe',
  'Aiden', 'Charlotte'
];

// List of last names
const lastNames = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Wilson', 'Anderson', 'Thomas', 'Taylor',
  'Moore', 'Jackson', 'Martin', 'Lee', 'Thompson', 'White', 'Harris', 'Sanchez',
  'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker', 'Young', 'Allen', 'King',
  'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores', 'Green', 'Adams',
  'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell', 'Carter', 'Roberts',
  'Gomez', 'Phillips'
];

function generateRandomName() {
  const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
  const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
  return `${firstName} ${lastName}`;
}

async function seed50Employees() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Get ACME organization
    const orgResult = await client.query(
      "SELECT id, name FROM organizations WHERE name = 'Acme Corporation' LIMIT 1"
    );
    if (orgResult.rows.length === 0) {
      console.error('❌ ACME organization not found. Please run seed-data.js first.');
      process.exit(1);
    }
    const orgId = orgResult.rows[0].id;
    console.log(`✅ Found organization: ${orgResult.rows[0].name} (${orgId})`);

    // Get existing departments
    const deptResult = await client.query(
      'SELECT id, name FROM departments WHERE organization_id = $1',
      [orgId]
    );
    const departments = deptResult.rows;
    console.log(`✅ Found ${departments.length} departments`);

    // Get existing teams
    const teamResult = await client.query(
      'SELECT id, name, department_id FROM teams WHERE organization_id = $1',
      [orgId]
    );
    const teams = teamResult.rows;
    console.log(`✅ Found ${teams.length} teams`);

    // Get existing locations
    const locationResult = await client.query(
      'SELECT id, name FROM locations WHERE organization_id = $1',
      [orgId]
    );
    const locations = locationResult.rows;
    console.log(`✅ Found ${locations.length} locations`);

    // Get existing employee emails to avoid duplicates
    const existingEmailsResult = await client.query(
      "SELECT email FROM users WHERE organization_id = $1 AND email LIKE 'employee%@company.com'",
      [orgId]
    );
    const existingEmails = new Set(existingEmailsResult.rows.map(row => row.email));
    console.log(`✅ Found ${existingEmails.size} existing employee emails`);

    // Generate 50 employees
    const passwordHash = await bcrypt.hash('employee123', 12); // Default password for all
    let createdCount = 0;
    let skippedCount = 0;
    let employeeNumber = 1;

    for (let i = 0; i < 50; i++) {
      // Find next available employee number
      let email;
      do {
        email = `employee${employeeNumber}@company.com`;
        employeeNumber++;
      } while (existingEmails.has(email));

      const name = generateRandomName();
      
      // Randomly assign department (or null)
      const department = departments.length > 0 
        ? departments[Math.floor(Math.random() * departments.length)]
        : null;

      // Randomly assign team from the selected department (or null)
      let team = null;
      if (department && teams.length > 0) {
        const departmentTeams = teams.filter(t => t.department_id === department.id);
        if (departmentTeams.length > 0) {
          team = departmentTeams[Math.floor(Math.random() * departmentTeams.length)];
        }
      }

      // Randomly assign location (or null)
      const location = locations.length > 0
        ? locations[Math.floor(Math.random() * locations.length)]
        : null;

      try {
        const userResult = await client.query(
          `INSERT INTO users (id, organization_id, email, name, password_hash, role, 
                           department_id, team_id, location_id, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
           ON CONFLICT (organization_id, email) DO NOTHING
           RETURNING id, email`,
          [
            uuidv4(),
            orgId,
            email.toLowerCase(),
            name,
            passwordHash,
            'employee',
            department ? department.id : null,
            team ? team.id : null,
            location ? location.id : null,
            'active',
          ]
        );

        if (userResult.rows.length > 0) {
          createdCount++;
          console.log(`✅ Created employee ${createdCount}/50: ${name} (${email})`);
        } else {
          skippedCount++;
          console.log(`⚠️  Skipped duplicate: ${email}`);
        }
      } catch (error) {
        console.error(`❌ Error creating user ${email}:`, error.message);
        skippedCount++;
      }
    }

    console.log('\n📊 Summary:');
    console.log(`   Created: ${createdCount} employees`);
    console.log(`   Skipped: ${skippedCount} employees`);
    console.log(`\n📝 Default password for all employees: employee123`);

    // Show distribution by department
    if (departments.length > 0) {
      console.log('\n📊 Employee distribution by department:');
      for (const dept of departments) {
        const countResult = await client.query(
          `SELECT COUNT(*) as count FROM users 
           WHERE organization_id = $1 AND department_id = $2 AND role = 'employee'`,
          [orgId, dept.id]
        );
        console.log(`   ${dept.name}: ${countResult.rows[0].count} employees`);
      }
    }

    // Show distribution by location
    if (locations.length > 0) {
      console.log('\n📊 Employee distribution by location:');
      for (const loc of locations) {
        const countResult = await client.query(
          `SELECT COUNT(*) as count FROM users 
           WHERE organization_id = $1 AND location_id = $2 AND role = 'employee'`,
          [orgId, loc.id]
        );
        console.log(`   ${loc.name}: ${countResult.rows[0].count} employees`);
      }
    }

    console.log('\n🎉 Successfully seeded 50 employees!');

  } catch (error) {
    console.error('❌ Error seeding employees:', error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

seed50Employees();






