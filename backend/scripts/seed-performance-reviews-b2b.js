/**
 * Seed script to add B2B SaaS-focused performance review templates
 * Creates templates with KRAs and KPIs relevant to B2B SaaS companies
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

async function seedB2BSaaSTemplates() {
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

    // Get admin user
    const adminResult = await client.query(
      "SELECT id FROM users WHERE organization_id = $1 AND role = 'admin' LIMIT 1",
      [orgId]
    );
    const admin = adminResult.rows[0] || { id: null };

    // ==================== CREATE TEMPLATES ====================

    console.log('\n📋 Creating B2B SaaS performance review templates...');

    // Delete existing data in correct order (respecting foreign keys)
    console.log('🗑️  Clearing existing performance review data...');
    await client.query('DELETE FROM performance_review_evidence WHERE assessment_id IN (SELECT id FROM performance_review_assessments WHERE review_id IN (SELECT id FROM performance_reviews WHERE organization_id = $1))', [orgId]);
    await client.query('DELETE FROM performance_review_assessments WHERE review_id IN (SELECT id FROM performance_reviews WHERE organization_id = $1)', [orgId]);
    await client.query('DELETE FROM performance_reviews WHERE organization_id = $1', [orgId]);
    await client.query('DELETE FROM performance_review_schedules WHERE organization_id = $1', [orgId]);
    await client.query('DELETE FROM performance_review_kpis WHERE kra_id IN (SELECT id FROM performance_review_kras WHERE template_id IN (SELECT id FROM performance_review_templates WHERE organization_id = $1))', [orgId]);
    await client.query('DELETE FROM performance_review_kras WHERE template_id IN (SELECT id FROM performance_review_templates WHERE organization_id = $1)', [orgId]);
    await client.query('DELETE FROM performance_review_templates WHERE organization_id = $1', [orgId]);
    console.log('✅ Cleared existing templates and related data');

    // ==================== TEMPLATE 1: Software Engineer ====================
    const template1Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_templates (id, organization_id, name, description, created_by, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        template1Id,
        orgId,
        'Software Engineer - B2B SaaS',
        'Performance review for software engineers in B2B SaaS focusing on product quality, scalability, and customer impact',
        admin.id,
        true
      ]
    );

    // KRA 1: Product Development & Code Quality
    const kra1Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra1Id, template1Id, 'Product Development & Code Quality', 'Building scalable, maintainable SaaS products', 40, 0]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra1Id, 'Code Quality & Best Practices', 'Writing clean, testable, and maintainable code following SaaS best practices', 35, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra1Id, 'Feature Delivery Velocity', 'Consistently delivering features on time with high quality', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra1Id, 'System Reliability & Performance', 'Building reliable systems with optimal performance for SaaS scale', 30, 2]);

    // KRA 2: Customer Impact & Product Thinking
    const kra2Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra2Id, template1Id, 'Customer Impact & Product Thinking', 'Understanding customer needs and building features that drive value', 30, 1]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra2Id, 'Customer-Centric Development', 'Building features that solve real customer problems and drive adoption', 40, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra2Id, 'Product Metrics Impact', 'Features contribute to key SaaS metrics (MRR, retention, NPS)', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra2Id, 'Technical Product Vision', 'Contributing to product strategy and technical roadmap', 25, 2]);

    // KRA 3: Collaboration & Technical Leadership
    const kra3Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra3Id, template1Id, 'Collaboration & Technical Leadership', 'Working effectively with cross-functional teams and mentoring others', 30, 2]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra3Id, 'Cross-Functional Collaboration', 'Working effectively with Product, Design, and Customer Success teams', 35, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra3Id, 'Code Reviews & Knowledge Sharing', 'Providing valuable code reviews and sharing technical knowledge', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra3Id, 'Mentoring & Team Growth', 'Helping junior engineers grow and contributing to team culture', 30, 2]);

    console.log('✅ Created Template 1: Software Engineer - B2B SaaS');

    // ==================== TEMPLATE 2: Account Executive (Sales) ====================
    const template2Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_templates (id, organization_id, name, description, created_by, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        template2Id,
        orgId,
        'Account Executive - B2B SaaS',
        'Performance review for B2B SaaS sales professionals focusing on revenue, pipeline, and customer relationships',
        admin.id,
        true
      ]
    );

    // KRA 1: Revenue Performance
    const kra4Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra4Id, template2Id, 'Revenue Performance', 'Achieving sales targets and driving MRR growth', 45, 0]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra4Id, 'ARR/MRR Target Achievement', 'Meeting or exceeding annual/monthly recurring revenue targets', 40, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra4Id, 'Deal Size & Expansion', 'Closing larger deals and expanding existing accounts', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra4Id, 'Sales Cycle Efficiency', 'Reducing sales cycle time while maintaining quality', 25, 2]);

    // KRA 2: Pipeline & Prospecting
    const kra5Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra5Id, template2Id, 'Pipeline & Prospecting', 'Building and maintaining a healthy sales pipeline', 30, 1]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra5Id, 'Pipeline Health', 'Maintaining 3-4x pipeline coverage with qualified opportunities', 40, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra5Id, 'Lead Generation & Qualification', 'Effectively prospecting and qualifying B2B leads', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra5Id, 'Conversion Rates', 'High conversion rates from lead to opportunity to closed deal', 25, 2]);

    // KRA 3: Customer Relationships & Success
    const kra6Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra6Id, template2Id, 'Customer Relationships & Success', 'Building strong relationships and ensuring customer success', 25, 2]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra6Id, 'Customer Satisfaction (NPS)', 'High customer satisfaction scores and positive references', 40, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra6Id, 'Account Retention & Expansion', 'Retaining customers and identifying expansion opportunities', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra6Id, 'Handoff to Customer Success', 'Smooth transition of customers to success team', 25, 2]);

    console.log('✅ Created Template 2: Account Executive - B2B SaaS');

    // ==================== TEMPLATE 3: Product Manager ====================
    const template3Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_templates (id, organization_id, name, description, created_by, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        template3Id,
        orgId,
        'Product Manager - B2B SaaS',
        'Performance review for product managers focusing on product strategy, customer value, and metrics',
        admin.id,
        true
      ]
    );

    // KRA 1: Product Strategy & Roadmap
    const kra7Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra7Id, template3Id, 'Product Strategy & Roadmap', 'Defining and executing product strategy aligned with business goals', 35, 0]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra7Id, 'Strategic Planning', 'Creating clear product roadmap aligned with SaaS business objectives', 35, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra7Id, 'Feature Prioritization', 'Making data-driven decisions on feature prioritization', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra7Id, 'Market & Competitive Analysis', 'Understanding market trends and competitive landscape', 30, 2]);

    // KRA 2: Customer Value & Product Metrics
    const kra8Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra8Id, template3Id, 'Customer Value & Product Metrics', 'Delivering features that drive key SaaS metrics', 35, 1]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra8Id, 'Product-Led Growth Impact', 'Features contribute to user acquisition, activation, and retention', 35, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra8Id, 'Revenue Impact', 'Product features drive MRR growth and expansion revenue', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra8Id, 'Customer Engagement Metrics', 'Improving DAU/MAU, feature adoption, and time-to-value', 30, 2]);

    // KRA 3: Execution & Cross-Functional Leadership
    const kra9Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra9Id, template3Id, 'Execution & Cross-Functional Leadership', 'Leading product development and working with teams', 30, 2]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra9Id, 'Feature Delivery', 'Shipping features on time with high quality', 35, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra9Id, 'Stakeholder Management', 'Effectively communicating with Engineering, Sales, and Customer Success', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra9Id, 'Customer Discovery', 'Conducting user research and gathering customer feedback', 30, 2]);

    console.log('✅ Created Template 3: Product Manager - B2B SaaS');

    // ==================== TEMPLATE 4: Customer Success Manager ====================
    const template4Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_templates (id, organization_id, name, description, created_by, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        template4Id,
        orgId,
        'Customer Success Manager - B2B SaaS',
        'Performance review for CSMs focusing on retention, expansion, and customer health',
        admin.id,
        true
      ]
    );

    // KRA 1: Customer Retention & Health
    const kra10Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra10Id, template4Id, 'Customer Retention & Health', 'Maintaining high retention rates and customer health scores', 40, 0]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra10Id, 'Net Revenue Retention (NRR)', 'Maintaining or improving NRR through retention and expansion', 40, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra10Id, 'Customer Health Score', 'Managing customer health scores and identifying at-risk accounts', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra10Id, 'Churn Prevention', 'Proactively identifying and preventing customer churn', 25, 2]);

    // KRA 2: Expansion & Growth
    const kra11Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra11Id, template4Id, 'Expansion & Growth', 'Driving expansion revenue and account growth', 35, 1]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra11Id, 'Expansion Revenue', 'Identifying and closing expansion opportunities (upsells, cross-sells)', 40, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra11Id, 'Product Adoption', 'Driving feature adoption and product usage across customer base', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra11Id, 'Time-to-Value', 'Reducing time-to-value for new customers', 25, 2]);

    // KRA 3: Customer Relationships & Advocacy
    const kra12Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra12Id, template4Id, 'Customer Relationships & Advocacy', 'Building strong relationships and customer advocacy', 25, 2]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra12Id, 'Customer Satisfaction (NPS/CSAT)', 'Maintaining high customer satisfaction and NPS scores', 40, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra12Id, 'Customer Advocacy', 'Generating case studies, references, and testimonials', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra12Id, 'Stakeholder Relationships', 'Building relationships with key stakeholders and decision-makers', 25, 2]);

    console.log('✅ Created Template 4: Customer Success Manager - B2B SaaS');

    // ==================== TEMPLATE 5: Marketing Manager ====================
    const template5Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_templates (id, organization_id, name, description, created_by, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        template5Id,
        orgId,
        'Marketing Manager - B2B SaaS',
        'Performance review for marketing professionals focusing on demand generation, brand, and pipeline',
        admin.id,
        true
      ]
    );

    // KRA 1: Demand Generation & Pipeline
    const kra13Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra13Id, template5Id, 'Demand Generation & Pipeline', 'Generating qualified leads and contributing to sales pipeline', 40, 0]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra13Id, 'Marketing Qualified Leads (MQLs)', 'Generating high-quality MQLs that convert to opportunities', 35, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra13Id, 'Pipeline Contribution', 'Marketing-sourced pipeline and revenue attribution', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra13Id, 'Cost Per Acquisition (CAC)', 'Optimizing CAC and improving marketing efficiency', 30, 2]);

    // KRA 2: Brand & Content Marketing
    const kra14Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra14Id, template5Id, 'Brand & Content Marketing', 'Building brand awareness and thought leadership', 30, 1]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra14Id, 'Content Performance', 'Creating high-performing content (blog, webinars, case studies)', 35, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra14Id, 'Brand Awareness', 'Increasing brand awareness and market presence', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra14Id, 'SEO & Organic Growth', 'Improving organic search rankings and traffic', 30, 2]);

    // KRA 3: Marketing Operations & Analytics
    const kra15Id = uuidv4();
    await client.query(
      `INSERT INTO performance_review_kras (id, template_id, name, description, weight, order_index)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [kra15Id, template5Id, 'Marketing Operations & Analytics', 'Using data to optimize marketing performance', 30, 2]
    );
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra15Id, 'Marketing Analytics & Reporting', 'Providing actionable insights from marketing data', 35, 0]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra15Id, 'Marketing Automation', 'Effectively using marketing automation tools and workflows', 35, 1]);
    await client.query(`INSERT INTO performance_review_kpis (id, kra_id, name, description, weight, order_index) VALUES ($1, $2, $3, $4, $5, $6)`,
      [uuidv4(), kra15Id, 'ROI & Budget Management', 'Demonstrating marketing ROI and managing budget effectively', 30, 2]);

    console.log('✅ Created Template 5: Marketing Manager - B2B SaaS');

    await client.end();
    console.log('\n🎉 B2B SaaS performance review templates created successfully!');
    console.log(`\n📊 Summary:`);
    console.log(`   - 5 B2B SaaS-focused Performance Review Templates created`);
    console.log(`   - Each template includes 3 KRAs with relevant KPIs`);
    console.log(`   - Templates cover: Engineering, Sales, Product, Customer Success, and Marketing`);
  } catch (error) {
    console.error('❌ Error seeding B2B SaaS templates:', error.message);
    console.error(error);
    await client.end().catch(() => {});
    process.exit(1);
  }
}

seedB2BSaaSTemplates();

