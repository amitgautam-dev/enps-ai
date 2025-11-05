import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Settings, 
  Shield, 
  Database, 
  Mail, 
  Globe,
  Save,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';

interface SystemSettings {
  site_name: string;
  site_description: string;
  support_email: string;
  max_file_size: number;
  allowed_file_types: string[];
  session_timeout: number;
  maintenance_mode: boolean;
  registration_enabled: boolean;
  email_verification_required: boolean;
  default_tenant_plan: string;
  max_tenants_per_plan: Record<string, number>;
}

export function SiteAdminSettings() {
  const [settings, setSettings] = useState<SystemSettings>({
    site_name: 'eNPS AI',
    site_description: 'AI-driven Employee Net Promoter Score Platform',
    support_email: 'support@enps-ai.com',
    max_file_size: 10,
    allowed_file_types: ['pdf', 'doc', 'docx', 'jpg', 'png'],
    session_timeout: 24,
    maintenance_mode: false,
    registration_enabled: true,
    email_verification_required: true,
    default_tenant_plan: 'basic',
    max_tenants_per_plan: {
      basic: 100,
      professional: 50,
      enterprise: 25
    }
  });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (error) {
      console.error('Error saving settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = (key: keyof SystemSettings, value: any) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  return (
    <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Settings</h1>
            <p className="text-slate-600">Configure system-wide settings and preferences</p>
          </div>
          <Button 
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg"
            onClick={handleSave}
            disabled={loading}
          >
            {loading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            ) : saved ? (
              <CheckCircle className="h-4 w-4 mr-2" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            {loading ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}
          </Button>
        </div>

        <Tabs defaultValue="general" className="space-y-6">
          <div className="mb-8">
            <TabsList className="inline-flex h-auto p-1 bg-slate-100 rounded-lg border border-slate-200">
              <TabsTrigger 
                value="general" 
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:border data-[state=active]:border-blue-200 hover:bg-slate-50 whitespace-nowrap"
              >
                <Settings className="w-4 h-4" />
                <span className="font-medium">General</span>
              </TabsTrigger>
              <TabsTrigger 
                value="security" 
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-green-50 data-[state=active]:text-green-700 data-[state=active]:border data-[state=active]:border-green-200 hover:bg-slate-50 whitespace-nowrap"
              >
                <Shield className="w-4 h-4" />
                <span className="font-medium">Security</span>
              </TabsTrigger>
              <TabsTrigger 
                value="system" 
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700 data-[state=active]:border data-[state=active]:border-purple-200 hover:bg-slate-50 whitespace-nowrap"
              >
                <Database className="w-4 h-4" />
                <span className="font-medium">System</span>
              </TabsTrigger>
              <TabsTrigger 
                value="email" 
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-orange-50 data-[state=active]:text-orange-700 data-[state=active]:border data-[state=active]:border-orange-200 hover:bg-slate-50 whitespace-nowrap"
              >
                <Mail className="w-4 h-4" />
                <span className="font-medium">Email</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="general" className="space-y-6">
            <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  General Settings
                </CardTitle>
                <CardDescription>
                  Configure basic site information and branding
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="site_name">Site Name</Label>
                    <Input
                      id="site_name"
                      value={settings.site_name}
                      onChange={(e) => updateSetting('site_name', e.target.value)}
                      placeholder="OKR AI"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="support_email">Support Email</Label>
                    <Input
                      id="support_email"
                      type="email"
                      value={settings.support_email}
                      onChange={(e) => updateSetting('support_email', e.target.value)}
                      placeholder="support@okrai.com"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="site_description">Site Description</Label>
                  <Textarea
                    id="site_description"
                    value={settings.site_description}
                    onChange={(e) => updateSetting('site_description', e.target.value)}
                    placeholder="Enterprise OKR Management Platform"
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-6">
            <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Security Settings
                </CardTitle>
                <CardDescription>
                  Configure security and authentication settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label>Maintenance Mode</Label>
                      <p className="text-sm text-slate-500">
                        Temporarily disable access to the platform
                      </p>
                    </div>
                    <Switch
                      checked={settings.maintenance_mode}
                      onCheckedChange={(checked) => updateSetting('maintenance_mode', checked)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label>Registration Enabled</Label>
                      <p className="text-sm text-slate-500">
                        Allow new tenant registrations
                      </p>
                    </div>
                    <Switch
                      checked={settings.registration_enabled}
                      onCheckedChange={(checked) => updateSetting('registration_enabled', checked)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <Label>Email Verification Required</Label>
                      <p className="text-sm text-slate-500">
                        Require email verification for new users
                      </p>
                    </div>
                    <Switch
                      checked={settings.email_verification_required}
                      onCheckedChange={(checked) => updateSetting('email_verification_required', checked)}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="session_timeout">Session Timeout (hours)</Label>
                  <Input
                    id="session_timeout"
                    type="number"
                    value={settings.session_timeout}
                    onChange={(e) => updateSetting('session_timeout', parseInt(e.target.value))}
                    min={1}
                    max={168}
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="system" className="space-y-6">
            <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  System Settings
                </CardTitle>
                <CardDescription>
                  Configure system limits and file upload settings
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="max_file_size">Max File Size (MB)</Label>
                    <Input
                      id="max_file_size"
                      type="number"
                      value={settings.max_file_size}
                      onChange={(e) => updateSetting('max_file_size', parseInt(e.target.value))}
                      min={1}
                      max={100}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="default_plan">Default Tenant Plan</Label>
                    <Select
                      value={settings.default_tenant_plan}
                      onValueChange={(value) => updateSetting('default_tenant_plan', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="basic">Basic</SelectItem>
                        <SelectItem value="professional">Professional</SelectItem>
                        <SelectItem value="enterprise">Enterprise</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Plan Limits</Label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {Object.entries(settings.max_tenants_per_plan).map(([plan, limit]) => (
                      <div key={plan} className="space-y-2">
                        <Label className="capitalize">{plan} Plan</Label>
                        <Input
                          type="number"
                          value={limit}
                          onChange={(e) => updateSetting('max_tenants_per_plan', {
                            ...settings.max_tenants_per_plan,
                            [plan]: parseInt(e.target.value)
                          })}
                          min={1}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="email" className="space-y-6">
            <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  Email Settings
                </CardTitle>
                <CardDescription>
                  Configure email notifications and templates
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div>
                      <h4 className="font-medium text-yellow-800">Email Configuration</h4>
                      <p className="text-sm text-yellow-700 mt-1">
                        Email settings will be configured in a future update. For now, the system uses default email templates.
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
  );
} 