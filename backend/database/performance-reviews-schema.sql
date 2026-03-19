-- Performance Reviews Module Database Schema
-- PostgreSQL

-- Create performance_review_templates table (scorecard templates with KRAs and KPIs)
CREATE TABLE IF NOT EXISTS performance_review_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(organization_id, name)
);

-- Create performance_review_kras table (Key Result Areas)
CREATE TABLE IF NOT EXISTS performance_review_kras (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id UUID NOT NULL REFERENCES performance_review_templates(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    weight DECIMAL(5,2) DEFAULT 0.00 CHECK (weight >= 0 AND weight <= 100),
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create performance_review_kpis table (Key Performance Indicators)
CREATE TABLE IF NOT EXISTS performance_review_kpis (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    kra_id UUID NOT NULL REFERENCES performance_review_kras(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    weight DECIMAL(5,2) DEFAULT 0.00 CHECK (weight >= 0 AND weight <= 100),
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create performance_review_schedules table (recurring review setup)
CREATE TABLE IF NOT EXISTS performance_review_schedules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    template_id UUID NOT NULL REFERENCES performance_review_templates(id) ON DELETE RESTRICT,
    frequency VARCHAR(50) NOT NULL CHECK (frequency IN ('monthly', 'quarterly', 'half_yearly', 'annually')),
    start_date DATE NOT NULL,
    end_date DATE,
    reporting_manager_id UUID REFERENCES users(id) ON DELETE SET NULL,
    hr_manager_id UUID REFERENCES users(id) ON DELETE SET NULL,
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create performance_reviews table (individual review instances)
CREATE TABLE IF NOT EXISTS performance_reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    schedule_id UUID NOT NULL REFERENCES performance_review_schedules(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    template_id UUID NOT NULL REFERENCES performance_review_templates(id) ON DELETE RESTRICT,
    review_period_start DATE NOT NULL,
    review_period_end DATE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'pending' CHECK (status IN (
        'pending',
        'employee_pending',
        'employee_submitted',
        'manager_pending',
        'manager_submitted',
        'hr_pending',
        'hr_submitted',
        'ceo_pending',
        'ceo_submitted',
        'completed',
        'cancelled'
    )),
    employee_submitted_at TIMESTAMP WITH TIME ZONE,
    manager_submitted_at TIMESTAMP WITH TIME ZONE,
    hr_submitted_at TIMESTAMP WITH TIME ZONE,
    ceo_submitted_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create performance_review_assessments table (scores, comments, evidence)
CREATE TABLE IF NOT EXISTS performance_review_assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    review_id UUID NOT NULL REFERENCES performance_reviews(id) ON DELETE CASCADE,
    kpi_id UUID NOT NULL REFERENCES performance_review_kpis(id) ON DELETE CASCADE,
    assessor_role VARCHAR(50) NOT NULL CHECK (assessor_role IN ('employee', 'manager', 'hr', 'ceo')),
    assessor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    score DECIMAL(3,1) CHECK (score >= 0 AND score <= 10),
    comments TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(review_id, kpi_id, assessor_role)
);

-- Create performance_review_evidence table (file uploads)
CREATE TABLE IF NOT EXISTS performance_review_evidence (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    assessment_id UUID NOT NULL REFERENCES performance_review_assessments(id) ON DELETE CASCADE,
    file_name VARCHAR(500) NOT NULL,
    file_path VARCHAR(1000) NOT NULL,
    file_type VARCHAR(100),
    file_size INTEGER,
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_perf_review_templates_org ON performance_review_templates(organization_id);
CREATE INDEX IF NOT EXISTS idx_perf_review_kras_template ON performance_review_kras(template_id);
CREATE INDEX IF NOT EXISTS idx_perf_review_kpis_kra ON performance_review_kpis(kra_id);
CREATE INDEX IF NOT EXISTS idx_perf_review_schedules_org ON performance_review_schedules(organization_id);
CREATE INDEX IF NOT EXISTS idx_perf_review_schedules_employee ON performance_review_schedules(employee_id);
CREATE INDEX IF NOT EXISTS idx_perf_review_schedules_template ON performance_review_schedules(template_id);
CREATE INDEX IF NOT EXISTS idx_perf_review_schedules_active ON performance_review_schedules(is_active);
CREATE INDEX IF NOT EXISTS idx_perf_reviews_schedule ON performance_reviews(schedule_id);
CREATE INDEX IF NOT EXISTS idx_perf_reviews_org ON performance_reviews(organization_id);
CREATE INDEX IF NOT EXISTS idx_perf_reviews_employee ON performance_reviews(employee_id);
CREATE INDEX IF NOT EXISTS idx_perf_reviews_status ON performance_reviews(status);
CREATE INDEX IF NOT EXISTS idx_perf_review_assessments_review ON performance_review_assessments(review_id);
CREATE INDEX IF NOT EXISTS idx_perf_review_assessments_kpi ON performance_review_assessments(kpi_id);
CREATE INDEX IF NOT EXISTS idx_perf_review_assessments_role ON performance_review_assessments(assessor_role);
CREATE INDEX IF NOT EXISTS idx_perf_review_evidence_assessment ON performance_review_evidence(assessment_id);

-- Create trigger for updated_at
CREATE TRIGGER update_perf_review_templates_updated_at 
    BEFORE UPDATE ON performance_review_templates 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_perf_review_schedules_updated_at 
    BEFORE UPDATE ON performance_review_schedules 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_perf_reviews_updated_at 
    BEFORE UPDATE ON performance_reviews 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
