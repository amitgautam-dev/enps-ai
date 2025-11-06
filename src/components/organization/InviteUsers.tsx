import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Sheet, 
  SheetContent, 
  SheetDescription, 
  SheetHeader, 
  SheetTitle 
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Mail, 
  UserPlus, 
  X, 
  Upload, 
  CheckCircle2, 
  XCircle,
  AlertCircle,
  Loader2
} from "lucide-react";
import { apiService } from "@/services/api";
import { UserRole } from "@/types";

interface InviteUser {
  email: string;
  name?: string;
  role: string;
  departmentId?: string;
  teamId?: string;
  locationId?: string;
  isDepartmentManager?: boolean;
  isTeamManager?: boolean;
}

interface InviteUsersProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function InviteUsers({ open, onOpenChange }: InviteUsersProps) {
  const queryClient = useQueryClient();
  const [inviteMode, setInviteMode] = useState<"single" | "bulk">("single");
  
  // Single invite form
  const [formData, setFormData] = useState<InviteUser>({
    email: "",
    name: "",
    role: "employee",
    departmentId: "",
    teamId: "",
    locationId: "",
    isDepartmentManager: false,
    isTeamManager: false,
  });

  // Bulk invite (CSV text)
  const [bulkEmails, setBulkEmails] = useState("");
  const [bulkDefaults, setBulkDefaults] = useState({
    role: "employee",
    departmentId: "",
    teamId: "",
    locationId: "",
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [inviteResults, setInviteResults] = useState<{
    success: number;
    failed: number;
    errors?: Array<{ email: string; error: string }>;
  } | null>(null);

  const { data: departments = [] } = useQuery({
    queryKey: ["organization-departments"],
    queryFn: () => apiService.getOrganizationDepartments(),
  });

  const { data: teams = [] } = useQuery({
    queryKey: ["organization-teams"],
    queryFn: () => apiService.getOrganizationTeams(),
  });

  const { data: locations = [] } = useQuery({
    queryKey: ["organization-locations"],
    queryFn: () => apiService.getOrganizationLocations(),
  });

  const inviteMutation = useMutation({
    mutationFn: apiService.inviteUsers,
    onSuccess: (data) => {
      setInviteResults(data);
      queryClient.invalidateQueries({ queryKey: ["organization-users"] });
      queryClient.invalidateQueries({ queryKey: ["organization-users-invitations"] });
    },
    onError: (error: any) => {
      setFormErrors({ submit: error.message || "Failed to send invitations" });
    },
  });

  const resetForm = () => {
    setFormData({
      email: "",
      name: "",
      role: "employee",
      departmentId: "",
      teamId: "",
      locationId: "",
      isDepartmentManager: false,
      isTeamManager: false,
    });
    setBulkEmails("");
    setBulkDefaults({
      role: "employee",
      departmentId: "",
      teamId: "",
      locationId: "",
    });
    setFormErrors({});
    setInviteResults(null);
  };

  const handleClose = () => {
    resetForm();
    onOpenChange(false);
  };

  const validateEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const parseBulkEmails = (text: string): string[] => {
    return text
      .split(/[,\n]/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && validateEmail(line));
  };

  const handleSingleInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!validateEmail(formData.email)) {
      errors.email = "Invalid email format";
    }

    if (!formData.role) {
      errors.role = "Role is required";
    }

    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    inviteMutation.mutate([formData]);
  };

  const handleBulkInvite = (e: React.FormEvent) => {
    e.preventDefault();
    const emails = parseBulkEmails(bulkEmails);

    if (emails.length === 0) {
      setFormErrors({ bulk: "Please enter at least one valid email address" });
      return;
    }

    if (emails.length > 100) {
      setFormErrors({ bulk: "Maximum 100 invitations can be sent at once" });
      return;
    }

    const invitations: InviteUser[] = emails.map((email) => ({
      email,
      role: bulkDefaults.role,
      departmentId: bulkDefaults.departmentId || undefined,
      teamId: bulkDefaults.teamId || undefined,
      locationId: bulkDefaults.locationId || undefined,
    }));

    setFormErrors({});
    inviteMutation.mutate(invitations);
  };

