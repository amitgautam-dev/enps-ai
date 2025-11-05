import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Users, 
  BarChart3,
  MessageSquare,
  Target,
  Save,
  X,
  RefreshCw,
  Bot,
} from "lucide-react";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiService } from "@/services/api";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";

interface AIAccessPermission {
  id: string;
  service: string;
  userId: string;
  userName: string;
  userEmail: string;
  grantedBy: string;
  grantedAt: string;
}

const AI_SERVICES = [
  {
    id: 'sentiment-analysis',
    name: 'Sentiment Analysis',
    description: 'Access to AI-powered sentiment analysis of survey responses',
    icon: MessageSquare,
    color: 'bg-blue-100 text-blue-700'
  },
  {
    id: 'ai-insights',
    name: 'AI Insights',
    description: 'Access to AI-generated insights and recommendations',
    icon: BarChart3,
    color: 'bg-purple-100 text-purple-700'
  },
  {
    id: 'predictive-analytics',
    name: 'Predictive Analytics',
    description: 'Access to predictive analytics for employee engagement trends',
    icon: Target,
    color: 'bg-green-100 text-green-700'
  },
  {
    id: 'vortexo-coach',
    name: 'Vortexo Coach',
    description: 'Access to the AI chatbot for coaching and guidance on eNPS, surveys, and engagement',
    icon: Bot,
    color: 'bg-indigo-100 text-indigo-700'
  }
];

