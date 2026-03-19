-- Analytics Snapshots Schema
-- Stores snapshots of sentiment analysis and predictive analytics widgets

-- Sentiment Analysis Snapshots
CREATE TABLE IF NOT EXISTS sentiment_analysis_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    positive INTEGER NOT NULL DEFAULT 0,
    neutral INTEGER NOT NULL DEFAULT 0,
    negative INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL DEFAULT 0,
    average_score DECIMAL(5,2) NOT NULL DEFAULT 0,
    trend DECIMAL(5,4) NOT NULL DEFAULT 0,
    themes TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(organization_id)
);

-- Predictive Analytics Snapshots
CREATE TABLE IF NOT EXISTS predictive_analytics_snapshots (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    at_risk INTEGER NOT NULL DEFAULT 0,
    retention_rate INTEGER NOT NULL DEFAULT 100,
    growth INTEGER NOT NULL DEFAULT 0,
    predictions JSONB DEFAULT '[]',
    insights TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(organization_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_sentiment_snapshots_organization_id ON sentiment_analysis_snapshots(organization_id);
CREATE INDEX IF NOT EXISTS idx_sentiment_snapshots_created_at ON sentiment_analysis_snapshots(created_at);
CREATE INDEX IF NOT EXISTS idx_predictive_snapshots_organization_id ON predictive_analytics_snapshots(organization_id);
CREATE INDEX IF NOT EXISTS idx_predictive_snapshots_created_at ON predictive_analytics_snapshots(created_at);

-- Create triggers for updated_at
CREATE TRIGGER update_sentiment_snapshots_updated_at 
    BEFORE UPDATE ON sentiment_analysis_snapshots 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_predictive_snapshots_updated_at 
    BEFORE UPDATE ON predictive_analytics_snapshots 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();






