import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GeneralSettings } from "@/components/settings/GeneralSettings";
import { SecuritySettings } from "@/components/settings/SecuritySettings";
import { AIAccessSettings } from "@/components/settings/AIAccessSettings";
import { Settings as SettingsIcon, Shield, Brain } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function Settings() {
  const { user } = useAuth();
  
  // Only show AI Access tab for Admin, CEO, and HR
  const showAIAccess = user?.role === 'admin' || user?.role === 'ceo' || user?.role === 'hr';
  const tabCount = showAIAccess ? 3 : 2;

  return (
    <div className="p-6 space-y-6" style={{ fontFamily: "'Geist', ui-sans-serif, system-ui, sans-serif" }}>
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Settings</h1>
          <p className="text-slate-600">Manage your application settings and preferences</p>
        </div>
      </div>

      <Tabs defaultValue="general" className="space-y-6">
        <div className="mb-8">
          <TabsList className="inline-flex h-auto p-1 bg-slate-100 rounded-lg border border-slate-200">
            <TabsTrigger 
              value="general" 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:border data-[state=active]:border-blue-200 hover:bg-slate-50 whitespace-nowrap"
            >
              <SettingsIcon className="w-4 h-4" />
              <span className="font-medium">General</span>
            </TabsTrigger>
            <TabsTrigger 
              value="security" 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-green-50 data-[state=active]:text-green-700 data-[state=active]:border data-[state=active]:border-green-200 hover:bg-slate-50 whitespace-nowrap"
            >
              <Shield className="w-4 h-4" />
              <span className="font-medium">Security</span>
            </TabsTrigger>
            {showAIAccess && (
              <TabsTrigger 
                value="ai-access" 
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700 data-[state=active]:border data-[state=active]:border-purple-200 hover:bg-slate-50 whitespace-nowrap"
              >
                <Brain className="w-4 h-4" />
                <span className="font-medium">AI Access</span>
              </TabsTrigger>
            )}
          </TabsList>
        </div>

        <TabsContent value="general">
          <GeneralSettings />
        </TabsContent>

        <TabsContent value="security">
          <SecuritySettings />
        </TabsContent>

        {showAIAccess && (
          <TabsContent value="ai-access">
            <AIAccessSettings />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

