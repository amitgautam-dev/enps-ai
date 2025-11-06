import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Sheet, 
  SheetContent, 
  SheetDescription, 
  SheetHeader, 
  SheetTitle 
} from "@/components/ui/sheet";
import { Search, Building, Plus, Users, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiService } from "@/services/api";

export function OrganizationDepartments() {
  const queryClient = useQueryClient();
  const { data: departments = [], isLoading } = useQuery({
    queryKey: ['organization-departments'],
    queryFn: () => apiService.getOrganizationDepartments(),
  });

  const { data: users = [] } = useQuery({
    queryKey: ['organization-users'],
    queryFn: () => apiService.getOrganizationUsers(),
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortField, setSortField] = useState("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  
  // Form state
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    managerId: '',
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Filter users by department when editing, excluding CEO and Admin
  const availableManagers = useMemo(() => {
    let filtered = users.filter((user) => {
      // Exclude CEO and Admin roles
      if (user.role === 'ceo' || user.role === 'admin') {
        return false;
      }
      return true;
    });

    // If editing a department, further filter to only show users from that department
    if (editingDepartment) {
      filtered = filtered.filter((user) => user.departmentId === editingDepartment.id);
    }

    return filtered;
  }, [users, editingDepartment]);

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

  const sortDepartments = (departments: any[]) => {
    return [...departments].sort((a, b) => {
      let aValue = a[sortField];
      let bValue = b[sortField];

      if (typeof aValue === "string") aValue = aValue.toLowerCase();
      if (typeof bValue === "string") bValue = bValue.toLowerCase();

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  };

  const filteredDepartments = sortDepartments(departments.filter(department =>
    department.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (department.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (department.managerName || '').toLowerCase().includes(searchTerm.toLowerCase())
  ));

  const totalPages = Math.ceil(filteredDepartments.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedDepartments = filteredDepartments.slice(startIndex, endIndex);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const createMutation = useMutation({
    mutationFn: apiService.createDepartment,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization-departments'] });
      setIsSheetOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      setFormErrors({ submit: error.message || 'Failed to create department' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiService.updateDepartment(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization-departments'] });
      setIsSheetOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      setFormErrors({ submit: error.message || 'Failed to update department' });
    },
  });

  const resetForm = () => {
    setFormData({ name: '', description: '', managerId: '' });
    setFormErrors({});
    setEditingDepartment(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setEditingDepartment(null);
    setIsSheetOpen(true);
  };

  const handleOpenEdit = (department: any) => {
    setFormData({
      name: department.name || '',
      description: department.description || '',
      managerId: department.manager_id || department.managerId || '',
    });
    setEditingDepartment(department);
    setFormErrors({});
    setIsSheetOpen(true);
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) {
      errors.name = 'Department name is required';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const submitData = {
      name: formData.name.trim(),
      description: formData.description.trim() || undefined,
      managerId: formData.managerId || undefined,
    };

    if (editingDepartment) {
      updateMutation.mutate({ id: editingDepartment.id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/80 backdrop-blur-sm border-slate-200">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Building className="w-5 h-5 text-blue-600" />
              Department Management
            </CardTitle>
            <Button 
              onClick={handleOpenAdd}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Department
            </Button>
          </div>
          
          <div className="flex items-center gap-4 mt-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                placeholder="Search by name, description, or manager..."
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {!isLoading && (
            <div className="flex items-center justify-between text-sm text-slate-600 mt-4">
              <span>
                Showing {startIndex + 1} to {Math.min(endIndex, filteredDepartments.length)} of {filteredDepartments.length} departments
              </span>
              {searchTerm && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchTerm("");
                    setCurrentPage(1);
                  }}
                  className="text-blue-600 hover:text-blue-700"
                >
                  Clear search
                </Button>
              )}
            </div>
          )}
        </CardHeader>
        
        <CardContent className="pt-0">
          {isLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, index) => (
                <div key={index} className="flex items-center space-x-4 p-4">
                  <div className="w-8 h-8 bg-slate-200 rounded-full animate-pulse"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-slate-200 rounded animate-pulse w-32"></div>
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
                        Department
                        {getSortIcon("name")}
                      </div>
                    </TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Manager</TableHead>
                    <TableHead>Users</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedDepartments.map((department) => (
                    <TableRow key={department.id} className="cursor-pointer hover:bg-slate-50">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white text-sm font-medium">
                            <Building className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-medium text-slate-900">{department.name}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {department.description || 'No description'}
                      </TableCell>
                      <TableCell>
                        {department.managerName ? (
                          <Badge className="bg-green-100 text-green-800 text-xs px-2 py-0 h-5 rounded-sm">
                            {department.managerName}
                          </Badge>
                        ) : (
                          <span className="text-slate-400 text-sm">No manager assigned</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-slate-400" />
                          <span className="text-sm font-medium">{department.totalUsers || 0}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center gap-2 justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(department)}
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

              {/* Pagination */}
              {filteredDepartments.length > 0 && (
                <div className="flex items-center justify-between pt-6 border-t border-slate-200">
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
                    <span className="text-sm text-slate-600">of {filteredDepartments.length} departments</span>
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
            </>
          )}
        </CardContent>
      </Card>

      {/* Department Form Sheet */}
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>
              {editingDepartment ? 'Edit Department' : 'Add New Department'}
            </SheetTitle>
            <SheetDescription>
              {editingDepartment 
                ? 'Update the department information below.' 
                : 'Fill in the details to create a new department.'}
            </SheetDescription>
          </SheetHeader>
          
          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Department Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Engineering, Sales, Marketing"
                className={formErrors.name ? 'border-red-500' : ''}
              />
              {formErrors.name && (
                <p className="text-sm text-red-500">{formErrors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Brief description of the department's purpose..."
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="manager">Department Manager</Label>
              <Select
                value={formData.managerId || "none"}
                onValueChange={(value) => setFormData({ ...formData, managerId: value === "none" ? "" : value })}
              >
                <SelectTrigger id="manager">
                  <SelectValue placeholder="Select a manager (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No manager</SelectItem>
                  {availableManagers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {editingDepartment && availableManagers.length === 0 && (
                <p className="text-sm text-slate-500">No employees are currently assigned to this department.</p>
              )}
            </div>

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
                  : editingDepartment
                  ? 'Update Department'
                  : 'Create Department'}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}

