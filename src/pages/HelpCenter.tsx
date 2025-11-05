import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Ticket, BookOpen, BarChart3, MessageSquare, Search } from 'lucide-react';
import { TicketsTab } from '@/components/help/TicketsTab';
import { ENPSGuideTab } from '@/components/help/ENPSGuideTab';
import { EmployeeEngagementGuideTab } from '@/components/help/EmployeeEngagementGuideTab';
import { SentimentAnalysisGuideTab } from '@/components/help/SentimentAnalysisGuideTab';
import { HowToTab } from '@/components/help/HowToTab';

function HelpCenterContent() {
  const [activeTab, setActiveTab] = useState('tickets');

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Help Center</h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1">Get support, learn best practices, and find answers</p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="mb-8">
          <TabsList className="inline-flex h-auto p-1 bg-slate-100 rounded-lg border border-slate-200">
            <TabsTrigger 
              value="tickets" 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-blue-50 data-[state=active]:text-blue-700 data-[state=active]:border data-[state=active]:border-blue-200 hover:bg-slate-50 whitespace-nowrap"
            >
              <Ticket className="w-4 h-4" />
              <span className="font-medium">Tickets</span>
            </TabsTrigger>
            <TabsTrigger 
              value="enps-guide" 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-green-50 data-[state=active]:text-green-700 data-[state=active]:border data-[state=active]:border-green-200 hover:bg-slate-50 whitespace-nowrap"
            >
              <BarChart3 className="w-4 h-4" />
              <span className="font-medium">eNPS Guide</span>
            </TabsTrigger>
            <TabsTrigger 
              value="engagement-guide" 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-purple-50 data-[state=active]:text-purple-700 data-[state=active]:border data-[state=active]:border-purple-200 hover:bg-slate-50 whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4" />
              <span className="font-medium">Employee Engagement Guide</span>
            </TabsTrigger>
            <TabsTrigger 
              value="sentiment-guide" 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-orange-50 data-[state=active]:text-orange-700 data-[state=active]:border data-[state=active]:border-orange-200 hover:bg-slate-50 whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" />
              <span className="font-medium">Sentiment Analysis Guide</span>
            </TabsTrigger>
            <TabsTrigger 
              value="how-to" 
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md transition-all duration-200 data-[state=active]:bg-indigo-50 data-[state=active]:text-indigo-700 data-[state=active]:border data-[state=active]:border-indigo-200 hover:bg-slate-50 whitespace-nowrap"
            >
              <Search className="w-4 h-4" />
              <span className="font-medium">How-To</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="tickets" className="mt-6">
          <div className="animate-in fade-in-50 duration-300">
            <TicketsTab />
          </div>
        </TabsContent>
        
        <TabsContent value="enps-guide" className="mt-6">
          <div className="animate-in fade-in-50 duration-300">
            <ENPSGuideTab />
          </div>
        </TabsContent>
        
        <TabsContent value="engagement-guide" className="mt-6">
          <div className="animate-in fade-in-50 duration-300">
            <EmployeeEngagementGuideTab />
          </div>
        </TabsContent>
        
        <TabsContent value="sentiment-guide" className="mt-6">
          <div className="animate-in fade-in-50 duration-300">
            <SentimentAnalysisGuideTab />
          </div>
        </TabsContent>
        
        <TabsContent value="how-to" className="mt-6">
          <div className="animate-in fade-in-50 duration-300">
            <HowToTab />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function HelpCenter() {
  return <HelpCenterContent />;
}

export default HelpCenter;

