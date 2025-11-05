import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FileText, Search, BookOpen, TrendingUp, ArrowLeft, Check, HelpCircle } from 'lucide-react';
import axios from 'axios';
import { toast } from 'sonner';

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
  usage_count: number;
  customQuestions?: SurveyTemplateQuestion[];
  created_at: string;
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

export function SurveyTemplates() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<SurveyTemplate[]>([]);
  const [filteredTemplates, setFilteredTemplates] = useState<SurveyTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedTemplate, setSelectedTemplate] = useState<SurveyTemplate | null>(null);
  const [expandedTemplate, setExpandedTemplate] = useState<string | null>(null);

  useEffect(() => {
    fetchTemplates();
  }, []);

  useEffect(() => {
    filterTemplates();
  }, [templates, searchQuery, categoryFilter]);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('accessToken') || localStorage.getItem('auth_token');
      const response = await axios.get('/api/surveys/templates', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setTemplates(response.data);
    } catch (error) {
      console.error('Error fetching templates:', error);
      toast.error('Failed to load survey templates');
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
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  const handleSelectTemplate = (template: SurveyTemplate) => {
    setSelectedTemplate(template);
    // Also expand the template when selecting
    setExpandedTemplate(template.id);
  };

  const handleExpandTemplate = (templateId: string) => {
    setExpandedTemplate(expandedTemplate === templateId ? null : templateId);
    // Also select the template when expanding
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setSelectedTemplate(template);
    }
  };

  const handleUseTemplate = () => {
    if (!selectedTemplate) return;

    // Navigate back to create survey page with template ID
    navigate(`/surveys/create?template=${selectedTemplate.id}`);
  };

  const handleClearSelection = () => {
    setSelectedTemplate(null);
    setExpandedTemplate(null);
  };

  const getQuestionTypeLabel = (type: string) => {
    switch (type) {
      case 'text': return 'Text';
      case 'multiple_choice': return 'Multiple Choice';
      case 'rating': return 'Rating';
      default: return type;
    }
  };

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading templates...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`p-4 sm:p-6 space-y-4 sm:space-y-6 ${selectedTemplate ? 'pb-24' : ''}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-4">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate('/surveys/create')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
              <span className="break-words">Survey Template Library</span>
              <Badge variant="secondary" className="ml-2 bg-purple-100 text-purple-800 border-purple-200 text-xs sm:text-sm">
                {templates.length}+ Templates
              </Badge>
            </h1>
            <p className="text-xs sm:text-sm lg:text-base text-slate-600 mt-1">
              Browse and select from our comprehensive library of survey templates
            </p>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
        <CardContent className="p-6">
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                <Input
                  placeholder="Search templates by title or description..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 bg-white border-purple-200 focus:border-purple-400 focus:ring-purple-200"
                />
              </div>
              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('all');
                }}
                className="bg-white border-orange-200 text-orange-600 hover:bg-orange-50 hover:border-orange-300 w-full sm:w-auto"
              >
                Clear Filters
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="bg-white border-purple-200 focus:border-purple-400">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {Object.entries(categoryLabels).map(([key, label]) => (
                      <SelectItem key={key} value={key}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-end">
                <Badge variant="secondary" className="text-sm w-full justify-center py-2">
                  {filteredTemplates.length} template{filteredTemplates.length !== 1 ? 's' : ''} found
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Templates List - One per row */}
      <div className="space-y-3">
        {filteredTemplates.length === 0 ? (
          <div className="text-center py-12">
            <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">No templates found</h3>
            <p className="text-slate-500">
              {searchQuery || categoryFilter !== 'all'
                ? 'Try adjusting your filters.'
                : 'No survey templates available at the moment.'}
            </p>
          </div>
        ) : (
          filteredTemplates.map((template) => (
            <div
              key={template.id}
              className={`cursor-pointer transition-all duration-300 hover:shadow-xl hover:scale-[1.01] rounded-lg p-px ${
                selectedTemplate?.id === template.id 
                  ? 'ring-2 ring-purple-500' 
                  : ''
              }`}
              style={{
                background: selectedTemplate?.id === template.id 
                  ? 'linear-gradient(135deg, #e9d5ff 0%, #ddd6fe 100%)'
                  : 'linear-gradient(135deg, #c084fc, #a855f7, #9333ea)',
                borderRadius: '8px'
              }}
              onClick={() => handleExpandTemplate(template.id)}
            >
              <Card className="h-full rounded-lg border-0">
                <CardContent 
                  className="p-4 h-full"
                  style={{
                    background: selectedTemplate?.id === template.id 
                      ? 'linear-gradient(135deg, #e9d5ff 0%, #ddd6fe 100%)'
                      : 'linear-gradient(135deg, #fef3e2 0%, #fef7ed 100%)',
                    borderRadius: '7px'
                  }}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 mb-2">
                        <h3 className="font-semibold text-base lg:text-lg text-gray-800 break-words">{template.title}</h3>
                        <Badge className={`text-xs font-medium ${getCategoryBadgeColor(template.category)}`}>
                          {categoryLabels[template.category] || template.category}
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-600 mb-3 line-clamp-2">{template.description}</p>
                      
                      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 mb-3">
                        <div className="flex items-center gap-1">
                          <HelpCircle className="w-4 h-4" />
                          <span>{template.customQuestions?.length || 0} questions</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <TrendingUp className="w-4 h-4" />
                          <span>Used {template.usage_count} times</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-row lg:flex-col lg:items-end gap-2 lg:gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectTemplate(template);
                        }}
                        className="text-sm border-purple-200 text-purple-600 hover:bg-purple-50 hover:border-purple-300"
                      >
                        Select
                      </Button>
                    </div>
                  </div>

                  {/* Expanded Details - Show all questions */}
                  {expandedTemplate === template.id && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="space-y-4">
                        {/* eNPS Question */}
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-2">eNPS Question</h4>
                          <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                            <div className="flex items-start gap-2">
                              <HelpCircle className="w-4 h-4 text-blue-600 mt-0.5 flex-shrink-0" />
                              <div className="flex-1">
                                <p className="text-sm font-medium text-gray-900">{template.enps_question}</p>
                                <p className="text-xs text-gray-500 mt-1">Required • Rating scale (0-10)</p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Custom Questions */}
                        {template.customQuestions && template.customQuestions.length > 0 && (
                          <div>
                            <h4 className="text-sm font-medium text-gray-900 mb-2">Custom Questions</h4>
                            <div className="space-y-2">
                              {template.customQuestions.map((question, index) => (
                                <div key={question.id || index} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                                  <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                      <div className="flex items-center gap-2 mb-1">
                                        <p className="text-sm font-medium text-gray-900">{question.question}</p>
                                        {question.required && (
                                          <Badge variant="outline" className="text-xs bg-red-50 text-red-700 border-red-200">
                                            Required
                                          </Badge>
                                        )}
                                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                                          {getQuestionTypeLabel(question.type)}
                                        </Badge>
                                      </div>
                                      {question.options && question.options.length > 0 && (
                                        <div className="mt-2">
                                          <p className="text-xs text-gray-500 mb-1">Options:</p>
                                          <div className="flex flex-wrap gap-2">
                                            {question.options.map((option, optIndex) => (
                                              <Badge 
                                                key={optIndex} 
                                                variant="outline" 
                                                className="text-xs bg-white text-gray-700 border-gray-300"
                                              >
                                                {option}
                                              </Badge>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ))
        )}
      </div>

      {/* Fixed Action Buttons at Bottom */}
      {selectedTemplate && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
          <div className="max-w-7xl mx-auto p-4">
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <div className="text-sm text-gray-700 text-center sm:text-left">
                Selected: <span className="font-semibold text-purple-700 break-words">{selectedTemplate.title}</span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button 
                  variant="outline" 
                  onClick={handleClearSelection}
                  className="border-gray-300 text-gray-600 hover:bg-gray-50 w-full sm:w-auto"
                >
                  Clear Selection
                </Button>
                <Button 
                  onClick={handleUseTemplate}
                  className="bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white w-full sm:w-auto"
                >
                  <Check className="w-4 h-4 mr-2" />
                  Use This Template
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
