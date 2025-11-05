import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  Building2, 
  Plus, 
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  MoreHorizontal,
  Users,
  Target,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CreateTenantDialog } from '@/components/site-admin/CreateTenantDialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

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

interface Filters {
  search: string;
  status: string;
  plan: string;
  dateRange: string;
}

export function SiteAdminTenants() {
  // const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  // const [showEditDialog, setShowEditDialog] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState<Filters>({
    search: '',
    status: '',
    plan: '',
    dateRange: ''
  });
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  // Use React Query for data fetching
  const { data: tenants = [], isLoading: loading, error } = useQuery({
    queryKey: ['site-admin-tenants'],
    queryFn: async () => {
      const siteAdminAccessToken = localStorage.getItem('siteAdminAccessToken');
      
      if (!siteAdminAccessToken) {
        throw new Error('Site admin authentication required');
      }

      const response = await axios.get('/api/site-admin/tenants', {
        headers: {
          'Authorization': `Bearer ${siteAdminAccessToken}`,
          'Content-Type': 'application/json'
        }
      });
      
      return response.data;
    },
    retry: 1,
    refetchOnWindowFocus: false
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'suspended':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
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

  const updateFilter = (key: keyof Filters, value: string) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const clearFilters = () => {
    setFilters({
      search: '',
      status: '',
      plan: '',
      dateRange: ''
    });
  };

  const filteredTenants = tenants.filter((tenant: Tenant) => {
    const matchesSearch = 
      tenant.name.toLowerCase().includes(filters.search.toLowerCase()) ||
      tenant.domain?.toLowerCase().includes(filters.search.toLowerCase()) ||
      tenant.subdomain?.toLowerCase().includes(filters.search.toLowerCase());
    
    const matchesStatus = !filters.status || tenant.status === filters.status;
    const matchesPlan = !filters.plan || getPlanDisplayName(tenant).toLowerCase() === filters.plan.toLowerCase();
    
    const matchesDateRange = (() => {
      if (!filters.dateRange) return true;
      
      const createdDate = new Date(tenant.created_at);
      const now = new Date();
      
      switch (filters.dateRange) {
        case 'last7days':
          return (now.getTime() - createdDate.getTime()) <= 7 * 24 * 60 * 60 * 1000;
        case 'last30days':
          return (now.getTime() - createdDate.getTime()) <= 30 * 24 * 60 * 60 * 1000;
        case 'last90days':
          return (now.getTime() - createdDate.getTime()) <= 90 * 24 * 60 * 60 * 1000;
        case 'thisyear':
          return createdDate.getFullYear() === now.getFullYear();
        default:
          return true;
      }
    })();
    
    return matchesSearch && matchesStatus && matchesPlan && matchesDateRange;
  });

  const getActiveFiltersCount = () => {
    return Object.values(filters).filter(value => value !== '').length;
  };

  const getUniquePlanNames = () => {
    const planNames = new Set<string>();
    tenants.forEach((tenant: Tenant) => {
      const planName = getPlanDisplayName(tenant);
      if (planName && planName !== 'Unknown') {
        planNames.add(planName);
      }
    });
    return Array.from(planNames).sort();
  };

  // Pagination calculations
  const totalPages = Math.ceil(filteredTenants.length / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedTenants = filteredTenants.slice(startIndex, endIndex);

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  const goToPreviousPage = () => {
    goToPage(currentPage - 1);
  };

  const goToNextPage = () => {
    goToPage(currentPage + 1);
  };

  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 3) {
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push(1);
        pages.push('...');
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push(1);
        pages.push('...');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push('...');
        pages.push(totalPages);
      }
    }
    
    return pages;
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading tenants...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 mb-4">
            <Building2 className="h-12 w-12 mx-auto mb-2" />
            <h3 className="text-lg font-medium">Error Loading Tenants</h3>
            <p className="text-sm text-gray-600 mt-2">
              {error instanceof Error ? error.message : 'Failed to load tenants'}
            </p>
          </div>
          <Button 
            onClick={() => window.location.reload()}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Tenants</h1>
            <p className="text-slate-600">Manage all tenants in the system</p>
          </div>
          <CreateTenantDialog>
            <Button 
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Tenant
            </Button>
          </CreateTenantDialog>
        </div>

        {/* Search and Filters */}
        <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="space-y-4">
              {/* Search Bar */}
              <div className="flex items-center gap-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Search tenants by name, domain, or subdomain..."
                    value={filters.search}
                    onChange={(e) => updateFilter('search', e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Button
                  variant="outline"
                  onClick={() => setShowFilters(!showFilters)}
                  className="flex items-center gap-2"
                >
                  <Filter className="h-4 w-4" />
                  Filters
                  {getActiveFiltersCount() > 0 && (
                    <Badge variant="secondary" className="ml-1">
                      {getActiveFiltersCount()}
                    </Badge>
                  )}
                  {showFilters ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </Button>
                {getActiveFiltersCount() > 0 && (
                  <Button
                    variant="ghost"
                    onClick={clearFilters}
                    className="text-slate-500 hover:text-slate-700"
                  >
                    Clear
                  </Button>
                )}
              </div>

              {/* Advanced Filters */}
              {showFilters && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-200">
                  <div className="space-y-2">
                    <Label>Status</Label>
                    <Select value={filters.status} onValueChange={(value) => updateFilter('status', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="All statuses" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All statuses</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="suspended">Suspended</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Plan</Label>
                    <Select value={filters.plan} onValueChange={(value) => updateFilter('plan', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="All plans" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All plans</SelectItem>
                        {getUniquePlanNames().map(planName => (
                          <SelectItem key={planName} value={planName.toLowerCase()}>
                            {planName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Created Date</Label>
                    <Select value={filters.dateRange} onValueChange={(value) => updateFilter('dateRange', value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="All time" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">All time</SelectItem>
                        <SelectItem value="last7days">Last 7 days</SelectItem>
                        <SelectItem value="last30days">Last 30 days</SelectItem>
                        <SelectItem value="last90days">Last 90 days</SelectItem>
                        <SelectItem value="thisyear">This year</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Results Summary */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-600">
            Showing {startIndex + 1}-{Math.min(endIndex, filteredTenants.length)} of {filteredTenants.length} tenants
          </p>
          <div className="flex items-center gap-2">
            <Label htmlFor="pageSize" className="text-sm text-slate-600">Show:</Label>
            <Select value={pageSize.toString()} onValueChange={(value) => {
              setPageSize(parseInt(value));
              setCurrentPage(1);
            }}>
              <SelectTrigger className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-sm text-slate-600">per page</span>
          </div>
        </div>

        {/* Tenants Table */}
        <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Users</TableHead>
                  <TableHead>OKRs</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedTenants.map((tenant: Tenant) => (
                  <TableRow key={tenant.id} className="hover:bg-slate-50">
                    <TableCell>
                      <div>
                        <div className="font-medium text-slate-900">{tenant.name}</div>
                        <div className="text-sm text-slate-500">
                          {tenant.domain || (tenant.subdomain ? `${tenant.subdomain}.company.com` : 'No domain')}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(tenant.status)}>
                        {tenant.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={getPlanColorForTenant(tenant)}>
                        {getPlanDisplayName(tenant)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Users className="h-3 w-3 text-slate-500" />
                        <span className="text-sm">
                          {tenant.user_count} / {(tenant.plan_max_users || tenant.max_users) === -1 ? '∞' : (tenant.plan_max_users || tenant.max_users)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Target className="h-3 w-3 text-slate-500" />
                        <span className="text-sm">{tenant.objective_count}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm text-slate-600">
                        {new Date(tenant.created_at).toLocaleDateString()}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem>
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => {
                            // TODO: Implement edit tenant dialog
                            console.log('Edit tenant:', tenant);
                          }}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-red-600">
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={goToPreviousPage}
                disabled={currentPage === 1}
                className="flex items-center gap-1"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={goToNextPage}
                disabled={currentPage === totalPages}
                className="flex items-center gap-1"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            
            <div className="flex items-center gap-1">
              {getPageNumbers().map((page, index) => (
                <div key={index}>
                  {page === '...' ? (
                    <span className="px-3 py-2 text-slate-400">...</span>
                  ) : (
                    <Button
                      variant={currentPage === page ? "default" : "outline"}
                      size="sm"
                      onClick={() => goToPage(page as number)}
                      className="w-8 h-8 p-0"
                    >
                      {page}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {filteredTenants.length === 0 && (
          <div className="text-center py-12">
            <Building2 className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">No tenants found</h3>
            <p className="text-slate-500 mb-4">
              {filters.search || getActiveFiltersCount() > 0 
                ? 'Try adjusting your search terms or filters.' 
                : 'Get started by adding your first tenant.'}
            </p>
            {!filters.search && getActiveFiltersCount() === 0 && (
              <CreateTenantDialog>
                <Button 
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Tenant
                </Button>
              </CreateTenantDialog>
            )}
          </div>
        )}
      </div>
  );
}
