-- Survey Templates Library Schema
-- This table stores pre-built survey templates that organizations can use

CREATE TABLE IF NOT EXISTS survey_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(500) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL CHECK (category IN (
        'core-enps',
        'pulse',
        'onboarding',
        'exit',
        'manager-effectiveness',
        'culture-values',
        'benefits-compensation',
        'work-life-balance',
        'diversity-inclusion',
        'remote-work',
        'training-development',
        'annual-engagement',
        'quarterly-checkin',
        'team-department',
        'communication',
        'change-management',
        'innovation',
        'recognition',
        'technology-tools',
        'wellness',
        'strategy-vision',
        'leadership-trust',
        'retention-risk',
        'collaboration',
        'performance-management',
        'career-development',
        'employee-voice',
        'productivity',
        'community',
        'hybrid-work-policy',
        'workplace-safety',
        'information-security',
        'sexual-harassment',
        'harassment-discrimination',
        'compliance-ethics',
        'physical-security',
        'womens-safety',
        'incident-reporting',
        'ai-adoption',
        'ai-assistants',
        'ai-strategy',
        'job-security',
        'developer-experience',
        'automation',
        'digital-transformation',
        'future-of-work',
        'sustainability',
        'burnout-prevention',
        'autonomy',
        'communication-overload',
        'meeting-effectiveness',
        'tool-integration',
        'career-transparency'
    )),
    enps_question VARCHAR(500) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    usage_count INTEGER DEFAULT 0,
    created_by UUID, -- Can reference site_admin_users if needed
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Template custom questions (pre-configured questions for each template)
CREATE TABLE IF NOT EXISTS survey_template_questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id UUID NOT NULL REFERENCES survey_templates(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('text', 'multiple_choice', 'rating')),
    required BOOLEAN DEFAULT false,
    options TEXT[], -- For multiple_choice questions
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_survey_templates_category ON survey_templates(category);
CREATE INDEX IF NOT EXISTS idx_survey_templates_is_active ON survey_templates(is_active);
CREATE INDEX IF NOT EXISTS idx_survey_template_questions_template_id ON survey_template_questions(template_id);

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_survey_templates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER survey_templates_updated_at
    BEFORE UPDATE ON survey_templates
    FOR EACH ROW
    EXECUTE FUNCTION update_survey_templates_updated_at();

