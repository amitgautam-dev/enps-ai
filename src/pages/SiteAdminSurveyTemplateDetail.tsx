import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  FileText,
  ArrowLeft,
  Edit,
  Trash2,
  Plus,
  Save,
  X,
  CheckCircle,
} from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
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
  title?: string;
  name?: string; // Database field is 'name', but backend returns 'title'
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

export function SiteAdminSurveyTemplateDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<SurveyTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Edit states
  const [isEditingTemplate, setIsEditingTemplate] = useState(false);
  const [editedTitle, setEditedTitle] = useState('');
  const [editedDescription, setEditedDescription] = useState('');
  const [editedIsActive, setEditedIsActive] = useState(true);
  
  // Question dialog states
  const [questionDialogOpen, setQuestionDialogOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<SurveyTemplateQuestion | null>(null);
  const [questionForm, setQuestionForm] = useState({
    question: '',
    type: 'text' as 'text' | 'multiple_choice' | 'rating',
    required: false,
    options: [] as string[],
    newOption: '',
    presetType: 'custom' as 'agree' | 'scale-1-10' | 'scale-1-5' | 'custom',
  });

  useEffect(() => {
    if (id) {
      fetchTemplate();
    }
  }, [id]);

  const fetchTemplate = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('siteAdminAccessToken');
      const response = await axios.get(`/api/site-admin/survey-templates/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = response.data;
      setTemplate(data);
      setEditedTitle(data.title || data.name || '');
      setEditedDescription(data.description || '');
      setEditedIsActive(data.is_active);
    } catch (error) {
      console.error('Error fetching template:', error);
      toast.error('Failed to load template');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTemplate = async () => {
    if (!template) return;

    try {
      setSaving(true);
      const token = localStorage.getItem('siteAdminAccessToken');
      await axios.patch(
        `/api/site-admin/survey-templates/${template.id}`,
        {
          title: editedTitle,
          description: editedDescription,
          isActive: editedIsActive,
          // Note: enpsQuestion is not editable, it's fixed per template
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      setIsEditingTemplate(false);
      toast.success('Template updated successfully');
      fetchTemplate();
    } catch (error) {
      console.error('Error updating template:', error);
      toast.error('Failed to update template');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveQuestion = async () => {
    if (!template || !questionForm.question.trim()) {
      toast.error('Question text is required');
      return;
    }

    if (questionForm.type === 'multiple_choice' && questionForm.options.length === 0) {
      toast.error('Multiple choice questions require at least one option');
      return;
    }

    try {
      setSaving(true);
      const token = localStorage.getItem('siteAdminAccessToken');
      const currentQuestions = template.customQuestions || [];
      
      let updatedQuestions: SurveyTemplateQuestion[];
      if (editingQuestion) {
        // Update existing question
        updatedQuestions = currentQuestions.map((q) =>
          q.id === editingQuestion.id
            ? {
                ...q,
                question: questionForm.question,
                type: questionForm.type,
                required: questionForm.required,
                options: questionForm.type === 'multiple_choice' ? questionForm.options : undefined,
              }
            : q
        );
      } else {
        // Add new question
        const newQuestion: SurveyTemplateQuestion = {
          id: `temp-${Date.now()}`,
          question: questionForm.question,
          type: questionForm.type,
          required: questionForm.required,
          options: questionForm.type === 'multiple_choice' ? questionForm.options : undefined,
          order_index: currentQuestions.length,
        };
        updatedQuestions = [...currentQuestions, newQuestion];
      }

      await axios.patch(
        `/api/site-admin/survey-templates/${template.id}`,
        {
          customQuestions: updatedQuestions,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      setQuestionDialogOpen(false);
      resetQuestionForm();
      toast.success(editingQuestion ? 'Question updated successfully' : 'Question added successfully');
      fetchTemplate();
    } catch (error) {
      console.error('Error saving question:', error);
      toast.error('Failed to save question');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!template) return;

    if (!confirm('Are you sure you want to delete this question?')) {
      return;
    }

    try {
      setSaving(true);
      const token = localStorage.getItem('siteAdminAccessToken');
      const updatedQuestions = (template.customQuestions || []).filter(
        (q) => q.id !== questionId
      );

      await axios.patch(
        `/api/site-admin/survey-templates/${template.id}`,
        {
          customQuestions: updatedQuestions,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      toast.success('Question deleted successfully');
      fetchTemplate();
    } catch (error) {
      console.error('Error deleting question:', error);
      toast.error('Failed to delete question');
    } finally {
      setSaving(false);
    }
  };

  const openAddQuestionDialog = () => {
    resetQuestionForm();
    setEditingQuestion(null);
    setQuestionDialogOpen(true);
  };

  const openEditQuestionDialog = (question: SurveyTemplateQuestion) => {
    setEditingQuestion(question);
    const options = question.options || [];
    // Detect preset type based on options
    let presetType: 'agree' | 'scale-1-10' | 'scale-1-5' | 'custom' = 'custom';
    if (options.length === 5 && 
        options.includes('Strongly Agree') && 
        options.includes('Strongly Disagree')) {
      presetType = 'agree';
    } else if (options.length === 10 && 
               options.every((opt, i) => opt === String(i + 1))) {
      presetType = 'scale-1-10';
    } else if (options.length === 5 && 
               options.every((opt, i) => opt === String(i + 1))) {
      presetType = 'scale-1-5';
    }
    
    setQuestionForm({
      question: question.question,
      type: question.type,
      required: question.required,
      options: options,
      newOption: '',
      presetType: presetType,
    });
    setQuestionDialogOpen(true);
  };

  const resetQuestionForm = () => {
    setQuestionForm({
      question: '',
      type: 'text',
      required: false,
      options: [],
      newOption: '',
      presetType: 'custom',
    });
    setEditingQuestion(null);
  };

  const applyPresetOptions = (preset: 'agree' | 'scale-1-10' | 'scale-1-5' | 'custom') => {
    let newOptions: string[] = [];
    
    switch (preset) {
      case 'agree':
        newOptions = ['Strongly Agree', 'Agree', 'Neutral', 'Disagree', 'Strongly Disagree'];
        break;
      case 'scale-1-10':
        newOptions = Array.from({ length: 10 }, (_, i) => String(i + 1));
        break;
      case 'scale-1-5':
        newOptions = Array.from({ length: 5 }, (_, i) => String(i + 1));
        break;
      case 'custom':
        newOptions = [];
        break;
    }
    
    setQuestionForm({
      ...questionForm,
      presetType: preset,
      options: newOptions,
      newOption: '',
    });
  };

  const addOption = () => {
    if (questionForm.newOption.trim()) {
      setQuestionForm({
        ...questionForm,
        options: [...questionForm.options, questionForm.newOption.trim()],
        newOption: '',
      });
    }
  };

  const removeOption = (index: number) => {
    setQuestionForm({
      ...questionForm,
      options: questionForm.options.filter((_, i) => i !== index),
    });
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

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading template...</p>
        </div>
      </div>
    );
  }

  if (!template) {
    return (
      <div className="p-6">
        <Button variant="ghost" onClick={() => navigate('/site-admin/survey-templates')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Templates
        </Button>
        <div className="text-center py-12">
          <p className="text-gray-600">Template not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          onClick={() => navigate('/site-admin/survey-templates')}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Templates
        </Button>
        <div className="h-6 w-px bg-gray-300" />
        <div className="flex-1">
          {isEditingTemplate ? (
            <div className="flex items-center gap-4">
              <Input
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                className="text-2xl font-bold max-w-md"
              />
              <Button
                onClick={handleSaveTemplate}
                disabled={saving || !editedTitle.trim()}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
              >
                {saving ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Save Changes
              </Button>
              <Button
                variant="outline"
                onClick={() => {
              setIsEditingTemplate(false);
              setEditedTitle(template.title || template.name || '');
              setEditedDescription(template.description || '');
              setEditedIsActive(template.is_active);
                }}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <div>
              <h1 className="text-3xl font-bold text-slate-900">{template.title || template.name}</h1>
              <p className="text-slate-600 mt-1">{template.description}</p>
            </div>
          )}
        </div>
        {!isEditingTemplate && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setIsEditingTemplate(true)}
            >
              <Edit className="h-4 w-4 mr-2" />
              Edit Template
            </Button>
          </div>
        )}
      </div>

      {/* Template Info Bar */}
      <Card className="border-slate-200 bg-white/80 backdrop-blur-sm">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Badge className={getCategoryBadgeColor(template.category)}>
                {categoryLabels[template.category] || template.category}
              </Badge>
              <Badge variant="secondary">
                {template.customQuestions?.length || 0} Questions
              </Badge>
              <Badge variant="secondary" className="flex items-center gap-1">
                <FileText className="h-3 w-3" />
                {template.usage_count} uses
              </Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Label htmlFor="template-active" className="text-sm">
                  {template.is_active ? 'Active' : 'Inactive'}
                </Label>
                {isEditingTemplate ? (
                  <Switch
                    id="template-active"
                    checked={editedIsActive}
                    onCheckedChange={setEditedIsActive}
                  />
                ) : (
                  <Switch
                    id="template-active"
                    checked={template.is_active}
                    onCheckedChange={async (checked) => {
                      try {
                        const token = localStorage.getItem('siteAdminAccessToken');
                        await axios.patch(
                          `/api/site-admin/survey-templates/${template.id}`,
                          { isActive: checked },
                          {
                            headers: {
                              Authorization: `Bearer ${token}`,
                            },
                          }
                        );
                        toast.success(`Template ${checked ? 'activated' : 'deactivated'}`);
                        fetchTemplate();
                      } catch (error) {
                        console.error('Error updating template status:', error);
                        toast.error('Failed to update template status');
                      }
                    }}
                  />
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-6">
        {/* eNPS Question - Always First, Read-Only */}
        <div>
          <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
            <FileText className="h-5 w-5 text-purple-600" />
            eNPS Question
          </h2>
          <Card className="border-purple-200 bg-purple-50/50 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="space-y-2">
                <p className="text-slate-900 font-medium text-lg">{template.enps_question}</p>
                <p className="text-sm text-slate-600">
                  Score: 0-10 (0 = Not at all likely, 10 = Extremely likely)
                </p>
                <Badge variant="outline" className="mt-2 bg-purple-100 text-purple-800 border-purple-300">
                  Core eNPS Question - Cannot be edited
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Custom Questions */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Custom Questions</h2>
            {!isEditingTemplate && (
              <Button
                onClick={openAddQuestionDialog}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Question
              </Button>
            )}
          </div>

          {template.customQuestions && template.customQuestions.length > 0 ? (
            <div className="space-y-3">
              {template.customQuestions.map((question, index) => (
                <Card key={question.id} className="border-slate-200 bg-white/80 backdrop-blur-sm">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className="text-xs">Q{index + 1}</Badge>
                          <Badge variant="outline" className="text-xs">
                            {question.type === 'text' && 'Text'}
                            {question.type === 'multiple_choice' && 'Multiple Choice'}
                            {question.type === 'rating' && 'Rating'}
                          </Badge>
                          {question.required && (
                            <Badge variant="destructive" className="text-xs">
                              Required
                            </Badge>
                          )}
                        </div>
                        <p className="text-slate-900 font-medium text-sm mb-2">{question.question}</p>
                        {question.type === 'multiple_choice' && question.options && question.options.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2 mt-3">
                            <span className="text-xs font-medium text-slate-500 mr-1">Options:</span>
                            {question.options.map((option, optIndex) => (
                              <div
                                key={optIndex}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-md text-xs font-medium text-slate-700 hover:from-blue-100 hover:to-purple-100 transition-colors"
                              >
                                <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
                                {option}
                              </div>
                            ))}
                          </div>
                        )}
                        {question.type === 'rating' && (
                          <div className="mt-2">
                            <Badge variant="secondary" className="text-xs font-normal">
                              Rating: 1-5
                            </Badge>
                          </div>
                        )}
                      </div>
                      {!isEditingTemplate && (
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => openEditQuestionDialog(question)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                            onClick={() => handleDeleteQuestion(question.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-slate-200 bg-slate-50">
              <CardContent className="p-12 text-center">
                <FileText className="h-12 w-12 text-slate-400 mx-auto mb-4" />
                <p className="text-slate-600 mb-2">No custom questions</p>
                <p className="text-sm text-slate-500 mb-4">
                  This template only includes the eNPS question.
                </p>
                {!isEditingTemplate && (
                  <Button
                    onClick={openAddQuestionDialog}
                    variant="outline"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Question
                  </Button>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Add/Edit Question Slideout Panel */}
      <Sheet open={questionDialogOpen} onOpenChange={setQuestionDialogOpen}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="text-2xl">
              {editingQuestion ? 'Edit Question' : 'Add Question'}
            </SheetTitle>
            <SheetDescription>
              {editingQuestion
                ? 'Update the question details below'
                : 'Add a new custom question to this template'}
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="question-text">Question Text</Label>
              <Textarea
                id="question-text"
                value={questionForm.question}
                onChange={(e) => setQuestionForm({ ...questionForm, question: e.target.value })}
                placeholder="Enter your question..."
                rows={3}
                className="mt-1"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="question-type">Question Type</Label>
                <Select
                  value={questionForm.type}
                  onValueChange={(value: 'text' | 'multiple_choice' | 'rating') => {
                    setQuestionForm({
                      ...questionForm,
                      type: value,
                      options: value === 'multiple_choice' ? questionForm.options : [],
                    });
                  }}
                >
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Text</SelectItem>
                    <SelectItem value="multiple_choice">Multiple Choice</SelectItem>
                    <SelectItem value="rating">Rating</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2 pt-8">
                <Switch
                  id="question-required"
                  checked={questionForm.required}
                  onCheckedChange={(checked) =>
                    setQuestionForm({ ...questionForm, required: checked })
                  }
                />
                <Label htmlFor="question-required">Required</Label>
              </div>
            </div>

            {questionForm.type === 'multiple_choice' && (
              <div className="space-y-4">
                <div>
                  <Label>Preset Options</Label>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      variant={questionForm.presetType === 'agree' ? 'default' : 'outline'}
                      onClick={() => applyPresetOptions('agree')}
                      className="justify-start"
                      size="sm"
                    >
                      Agree Scale
                    </Button>
                    <Button
                      type="button"
                      variant={questionForm.presetType === 'scale-1-5' ? 'default' : 'outline'}
                      onClick={() => applyPresetOptions('scale-1-5')}
                      className="justify-start"
                      size="sm"
                    >
                      1-5 Scale
                    </Button>
                    <Button
                      type="button"
                      variant={questionForm.presetType === 'scale-1-10' ? 'default' : 'outline'}
                      onClick={() => applyPresetOptions('scale-1-10')}
                      className="justify-start"
                      size="sm"
                    >
                      1-10 Scale
                    </Button>
                    <Button
                      type="button"
                      variant={questionForm.presetType === 'custom' ? 'default' : 'outline'}
                      onClick={() => applyPresetOptions('custom')}
                      className="justify-start"
                      size="sm"
                    >
                      Custom
                    </Button>
                  </div>
                </div>

                <div>
                  <Label>Options</Label>
                  <div className="mt-2 space-y-2">
                    {questionForm.options.map((option, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Input
                          value={option}
                          readOnly={questionForm.presetType !== 'custom'}
                          className="flex-1"
                          onChange={(e) => {
                            if (questionForm.presetType === 'custom') {
                              const newOptions = [...questionForm.options];
                              newOptions[index] = e.target.value;
                              setQuestionForm({ ...questionForm, options: newOptions });
                            }
                          }}
                        />
                        {questionForm.presetType === 'custom' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeOption(index)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    ))}
                    {questionForm.presetType === 'custom' && (
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="Add new option..."
                          value={questionForm.newOption}
                          onChange={(e) =>
                            setQuestionForm({ ...questionForm, newOption: e.target.value })
                          }
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addOption();
                            }
                          }}
                          className="flex-1"
                        />
                        <Button
                          variant="outline"
                          onClick={addOption}
                          disabled={!questionForm.newOption.trim()}
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                    {questionForm.options.length === 0 && (
                      <p className="text-sm text-red-600 mt-2">
                        At least one option is required for multiple choice questions. Select a preset or add custom options.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {questionForm.type === 'rating' && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-800">
                  <strong>Rating Scale:</strong> Questions of this type use a 1-5 rating scale.
                </p>
              </div>
            )}
          </div>

          <SheetFooter className="mt-8 gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setQuestionDialogOpen(false);
                resetQuestionForm();
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveQuestion}
              disabled={saving || !questionForm.question.trim()}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
            >
              {saving ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              {editingQuestion ? 'Update Question' : 'Add Question'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}