export function AIAccessSettings() {
  const { user } = useAuth();
  const [permissions, setPermissions] = useState<AIAccessPermission[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedUserIds, setSelectedUserIds] = useState<Record<string, string>>({});

  // Fetch organization users
  const { data: users = [], isLoading: isLoadingUsers } = useQuery({
    queryKey: ["organization-users"],
    queryFn: () => apiService.getOrganizationUsers(),
  });

  // Fetch existing AI access permissions
  const { data: currentPermissions = [], refetch: refetchPermissions } = useQuery({
    queryKey: ["ai-access-permissions"],
    queryFn: () => apiService.getAIAccessPermissions(),
  });

  // Initialize permissions when current permissions are loaded
  useEffect(() => {
    if (currentPermissions && currentPermissions.length > 0) {
      // Map API response to expected structure
      const mappedPermissions = currentPermissions.map((permission: any) => ({
        id: permission.id || `${permission.service_id}-${permission.user_id}`,
        service: permission.service_id,
        userId: permission.user_id,
        userName: permission.user_name || permission.userName || 'Unknown',
        userEmail: permission.user_email || permission.userEmail || '',
        grantedBy: permission.granted_by || permission.grantedBy || 'unknown',
        grantedAt: permission.granted_at || permission.grantedAt || permission.created_at || new Date().toISOString(),
      }));
      setPermissions(mappedPermissions);
    }
  }, [currentPermissions]);

  const addUserToService = (serviceId: string, userId: string, userName: string, userEmail: string) => {
    const exists = permissions.some(p => p.service === serviceId && p.userId === userId);
    if (exists) {
      toast.error(`${userName} already has access to this AI service.`);
      return;
    }

    const newPermission: AIAccessPermission = {
      id: `${serviceId}-${userId}`,
      service: serviceId,
      userId,
      userName,
      userEmail,
      grantedBy: user?.id || 'unknown',
      grantedAt: new Date().toISOString(),
    };

    setPermissions(prev => [...prev, newPermission]);
  };

  const removeUserFromService = (serviceId: string, userId: string) => {
    setPermissions(prev => prev.filter(p => !(p.service === serviceId && p.userId === userId)));
  };

  const getUsersForService = (serviceId: string) => {
    return permissions.filter(p => p.service === serviceId);
  };

  const getAvailableUsers = (serviceId: string) => {
    const currentUsers = getUsersForService(serviceId);
    const currentUserIds = currentUsers.map(u => u.userId);
    return users.filter((u: any) => !currentUserIds.includes(u.id));
  };

  const savePermissions = async () => {
    setIsSaving(true);
    try {
      // Map permissions to the format expected by the API
      const permissionsToSave = permissions.map(p => ({
        userId: p.userId,
        service: p.service,
        grantedBy: p.grantedBy || user?.id || p.userId,
      }));

      // Validate that all permissions have required fields
      const invalidPermissions = permissionsToSave.filter(
        p => !p.userId || !p.service || !p.grantedBy
      );
      
      if (invalidPermissions.length > 0) {
        toast.error("Some permissions are missing required fields. Please try again.");
        return;
      }

      await apiService.updateAIAccessPermissions(permissionsToSave);
      
      // Refetch permissions to get updated data from server
      await refetchPermissions();
      
      toast.success("AI Access Permissions Updated");
    } catch (error: any) {
      toast.error(error?.message || "Failed to update AI access permissions");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6" style={{ fontFamily: "'Geist', ui-sans-serif, system-ui, sans-serif" }}>
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">AI Access Management</h2>
          <p className="text-slate-600">Configure which users have access to AI services</p>
        </div>
        <Button 
          onClick={savePermissions} 
          disabled={isSaving}
          className="flex items-center gap-2"
        >
          {isSaving ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Changes
        </Button>
      </div>

      <div className="grid gap-6">
        {AI_SERVICES.map((service) => {
          const IconComponent = service.icon;
          const serviceUsers = getUsersForService(service.id);
          const availableUsers = getAvailableUsers(service.id);

          return (
            <Card key={service.id} className="border border-slate-200">
              <CardHeader className="pb-4">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${service.color}`}>
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg font-semibold">{service.name}</CardTitle>
                    <p className="text-sm text-slate-600">{service.description}</p>
                  </div>
                  <Badge variant="secondary" className="ml-auto">
                    {serviceUsers.length} user{serviceUsers.length !== 1 ? 's' : ''}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-medium text-slate-700 mb-2 block">
                    Users with Access
                  </Label>
                  {serviceUsers.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {serviceUsers.map((permission) => (
                        <Badge
                          key={permission.id}
                          variant="secondary"
                          className="flex items-center gap-1 px-3 py-1"
                        >
                          <Users className="w-3 h-3" />
                          {permission.userName}
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-auto p-0 ml-1 hover:bg-transparent"
                            onClick={() => removeUserFromService(service.id, permission.userId)}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 italic">No users have access to this service</p>
                  )}
                </div>

                <div>
                  <Label className="text-sm font-medium text-slate-700 mb-2 block">
                    Add Users
                  </Label>
                  {isLoadingUsers ? (
                    <p className="text-sm text-slate-500 italic">Loading users...</p>
                  ) : users.length === 0 ? (
                    <p className="text-sm text-slate-500 italic">No users found in organization</p>
                  ) : availableUsers.length === 0 ? (
                    <p className="text-sm text-slate-500 italic">All users already have access</p>
                  ) : (
                    <Select
                      value={selectedUserIds[service.id] || ''}
                      onValueChange={(userId) => {
                        const selectedUser = availableUsers.find((u: any) => u.id === userId);
                        if (selectedUser) {
                          const displayName = selectedUser.name || selectedUser.email || `User ${selectedUser.id}`;
                          const displayEmail = selectedUser.email || 'No email';
                          addUserToService(service.id, selectedUser.id, displayName, displayEmail);
                          // Reset selection after adding
                          setSelectedUserIds(prev => ({ ...prev, [service.id]: '' }));
                        }
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={`Select user to add... (${availableUsers.length} available)`} />
                      </SelectTrigger>
                      <SelectContent>
                        {availableUsers.map((user: any) => {
                          const displayName = user.name || user.email || `User ${user.id}`;
                          const displayEmail = user.email || 'No email';
                          return (
                            <SelectItem key={user.id} value={user.id}>
                              <div className="flex flex-col">
                                <span className="font-medium">{displayName}</span>
                                <span className="text-xs text-slate-500">{displayEmail}</span>
                              </div>
                            </SelectItem>
                          );
                        })}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

