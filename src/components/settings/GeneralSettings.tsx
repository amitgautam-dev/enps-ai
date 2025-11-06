import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Settings as SettingsIcon, Palette, Bell } from "lucide-react";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiService } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

export function GeneralSettings() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  const { data: organization, isLoading } = useQuery({
    queryKey: ["organization"],
    queryFn: () => apiService.getOrganization(),
  });

  const canEditSettings = user?.role === 'admin' || user?.role === 'ceo' || user?.role === 'hr';

  const updateMutation = useMutation({
    mutationFn: (data: Partial<typeof organization>) => apiService.updateOrganization(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organization"] });
      toast.success("Settings saved successfully");
    },
    onError: () => {
      toast.error("Failed to save settings");
    },
  });

  const handleSave = async () => {
    if (!canEditSettings || !organization) return;
    
    setSaving(true);
    try {
      await updateMutation.mutateAsync({
        name: organization.name,
        primaryColor: organization.primaryColor,
      });
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center py-8">
          <div className="text-muted-foreground">Loading settings...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card className="bg-white/80 backdrop-blur-sm border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-blue-600" />
            Organization Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="orgName">Organization Name</Label>
              <Input 
                id="orgName" 
                defaultValue={organization?.name || "Acme Corporation"}
                disabled={!canEditSettings}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="primaryColor">Primary Color</Label>
              <div className="flex items-center gap-2">
                <Input 
                  id="primaryColor" 
                  type="color" 
                  defaultValue={organization?.primaryColor || "#3b82f6"}
                  className="w-20 h-10"
                  disabled={!canEditSettings}
                />
                <Input 
                  defaultValue={organization?.primaryColor || "#3b82f6"}
                  disabled={!canEditSettings}
                />
              </div>
            </div>
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea 
              id="description" 
              defaultValue="Leading technology company focused on innovation and employee engagement."
              rows={3}
              disabled={!canEditSettings}
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="timezone">Timezone</Label>
              <Select defaultValue="utc" disabled={!canEditSettings}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="utc">UTC</SelectItem>
                  <SelectItem value="est">Eastern Time</SelectItem>
                  <SelectItem value="pst">Pacific Time</SelectItem>
                  <SelectItem value="gmt">GMT</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="language">Default Language</Label>
              <Select defaultValue="en" disabled={!canEditSettings}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="es">Spanish</SelectItem>
                  <SelectItem value="fr">French</SelectItem>
                  <SelectItem value="de">German</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white/80 backdrop-blur-sm border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-green-600" />
            Survey Defaults
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Anonymous Responses</Label>
                <p className="text-sm text-muted-foreground">Allow anonymous survey responses by default</p>
              </div>
              <Switch defaultChecked disabled={!canEditSettings} />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label>Auto-send Reminders</Label>
                <p className="text-sm text-muted-foreground">Automatically send reminder emails for pending surveys</p>
              </div>
              <Switch defaultChecked disabled={!canEditSettings} />
            </div>
            
            <div className="flex items-center justify-between">
              <div>
                <Label>Department Breakdown</Label>
                <p className="text-sm text-muted-foreground">Include department breakdown in survey analytics</p>
              </div>
              <Switch defaultChecked disabled={!canEditSettings} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white/80 backdrop-blur-sm border-slate-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-purple-600" />
            Notification Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label>Email Notifications</Label>
              <p className="text-sm text-muted-foreground">Receive email updates about survey responses and insights</p>
            </div>
            <Switch defaultChecked />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <Label>Weekly Reports</Label>
              <p className="text-sm text-muted-foreground">Get weekly eNPS score summaries</p>
            </div>
            <Switch defaultChecked />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <Label>AI Insights Alerts</Label>
              <p className="text-sm text-muted-foreground">Notifications when new AI insights are generated</p>
            </div>
            <Switch defaultChecked />
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <Label>Low Response Rate Alerts</Label>
              <p className="text-sm text-muted-foreground">Alert when survey response rates drop below 50%</p>
            </div>
            <Switch />
          </div>
        </CardContent>
      </Card>

      {canEditSettings && (
        <div className="flex justify-end">
          <Button 
            onClick={handleSave}
            disabled={saving}
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      )}
    </div>
  );
}

