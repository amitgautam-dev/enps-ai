import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Brain, 
  Activity, 
  Target, 
  Lightbulb, 
  BarChart3 
} from 'lucide-react';
import { FilterState } from './SiteAdminFilters';

interface SiteAdminAIUsageAnalyticsProps {
  aiTokenUsage: {
    total_requests: number;
    total_tokens: number;
    total_cost_usd: number;
    by_activity: Record<string, {
      requests: number;
      tokens: number;
      cost: number;
    }>;
  } | null;
  loading?: boolean;
  title?: string;
  description?: string;
  filters?: FilterState;
}

export function SiteAdminAIUsageAnalytics({ 
  aiTokenUsage, 
  loading = false, 
  title = "AI Usage Analytics",
  description = "System-wide AI token consumption and costs",
  filters
}: SiteAdminAIUsageAnalyticsProps) {
  // Categorize AI activities into logical feature groups
  const categorizeActivities = (byActivity: Record<string, any>) => {
    const categories: Record<string, { 
      name: string; 
      icon: any; 
      color: string; 
      activities: string[]; 
      stats: { requests: number; tokens: number; cost: number } 
    }> = {};

    // Define feature categories
    const featureCategories = {
      'okr_management': {
        name: 'OKR Management',
        icon: Target,
        color: 'text-blue-600',
        activities: ['okr_generation', 'okr_predictions']
      },
      'strategy_planning': {
        name: 'Strategy Planning',
        icon: Lightbulb,
        color: 'text-purple-600',
        activities: ['strategy_pillar_generation']
      },
      'ai_coaching': {
        name: 'AI Coaching',
        icon: Brain,
        color: 'text-green-600',
        activities: ['content_generation']
      },
      'analytics_insights': {
        name: 'Analytics & Insights',
        icon: BarChart3,
        color: 'text-orange-600',
        activities: ['ai_insights', 'productivity_analysis', 'team_performance_analysis']
      },
      'search_enhancement': {
        name: 'Search Enhancement',
        icon: Activity,
        color: 'text-indigo-600',
        activities: ['search_enhancement']
      }
    };

    // Initialize categories
    Object.keys(featureCategories).forEach(categoryKey => {
      const category = featureCategories[categoryKey as keyof typeof featureCategories];
      categories[categoryKey] = {
        ...category,
        activities: category.activities,
        stats: { requests: 0, tokens: 0, cost: 0 }
      };
    });

    // Aggregate stats by feature category
    Object.entries(byActivity).forEach(([activity, stats]) => {
      const categoryKey = Object.keys(featureCategories).find(key => 
        featureCategories[key as keyof typeof featureCategories].activities.includes(activity)
      );
      
      if (categoryKey) {
        categories[categoryKey].stats.requests += stats.requests;
        categories[categoryKey].stats.tokens += stats.tokens;
        categories[categoryKey].stats.cost += stats.cost;
      }
    });

    // Filter out categories with no usage
    return Object.entries(categories).filter(([_, category]) => category.stats.requests > 0);
  };

  if (loading) {
    return (
      <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!aiTokenUsage) {
    return (
      <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="w-5 h-5" />
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-slate-500">
            No AI usage data available
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{aiTokenUsage.total_requests.toLocaleString()}</div>
            <p className="text-sm text-slate-500">Total AI Requests</p>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">{aiTokenUsage.total_tokens.toLocaleString()}</div>
            <p className="text-sm text-slate-500">Tokens Consumed</p>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">${(Number(aiTokenUsage.total_cost_usd) || 0).toFixed(2)}</div>
            <p className="text-sm text-slate-500">Total Cost</p>
          </div>
        </div>

        {/* Usage by Feature Category */}
        <div className="space-y-3">
          <h4 className="font-medium text-slate-900">Usage by Feature</h4>
          {categorizeActivities(aiTokenUsage.by_activity).map(([categoryKey, category]) => {
            const IconComponent = category.icon;
            return (
              <div key={categoryKey} className="flex items-center justify-between p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg bg-slate-100 ${category.color}`}>
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-medium text-slate-900">{category.name}</span>
                    <div className="text-sm text-slate-500">
                      {category.activities.map(activity => 
                        activity.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())
                      ).join(', ')}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-slate-900">{category.stats.requests} requests</div>
                  <div className="text-sm text-slate-500">
                    {category.stats.tokens.toLocaleString()} tokens • ${(Number(category.stats.cost) || 0).toFixed(2)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
