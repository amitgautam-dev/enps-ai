import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Sheet, 
  SheetContent, 
  SheetDescription, 
  SheetHeader, 
  SheetTitle 
} from "@/components/ui/sheet";
import { Search, MapPin, Plus, Users, ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiService } from "@/services/api";

export function OrganizationLocations() {
  const queryClient = useQueryClient();
  const { data: locations = [], isLoading } = useQuery({
    queryKey: ['organization-locations'],
    queryFn: () => apiService.getOrganizationLocations(),
  });

  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [sortField, setSortField] = useState("name");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  
  // Form state
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    city: '',
    state: '',
    country: 'US',
    postalCode: '',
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

  const sortLocations = (locations: any[]) => {
    return [...locations].sort((a, b) => {
      let aValue = a[sortField];
      let bValue = b[sortField];

      if (sortField === "city") aValue = a.city || "";
      if (sortField === "state") aValue = a.state || "";
      if (sortField === "country") aValue = a.country || "";
      if (sortField === "city") bValue = b.city || "";
      if (sortField === "state") bValue = b.state || "";
      if (sortField === "country") bValue = b.country || "";

      if (typeof aValue === "string") aValue = aValue.toLowerCase();
      if (typeof bValue === "string") bValue = bValue.toLowerCase();

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  };

  const filteredLocations = sortLocations(locations.filter(location =>
    location.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (location.address || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (location.city || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (location.state || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (location.country || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (location.postalCode || '').toLowerCase().includes(searchTerm.toLowerCase())
  ));

  const totalPages = Math.ceil(filteredLocations.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedLocations = filteredLocations.slice(startIndex, endIndex);

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    setCurrentPage(1);
  };

  const createMutation = useMutation({
    mutationFn: apiService.createLocation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization-locations'] });
      setIsSheetOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      setFormErrors({ submit: error.message || 'Failed to create location' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiService.updateLocation(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization-locations'] });
      setIsSheetOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      setFormErrors({ submit: error.message || 'Failed to update location' });
    },
  });

  const resetForm = () => {
    setFormData({ name: '', address: '', city: '', state: '', country: 'US', postalCode: '' });
    setFormErrors({});
    setEditingLocation(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setEditingLocation(null);
    setIsSheetOpen(true);
  };

  const handleOpenEdit = (location: any) => {
    // Convert 'USA' to 'US' for consistency with ISO codes
    const countryCode = location.country === 'USA' ? 'US' : (location.country || 'US');
    setFormData({
      name: location.name || '',
      address: location.address || '',
      city: location.city || '',
      state: location.state || '',
      country: countryCode,
      postalCode: location.postalCode || '',
    });
    setEditingLocation(location);
    setFormErrors({});
    setIsSheetOpen(true);
  };

  const validateForm = () => {
    const errors: Record<string, string> = {};
    if (!formData.name.trim()) {
      errors.name = 'Location name is required';
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    const submitData = {
      name: formData.name.trim(),
      address: formData.address.trim() || undefined,
      city: formData.city.trim() || undefined,
      state: formData.state.trim() || undefined,
      country: formData.country.trim() || 'US',
      postalCode: formData.postalCode.trim() || undefined,
    };

    if (editingLocation) {
      updateMutation.mutate({ id: editingLocation.id, data: submitData });
    } else {
      createMutation.mutate(submitData);
    }
  };

  const formatAddress = (location: any) => {
    const parts = [];
    if (location.address) parts.push(location.address);
    if (location.city) parts.push(location.city);
    if (location.state) parts.push(location.state);
    if (location.postalCode) parts.push(location.postalCode);
    return parts.length > 0 ? parts.join(", ") : "No address provided";
  };

  return (
    <div className="space-y-6">
      <Card className="bg-white/80 backdrop-blur-sm border-slate-200">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-blue-600" />
              Location Management
            </CardTitle>
            <Button 
              onClick={handleOpenAdd}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Location
            </Button>
          </div>
          
          <div className="flex items-center gap-4 mt-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4" />
              <Input
                placeholder="Search by name, address, city, state, or country..."
                value={searchTerm}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {!isLoading && (
            <div className="flex items-center justify-between text-sm text-slate-600 mt-4">
              <span>
                Showing {startIndex + 1} to {Math.min(endIndex, filteredLocations.length)} of {filteredLocations.length} locations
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
                        Location
                        {getSortIcon("name")}
                      </div>
                    </TableHead>
                    <TableHead className="cursor-pointer hover:bg-slate-50 select-none" onClick={() => handleSort("city")}>
                      <div className="flex items-center gap-2">
                        City
                        {getSortIcon("city")}
                      </div>
                    </TableHead>
                    <TableHead className="cursor-pointer hover:bg-slate-50 select-none" onClick={() => handleSort("state")}>
                      <div className="flex items-center gap-2">
                        State
                        {getSortIcon("state")}
                      </div>
                    </TableHead>
                    <TableHead className="cursor-pointer hover:bg-slate-50 select-none" onClick={() => handleSort("country")}>
                      <div className="flex items-center gap-2">
                        Country
                        {getSortIcon("country")}
                      </div>
                    </TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Users</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedLocations.map((location) => (
                    <TableRow key={location.id} className="cursor-pointer hover:bg-slate-50">
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-r from-orange-500 to-red-500 flex items-center justify-center text-white text-sm font-medium">
                            <MapPin className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-medium text-slate-900">{location.name}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {location.city || 'N/A'}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {location.state || 'N/A'}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        {location.country || 'N/A'}
                      </TableCell>
                      <TableCell className="text-slate-600">
                        <div className="max-w-xs truncate" title={formatAddress(location)}>
                          {formatAddress(location)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-slate-400" />
                          <span className="text-sm font-medium">{location.totalUsers || 0}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center gap-2 justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleOpenEdit(location)}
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
              {filteredLocations.length > 0 && (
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
                    <span className="text-sm text-slate-600">of {filteredLocations.length} locations</span>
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

      {/* Location Form Sheet */}
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent side="right" className="w-full sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>
              {editingLocation ? 'Edit Location' : 'Add New Location'}
            </SheetTitle>
            <SheetDescription>
              {editingLocation 
                ? 'Update the location information below.' 
                : 'Fill in the details to create a new location.'}
            </SheetDescription>
          </SheetHeader>
          
          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">Location Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., San Francisco, CA"
                className={formErrors.name ? 'border-red-500' : ''}
              />
              {formErrors.name && (
                <p className="text-sm text-red-500">{formErrors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">Street Address</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="e.g., 123 Market Street"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="e.g., San Francisco"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  placeholder="e.g., California"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="country">Country</Label>
                <Select
                  value={formData.country}
                  onValueChange={(value) => setFormData({ ...formData, country: value })}
                >
                  <SelectTrigger id="country">
                    <SelectValue placeholder="Select country" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    <SelectItem value="AF">Afghanistan</SelectItem>
                    <SelectItem value="AL">Albania</SelectItem>
                    <SelectItem value="DZ">Algeria</SelectItem>
                    <SelectItem value="AS">American Samoa</SelectItem>
                    <SelectItem value="AD">Andorra</SelectItem>
                    <SelectItem value="AO">Angola</SelectItem>
                    <SelectItem value="AI">Anguilla</SelectItem>
                    <SelectItem value="AG">Antigua and Barbuda</SelectItem>
                    <SelectItem value="AR">Argentina</SelectItem>
                    <SelectItem value="AM">Armenia</SelectItem>
                    <SelectItem value="AW">Aruba</SelectItem>
                    <SelectItem value="AU">Australia</SelectItem>
                    <SelectItem value="AT">Austria</SelectItem>
                    <SelectItem value="AZ">Azerbaijan</SelectItem>
                    <SelectItem value="BS">Bahamas</SelectItem>
                    <SelectItem value="BH">Bahrain</SelectItem>
                    <SelectItem value="BD">Bangladesh</SelectItem>
                    <SelectItem value="BB">Barbados</SelectItem>
                    <SelectItem value="BY">Belarus</SelectItem>
                    <SelectItem value="BE">Belgium</SelectItem>
                    <SelectItem value="BZ">Belize</SelectItem>
                    <SelectItem value="BJ">Benin</SelectItem>
                    <SelectItem value="BM">Bermuda</SelectItem>
                    <SelectItem value="BT">Bhutan</SelectItem>
                    <SelectItem value="BO">Bolivia</SelectItem>
                    <SelectItem value="BA">Bosnia and Herzegovina</SelectItem>
                    <SelectItem value="BW">Botswana</SelectItem>
                    <SelectItem value="BR">Brazil</SelectItem>
                    <SelectItem value="VG">British Virgin Islands</SelectItem>
                    <SelectItem value="BN">Brunei</SelectItem>
                    <SelectItem value="BG">Bulgaria</SelectItem>
                    <SelectItem value="BF">Burkina Faso</SelectItem>
                    <SelectItem value="BI">Burundi</SelectItem>
                    <SelectItem value="KH">Cambodia</SelectItem>
                    <SelectItem value="CM">Cameroon</SelectItem>
                    <SelectItem value="CA">Canada</SelectItem>
                    <SelectItem value="CV">Cape Verde</SelectItem>
                    <SelectItem value="KY">Cayman Islands</SelectItem>
                    <SelectItem value="CF">Central African Republic</SelectItem>
                    <SelectItem value="TD">Chad</SelectItem>
                    <SelectItem value="CL">Chile</SelectItem>
                    <SelectItem value="CN">China</SelectItem>
                    <SelectItem value="CO">Colombia</SelectItem>
                    <SelectItem value="KM">Comoros</SelectItem>
                    <SelectItem value="CG">Congo</SelectItem>
                    <SelectItem value="CD">Congo, Democratic Republic</SelectItem>
                    <SelectItem value="CK">Cook Islands</SelectItem>
                    <SelectItem value="CR">Costa Rica</SelectItem>
                    <SelectItem value="CI">Côte d'Ivoire</SelectItem>
                    <SelectItem value="HR">Croatia</SelectItem>
                    <SelectItem value="CU">Cuba</SelectItem>
                    <SelectItem value="CW">Curaçao</SelectItem>
                    <SelectItem value="CY">Cyprus</SelectItem>
                    <SelectItem value="CZ">Czech Republic</SelectItem>
                    <SelectItem value="DK">Denmark</SelectItem>
                    <SelectItem value="DJ">Djibouti</SelectItem>
                    <SelectItem value="DM">Dominica</SelectItem>
                    <SelectItem value="DO">Dominican Republic</SelectItem>
                    <SelectItem value="EC">Ecuador</SelectItem>
                    <SelectItem value="EG">Egypt</SelectItem>
                    <SelectItem value="SV">El Salvador</SelectItem>
                    <SelectItem value="GQ">Equatorial Guinea</SelectItem>
                    <SelectItem value="ER">Eritrea</SelectItem>
                    <SelectItem value="EE">Estonia</SelectItem>
                    <SelectItem value="SZ">Eswatini</SelectItem>
                    <SelectItem value="ET">Ethiopia</SelectItem>
                    <SelectItem value="FK">Falkland Islands</SelectItem>
                    <SelectItem value="FO">Faroe Islands</SelectItem>
                    <SelectItem value="FJ">Fiji</SelectItem>
                    <SelectItem value="FI">Finland</SelectItem>
                    <SelectItem value="FR">France</SelectItem>
                    <SelectItem value="GF">French Guiana</SelectItem>
                    <SelectItem value="PF">French Polynesia</SelectItem>
                    <SelectItem value="GA">Gabon</SelectItem>
                    <SelectItem value="GM">Gambia</SelectItem>
                    <SelectItem value="GE">Georgia</SelectItem>
                    <SelectItem value="DE">Germany</SelectItem>
                    <SelectItem value="GH">Ghana</SelectItem>
                    <SelectItem value="GI">Gibraltar</SelectItem>
                    <SelectItem value="GR">Greece</SelectItem>
                    <SelectItem value="GL">Greenland</SelectItem>
                    <SelectItem value="GD">Grenada</SelectItem>
                    <SelectItem value="GP">Guadeloupe</SelectItem>
                    <SelectItem value="GU">Guam</SelectItem>
                    <SelectItem value="GT">Guatemala</SelectItem>
                    <SelectItem value="GG">Guernsey</SelectItem>
                    <SelectItem value="GN">Guinea</SelectItem>
                    <SelectItem value="GW">Guinea-Bissau</SelectItem>
                    <SelectItem value="GY">Guyana</SelectItem>
                    <SelectItem value="HT">Haiti</SelectItem>
                    <SelectItem value="HN">Honduras</SelectItem>
                    <SelectItem value="HK">Hong Kong</SelectItem>
                    <SelectItem value="HU">Hungary</SelectItem>
                    <SelectItem value="IS">Iceland</SelectItem>
                    <SelectItem value="IN">India</SelectItem>
                    <SelectItem value="ID">Indonesia</SelectItem>
                    <SelectItem value="IR">Iran</SelectItem>
                    <SelectItem value="IQ">Iraq</SelectItem>
                    <SelectItem value="IE">Ireland</SelectItem>
                    <SelectItem value="IM">Isle of Man</SelectItem>
                    <SelectItem value="IL">Israel</SelectItem>
                    <SelectItem value="IT">Italy</SelectItem>
                    <SelectItem value="JM">Jamaica</SelectItem>
                    <SelectItem value="JP">Japan</SelectItem>
                    <SelectItem value="JE">Jersey</SelectItem>
                    <SelectItem value="JO">Jordan</SelectItem>
                    <SelectItem value="KZ">Kazakhstan</SelectItem>
                    <SelectItem value="KE">Kenya</SelectItem>
                    <SelectItem value="KI">Kiribati</SelectItem>
                    <SelectItem value="KP">Korea, North</SelectItem>
                    <SelectItem value="KR">Korea, South</SelectItem>
                    <SelectItem value="KW">Kuwait</SelectItem>
                    <SelectItem value="KG">Kyrgyzstan</SelectItem>
                    <SelectItem value="LA">Laos</SelectItem>
                    <SelectItem value="LV">Latvia</SelectItem>
                    <SelectItem value="LB">Lebanon</SelectItem>
                    <SelectItem value="LS">Lesotho</SelectItem>
                    <SelectItem value="LR">Liberia</SelectItem>
                    <SelectItem value="LY">Libya</SelectItem>
                    <SelectItem value="LI">Liechtenstein</SelectItem>
                    <SelectItem value="LT">Lithuania</SelectItem>
                    <SelectItem value="LU">Luxembourg</SelectItem>
                    <SelectItem value="MO">Macao</SelectItem>
                    <SelectItem value="MG">Madagascar</SelectItem>
                    <SelectItem value="MW">Malawi</SelectItem>
                    <SelectItem value="MY">Malaysia</SelectItem>
                    <SelectItem value="MV">Maldives</SelectItem>
                    <SelectItem value="ML">Mali</SelectItem>
                    <SelectItem value="MT">Malta</SelectItem>
                    <SelectItem value="MH">Marshall Islands</SelectItem>
                    <SelectItem value="MQ">Martinique</SelectItem>
                    <SelectItem value="MR">Mauritania</SelectItem>
                    <SelectItem value="MU">Mauritius</SelectItem>
                    <SelectItem value="YT">Mayotte</SelectItem>
                    <SelectItem value="MX">Mexico</SelectItem>
                    <SelectItem value="FM">Micronesia</SelectItem>
                    <SelectItem value="MD">Moldova</SelectItem>
                    <SelectItem value="MC">Monaco</SelectItem>
                    <SelectItem value="MN">Mongolia</SelectItem>
                    <SelectItem value="ME">Montenegro</SelectItem>
                    <SelectItem value="MS">Montserrat</SelectItem>
                    <SelectItem value="MA">Morocco</SelectItem>
                    <SelectItem value="MZ">Mozambique</SelectItem>
                    <SelectItem value="MM">Myanmar</SelectItem>
                    <SelectItem value="NA">Namibia</SelectItem>
                    <SelectItem value="NR">Nauru</SelectItem>
                    <SelectItem value="NP">Nepal</SelectItem>
                    <SelectItem value="NL">Netherlands</SelectItem>
                    <SelectItem value="NC">New Caledonia</SelectItem>
                    <SelectItem value="NZ">New Zealand</SelectItem>
                    <SelectItem value="NI">Nicaragua</SelectItem>
                    <SelectItem value="NE">Niger</SelectItem>
                    <SelectItem value="NG">Nigeria</SelectItem>
                    <SelectItem value="NU">Niue</SelectItem>
                    <SelectItem value="NF">Norfolk Island</SelectItem>
                    <SelectItem value="MK">North Macedonia</SelectItem>
                    <SelectItem value="MP">Northern Mariana Islands</SelectItem>
                    <SelectItem value="NO">Norway</SelectItem>
                    <SelectItem value="OM">Oman</SelectItem>
                    <SelectItem value="PK">Pakistan</SelectItem>
                    <SelectItem value="PW">Palau</SelectItem>
                    <SelectItem value="PS">Palestine</SelectItem>
                    <SelectItem value="PA">Panama</SelectItem>
                    <SelectItem value="PG">Papua New Guinea</SelectItem>
                    <SelectItem value="PY">Paraguay</SelectItem>
                    <SelectItem value="PE">Peru</SelectItem>
                    <SelectItem value="PH">Philippines</SelectItem>
                    <SelectItem value="PN">Pitcairn</SelectItem>
                    <SelectItem value="PL">Poland</SelectItem>
                    <SelectItem value="PT">Portugal</SelectItem>
                    <SelectItem value="PR">Puerto Rico</SelectItem>
                    <SelectItem value="QA">Qatar</SelectItem>
                    <SelectItem value="RE">Réunion</SelectItem>
                    <SelectItem value="RO">Romania</SelectItem>
                    <SelectItem value="RU">Russia</SelectItem>
                    <SelectItem value="RW">Rwanda</SelectItem>
                    <SelectItem value="BL">Saint Barthélemy</SelectItem>
                    <SelectItem value="SH">Saint Helena</SelectItem>
                    <SelectItem value="KN">Saint Kitts and Nevis</SelectItem>
                    <SelectItem value="LC">Saint Lucia</SelectItem>
                    <SelectItem value="MF">Saint Martin</SelectItem>
                    <SelectItem value="PM">Saint Pierre and Miquelon</SelectItem>
                    <SelectItem value="VC">Saint Vincent and the Grenadines</SelectItem>
                    <SelectItem value="WS">Samoa</SelectItem>
                    <SelectItem value="SM">San Marino</SelectItem>
                    <SelectItem value="ST">São Tomé and Príncipe</SelectItem>
                    <SelectItem value="SA">Saudi Arabia</SelectItem>
                    <SelectItem value="SN">Senegal</SelectItem>
                    <SelectItem value="RS">Serbia</SelectItem>
                    <SelectItem value="SC">Seychelles</SelectItem>
                    <SelectItem value="SL">Sierra Leone</SelectItem>
                    <SelectItem value="SG">Singapore</SelectItem>
                    <SelectItem value="SX">Sint Maarten</SelectItem>
                    <SelectItem value="SK">Slovakia</SelectItem>
                    <SelectItem value="SI">Slovenia</SelectItem>
                    <SelectItem value="SB">Solomon Islands</SelectItem>
                    <SelectItem value="SO">Somalia</SelectItem>
                    <SelectItem value="ZA">South Africa</SelectItem>
                    <SelectItem value="GS">South Georgia and the South Sandwich Islands</SelectItem>
                    <SelectItem value="SS">South Sudan</SelectItem>
                    <SelectItem value="ES">Spain</SelectItem>
                    <SelectItem value="LK">Sri Lanka</SelectItem>
                    <SelectItem value="SD">Sudan</SelectItem>
                    <SelectItem value="SR">Suriname</SelectItem>
                    <SelectItem value="SJ">Svalbard and Jan Mayen</SelectItem>
                    <SelectItem value="SE">Sweden</SelectItem>
                    <SelectItem value="CH">Switzerland</SelectItem>
                    <SelectItem value="SY">Syria</SelectItem>
                    <SelectItem value="TW">Taiwan</SelectItem>
                    <SelectItem value="TJ">Tajikistan</SelectItem>
                    <SelectItem value="TZ">Tanzania</SelectItem>
                    <SelectItem value="TH">Thailand</SelectItem>
                    <SelectItem value="TL">Timor-Leste</SelectItem>
                    <SelectItem value="TG">Togo</SelectItem>
                    <SelectItem value="TK">Tokelau</SelectItem>
                    <SelectItem value="TO">Tonga</SelectItem>
                    <SelectItem value="TT">Trinidad and Tobago</SelectItem>
                    <SelectItem value="TN">Tunisia</SelectItem>
                    <SelectItem value="TR">Turkey</SelectItem>
                    <SelectItem value="TM">Turkmenistan</SelectItem>
                    <SelectItem value="TC">Turks and Caicos Islands</SelectItem>
                    <SelectItem value="TV">Tuvalu</SelectItem>
                    <SelectItem value="UG">Uganda</SelectItem>
                    <SelectItem value="UA">Ukraine</SelectItem>
                    <SelectItem value="AE">United Arab Emirates</SelectItem>
                    <SelectItem value="GB">United Kingdom</SelectItem>
                    <SelectItem value="US">United States</SelectItem>
                    <SelectItem value="UM">United States Minor Outlying Islands</SelectItem>
                    <SelectItem value="UY">Uruguay</SelectItem>
                    <SelectItem value="UZ">Uzbekistan</SelectItem>
                    <SelectItem value="VU">Vanuatu</SelectItem>
                    <SelectItem value="VA">Vatican City</SelectItem>
                    <SelectItem value="VE">Venezuela</SelectItem>
                    <SelectItem value="VN">Vietnam</SelectItem>
                    <SelectItem value="VI">Virgin Islands, U.S.</SelectItem>
                    <SelectItem value="WF">Wallis and Futuna</SelectItem>
                    <SelectItem value="EH">Western Sahara</SelectItem>
                    <SelectItem value="YE">Yemen</SelectItem>
                    <SelectItem value="ZM">Zambia</SelectItem>
                    <SelectItem value="ZW">Zimbabwe</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="postalCode">Postal Code</Label>
                <Input
                  id="postalCode"
                  value={formData.postalCode}
                  onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                  placeholder="e.g., 94105"
                />
              </div>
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
                  : editingLocation
                  ? 'Update Location'
                  : 'Create Location'}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </div>
  );
}

