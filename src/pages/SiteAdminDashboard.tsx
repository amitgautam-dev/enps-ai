import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  Building2, 
  Target, 
  TrendingUp, 
  Plus, 
  Settings, 
  Brain
} from 'lucide-react';
import { SiteAdminAIUsageAnalytics } from '@/components/SiteAdminAIUsageAnalytics';
import { SiteAdminFilters } from '@/components/SiteAdminFilters';
import type { FilterState } from '@/components/SiteAdminFilters';
import { TopAIUsers } from '@/components/TopAIUsers';

interface Tenant {
  id: string;
  name: string;
  domain?: string;
  subdomain?: string;
  status: 'active' | 'suspended' | 'cancelled';
  plan: 'basic' | 'professional' | 'enterprise';
  max_users: number;
  user_count: number;
  objective_count: number;
  created_at: string;
  // New fields from database
  plan_name?: string;
  plan_price?: number;
  plan_billing_cycle?: 'monthly' | 'yearly';
  plan_max_users?: number;
  subscription_status?: string;
  current_period_start?: string;
  current_period_end?: string;
}

interface SystemStats {
  total_tenants: number;
  active_tenants: number;
  total_users: number;
  total_objectives: number;
  total_revenue: number;
}

interface AITokenUsage {
  total_requests: number;
  total_tokens: number;
  total_cost_usd: number;
  by_activity: Record<string, {
    requests: number;
    tokens: number;
    cost: number;
  }>;
  by_user: Record<string, {
    requests: number;
    tokens: number;
    cost: number;
  }>;
  by_model: Record<string, {
    requests: number;
    tokens: number;
    cost: number;
  }>;
}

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
}

