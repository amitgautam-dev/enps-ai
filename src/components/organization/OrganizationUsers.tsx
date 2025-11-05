import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Search, UserPlus, Users, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiService } from "@/services/api";

export function OrganizationUsers() {
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['organization-users'],
    queryFn: () => apiService.getOrganizationUsers(),
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortField, setSortField] = useState("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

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

  const filteredUsers = sortUsers(users.filter(user =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user.departmentName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user.teamName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (user.locationName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.role.toLowerCase().includes(searchTerm.toLowerCase())
  ));

  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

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
    { label: "Admin Users", value: users.filter(u => u.role === 'admin').length, change: "Administrators" },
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
            <Button className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700">
              <UserPlus className="w-4 h-4 mr-2" />
              Add User
            </Button>
          </div>
          
          <div className="flex items-center gap-4 mt-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                placeholder="Search by name, email, role, department, team, or location..."
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {!isLoading && (
            <div className="flex items-center justify-between text-sm text-slate-600 mt-4">
              <span>
                Showing {startIndex + 1} to {Math.min(endIndex, filteredUsers.length)} of {filteredUsers.length} users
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
                      <TableCell className="text-right">
                        <div className="flex items-center gap-2 justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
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
    </div>
  );
}

