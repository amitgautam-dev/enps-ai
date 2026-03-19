/**
 * Seed script to add schedules and reviews using the B2B SaaS templates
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

async function seedPerformanceReviewsData() {
  const client = new Client(dbConfig);

  try {
    await client.connect();
    console.log('✅ Connected to database');

    // Get organization
    const orgResult = await client.query(
      "SELECT id, name FROM organizations LIMIT 1"
    );
    if (orgResult.rows.length === 0) {
      console.error('❌ No organization found. Please run seed-data.js first.');
      process.exit(1);
    }
    const orgId = orgResult.rows[0].id;
    console.log(`✅ Found organization: ${orgResult.rows[0].name} (${orgId})`);

    // Get users
    const usersResult = await client.query(
      'SELECT id, name, email, role, is_department_manager, is_team_manager FROM users WHERE organization_id = $1 ORDER BY role, name',
      [orgId]
    );
    const users = usersResult.rows;
    console.log(`✅ Found ${users.length} users`);

    if (users.length === 0) {
      console.error('❌ No users found. Please seed users first.');
      process.exit(1);
    }

    // Find users by role
    const employees = users.filter(u => u.role === 'employee');
    const managers = users.filter(u => u.role === 'manager' || u.is_department_manager || u.is_team_manager);
    const hrUsers = users.filter(u => u.role === 'hr');
    const ceoUsers = users.filter(u => u.role === 'ceo');
    const adminUsers = users.filter(u => u.role === 'admin');

    const hrManager = hrUsers[0] || adminUsers[0] || users[0];
    const ceo = ceoUsers[0] || adminUsers[0] || users[0];
    const admin = adminUsers[0] || users[0];

    console.log(`✅ Found ${employees.length} employees, ${managers.length} managers, ${hrUsers.length} HR, ${ceoUsers.length} CEO`);

    // Get B2B SaaS templates
    const templatesResult = await client.query(
      'SELECT id, name FROM performance_review_templates WHERE organization_id = $1 AND is_active = true ORDER BY name',
      [orgId]
    );
    const templates = templatesResult.rows;
    
    if (templates.length === 0) {
      console.error('❌ No templates found. Please run seed-performance-reviews-b2b.js first.');
      process.exit(1);
    }
    
    console.log(`✅ Found ${templates.length} templates`);
    
    // Use General template or first available
    const generalTemplate = templates.find(t => t.name.includes('General')) || templates[0];
    const engineerTemplate = templates.find(t => t.name.includes('Engineer')) || templates[0];
    const salesTemplate = templates.find(t => t.name.includes('Executive') || t.name.includes('Sales')) || templates[0];

    // ==================== CREATE SCHEDULES ====================

    console.log('\n📅 Creating performance review schedules...');

    const today = new Date();
    const schedules = [];

    // Create quarterly schedules for first 8 employees
    for (let i = 0; i < Math.min(8, employees.length); i++) {
      const employee = employees[i];
      const manager = managers[i % managers.length] || hrManager;
      
      const startDate = new Date(today);
      startDate.setMonth(startDate.getMonth() - (i * 3)); // Stagger start dates

      const scheduleId = uuidv4();
      await client.query(
        `INSERT INTO performance_review_schedules
         (id, organization_id, employee_id, template_id, frequency, start_date, reporting_manager_id, hr_manager_id, created_by, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          scheduleId,
          orgId,
          employee.id,
          generalTemplate.id,
          'quarterly',
          startDate.toISOString().split('T')[0],
          manager.id,
          hrManager.id,
          admin.id,
          true
        ]
      );
      schedules.push({ id: scheduleId, employeeId: employee.id, templateId: generalTemplate.id, managerId: manager.id });
    }

    // Create annual schedules for next 5 employees
    for (let i = 8; i < Math.min(13, employees.length); i++) {
      const employee = employees[i];
      const manager = managers[i % managers.length] || hrManager;
      
      const startDate = new Date(today);
      startDate.setFullYear(startDate.getFullYear() - 1);

      const scheduleId = uuidv4();
      await client.query(
        `INSERT INTO performance_review_schedules
         (id, organization_id, employee_id, template_id, frequency, start_date, reporting_manager_id, hr_manager_id, created_by, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          scheduleId,
          orgId,
          employee.id,
          generalTemplate.id,
          'annually',
          startDate.toISOString().split('T')[0],
          manager.id,
          hrManager.id,
          admin.id,
          true
        ]
      );
      schedules.push({ id: scheduleId, employeeId: employee.id, templateId: generalTemplate.id, managerId: manager.id });
    }

    console.log(`✅ Created ${schedules.length} performance review schedules`);

    // ==================== CREATE REVIEW INSTANCES ====================

    console.log('\n📝 Creating performance review instances...');

    // Get all KPIs for the general template
    const kpisResult = await client.query(
      `SELECT kpi.id, kpi.kra_id, kpi.name
       FROM performance_review_kpis kpi
       JOIN performance_review_kras kra ON kpi.kra_id = kra.id
       WHERE kra.template_id = $1
       ORDER BY kra.order_index, kpi.order_index`,
      [generalTemplate.id]
    );
    const kpis = kpisResult.rows;

    let employeeIndex = 0;
    
    if (kpis.length === 0) {
      console.log('⚠️  No KPIs found for template, skipping review instances');
    } else {
      // Create reviews in different stages
      const reviewStatuses = [
        { status: 'employee_pending', count: 3 },
        { status: 'employee_submitted', count: 3 },
        { status: 'manager_submitted', count: 2 },
        { status: 'hr_submitted', count: 1 },
        { status: 'completed', count: 3 },
      ];
      for (const statusConfig of reviewStatuses) {
        for (let i = 0; i < statusConfig.count && employeeIndex < employees.length && employeeIndex < schedules.length; i++) {
          const employee = employees[employeeIndex];
          const schedule = schedules[employeeIndex];
          
          const reviewPeriodStart = new Date(today);
          reviewPeriodStart.setMonth(reviewPeriodStart.getMonth() - 3);
          const reviewPeriodEnd = new Date(today);

          const reviewId = uuidv4();
          await client.query(
            `INSERT INTO performance_reviews
             (id, schedule_id, organization_id, employee_id, template_id, review_period_start, review_period_end, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              reviewId,
              schedule.id,
              orgId,
              employee.id,
              schedule.templateId,
              reviewPeriodStart.toISOString().split('T')[0],
              reviewPeriodEnd.toISOString().split('T')[0],
              statusConfig.status
            ]
          );

          // Add timestamps based on status
          if (statusConfig.status !== 'employee_pending') {
            await client.query(
              `UPDATE performance_reviews SET employee_submitted_at = CURRENT_TIMESTAMP - INTERVAL '${7 - employeeIndex} days' WHERE id = $1`,
              [reviewId]
            );
          }
          if (['manager_submitted', 'hr_submitted', 'completed'].includes(statusConfig.status)) {
            await client.query(
              `UPDATE performance_reviews SET manager_submitted_at = CURRENT_TIMESTAMP - INTERVAL '${5 - employeeIndex} days' WHERE id = $1`,
              [reviewId]
            );
          }
          if (['hr_submitted', 'completed'].includes(statusConfig.status)) {
            await client.query(
              `UPDATE performance_reviews SET hr_submitted_at = CURRENT_TIMESTAMP - INTERVAL '${3 - employeeIndex} days' WHERE id = $1`,
              [reviewId]
            );
          }
          if (statusConfig.status === 'completed') {
            await client.query(
              `UPDATE performance_reviews SET ceo_submitted_at = CURRENT_TIMESTAMP - INTERVAL '${1 - employeeIndex} days', completed_at = CURRENT_TIMESTAMP - INTERVAL '${1 - employeeIndex} days' WHERE id = $1`,
              [reviewId]
            );
          }

          // Create assessments based on status
          if (statusConfig.status !== 'employee_pending') {
            // Employee assessment
            for (const kpi of kpis) {
              const assessmentId = uuidv4();
              const score = 6 + Math.random() * 3; // Score between 6-9
              await client.query(
                `INSERT INTO performance_review_assessments
                 (id, review_id, kpi_id, assessor_role, assessor_id, score, comments, submitted_at)
                 VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP - INTERVAL '${7 - employeeIndex} days')`,
                [
                  assessmentId,
                  reviewId,
                  kpi.id,
                  'employee',
                  employee.id,
                  Math.round(score * 10) / 10,
                  `Employee self-assessment: Demonstrating strong performance in ${kpi.name.toLowerCase()}.`
                ]
              );
            }
          }

          if (['manager_submitted', 'hr_submitted', 'completed'].includes(statusConfig.status)) {
            // Manager assessment
            for (const kpi of kpis) {
              const existing = await client.query(
                'SELECT id FROM performance_review_assessments WHERE review_id = $1 AND kpi_id = $2 AND assessor_role = $3',
                [reviewId, kpi.id, 'manager']
              );
              
              if (existing.rows.length === 0) {
                const assessmentId = uuidv4();
                const score = 5.5 + Math.random() * 3.5; // Score between 5.5-9
                await client.query(
                  `INSERT INTO performance_review_assessments
                   (id, review_id, kpi_id, assessor_role, assessor_id, score, comments, submitted_at)
                   VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP - INTERVAL '${5 - employeeIndex} days')`,
                  [
                    assessmentId,
                    reviewId,
                    kpi.id,
                    'manager',
                    schedule.managerId,
                    Math.round(score * 10) / 10,
                    `Manager assessment: Good progress in ${kpi.name.toLowerCase()}, with room for continued growth.`
                  ]
                );
              }
            }
          }

          if (['hr_submitted', 'completed'].includes(statusConfig.status)) {
            // HR assessment
            for (const kpi of kpis) {
              const existing = await client.query(
                'SELECT id FROM performance_review_assessments WHERE review_id = $1 AND kpi_id = $2 AND assessor_role = $3',
                [reviewId, kpi.id, 'hr']
              );
              
              if (existing.rows.length === 0) {
                const assessmentId = uuidv4();
                const score = 6 + Math.random() * 3; // Score between 6-9
                await client.query(
                  `INSERT INTO performance_review_assessments
                   (id, review_id, kpi_id, assessor_role, assessor_id, score, comments, submitted_at)
                   VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP - INTERVAL '${3 - employeeIndex} days')`,
                  [
                    assessmentId,
                    reviewId,
                    kpi.id,
                    'hr',
                    hrManager.id,
                    Math.round(score * 10) / 10,
                    `HR assessment: Consistent performance in ${kpi.name.toLowerCase()}.`
                  ]
                );
              }
            }
          }

          if (statusConfig.status === 'completed') {
            // CEO assessment
            for (const kpi of kpis) {
              const existing = await client.query(
                'SELECT id FROM performance_review_assessments WHERE review_id = $1 AND kpi_id = $2 AND assessor_role = $3',
                [reviewId, kpi.id, 'ceo']
              );
              
              if (existing.rows.length === 0) {
                const assessmentId = uuidv4();
                const score = 6.5 + Math.random() * 2.5; // Score between 6.5-9
                await client.query(
                  `INSERT INTO performance_review_assessments
                   (id, review_id, kpi_id, assessor_role, assessor_id, score, comments, submitted_at)
                   VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP - INTERVAL '${1 - employeeIndex} days')`,
                  [
                    assessmentId,
                    reviewId,
                    kpi.id,
                    'ceo',
                    ceo.id,
                    Math.round(score * 10) / 10,
                    `CEO assessment: Strong contribution in ${kpi.name.toLowerCase()}.`
                  ]
                );
              }
            }
          }

          employeeIndex++;
        }
      }

      console.log(`✅ Created ${employeeIndex} performance review instances in various stages`);
    }

    await client.end();
    console.log('\n🎉 Performance reviews data seeded successfully!');
    console.log(`\n📊 Summary:`);
    console.log(`   - ${schedules.length} Schedules created`);
    console.log(`   - ${employeeIndex} Review instances created in various workflow stages`);
  } catch (error) {
    console.error('❌ Error seeding performance reviews data:', error.message);
    console.error(error);
    await client.end().catch(() => {});
    process.exit(1);
  }
}

seedPerformanceReviewsData();