export function SiteAdminDashboard() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [systemStats, setSystemStats] = useState<SystemStats | null>(null);
  const [aiTokenUsage, setAiTokenUsage] = useState<AITokenUsage | null>(null);
  const [userUsageStats, setUserUsageStats] = useState<UserUsageStats[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filter state
  const [filters, setFilters] = useState<FilterState>({
    tenantId: 'all',
    timePeriod: 'last_30_days',
    startDate: undefined,
    endDate: undefined
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    fetchFilteredData();
  }, [filters]);

  const fetchData = async () => {
    try {
      const [tenantsResponse, statsResponse] = await Promise.all([
        fetch('/api/site-admin/tenants', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('siteAdminAccessToken')}`
          }
        }),
        fetch('/api/site-admin/stats', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('siteAdminAccessToken')}`
          }
        })
      ]);

      if (tenantsResponse.ok) {
        const tenantsData = await tenantsResponse.json();
        setTenants(tenantsData);
      }

      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setSystemStats(statsData);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFilteredData = async () => {
    try {
      const params = new URLSearchParams();
      
      if (filters.tenantId !== 'all') {
        params.append('tenantId', filters.tenantId);
      }
      
      if (filters.startDate) {
        params.append('startDate', filters.startDate.toISOString());
      }
      
      if (filters.endDate) {
        params.append('endDate', filters.endDate.toISOString());
      }

      const [aiUsageResponse, userStatsResponse] = await Promise.all([
        fetch(`/api/site-admin/ai-usage?${params.toString()}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('siteAdminAccessToken')}`
          }
        }),
        fetch(`/api/site-admin/ai-user-stats?${params.toString()}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('siteAdminAccessToken')}`
          }
        })
      ]);

      if (aiUsageResponse.ok) {
        const aiUsageData = await aiUsageResponse.json();
        setAiTokenUsage(aiUsageData);
      }

      if (userStatsResponse.ok) {
        const userStatsData = await userStatsResponse.json();
        setUserUsageStats(userStatsData);
      }
    } catch (error) {
      console.error('Error fetching filtered data:', error);
    }
  };

  const handleFiltersChange = (newFilters: FilterState) => {
    setFilters(newFilters);
  };


  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'suspended':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusDisplayName = (tenant: Tenant) => {
    // Use subscription_status from database if available, otherwise fall back to tenant status
    return tenant.subscription_status || tenant.status || 'Unknown';
  };

  const getPlanColor = (plan: string) => {
    switch (plan.toLowerCase()) {
      case 'enterprise':
        return 'bg-purple-100 text-purple-800';
      case 'professional':
        return 'bg-blue-100 text-blue-800';
      case 'basic':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPlanDisplayName = (tenant: Tenant) => {
    // Use plan_name from database if available, otherwise fall back to plan field
    return tenant.plan_name || tenant.plan || 'Unknown';
  };

  const getPlanColorForTenant = (tenant: Tenant) => {
    const planName = getPlanDisplayName(tenant).toLowerCase();
    return getPlanColor(planName);
  };


  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-slate-600">Overview of system statistics and recent activity</p>
          </div>
        </div>

        {/* System Stats */}
        {systemStats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
            <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-slate-700">Total Tenants</CardTitle>
                <Building2 className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  {systemStats.total_tenants}
                </div>
                <p className="text-xs text-slate-500">
                  {systemStats.active_tenants} active
                </p>
              </CardContent>
            </Card>

            <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-slate-700">Total Users</CardTitle>
                <Users className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  {systemStats.total_users}
                </div>
                <p className="text-xs text-slate-500">
                  Across all tenants
                </p>
              </CardContent>
            </Card>

            <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-slate-700">Total Objectives</CardTitle>
                <Target className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  {systemStats.total_objectives}
                </div>
                <p className="text-xs text-slate-500">
                  OKRs created
                </p>
              </CardContent>
            </Card>

            <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-slate-700">Monthly Revenue</CardTitle>
                <TrendingUp className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  ${systemStats.total_revenue}
                </div>
                <p className="text-xs text-slate-500">
                  From all plans
                </p>
              </CardContent>
            </Card>

            <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-slate-700">Actions</CardTitle>
                <Settings className="h-4 w-4 text-slate-500" />
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg"
                  onClick={() => window.location.href = '/site-admin/tenants'}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Tenant
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

        {/* AI Analytics Composite Section */}
        <Card className="border-slate-200 bg-gradient-to-br from-purple-50 via-purple-100 to-purple-200 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5" />
              AI Usage Analytics
            </CardTitle>
            <CardDescription>
              Comprehensive AI usage analytics and user insights with advanced filtering
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Filters */}
            <SiteAdminFilters
              tenants={tenants}
              filters={filters}
              onFiltersChange={handleFiltersChange}
              loading={loading}
            />

            {/* AI Analytics Section - Side by Side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* AI Consumption */}
              <SiteAdminAIUsageAnalytics 
                aiTokenUsage={aiTokenUsage}
                loading={loading}
                title="AI Consumption"
                description="System-wide AI token consumption and costs"
                filters={filters}
              />

              {/* Top AI Users */}
              <TopAIUsers
                userUsageStats={userUsageStats}
                loading={loading}
                title="Top AI Users"
                description="Users with highest AI token consumption"
                maxUsers={5}
                filters={filters}
              />
            </div>
          </CardContent>
        </Card>

        {/* Recent Tenants */}
        <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Recent Tenants</CardTitle>
            <CardDescription>
              Latest tenants added to the system
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {tenants.slice(0, 5).map((tenant) => (
                <div key={tenant.id} className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                      <Building2 className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h4 className="font-medium text-slate-900">{tenant.name}</h4>
                      <p className="text-sm text-slate-500">{tenant.domain || tenant.subdomain}</p>
                      <div className="mt-2">
                        <Badge className={`${getPlanColorForTenant(tenant)} text-xs font-semibold uppercase tracking-wide`}>
                          {getPlanDisplayName(tenant)}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={`${getStatusColor(getStatusDisplayName(tenant))} text-sm font-semibold uppercase tracking-wide`}>
                      {getStatusDisplayName(tenant)}
                    </Badge>
                    {tenant.subscription_status && tenant.subscription_status !== tenant.status && (
                      <Badge variant="outline" className="text-xs uppercase">
                        Tenant: {tenant.status}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
  );
}
