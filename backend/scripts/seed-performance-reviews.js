/**
 * Seed script to add test data for Performance Reviews module
 * Creates templates, schedules, reviews, and assessments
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

async function seedPerformanceReviews() {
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
      'SELECT id, name, email, role FROM users WHERE organization_id = $1 ORDER BY role, name',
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

    // ==================== CREATE TEMPLATES ====================

    console.log('\n📋 Creating B2B SaaS performance review templates...');

    // Delete existing templates to recreate with B2B SaaS focus
    await client.query(
      'DELETE FROM performance_review_templates WHERE organization_id = $1',
      [orgId]
    );
    console.log('🗑️  Cleared existing templates to create B2B SaaS-focused ones');

    let template1Id, template2Id, template3Id, template4Id, template5Id;
      // Template 1: Software Engineer Performance Review
      template1Id = uuidv4();
      await client.query(
        `INSERT INTO performance_review_templates (id, organization_id, name, description, created_by, is_active)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          template1Id,
          orgId,
          'Software Engineer Performance Review',
          'Comprehensive performance review template for software engineers covering technical skills, collaboration, and delivery',
          admin.id,
          true
        ]
      );

      // KRA 1: Technical Skills
      const kra1Id = uuidv4();
      await client.query(
        `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [kra1Id, template1Id, 'Technical Skills', 'Proficiency in programming languages, frameworks, and tools', 40, 0]
      );

    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra1Id, 'Code Quality', 'Writing clean, maintainable, and well-documented code', 35, 0]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra1Id, 'Problem Solving', 'Ability to analyze complex problems and design effective solutions', 35, 1]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra1Id, 'Technical Knowledge', 'Depth and breadth of technical knowledge in relevant domains', 30, 2]
    );

    // KRA 2: Collaboration & Communication
    const kra2Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra2Id, template1Id, 'Collaboration & Communication', 'Working effectively with team members and stakeholders', 30, 1]
    );

    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra2Id, 'Team Collaboration', 'Working effectively within cross-functional teams', 40, 0]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra2Id, 'Communication', 'Clear and effective communication with team and stakeholders', 35, 1]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra2Id, 'Mentoring', 'Helping junior developers grow and learn', 25, 2]
    );

    // KRA 3: Delivery & Impact
    const kra3Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra3Id, template1Id, 'Delivery & Impact', 'Consistent delivery of high-quality work that drives business value', 30, 2]
    );

    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra3Id, 'Project Delivery', 'Meeting deadlines and delivering projects on time', 40, 0]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra3Id, 'Business Impact', 'Delivering features that create measurable business value', 35, 1]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra3Id, 'Initiative & Ownership', 'Taking initiative and owning outcomes', 25, 2]
    );

      console.log('✅ Created Template 1: Software Engineer Performance Review');

      // Template 2: Sales Performance Review
      template2Id = uuidv4();
      await client.query(
        `INSERT INTO performance_review_templates (id, organization_id, name, description, created_by, is_active)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          template2Id,
          orgId,
          'Sales Performance Review',
          'Performance review template for sales professionals focusing on revenue, customer relationships, and sales skills',
          admin.id,
          true
        ]
      );

    // KRA 1: Sales Performance
    const kra4Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra4Id, template2Id, 'Sales Performance', 'Achievement of sales targets and revenue goals', 50, 0]
    );

    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra4Id, 'Revenue Target Achievement', 'Meeting or exceeding quarterly revenue targets', 40, 0]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra4Id, 'Deal Pipeline', 'Building and maintaining a healthy sales pipeline', 30, 1]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra4Id, 'Conversion Rate', 'Efficiency in converting leads to closed deals', 30, 2]
    );

    // KRA 2: Customer Relationships
    const kra5Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra5Id, template2Id, 'Customer Relationships', 'Building and maintaining strong customer relationships', 30, 1]
    );

    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra5Id, 'Customer Satisfaction', 'Customer satisfaction scores and feedback', 50, 0]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra5Id, 'Account Retention', 'Retaining and growing existing accounts', 50, 1]
    );

    // KRA 3: Sales Skills
    const kra6Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra6Id, template2Id, 'Sales Skills', 'Core sales competencies and professional development', 20, 2]
    );

    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra6Id, 'Product Knowledge', 'Deep understanding of products and solutions', 40, 0]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra6Id, 'Negotiation Skills', 'Effective negotiation and closing techniques', 35, 1]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra6Id, 'Presentation Skills', 'Ability to present solutions effectively', 25, 2]
    );

      console.log('✅ Created Template 2: Sales Performance Review');

      // Template 3: General Employee Performance Review
      template3Id = uuidv4();
      await client.query(
        `INSERT INTO performance_review_templates (id, organization_id, name, description, created_by, is_active)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          template3Id,
          orgId,
          'General Employee Performance Review',
          'Standard performance review template applicable to all employees',
          admin.id,
          true
        ]
      );

    // KRA 1: Job Performance
    const kra7Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra7Id, template3Id, 'Job Performance', 'Quality and quantity of work output', 40, 0]
    );

    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra7Id, 'Quality of Work', 'Accuracy, thoroughness, and quality of deliverables', 50, 0]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra7Id, 'Productivity', 'Efficiency and output volume', 50, 1]
    );

    // KRA 2: Professional Skills
    const kra8Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra8Id, template3Id, 'Professional Skills', 'Core competencies and skill development', 30, 1]
    );

    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra8Id, 'Technical Competence', 'Proficiency in required technical skills', 40, 0]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra8Id, 'Problem Solving', 'Ability to identify and solve problems', 35, 1]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra8Id, 'Continuous Learning', 'Commitment to learning and skill development', 25, 2]
    );

    // KRA 3: Teamwork & Communication
    const kra9Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra9Id, template3Id, 'Teamwork & Communication', 'Collaboration and communication effectiveness', 30, 2]
    );

    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra9Id, 'Team Collaboration', 'Working effectively with team members', 40, 0]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra9Id, 'Communication', 'Clear and effective communication', 35, 1]
    );
    await client.query(
      `INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra9Id, 'Adaptability', 'Flexibility and adaptability to change', 25, 2]
    );

      console.log('✅ Created Template 3: General Employee Performance Review');
    }

    // ==================== CREATE SCHEDULES ====================

    console.log('\n📅 Creating performance review schedules...');

    const today = new Date();
    const schedules = [];

    // Create quarterly schedules for first 5 employees
    for (let i = 0; i < Math.min(5, employees.length); i++) {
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
          template3Id, // Use general template
          'quarterly',
          startDate.toISOString().split('T')[0],
          manager.id,
          hrManager.id,
          admin.id,
          true
        ]
      );
      schedules.push({ id: scheduleId, employeeId: employee.id, templateId: template3Id, managerId: manager.id });
    }

    // Create annual schedules for next 3 employees
    for (let i = 5; i < Math.min(8, employees.length); i++) {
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
          template3Id,
          'annually',
          startDate.toISOString().split('T')[0],
          manager.id,
          hrManager.id,
          admin.id,
          true
        ]
      );
      schedules.push({ id: scheduleId, employeeId: employee.id, templateId: template3Id, managerId: manager.id });
    }

    console.log(`✅ Created ${schedules.length} performance review schedules`);

    // ==================== CREATE REVIEW INSTANCES ====================

    console.log('\n📝 Creating performance review instances...');

    // Get all KPIs for template 3
    const kpisResult = await client.query(
      `SELECT kpi.id, kpi.kra_id, kpi.name
       FROM performance_review_kpis kpi
       JOIN performance_review_kras kra ON kpi.kra_id = kra.id
       WHERE kra.template_id = $1
       ORDER BY kra.order_index, kpi.order_index`,
      [template3Id]
    );
    const kpis = kpisResult.rows;

    // Get template3Id for creating reviews (use existing or newly created)
    if (!template3Id) {
      const template3Result = await client.query(
        "SELECT id FROM performance_review_templates WHERE organization_id = $1 AND name = 'General Employee Performance Review'",
        [orgId]
      );
      template3Id = template3Result.rows[0]?.id;
    }
    
    let employeeIndex = 0;
    
    if (kpis.length === 0) {
      console.log('⚠️  No KPIs found for template, skipping review instances');
    } else {
      // Create reviews in different stages
      const reviewStatuses = [
        { status: 'employee_pending', count: 2 },
        { status: 'employee_submitted', count: 2 },
        { status: 'manager_submitted', count: 2 },
        { status: 'hr_submitted', count: 1 },
        { status: 'completed', count: 2 },
      ];
      for (const statusConfig of reviewStatuses) {
        for (let i = 0; i < statusConfig.count && employeeIndex < employees.length; i++) {
          const employee = employees[employeeIndex];
          const schedule = schedules[employeeIndex % schedules.length];
          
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
    console.log('\n🎉 Performance reviews seed data created successfully!');
    console.log(`\n📊 Summary:`);
    if (template1 && template2 && template3) {
      console.log(`   - Using existing Performance Review Templates (3 templates available)`);
    } else {
      console.log(`   - 3 Performance Review Templates created`);
    }
    console.log(`   - ${schedules.length} Schedules created`);
    if (kpis.length > 0) {
      console.log(`   - ${employeeIndex} Review instances created in various workflow stages`);
    }
  } catch (error) {
    console.error('❌ Error seeding performance reviews:', error.message);
    console.error(error);
    await client.end().catch(() => {});
    process.exit(1);
  }
}

seedPerformanceReviews();

