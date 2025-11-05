import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { 
  FileText, 
  Search, 
  Plus, 
  Eye, 
  Edit, 
  Trash2,
  Filter,
  TrendingUp
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import axios from 'axios';

interface SurveyTemplateQuestion {
  id: string;
  question: string;
  type: 'text' | 'multiple_choice' | 'rating';
  required: boolean;
  options?: string[];
  order_index: number;
}

interface SurveyTemplate {
  id: string;
  title: string;
  description: string;
  category: string;
  enps_question: string;
  is_active: boolean;
  usage_count: number;
  customQuestions?: SurveyTemplateQuestion[];
  created_at: string;
  updated_at: string;
}

const categoryLabels: Record<string, string> = {
  'core-enps': 'Core eNPS',
  'pulse': 'Pulse Survey',
  'onboarding': 'Onboarding',
  'exit': 'Exit Interview',
  'manager-effectiveness': 'Manager Effectiveness',
  'culture-values': 'Culture & Values',
  'benefits-compensation': 'Benefits & Compensation',
  'work-life-balance': 'Work-Life Balance',
  'diversity-inclusion': 'Diversity & Inclusion',
  'remote-work': 'Remote Work',
  'training-development': 'Training & Development',
  'annual-engagement': 'Annual Engagement',
  'quarterly-checkin': 'Quarterly Check-in',
  'team-department': 'Team/Department',
  'communication': 'Communication',
  'change-management': 'Change Management',
  'innovation': 'Innovation',
  'recognition': 'Recognition',
  'technology-tools': 'Technology & Tools',
  'wellness': 'Wellness',
  'strategy-vision': 'Strategy & Vision',
  'leadership-trust': 'Leadership Trust',
  'retention-risk': 'Retention Risk',
  'collaboration': 'Collaboration',
  'performance-management': 'Performance Management',
  'career-development': 'Career Development',
  'employee-voice': 'Employee Voice',
  'productivity': 'Productivity',
  'community': 'Community',
  'hybrid-work-policy': 'Hybrid Work Policy',
  'workplace-safety': 'Workplace Safety',
  'information-security': 'Information Security',
  'sexual-harassment': 'Sexual Harassment',
  'harassment-discrimination': 'Harassment & Discrimination',
  'compliance-ethics': 'Compliance & Ethics',
  'physical-security': 'Physical Security',
  'womens-safety': 'Women\'s Safety',
  'incident-reporting': 'Incident Reporting',
  'ai-adoption': 'AI Adoption',
  'ai-assistants': 'AI Assistants',
  'ai-strategy': 'AI Strategy',
  'job-security': 'Job Security',
  'developer-experience': 'Developer Experience',
  'automation': 'Automation',
  'digital-transformation': 'Digital Transformation',
  'future-of-work': 'Future of Work',
  'sustainability': 'Sustainability & ESG',
  'burnout-prevention': 'Burnout Prevention',
  'autonomy': 'Employee Autonomy',
  'communication-overload': 'Communication Overload',
  'meeting-effectiveness': 'Meeting Effectiveness',
  'tool-integration': 'Tool Integration',
  'career-transparency': 'Career Transparency',
};

export function SiteAdminSurveyTemplates() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<SurveyTemplate[]>([]);
  const [filteredTemplates, setFilteredTemplates] = useState<SurveyTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  useEffect(() => {
    fetchTemplates();
  }, []);

  useEffect(() => {
    filterTemplates();
  }, [templates, searchQuery, categoryFilter, statusFilter]);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('siteAdminAccessToken');
      const response = await axios.get('/api/site-admin/survey-templates', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setTemplates(response.data);
    } catch (error) {
      console.error('Error fetching templates:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterTemplates = () => {
    let filtered = [...templates];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (t) =>
          t.title.toLowerCase().includes(query) ||
          t.description?.toLowerCase().includes(query) ||
          categoryLabels[t.category]?.toLowerCase().includes(query)
      );
    }

    // Category filter
    if (categoryFilter !== 'all') {
      filtered = filtered.filter((t) => t.category === categoryFilter);
    }

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter((t) =>
        statusFilter === 'active' ? t.is_active : !t.is_active
      );
    }

    setFilteredTemplates(filtered);
  };

  const getCategoryBadgeColor = (category: string) => {
    const colors: Record<string, string> = {
      'core-enps': 'bg-blue-100 text-blue-800',
      'pulse': 'bg-purple-100 text-purple-800',
      'onboarding': 'bg-green-100 text-green-800',
      'exit': 'bg-red-100 text-red-800',
      'manager-effectiveness': 'bg-orange-100 text-orange-800',
      'culture-values': 'bg-indigo-100 text-indigo-800',
      'benefits-compensation': 'bg-yellow-100 text-yellow-800',
      'work-life-balance': 'bg-pink-100 text-pink-800',
      'diversity-inclusion': 'bg-teal-100 text-teal-800',
      'remote-work': 'bg-cyan-100 text-cyan-800',
      'training-development': 'bg-amber-100 text-amber-800',
      'annual-engagement': 'bg-violet-100 text-violet-800',
      'quarterly-checkin': 'bg-rose-100 text-rose-800',
      'team-department': 'bg-emerald-100 text-emerald-800',
      'communication': 'bg-sky-100 text-sky-800',
      'change-management': 'bg-fuchsia-100 text-fuchsia-800',
      'innovation': 'bg-lime-100 text-lime-800',
      'recognition': 'bg-amber-100 text-amber-800',
      'technology-tools': 'bg-slate-100 text-slate-800',
      'wellness': 'bg-green-100 text-green-800',
      'strategy-vision': 'bg-purple-100 text-purple-800',
      'leadership-trust': 'bg-blue-100 text-blue-800',
      'retention-risk': 'bg-orange-100 text-orange-800',
      'collaboration': 'bg-cyan-100 text-cyan-800',
      'performance-management': 'bg-indigo-100 text-indigo-800',
      'career-development': 'bg-emerald-100 text-emerald-800',
      'employee-voice': 'bg-pink-100 text-pink-800',
      'productivity': 'bg-yellow-100 text-yellow-800',
      'community': 'bg-teal-100 text-teal-800',
      'hybrid-work-policy': 'bg-violet-100 text-violet-800',
      'workplace-safety': 'bg-red-100 text-red-800',
      'information-security': 'bg-blue-100 text-blue-800',
      'sexual-harassment': 'bg-pink-100 text-pink-800',
      'harassment-discrimination': 'bg-orange-100 text-orange-800',
      'compliance-ethics': 'bg-indigo-100 text-indigo-800',
      'physical-security': 'bg-slate-100 text-slate-800',
      'womens-safety': 'bg-rose-100 text-rose-800',
      'incident-reporting': 'bg-amber-100 text-amber-800',
      'ai-adoption': 'bg-violet-100 text-violet-800',
      'ai-assistants': 'bg-purple-100 text-purple-800',
      'ai-strategy': 'bg-indigo-100 text-indigo-800',
      'job-security': 'bg-emerald-100 text-emerald-800',
      'developer-experience': 'bg-cyan-100 text-cyan-800',
      'automation': 'bg-lime-100 text-lime-800',
      'digital-transformation': 'bg-fuchsia-100 text-fuchsia-800',
      'future-of-work': 'bg-sky-100 text-sky-800',
      'sustainability': 'bg-green-100 text-green-800',
      'burnout-prevention': 'bg-orange-100 text-orange-800',
      'autonomy': 'bg-blue-100 text-blue-800',
      'communication-overload': 'bg-red-100 text-red-800',
      'meeting-effectiveness': 'bg-yellow-100 text-yellow-800',
      'tool-integration': 'bg-slate-100 text-slate-800',
      'career-transparency': 'bg-teal-100 text-teal-800',
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading survey templates...</p>
        </div>
      </div>
    );
  }

  return (
      <div className="p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Survey Template Library</h1>
            <p className="text-slate-600">Manage pre-built survey templates for organizations</p>
          </div>
          <Button 
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Template
          </Button>
        </div>

        {/* Filters */}
        <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search templates..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {Object.entries(categoryLabels)
                    .sort(([, labelA], [, labelB]) => labelA.localeCompare(labelB))
                    .map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="text-sm">
                  {filteredTemplates.length} template{filteredTemplates.length !== 1 ? 's' : ''}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Templates Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.map((template) => (
            <Card 
              key={template.id}
              className="border-slate-200 bg-white/80 backdrop-blur-sm hover:shadow-lg transition-shadow cursor-pointer"
              onClick={() => {
                navigate(`/site-admin/survey-templates/${template.id}`);
              }}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg mb-2">{template.title}</CardTitle>
                    <Badge className={getCategoryBadgeColor(template.category)}>
                      {categoryLabels[template.category] || template.category}
                    </Badge>
                  </div>
                  {!template.is_active && (
                    <Badge variant="secondary" className="bg-gray-100 text-gray-600">
                      Inactive
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="mb-4 min-h-[60px]">
                  {template.description}
                </CardDescription>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm text-slate-600">
                    <span>Questions:</span>
                    <span className="font-medium">{template.customQuestions?.length || 0}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm text-slate-600">
                    <span>Usage:</span>
                    <span className="font-medium flex items-center gap-1">
                      <TrendingUp className="h-3 w-3" />
                      {template.usage_count}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredTemplates.length === 0 && (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">No templates found</h3>
            <p className="text-slate-500">
              {searchQuery || categoryFilter !== 'all' || statusFilter !== 'all'
                ? 'Try adjusting your filters.'
                : 'Get started by creating your first survey template.'}
            </p>
          </div>
        )}
      </div>
  );
}

