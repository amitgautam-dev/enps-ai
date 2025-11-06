import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, Building, Users2, MapPin } from 'lucide-react';
import { OrganizationUsers } from '@/components/organization/OrganizationUsers';
import { OrganizationDepartments } from '@/components/organization/OrganizationDepartments';
import { OrganizationTeams } from '@/components/organization/OrganizationTeams';
import { OrganizationLocations } from '@/components/organization/OrganizationLocations';

export function Organization() {
  const [activeTab, setActiveTab] = useState('users');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Organization</h1>
          <p className="text-slate-600">Manage users, departments, teams, and locations across your organization</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="mb-8">
          <TabsList className="inline-flex h-auto p-1 bg-slate-100 rounded-lg border border-slate-200">
            <TabsTrigger 
              value="users" 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:border data-[state=active]:border-blue-200 hover:bg-slate-50 whitespace-nowrap"
            >
              <Users className="w-4 h-4" />
              <span className="font-medium">Users</span>
            </TabsTrigger>
            <TabsTrigger 
              value="departments" 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-green-50 data-[state=active]:text-green-700 data-[state=active]:border data-[state=active]:border-green-200 hover:bg-slate-50 whitespace-nowrap"
            >
              <Building className="w-4 h-4" />
              <span className="font-medium">Departments</span>
            </TabsTrigger>
            <TabsTrigger 
              value="teams" 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700 data-[state=active]:border data-[state=active]:border-purple-200 hover:bg-slate-50 whitespace-nowrap"
            >
              <Users2 className="w-4 h-4" />
              <span className="font-medium">Teams</span>
            </TabsTrigger>
            <TabsTrigger 
              value="locations" 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-orange-50 data-[state=active]:text-orange-700 data-[state=active]:border data-[state=active]:border-orange-200 hover:bg-slate-50 whitespace-nowrap"
            >
              <MapPin className="w-4 h-4" />
              <span className="font-medium">Locations</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="users" className="mt-6">
          <div className="animate-in fade-in-50 duration-300">
            <OrganizationUsers />
          </div>
        </TabsContent>

        <TabsContent value="departments" className="mt-6">
          <div className="animate-in fade-in-50 duration-300">
            <OrganizationDepartments />
          </div>
        </TabsContent>

        <TabsContent value="teams" className="mt-6">
          <div className="animate-in fade-in-50 duration-300">
            <OrganizationTeams />
          </div>
        </TabsContent>

        <TabsContent value="locations" className="mt-6">
          <div className="animate-in fade-in-50 duration-300">
            <OrganizationLocations />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

