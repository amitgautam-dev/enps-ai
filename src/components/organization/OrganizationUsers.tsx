import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Sheet, 
  SheetContent, 
  SheetDescription, 
  SheetHeader, 
  SheetTitle 
} from "@/components/ui/sheet";
import { Search, UserPlus, Users, ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Mail } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiService } from "@/services/api";
import { UserRole } from "@/types";
import { InviteUsers } from "./InviteUsers";

export function OrganizationUsers() {
  const queryClient = useQueryClient();
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['organization-users'],
    queryFn: () => apiService.getOrganizationUsers(),
  });

  const { data: departments = [] } = useQuery({
    queryKey: ['organization-departments'],
    queryFn: () => apiService.getOrganizationDepartments(),
  });

  const { data: teams = [] } = useQuery({
    queryKey: ['organization-teams'],
    queryFn: () => apiService.getOrganizationTeams(),
  });

  const { data: locations = [] } = useQuery({
    queryKey: ['organization-locations'],
    queryFn: () => apiService.getOrganizationLocations(),
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [filterDepartment, setFilterDepartment] = useState<string>("");
  const [filterTeam, setFilterTeam] = useState<string>("");
  const [filterLocation, setFilterLocation] = useState<string>("");
  const [filterRole, setFilterRole] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortField, setSortField] = useState("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  
  // Form state
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isInviteSheetOpen, setIsInviteSheetOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'employee',
    departmentId: '',
    teamId: '',
    locationId: '',
    isDepartmentManager: false,
    isTeamManager: false,
    status: 'active',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
    setCurrentPage(1);
  };

  const getSortIcon = (field: string) => {
    if (sortField !== field) {
      return <ChevronUp className="w-4 h-4 text-slate-400" />;
    }
    return sortDirection === "asc" ? 
      <ChevronUp className="w-4 h-4 text-blue-600" /> : 
      <ChevronDown className="w-4 h-4 text-blue-600" />;
  };

  const sortUsers = (users: any[]) => {
    return [...users].sort((a, b) => {
      let aValue = a[sortField];
      let bValue = b[sortField];

      if (sortField === "department") aValue = a.departmentName || "";
      if (sortField === "team") aValue = a.teamName || "";
      if (sortField === "location") aValue = a.locationName || "";
      if (sortField === "department") bValue = b.departmentName || "";
      if (sortField === "team") bValue = b.teamName || "";
      if (sortField === "location") bValue = b.locationName || "";

      if (typeof aValue === "string") aValue = aValue.toLowerCase();
      if (typeof bValue === "string") bValue = bValue.toLowerCase();

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  };

  const filteredUsers = sortUsers(users.filter(user => {
    // Search filter
    const matchesSearch = !searchTerm || 
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.departmentName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.teamName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (user.locationName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.role.toLowerCase().includes(searchTerm.toLowerCase());

    // Department filter
    const matchesDepartment = !filterDepartment || 
      user.departmentId === filterDepartment || 
      user.department_id === filterDepartment;

    // Team filter
    const matchesTeam = !filterTeam || 
      user.teamId === filterTeam || 
      user.team_id === filterTeam;

    // Location filter
    const matchesLocation = !filterLocation || 
      user.locationId === filterLocation || 
      user.location_id === filterLocation;

    // Role filter
    const matchesRole = !filterRole || 
      user.role === filterRole;

    return matchesSearch && matchesDepartment && matchesTeam && matchesLocation && matchesRole;
  }));

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const handleFilterChange = (filterType: string, value: string) => {
    switch (filterType) {
      case 'department':
        setFilterDepartment(value);
        break;
      case 'team':
        setFilterTeam(value);
        break;
      case 'location':
        setFilterLocation(value);
        break;
      case 'role':
        setFilterRole(value);
        break;
    }
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setFilterDepartment("");
    setFilterTeam("");
    setFilterLocation("");
    setFilterRole("");
    setCurrentPage(1);
  };

  const hasActiveFilters = searchTerm || filterDepartment || filterTeam || filterLocation || filterRole;

  const createMutation = useMutation({
    mutationFn: apiService.createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization-users'] });
      setIsSheetOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      setFormErrors({ submit: error.message || 'Failed to create user' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiService.updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization-users'] });
      setIsSheetOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      setFormErrors({ submit: error.message || 'Failed to update user' });
    },
  });

  const resetForm = () => {
    setFormData({
      name: '',
      email: '',
      password: '',
      role: 'employee',
      departmentId: '',
      teamId: '',
      locationId: '',
      isDepartmentManager: false,
      isTeamManager: false,
      status: 'active',
    });
    setFormErrors({});
    setEditingUser(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setEditingUser(null);
    setIsSheetOpen(true);
  };

  const handleOpenEdit = (user: any) => {
    setFormData({
      name: user.name || '',
      email: user.email || '',
      password: '', // Don't show password in edit mode
      role: user.role || 'employee',
      departmentId: user.departmentId || user.department_id || '',
      teamId: user.teamId || user.team_id || '',
      locationId: user.locationId || user.location_id || '',
      isDepartmentManager: user.isDepartmentManager || user.is_department_manager || false,
      isTeamManager: user.isTeamManager || user.is_team_manager || false,
      status: user.status || 'active',
    });
    setEditingUser(user);
    setFormErrors({});
    setIsSheetOpen(true);
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) {
      errors.name = 'Name is required';
    }
    if (!formData.email.trim()) {
      errors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Invalid email format';
    }
    if (!editingUser && !formData.password.trim()) {
      errors.password = 'Password is required';
    }
    if (!formData.role) {
      errors.role = 'Role is required';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const submitData: any = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      role: formData.role,
      departmentId: formData.departmentId || undefined,
      teamId: formData.teamId || undefined,
      locationId: formData.locationId || undefined,
      isDepartmentManager: formData.isDepartmentManager,
      isTeamManager: formData.isTeamManager,
      status: formData.status,
    };

    // Only include password if provided (for new users or when updating)
    if (formData.password.trim()) {
      submitData.password = formData.password.trim();
    }

    if (editingUser) {
      updateMutation.mutate({ id: editingUser.id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  // Filter teams by selected department
  const filteredTeams = formData.departmentId
    ? teams.filter(team => team.departmentId === formData.departmentId || team.department_id === formData.departmentId)
    : teams;

  const getRoleColor = (role: string) => {
    switch (role) {
      case "admin": return "bg-red-100 text-red-800";
      case "hr": return "bg-purple-100 text-purple-800";
      case "manager": return "bg-blue-100 text-blue-800";
      case "employee": return "bg-green-100 text-green-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const formatRole = (role: string) => {
    return role.toUpperCase();
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const renderUserAvatar = (user: any) => {
    return (
      <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white text-sm font-medium">
        {getInitials(user.name)}
      </div>
    );
  };

  // Calculate stats
  const stats = [
    { label: "Total Users", value: users.length, change: `${users.length} total users` },
    { label: "Admin Users", value: users.filter(u => u.role === 'admin' || u.role === 'ceo').length, change: "Administrators" },
    { label: "HR Users", value: users.filter(u => u.role === 'hr').length, change: "HR Staff" },
    { label: "Managers", value: users.filter(u => u.role === 'manager').length, change: "Managers" },
  ];

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="bg-white/80 backdrop-blur-sm border-slate-200">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-600">
                {stat.label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900">{stat.value}</div>
              <p className="text-xs text-slate-500">{stat.change}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Users Table */}
      <Card className="bg-white/80 backdrop-blur-sm border-slate-200">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" />
              User Management
            </CardTitle>
            <div className="flex gap-2">
              <Button 
                onClick={() => setIsInviteSheetOpen(true)}
                variant="outline"
                className="border-blue-600 text-blue-600 hover:bg-blue-50"
              >
                <Mail className="w-4 h-4 mr-2" />
                Invite Users
              </Button>
              <Button 
                onClick={handleOpenAdd}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Add User
              </Button>
            </div>
          </div>
          
          <div className="flex flex-col gap-4 mt-4">
            {/* Search Bar */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                placeholder="Search by name, email, role, department, team, or location..."
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3">
              <Select
                value={filterDepartment || "all"}
                onValueChange={(value) => handleFilterChange('department', value === "all" ? "" : value)}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filterTeam || "all"}
                onValueChange={(value) => handleFilterChange('team', value === "all" ? "" : value)}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Teams" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Teams</SelectItem>
                  {teams.map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filterLocation || "all"}
                onValueChange={(value) => handleFilterChange('location', value === "all" ? "" : value)}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filterRole || "all"}
                onValueChange={(value) => handleFilterChange('role', value === "all" ? "" : value)}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="ceo">CEO</SelectItem>
                  <SelectItem value="hr">HR</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="employee">Employee</SelectItem>
                </SelectContent>
              </Select>

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                  className="text-blue-600 hover:text-blue-700"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>

          {!isLoading && (
            <div className="flex items-center justify-between text-sm text-slate-600 mt-4">
              <span>
                Showing {startIndex + 1} to {Math.min(endIndex, filteredUsers.length)} of {filteredUsers.length} users
              </span>
            </div>
          )}
        </CardHeader>
        
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-center space-x-4 p-4">
                  <div className="w-8 h-8 bg-slate-200 rounded-full animate-pulse"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 rounded animate-pulse w-32"></div>
                    <div className="h-3 bg-slate-200 rounded animate-pulse w-48"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="cursor-pointer hover:bg-slate-50 select-none" onClick={() => handleSort("name")}>
                      <div className="flex items-center gap-2">
                        User
                        {getSortIcon("name")}
                      </div>
                    </TableHead>
                    <TableHead className="cursor-pointer hover:bg-slate-50 select-none" onClick={() => handleSort("role")}>
                      <div className="flex items-center gap-2">
                        Role
                        {getSortIcon("role")}
                      </div>
                    </TableHead>
                    <TableHead className="cursor-pointer hover:bg-slate-50 select-none" onClick={() => handleSort("department")}>
                      <div className="flex items-center gap-2">
                        Department
                        {getSortIcon("department")}
                      </div>
                    </TableHead>
                    <TableHead className="cursor-pointer hover:bg-slate-50 select-none" onClick={() => handleSort("team")}>
                      <div className="flex items-center gap-2">
                        Team
                        {getSortIcon("team")}
                      </div>
                    </TableHead>
                    <TableHead className="cursor-pointer hover:bg-slate-50 select-none" onClick={() => handleSort("location")}>
                      <div className="flex items-center gap-2">
                        Location
                        {getSortIcon("location")}
                      </div>
                    </TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedUsers.map((user) => (
                    <TableRow key={user.id} className="cursor-pointer hover:bg-slate-50">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {renderUserAvatar(user)}
                          <div>
                            <div className="font-medium text-slate-900">{user.name}</div>
                            <div className="text-sm text-slate-500">{user.email}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {user.role === 'manager' ? (
                          <div className="flex flex-wrap gap-1">
                            {user.isDepartmentManager && (
                              <Badge className="bg-purple-100 text-purple-800 text-xs px-2 py-0 h-5 rounded-sm">
                                DEPT MGR
                              </Badge>
                            )}
                            {user.isTeamManager && (
                              <Badge className="bg-indigo-100 text-indigo-800 text-xs px-2 py-0 h-5 rounded-sm">
                                TEAM MGR
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <Badge className={`${getRoleColor(user.role)} text-xs px-2 py-0 h-5 w-fit rounded-sm`}>
                            {formatRole(user.role)}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {user.departmentName || 'No Department'}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {user.teamName || 'No Team'}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {user.locationName || 'No Location'}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center gap-2 justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(user)}
                            className="text-xs font-bold uppercase px-3 py-1.5 h-8 bg-blue-100 text-blue-800 hover:bg-blue-200 hover:text-blue-900 border-2 border-blue-300 hover:border-blue-400 shadow-md hover:shadow-lg active:shadow-sm active:translate-y-0.5 transition-all duration-150 rounded-md"
                          >
                            Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs font-bold uppercase px-3 py-1.5 h-8 bg-red-100 text-red-800 hover:bg-red-200 hover:text-red-900 border-2 border-red-300 hover:border-red-400 shadow-md hover:shadow-lg active:shadow-sm active:translate-y-0.5 transition-all duration-150 rounded-md"
                          >
                            Delete
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {!isLoading && filteredUsers.length > 0 && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-600">Show</span>
            <Select value={itemsPerPage.toString()} onValueChange={(value) => {
              setItemsPerPage(parseInt(value));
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
            <span className="text-sm text-slate-600">of {filteredUsers.length} users</span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="w-4 h-4" />
              Previous
            </Button>
            
            <span className="text-sm text-slate-600">
              Page {currentPage} of {totalPages}
            </span>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}

      {/* User Form Sheet */}
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>
              {editingUser ? 'Edit User' : 'Add New User'}
            </SheetTitle>
            <SheetDescription>
              {editingUser 
                ? 'Update the user information below. Leave password blank to keep current password.' 
                : 'Fill in the details to create a new user.'}
            </SheetDescription>
          </SheetHeader>
          
          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., John Doe"
                className={formErrors.name ? 'border-red-500' : ''}
              />
              {formErrors.name && (
                <p className="text-sm text-red-500">{formErrors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email Address *</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="e.g., john.doe@company.com"
                className={formErrors.email ? 'border-red-500' : ''}
              />
              {formErrors.email && (
                <p className="text-sm text-red-500">{formErrors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">
                Password {editingUser ? '(leave blank to keep current)' : '*'}
              </Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder={editingUser ? "Leave blank to keep current password" : "Enter password"}
                className={formErrors.password ? 'border-red-500' : ''}
              />
              {formErrors.password && (
                <p className="text-sm text-red-500">{formErrors.password}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Role *</Label>
              <Select
                value={formData.role}
                onValueChange={(value) => setFormData({ ...formData, role: value })}
              >
                <SelectTrigger id="role">
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UserRole.EMPLOYEE}>Employee</SelectItem>
                  <SelectItem value={UserRole.MANAGER}>Manager</SelectItem>
                  <SelectItem value={UserRole.HR}>HR</SelectItem>
                  <SelectItem value={UserRole.CEO}>CEO</SelectItem>
                  <SelectItem value={UserRole.ADMIN}>Admin</SelectItem>
                </SelectContent>
              </Select>
              {formErrors.role && (
                <p className="text-sm text-red-500">{formErrors.role}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="department">Department</Label>
              <Select
                value={formData.departmentId || "none"}
                onValueChange={(value) => {
                  setFormData({ 
                    ...formData, 
                    departmentId: value === "none" ? "" : value,
                    teamId: "", // Reset team when department changes
                  });
                }}
              >
                <SelectTrigger id="department">
                  <SelectValue placeholder="Select a department (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No department</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="team">Team</Label>
              <Select
                value={formData.teamId || "none"}
                onValueChange={(value) => setFormData({ ...formData, teamId: value === "none" ? "" : value })}
                disabled={!formData.departmentId}
              >
                <SelectTrigger id="team">
                  <SelectValue placeholder={formData.departmentId ? "Select a team (optional)" : "Select department first"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No team</SelectItem>
                  {filteredTeams.map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="location">Location</Label>
              <Select
                value={formData.locationId || "none"}
                onValueChange={(value) => setFormData({ ...formData, locationId: value === "none" ? "" : value })}
              >
                <SelectTrigger id="location">
                  <SelectValue placeholder="Select a location (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No location</SelectItem>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {formData.role === UserRole.MANAGER && (
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isDepartmentManager"
                    checked={formData.isDepartmentManager}
                    onCheckedChange={(checked) => 
                      setFormData({ ...formData, isDepartmentManager: checked as boolean })
                    }
                  />
                  <Label htmlFor="isDepartmentManager" className="text-sm font-normal cursor-pointer">
                    Department Manager
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="isTeamManager"
                    checked={formData.isTeamManager}
                    onCheckedChange={(checked) => 
                      setFormData({ ...formData, isTeamManager: checked as boolean })
                    }
                  />
                  <Label htmlFor="isTeamManager" className="text-sm font-normal cursor-pointer">
                    Team Manager
                  </Label>
                </div>
              </div>
            )}

            {editingUser && (
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger id="status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {formErrors.submit && (
              <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md">
                {formErrors.submit}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsSheetOpen(false);
                  resetForm();
                }}
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
              >
                {createMutation.isPending || updateMutation.isPending
                  ? 'Saving...'
                  : editingUser
                  ? 'Update User'
                  : 'Create User'}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Invite Users Sheet */}
      <InviteUsers 
        open={isInviteSheetOpen} 
        onOpenChange={setIsInviteSheetOpen}
      />
    </div>
  );
}

