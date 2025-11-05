-- AI Token Tracking Schema for eNPS AI Platform
-- Tracks AI token consumption for billing and usage analytics

-- AI Token Usage Table (already exists, but ensure it has the right structure)
CREATE TABLE IF NOT EXISTS ai_token_usage (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    activity_type VARCHAR(50) NOT NULL CHECK (activity_type IN (
        'sentiment_analysis',
        'ai_insights',
        'predictive_analytics',
        'vortexo_coach'
    )),
    model VARCHAR(50) NOT NULL DEFAULT 'gpt-4o-mini',
    prompt_tokens INTEGER NOT NULL DEFAULT 0,
    completion_tokens INTEGER NOT NULL DEFAULT 0,
    total_tokens INTEGER NOT NULL DEFAULT 0,
    cost_usd DECIMAL(10, 6) NOT NULL DEFAULT 0,
    request_id VARCHAR(255),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- AI Usage Summary Table (for faster queries)
CREATE TABLE IF NOT EXISTS ai_usage_summary (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    activity_type VARCHAR(50) NOT NULL,
    model VARCHAR(50) NOT NULL,
    total_requests INTEGER NOT NULL DEFAULT 0,
    total_prompt_tokens INTEGER NOT NULL DEFAULT 0,
    total_completion_tokens INTEGER NOT NULL DEFAULT 0,
    total_tokens INTEGER NOT NULL DEFAULT 0,
    total_cost_usd DECIMAL(10, 6) NOT NULL DEFAULT 0,
    period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(organization_id, user_id, activity_type, model, period_start, period_end)
);

-- AI Usage Limits Table (for plan restrictions)
CREATE TABLE IF NOT EXISTS ai_usage_limits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    plan_id UUID,
    activity_type VARCHAR(50) NOT NULL,
    monthly_token_limit INTEGER NOT NULL DEFAULT 0,
    monthly_cost_limit_usd DECIMAL(10, 2) NOT NULL DEFAULT 0,
    daily_token_limit INTEGER NOT NULL DEFAULT 0,
    daily_cost_limit_usd DECIMAL(10, 2) NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(organization_id, plan_id, activity_type)
);

-- AI Usage Alerts Table (for monitoring)
CREATE TABLE IF NOT EXISTS ai_usage_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    alert_type VARCHAR(50) NOT NULL CHECK (alert_type IN (
        'token_limit_reached',
        'cost_limit_reached',
        'unusual_usage',
        'plan_upgrade_needed'
    )),
    activity_type VARCHAR(50) NOT NULL,
    current_usage INTEGER NOT NULL,
    limit_value INTEGER NOT NULL,
    threshold_percentage INTEGER NOT NULL DEFAULT 80,
    is_resolved BOOLEAN DEFAULT false,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Update ai_token_usage constraint to include vortexo_coach if it exists
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'ai_token_usage') THEN
        ALTER TABLE ai_token_usage 
            DROP CONSTRAINT IF EXISTS ai_token_usage_activity_type_check;

        ALTER TABLE ai_token_usage 
            ADD CONSTRAINT ai_token_usage_activity_type_check 
            CHECK (activity_type IN (
                'sentiment_analysis',
                'ai_insights',
                'predictive_analytics',
                'vortexo_coach'
            ));
    END IF;
END $$;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_ai_token_usage_organization_id ON ai_token_usage(organization_id);
CREATE INDEX IF NOT EXISTS idx_ai_token_usage_user_id ON ai_token_usage(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_token_usage_activity_type ON ai_token_usage(activity_type);
CREATE INDEX IF NOT EXISTS idx_ai_token_usage_created_at ON ai_token_usage(created_at);
CREATE INDEX IF NOT EXISTS idx_ai_token_usage_org_activity ON ai_token_usage(organization_id, activity_type);
CREATE INDEX IF NOT EXISTS idx_ai_token_usage_org_user ON ai_token_usage(organization_id, user_id);

CREATE INDEX IF NOT EXISTS idx_ai_usage_summary_organization_id ON ai_usage_summary(organization_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_summary_user_id ON ai_usage_summary(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_summary_period ON ai_usage_summary(period_start, period_end);
CREATE INDEX IF NOT EXISTS idx_ai_usage_summary_org_period ON ai_usage_summary(organization_id, period_start, period_end);

CREATE INDEX IF NOT EXISTS idx_ai_usage_limits_organization_id ON ai_usage_limits(organization_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_limits_plan_id ON ai_usage_limits(plan_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_limits_activity_type ON ai_usage_limits(activity_type);

CREATE INDEX IF NOT EXISTS idx_ai_usage_alerts_organization_id ON ai_usage_alerts(organization_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_alerts_user_id ON ai_usage_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_usage_alerts_resolved ON ai_usage_alerts(is_resolved);
CREATE INDEX IF NOT EXISTS idx_ai_usage_alerts_created_at ON ai_usage_alerts(created_at);

-- Create updated_at triggers
CREATE TRIGGER update_ai_usage_summary_updated_at 
    BEFORE UPDATE ON ai_usage_summary 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ai_usage_limits_updated_at 
    BEFORE UPDATE ON ai_usage_limits 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create views for common queries
CREATE OR REPLACE VIEW ai_usage_dashboard AS
SELECT 
    o.id as organization_id,
    o.name as organization_name,
    u.id as user_id,
    u.name as user_name,
    u.email as user_email,
    au.activity_type,
    au.model,
    COUNT(*) as total_requests,
    SUM(au.prompt_tokens) as total_prompt_tokens,
    SUM(au.completion_tokens) as total_completion_tokens,
    SUM(au.total_tokens) as total_tokens,
    SUM(au.cost_usd) as total_cost_usd,
    DATE_TRUNC('day', au.created_at) as usage_date
FROM ai_token_usage au
JOIN organizations o ON au.organization_id = o.id
LEFT JOIN users u ON au.user_id = u.id
GROUP BY o.id, o.name, u.id, u.name, u.email, au.activity_type, au.model, DATE_TRUNC('day', au.created_at);

CREATE OR REPLACE VIEW ai_usage_monthly_summary AS
SELECT 
    o.id as organization_id,
    o.name as organization_name,
    au.activity_type,
    au.model,
    COUNT(*) as total_requests,
    SUM(au.prompt_tokens) as total_prompt_tokens,
    SUM(au.completion_tokens) as total_completion_tokens,
    SUM(au.total_tokens) as total_tokens,
    SUM(au.cost_usd) as total_cost_usd,
    DATE_TRUNC('month', au.created_at) as usage_month
FROM ai_token_usage au
JOIN organizations o ON au.organization_id = o.id
GROUP BY o.id, o.name, au.activity_type, au.model, DATE_TRUNC('month', au.created_at);

