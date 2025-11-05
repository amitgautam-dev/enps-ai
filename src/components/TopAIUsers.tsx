import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User } from 'lucide-react';
import { FilterState } from './SiteAdminFilters';

interface UserUsageStats {
  id: string;
  name: string;
  email: string;
  role: string;
  total_requests: number;
  total_tokens: number;
  total_cost_usd: number;
  activity_types_used: number;
  last_activity: string;
  feature_breakdown?: {
    sentiment_analysis: number;
    ai_insights: number;
    predictive_analytics: number;
    survey_analysis: number;
  };
}

interface TopAIUsersProps {
  userUsageStats: UserUsageStats[];
  loading?: boolean;
  title?: string;
  description?: string;
  maxUsers?: number;
  filters?: FilterState;
}

export function TopAIUsers({ 
  userUsageStats = [], 
  loading = false, 
  title = "Top AI Users",
  description = "Users with highest AI token consumption",
  maxUsers = 5,
  filters
}: TopAIUsersProps) {
  if (loading) {
    return (
      <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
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

  if (!userUsageStats || userUsageStats.length === 0) {
    return (
      <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5" />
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
          <User className="w-5 h-5" />
          {title}
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {userUsageStats.slice(0, maxUsers).map((user) => (
            <div key={user.id} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <div className="font-medium text-slate-900">{user.name}</div>
                    <div className="text-sm text-slate-500">{user.email} • {user.role}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-slate-900">{user.total_requests} requests</div>
                  <div className="text-sm text-slate-500">{user.total_tokens.toLocaleString()} tokens</div>
                </div>
              </div>
              
              {/* Feature breakdown for this user */}
              {user.feature_breakdown && (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                  {Object.entries(user.feature_breakdown)
                    .filter(([_, tokens]) => tokens > 0)
                    .map(([feature, tokens]) => {
                      const featureNames = {
                        'sentiment_analysis': 'Sentiment Analysis',
                        'ai_insights': 'AI Insights',
                        'predictive_analytics': 'Predictive Analytics',
                        'survey_analysis': 'Survey Analysis'
                      };
                      return (
                        <div key={feature} className="flex items-center justify-between p-2 bg-white rounded border">
                          <span className="text-slate-600">{featureNames[feature as keyof typeof featureNames]}</span>
                          <span className="font-medium text-slate-900">{tokens.toLocaleString()}</span>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
