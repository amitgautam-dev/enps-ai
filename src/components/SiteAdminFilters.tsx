import React from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Calendar, CalendarIcon, Filter, X, Building2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

export interface FilterState {
  tenantId: string;
  timePeriod: string;
  startDate?: Date;
  endDate?: Date;
}

export interface Tenant {
  id: string;
  name: string;
  domain?: string;
  subdomain?: string;
}

interface SiteAdminFiltersProps {
  tenants: Tenant[];
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  loading?: boolean;
}

const timePeriodOptions = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: 'last_7_days', label: 'Last 7 Days' },
  { value: 'last_30_days', label: 'Last 30 Days' },
  { value: 'last_90_days', label: 'Last 90 Days' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_quarter', label: 'This Quarter' },
  { value: 'last_quarter', label: 'Last Quarter' },
  { value: 'this_year', label: 'This Year' },
  { value: 'last_year', label: 'Last Year' },
  { value: 'custom', label: 'Custom Range' }
];

export function SiteAdminFilters({ 
  tenants, 
  filters, 
  onFiltersChange, 
  loading = false 
}: SiteAdminFiltersProps) {
  const handleTenantChange = (tenantId: string) => {
    onFiltersChange({ ...filters, tenantId });
  };

  const handleTimePeriodChange = (timePeriod: string) => {
    if (timePeriod === 'custom') {
      onFiltersChange({ ...filters, timePeriod, startDate: undefined, endDate: undefined });
    } else {
      const dates = getTimePeriodDates(timePeriod);
      onFiltersChange({ 
        ...filters, 
        timePeriod, 
        startDate: dates.startDate, 
        endDate: dates.endDate 
      });
    }
  };

  const handleCustomDateChange = (field: 'startDate' | 'endDate', date: Date | undefined) => {
    onFiltersChange({ ...filters, [field]: date });
  };

  const getTimePeriodDates = (period: string): { startDate?: Date; endDate?: Date } => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    
    switch (period) {
      case 'today':
        return { startDate: today, endDate: today };
      case 'yesterday':
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        return { startDate: yesterday, endDate: yesterday };
      case 'last_7_days':
        const last7Days = new Date(today);
        last7Days.setDate(last7Days.getDate() - 7);
        return { startDate: last7Days, endDate: today };
      case 'last_30_days':
        const last30Days = new Date(today);
        last30Days.setDate(last30Days.getDate() - 30);
        return { startDate: last30Days, endDate: today };
      case 'last_90_days':
        const last90Days = new Date(today);
        last90Days.setDate(last90Days.getDate() - 90);
        return { startDate: last90Days, endDate: today };
      case 'this_month':
        const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        return { startDate: monthStart, endDate: today };
      case 'last_month':
        const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
        return { startDate: lastMonthStart, endDate: lastMonthEnd };
      case 'this_quarter':
        const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
        return { startDate: quarterStart, endDate: today };
      case 'last_quarter':
        const lastQuarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 - 3, 1);
        const lastQuarterEnd = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 0);
        return { startDate: lastQuarterStart, endDate: lastQuarterEnd };
      case 'this_year':
        const yearStart = new Date(now.getFullYear(), 0, 1);
        return { startDate: yearStart, endDate: today };
      case 'last_year':
        const lastYearStart = new Date(now.getFullYear() - 1, 0, 1);
        const lastYearEnd = new Date(now.getFullYear() - 1, 11, 31);
        return { startDate: lastYearStart, endDate: lastYearEnd };
      default:
        return {};
    }
  };

  const getSelectedTenantName = () => {
    if (filters.tenantId === 'all') return 'All Tenants';
    const tenant = tenants.find(t => t.id === filters.tenantId);
    return tenant ? tenant.name : 'Select Tenant';
  };

  const getSelectedTimePeriodLabel = () => {
    if (filters.timePeriod === 'custom') {
      if (filters.startDate && filters.endDate) {
        return `${format(filters.startDate, 'MMM dd, yyyy')} - ${format(filters.endDate, 'MMM dd, yyyy')}`;
      }
      return 'Select Custom Range';
    }
    const option = timePeriodOptions.find(opt => opt.value === filters.timePeriod);
    return option ? option.label : 'Select Time Period';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Filter className="w-5 h-5 text-slate-600" />
        <h3 className="text-lg font-semibold text-slate-900">Filters</h3>
      </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Tenant Filter */}
          <div className="space-y-2">
            <Label htmlFor="tenant-filter">Tenant</Label>
            <Select value={filters.tenantId} onValueChange={handleTenantChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select tenant" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Tenants</SelectItem>
                {tenants.map((tenant) => (
                  <SelectItem key={tenant.id} value={tenant.id}>
                    {tenant.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Time Period Filter */}
          <div className="space-y-2">
            <Label htmlFor="time-period-filter">Time Period</Label>
            <Select value={filters.timePeriod} onValueChange={handleTimePeriodChange}>
              <SelectTrigger>
                <SelectValue placeholder="Select time period" />
              </SelectTrigger>
              <SelectContent>
                {timePeriodOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Custom Date Range */}
        {filters.timePeriod === 'custom' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
            <div className="space-y-2">
              <Label>Start Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !filters.startDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {filters.startDate ? format(filters.startDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <CalendarComponent
                    mode="single"
                    selected={filters.startDate}
                    onSelect={(date) => handleCustomDateChange('startDate', date)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>End Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !filters.endDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {filters.endDate ? format(filters.endDate, "PPP") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <CalendarComponent
                    mode="single"
                    selected={filters.endDate}
                    onSelect={(date) => handleCustomDateChange('endDate', date)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        )}

        {/* Active Filters as Badges */}
        <div className="pt-4 border-t border-slate-200">
          <div className="flex flex-wrap gap-2">
            <span className="text-sm font-medium text-slate-600 mr-2">Active Filters:</span>
            
            {/* Tenant Filter Badge */}
            <Badge 
              variant="secondary" 
              className="bg-green-100 text-green-800 border-green-200 hover:bg-green-200"
            >
              <Building2 className="w-3 h-3 mr-1" />
              {getSelectedTenantName()}
              <button
                onClick={() => handleTenantChange('all')}
                className="ml-2 hover:bg-green-300 rounded-full p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>

            {/* Time Period Filter Badge */}
            <Badge 
              variant="secondary" 
              className="bg-green-100 text-green-800 border-green-200 hover:bg-green-200"
            >
              <Calendar className="w-3 h-3 mr-1" />
              {getSelectedTimePeriodLabel()}
              <button
                onClick={() => handleTimePeriodChange('last_30_days')}
                className="ml-2 hover:bg-green-300 rounded-full p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          </div>
        </div>
    </div>
  );
}