  const filteredTeams = bulkDefaults.departmentId || formData.departmentId
    ? teams.filter(
        (team) =>
          team.departmentId === (bulkDefaults.departmentId || formData.departmentId) ||
          team.department_id === (bulkDefaults.departmentId || formData.departmentId)
      )
    : teams;

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Mail className="w-5 h-5" />
            Invite Users
          </SheetTitle>
          <SheetDescription>
            Send invitation emails to new users. They'll receive a link to set up their account.
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Mode Selection */}
          <div className="flex gap-2">
            <Button
              type="button"
              variant={inviteMode === "single" ? "default" : "outline"}
              onClick={() => {
                setInviteMode("single");
                resetForm();
              }}
              className="flex-1"
            >
              <UserPlus className="w-4 h-4 mr-2" />
              Single Invite
            </Button>
            <Button
              type="button"
              variant={inviteMode === "bulk" ? "default" : "outline"}
              onClick={() => {
                setInviteMode("bulk");
                resetForm();
              }}
              className="flex-1"
            >
              <Upload className="w-4 h-4 mr-2" />
              Bulk Invite
            </Button>
          </div>

          {/* Results Display */}
          {inviteResults && (
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="pt-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {inviteResults.failed === 0 ? (
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                      ) : (
                        <AlertCircle className="w-5 h-5 text-yellow-600" />
                      )}
                      <span className="font-semibold">
                        {inviteResults.success} invitation{inviteResults.success !== 1 ? "s" : ""} sent
                        {inviteResults.failed > 0 && `, ${inviteResults.failed} failed`}
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setInviteResults(null)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>

                  {inviteResults.errors && inviteResults.errors.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-red-700">Errors:</p>
                      {inviteResults.errors.map((error, idx) => (
                        <div
                          key={idx}
                          className="text-sm text-red-600 bg-red-50 p-2 rounded"
                        >
                          <strong>{error.email}:</strong> {error.error}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Single Invite Form */}
          {inviteMode === "single" && (
            <form onSubmit={handleSingleInvite} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="user@example.com"
                  className={formErrors.email ? "border-red-500" : ""}
                />
                {formErrors.email && (
                  <p className="text-sm text-red-500">{formErrors.email}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Full Name (Optional)</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="John Doe"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="role">Role *</Label>
                <Select
                  value={formData.role}
                  onValueChange={(value) =>
                    setFormData({ ...formData, role: value })
                  }
                >
                  <SelectTrigger id="role">
                    <SelectValue />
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
                <Label htmlFor="department">Department (Optional)</Label>
                <Select
                  value={formData.departmentId || "none"}
                  onValueChange={(value) =>
                    setFormData({
                      ...formData,
                      departmentId: value === "none" ? "" : value,
                      teamId: "", // Reset team when department changes
                    })
                  }
                >
                  <SelectTrigger id="department">
                    <SelectValue placeholder="Select a department" />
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
                <Label htmlFor="team">Team (Optional)</Label>
                <Select
                  value={formData.teamId || "none"}
                  onValueChange={(value) =>
                    setFormData({
                      ...formData,
                      teamId: value === "none" ? "" : value,
                    })
                  }
                  disabled={!formData.departmentId}
                >
                  <SelectTrigger id="team">
                    <SelectValue
                      placeholder={
                        formData.departmentId
                          ? "Select a team"
                          : "Select department first"
                      }
                    />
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
                <Label htmlFor="location">Location (Optional)</Label>
                <Select
                  value={formData.locationId || "none"}
                  onValueChange={(value) =>
                    setFormData({
                      ...formData,
                      locationId: value === "none" ? "" : value,
                    })
                  }
                >
                  <SelectTrigger id="location">
                    <SelectValue placeholder="Select a location" />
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
                        setFormData({
                          ...formData,
                          isDepartmentManager: checked as boolean,
                        })
                      }
                    />
                    <Label
                      htmlFor="isDepartmentManager"
                      className="text-sm font-normal cursor-pointer"
                    >
                      Department Manager
                    </Label>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="isTeamManager"
                      checked={formData.isTeamManager}
                      onCheckedChange={(checked) =>
                        setFormData({
                          ...formData,
                          isTeamManager: checked as boolean,
                        })
                      }
                    />
                    <Label
                      htmlFor="isTeamManager"
                      className="text-sm font-normal cursor-pointer"
                    >
                      Team Manager
                    </Label>
                  </div>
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
                  onClick={handleClose}
                  disabled={inviteMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={inviteMutation.isPending}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  {inviteMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4 mr-2" />
                      Send Invitation
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}

          {/* Bulk Invite Form */}
          {inviteMode === "bulk" && (
            <form onSubmit={handleBulkInvite} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="bulkEmails">
                  Email Addresses * (one per line or comma-separated)
                </Label>
                <Textarea
                  id="bulkEmails"
                  value={bulkEmails}
                  onChange={(e) => {
                    setBulkEmails(e.target.value);
                    setFormErrors({});
                  }}
                  placeholder="user1@example.com&#10;user2@example.com&#10;user3@example.com"
                  rows={8}
                  className={formErrors.bulk ? "border-red-500" : ""}
                />
                <p className="text-xs text-slate-500">
                  Enter email addresses separated by commas or new lines. Maximum 100
                  invitations per batch.
                </p>
                {formErrors.bulk && (
                  <p className="text-sm text-red-500">{formErrors.bulk}</p>
                )}
                {bulkEmails && (
                  <div className="text-sm text-slate-600">
                    <strong>
                      {parseBulkEmails(bulkEmails).length} valid email
                      {parseBulkEmails(bulkEmails).length !== 1 ? "s" : ""} found
                    </strong>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                <p className="text-sm font-medium">Default Settings (applied to all)</p>

                <div className="space-y-2">
                  <Label htmlFor="bulkRole">Default Role *</Label>
                </div>
                <Select
                  value={bulkDefaults.role}
                  onValueChange={(value) =>
                    setBulkDefaults({ ...bulkDefaults, role: value })
                  }
                >
                  <SelectTrigger id="bulkRole">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={UserRole.EMPLOYEE}>Employee</SelectItem>
                    <SelectItem value={UserRole.MANAGER}>Manager</SelectItem>
                    <SelectItem value={UserRole.HR}>HR</SelectItem>
                    <SelectItem value={UserRole.CEO}>CEO</SelectItem>
                    <SelectItem value={UserRole.ADMIN}>Admin</SelectItem>
                  </SelectContent>
                </Select>

                <div className="space-y-2">
                  <Label htmlFor="bulkDepartment">Default Department (Optional)</Label>
                  <Select
                    value={bulkDefaults.departmentId || "none"}
                    onValueChange={(value) =>
                      setBulkDefaults({
                        ...bulkDefaults,
                        departmentId: value === "none" ? "" : value,
                        teamId: "",
                      })
                    }
                  >
                    <SelectTrigger id="bulkDepartment">
                      <SelectValue placeholder="Select a department" />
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
                  <Label htmlFor="bulkTeam">Default Team (Optional)</Label>
                  <Select
                    value={bulkDefaults.teamId || "none"}
                    onValueChange={(value) =>
                      setBulkDefaults({
                        ...bulkDefaults,
                        teamId: value === "none" ? "" : value,
                      })
                    }
                    disabled={!bulkDefaults.departmentId}
                  >
                    <SelectTrigger id="bulkTeam">
                      <SelectValue
                        placeholder={
                          bulkDefaults.departmentId
                            ? "Select a team"
                            : "Select department first"
                        }
                      />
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
                  <Label htmlFor="bulkLocation">Default Location (Optional)</Label>
                  <Select
                    value={bulkDefaults.locationId || "none"}
                    onValueChange={(value) =>
                      setBulkDefaults({
                        ...bulkDefaults,
                        locationId: value === "none" ? "" : value,
                      })
                    }
                  >
                    <SelectTrigger id="bulkLocation">
                      <SelectValue placeholder="Select a location" />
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
                  onClick={handleClose}
                  disabled={inviteMutation.isPending}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={inviteMutation.isPending || !bulkEmails.trim()}
                  className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  {inviteMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4 mr-2" />
                      Send {parseBulkEmails(bulkEmails).length || 0} Invitation
                      {parseBulkEmails(bulkEmails).length !== 1 ? "s" : ""}
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

