import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RichTextEditor } from '@/components/ui/rich-text-editor';
import { MediaUpload, type CoverMedia } from '@/components/ui/media-upload';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { FileText, ArrowLeft, Plus, X, Calendar, Users, BookOpen, Trash2, Search, Check, ChevronDown, ChevronUp, GripVertical } from 'lucide-react';
import { apiService } from '@/services/api';
import { toast } from 'sonner';
import axios from 'axios';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/useAuth';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface CustomQuestion {
  id: string;
  question: string;
  type: 'text' | 'multiple_choice' | 'rating';
  required: boolean;
  options?: string[];
  presetType?: 'agree' | 'scale-1-10' | 'scale-1-5' | 'custom';
  newOption?: string; // For UI state when adding custom options
}

interface SurveySection {
  id: string;
  title: string;
  description?: string;
  enpsQuestion?: string;
  questions: CustomQuestion[];
}

interface SurveyTemplate {
  id: string;
  title: string;
  description: string;
  category: string;
  enps_question: string;
  customQuestions?: Array<{
    id: string;
    question: string;
    type: 'text' | 'multiple_choice' | 'rating';
    required: boolean;
    options?: string[];
  }>;
}

type FormStep = 'details' | number; // 'details' or section index

// Sortable Section Button Component
function SortableSectionButton({
  section,
  index,
  isActive,
  onClick,
}: {
  section: SurveySection;
  index: number;
  isActive: boolean;
  onClick: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: section.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="flex items-center">
      <Button
        variant={isActive ? 'default' : 'outline'}
        size="sm"
        onClick={onClick}
        className="max-w-[200px] truncate"
        title={section.title.trim() || `Section ${index + 1}`}
      >
        <div
          {...attributes}
          {...listeners}
          className="mr-1 cursor-grab active:cursor-grabbing"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <GripVertical className="w-3 h-3" />
        </div>
        {section.title.trim() || `Section ${index + 1}`}
      </Button>
    </div>
  );
}

export function CreateSurvey() {
  const navigate = useNavigate();
  const { id: surveyId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const isEditMode = !!surveyId;
  const isDepartmentManager = user?.isDepartmentManager || false;
  
  // Current step
  const [currentStep, setCurrentStep] = useState<FormStep>('details');
  
  // Survey details (step 1)
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [enpsQuestion, setEnpsQuestion] = useState('How likely are you to recommend this company as a place to work to a friend or colleague?');
  const [scheduleType, setScheduleType] = useState<'immediate' | 'custom'>('immediate');
  const [scheduledAt, setScheduledAt] = useState('');
  const [durationType, setDurationType] = useState<'1week' | '1month' | 'custom'>('1week');
  const [customDurationDays, setCustomDurationDays] = useState('');
  const [targetAllEmployees, setTargetAllEmployees] = useState(true);
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [coverMessage, setCoverMessage] = useState('');
  const [coverMedia, setCoverMedia] = useState<CoverMedia | null>(null);
  const [thankYouMessage, setThankYouMessage] = useState('Thank you for your feedback!');
  const [isAnonymous, setIsAnonymous] = useState(true);
  
  // Sections
  const [sections, setSections] = useState<SurveySection[]>([]);
  
  // Template search and filter for section forms
  const [templateSearchQuery, setTemplateSearchQuery] = useState('');
  const [selectedTemplateCategory, setSelectedTemplateCategory] = useState<string>('all');
  const [selectedTemplateInPanel, setSelectedTemplateInPanel] = useState<SurveyTemplate | null>(null);
  const [expandedTemplateId, setExpandedTemplateId] = useState<string | null>(null);
  const [showTemplateSheet, setShowTemplateSheet] = useState(false);
  const [templateSheetSectionId, setTemplateSheetSectionId] = useState<string | null>(null);

  // Fetch departments and teams
  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: async () => {
      const token = localStorage.getItem('accessToken') || localStorage.getItem('auth_token');
      const response = await axios.get('/api/organization/departments', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    },
  });

  const { data: teams = [] } = useQuery({
    queryKey: ['teams'],
    queryFn: async () => {
      const token = localStorage.getItem('accessToken') || localStorage.getItem('auth_token');
      const response = await axios.get('/api/organization/teams', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    },
  });

  // Fetch users to check for users without teams
  const { data: users = [] } = useQuery({
    queryKey: ['organization-users'],
    queryFn: async () => {
      const token = localStorage.getItem('accessToken') || localStorage.getItem('auth_token');
      const response = await axios.get('/api/organization/users', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      return response.data;
    },
  });

  // Find user's department
  const userDepartment = useMemo(() => {
    if (!user?.departmentId || !departments.length) return null;
    return departments.find((dept: any) => dept.id === user.departmentId);
  }, [user?.departmentId, departments]);

  // Check if there are users without teams in the department
  const hasUsersWithoutTeams = useMemo(() => {
    if (!isDepartmentManager || !user?.departmentId || !users.length) return false;
    return users.some((u: any) => 
      u.departmentId === user.departmentId && (!u.teamId || u.teamId === null)
    );
  }, [isDepartmentManager, user?.departmentId, users]);

  // Get users for a specific team
  const getUsersForTeam = (teamId: string | null) => {
    if (!users.length) return [];
    if (teamId === null) {
      // Users without teams
      if (isDepartmentManager && user?.departmentId) {
        // For department managers, only show users from their department
        return users.filter((u: any) => 
          u.departmentId === user.departmentId && (!u.teamId || u.teamId === null)
        );
      }
      // For other users, show all users without teams
      return users.filter((u: any) => !u.teamId || u.teamId === null);
    }
    // Users in the specific team
    return users.filter((u: any) => u.teamId === teamId);
  };

  // Filter teams for department managers when "My Entire Department" is unchecked
  const filteredTeams = useMemo(() => {
    if (isDepartmentManager && !targetAllEmployees && user?.departmentId) {
      // Only show teams from the department manager's department
      return teams.filter((team: any) => team.departmentId === user.departmentId);
    }
    // Show all teams for other users or when "My Entire Department" is checked
    return teams;
  }, [teams, isDepartmentManager, targetAllEmployees, user?.departmentId]);

  // Auto-select all teams and "No Team Assigned" when "My Entire Department" is unchecked for department managers
  useEffect(() => {
    if (isDepartmentManager && !targetAllEmployees && user?.departmentId && filteredTeams.length > 0) {
      // Select all teams from the department AND "No Team Assigned" if available
      const departmentTeamIds = filteredTeams.map((team: any) => team.id);
      // Only update if we don't have all teams and "No Team Assigned" selected already
      const currentTeamIds = selectedTeams.filter((id: string) => id !== 'no-team');
      const hasAllTeams = departmentTeamIds.length > 0 && 
        departmentTeamIds.every((id: string) => currentTeamIds.includes(id));
      const hasNoTeam = selectedTeams.includes('no-team');
      
      if (!hasAllTeams || (hasUsersWithoutTeams && !hasNoTeam)) {
        // Always include "No Team Assigned" if there are users without teams
        const teamsToSelect = hasUsersWithoutTeams 
          ? [...departmentTeamIds, 'no-team']
          : departmentTeamIds;
        setSelectedTeams(teamsToSelect);
      }
    } else if (targetAllEmployees && selectedTeams.length > 0) {
      // Clear selected teams when "My Entire Department" is checked
      setSelectedTeams([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDepartmentManager, targetAllEmployees, user?.departmentId, filteredTeams.length, hasUsersWithoutTeams]);

  const { data: templates = [] } = useQuery({
    queryKey: ['survey-templates'],
    queryFn: () => apiService.getSurveyTemplates(),
    enabled: true, // Always enabled so templates are available in section forms
  });

  // Load survey data if in edit mode
  const { data: existingSurvey } = useQuery({
    queryKey: ['survey', surveyId],
    queryFn: () => apiService.getSurvey(surveyId!),
    enabled: isEditMode && !!surveyId,
  });

  // Populate form when survey is loaded
  useEffect(() => {
    if (existingSurvey && isEditMode) {
      setTitle(existingSurvey.title || '');
      setDescription(existingSurvey.description || '');
      setEnpsQuestion(existingSurvey.enpsQuestion || (existingSurvey as any).enps_question || '');
      setCoverMessage(existingSurvey.coverMessage || (existingSurvey as any).cover_message || '');
      // Load cover media if exists
      const coverMediaData = (existingSurvey as any).coverMedia || (existingSurvey as any).cover_media;
      if (coverMediaData) {
        try {
          const parsed = typeof coverMediaData === 'string' ? JSON.parse(coverMediaData) : coverMediaData;
          setCoverMedia(parsed);
        } catch {
          // If it's just a URL string
          if (typeof coverMediaData === 'string') {
            const isImage = /\.(jpg|jpeg|png|gif|webp)(\?|$)/i.test(coverMediaData);
            const isVideo = /\.(mp4|webm|ogg)(\?|$)/i.test(coverMediaData);
            setCoverMedia({
              type: isImage ? 'image' : (isVideo ? 'video' : null),
              source: 'url',
              url: coverMediaData
            });
          }
        }
      }
      setThankYouMessage(existingSurvey.thankYouMessage || (existingSurvey as any).thank_you_message || 'Thank you for your feedback!');
      setIsAnonymous(existingSurvey.isAnonymous ?? (existingSurvey as any).is_anonymous ?? true);
      
      if (existingSurvey.scheduledAt) {
        setScheduleType('custom');
        const scheduledDate = new Date(existingSurvey.scheduledAt);
        setScheduledAt(scheduledDate.toISOString().slice(0, 16));
      }

      if (existingSurvey.endDate && existingSurvey.scheduledAt) {
        const startDate = new Date(existingSurvey.scheduledAt);
        const endDate = new Date(existingSurvey.endDate);
        const diffTime = endDate.getTime() - startDate.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 7) {
          setDurationType('1week');
        } else if (diffDays === 30) {
          setDurationType('1month');
        } else {
          setDurationType('custom');
          setCustomDurationDays(diffDays.toString());
        }
      }

      // Load target audience - check both targetAudience object and direct properties
      console.log('=== LOADING SURVEY FOR EDIT ===');
      console.log('existingSurvey:', existingSurvey);
      console.log('existingSurvey.targetAudience:', existingSurvey.targetAudience);
      console.log('existingSurvey.targetAllEmployees:', existingSurvey.targetAllEmployees);
      console.log('existingSurvey.targetDepartments:', existingSurvey.targetDepartments);
      console.log('existingSurvey.targetTeams:', existingSurvey.targetTeams);
      
      if (existingSurvey.targetAudience) {
        setTargetAllEmployees(existingSurvey.targetAudience.allEmployees || false);
        setSelectedDepartments(existingSurvey.targetAudience.departments || []);
        // Note: teams might be in targetAudience but not in type definition
        setSelectedTeams((existingSurvey.targetAudience as any).teams || []);
        console.log('Loaded from targetAudience object');
      } else {
        // Fallback to direct properties if targetAudience doesn't exist
        setTargetAllEmployees(existingSurvey.targetAllEmployees ?? false);
        setSelectedDepartments(existingSurvey.targetDepartments || []);
        setSelectedTeams(existingSurvey.targetTeams || []);
        console.log('Loaded from direct properties');
        console.log('Set targetAllEmployees:', existingSurvey.targetAllEmployees ?? false);
        console.log('Set selectedDepartments:', existingSurvey.targetDepartments || []);
        console.log('Set selectedTeams:', existingSurvey.targetTeams || []);
      }
      console.log('=== END LOADING SURVEY ===');

      // Load sections
      if (existingSurvey.sections && existingSurvey.sections.length > 0) {
        const loadedSections: SurveySection[] = existingSurvey.sections.map((section: any, idx: number) => ({
          id: section.id || `section-${idx}`,
          title: section.title || '',
          description: section.description || '',
          enpsQuestion: section.enps_question || section.enpsQuestion || '',
          questions: (section.questions || []).map((q: any, qIdx: number) => {
            const options = q.options || [];
            const detectedPresetType = q.type === 'multiple_choice' && options.length > 0
              ? detectPresetType(options)
              : 'custom';
            
            return {
              id: q.id || `q-${idx}-${qIdx}`,
              question: q.question || '',
              type: q.type || 'text',
              required: q.required || false,
              options: options,
              presetType: q.type === 'multiple_choice' ? detectedPresetType : undefined,
              newOption: '',
            };
          }),
        }));
        setSections(loadedSections);
      }
    }
  }, [existingSurvey, isEditMode]);

  // Add a new section
  const handleAddSection = () => {
    const newSection: SurveySection = {
      id: `section-${Date.now()}-${Math.random()}`,
      title: '',
      description: '',
      enpsQuestion: '',
      questions: [],
    };
    setSections([...sections, newSection]);
    setCurrentStep(sections.length);
  };

  // Delete a section
  const handleDeleteSection = (sectionId: string) => {
    const newSections = sections.filter(s => s.id !== sectionId);
    setSections(newSections);
    if (typeof currentStep === 'number' && currentStep >= newSections.length) {
      setCurrentStep('details');
    }
  };

  // Auto-save section order (only for existing surveys)
  const autoSaveSectionOrder = async (updatedSections: SurveySection[]) => {
    if (!isEditMode || !surveyId || isSubmitting || isAutoSaving) return;

    try {
      setIsAutoSaving(true);
      const token = localStorage.getItem('accessToken') || localStorage.getItem('auth_token');
      await axios.patch(
        `/api/surveys/${surveyId}`,
        {
          sections: updatedSections.map(s => ({
            title: s.title,
            description: s.description,
            enpsQuestion: s.enpsQuestion,
            questions: s.questions.filter(q => q.question.trim()).map(q => ({
              question: q.question,
              type: q.type,
              required: q.required,
              options: q.options,
            })),
          })),
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      // Silently save - order is now persisted
    } catch (error) {
      console.error('Failed to auto-save section order:', error);
      toast.error('Failed to save section order. Please try again.');
    } finally {
      setIsAutoSaving(false);
    }
  };

  // Handle drag end for section reordering
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = sections.findIndex(s => s.id === active.id);
      const newIndex = sections.findIndex(s => s.id === over.id);

      if (oldIndex !== -1 && newIndex !== -1) {
        const newSections = arrayMove(sections, oldIndex, newIndex);
        setSections(newSections);

        // Update current step if the active section was being viewed
        if (typeof currentStep === 'number' && currentStep === oldIndex) {
          setCurrentStep(newIndex);
        } else if (typeof currentStep === 'number' && currentStep > oldIndex && currentStep <= newIndex) {
          setCurrentStep(currentStep - 1);
        } else if (typeof currentStep === 'number' && currentStep < oldIndex && currentStep >= newIndex) {
          setCurrentStep(currentStep + 1);
        }

        // Auto-save section order if in edit mode
        if (isEditMode && surveyId) {
          await autoSaveSectionOrder(newSections);
        }
      }
    }
  };

  // Drag and drop sensors
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Update section
  const handleUpdateSection = (sectionId: string, updates: Partial<SurveySection>) => {
    setSections(sections.map(s => s.id === sectionId ? { ...s, ...updates } : s));
  };

  // Detect preset type from options
  const detectPresetType = (options?: string[]): 'agree' | 'scale-1-10' | 'scale-1-5' | 'custom' => {
    if (!options || options.length === 0) return 'custom';
    
    if (options.length === 5 && 
        options.includes('Strongly Agree') && 
        options.includes('Strongly Disagree')) {
      return 'agree';
    } else if (options.length === 10 && 
               options.every((opt, i) => opt === String(i + 1))) {
      return 'scale-1-10';
    } else if (options.length === 5 && 
               options.every((opt, i) => opt === String(i + 1))) {
      return 'scale-1-5';
    }
    return 'custom';
  };

  // Apply preset options to a question
  const applyPresetOptions = (sectionId: string, questionId: string, preset: 'agree' | 'scale-1-10' | 'scale-1-5' | 'custom') => {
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
    
    handleQuestionChange(sectionId, questionId, 'options', newOptions);
    handleQuestionChange(sectionId, questionId, 'presetType', preset);
  };

  // Add custom option to question
  const addCustomOption = (sectionId: string, questionId: string, newOption: string) => {
    const section = sections.find(s => s.id === sectionId);
    const question = section?.questions.find(q => q.id === questionId);
    if (!question) return;
    
    const currentOptions = question.options || [];
    if (newOption.trim()) {
      handleQuestionChange(sectionId, questionId, 'options', [...currentOptions, newOption.trim()]);
      handleQuestionChange(sectionId, questionId, 'newOption', '');
    }
  };

  // Remove custom option from question
  const removeCustomOption = (sectionId: string, questionId: string, index: number) => {
    const section = sections.find(s => s.id === sectionId);
    const question = section?.questions.find(q => q.id === questionId);
    if (!question || !question.options) return;
    
    const newOptions = question.options.filter((_, i) => i !== index);
    handleQuestionChange(sectionId, questionId, 'options', newOptions);
  };

  // Add question to section
  const handleAddQuestion = (sectionId: string) => {
    const newQuestion: CustomQuestion = {
      id: `q-${Date.now()}-${Math.random()}`,
        question: '',
        type: 'text',
        required: false,
      presetType: 'custom',
      newOption: '',
    };
    setSections(sections.map(s => 
      s.id === sectionId 
        ? { ...s, questions: [...s.questions, newQuestion] }
        : s
    ));
  };

  // Remove question from section
  const handleRemoveQuestion = (sectionId: string, questionId: string) => {
    setSections(sections.map(s =>
      s.id === sectionId
        ? { ...s, questions: s.questions.filter(q => q.id !== questionId) }
        : s
    ));
  };

  // Update question in section
  const handleQuestionChange = (sectionId: string, questionId: string, field: keyof CustomQuestion, value: any) => {
    setSections(sections.map(s =>
      s.id === sectionId
        ? {
            ...s,
            questions: s.questions.map(q =>
              q.id === questionId ? { ...q, [field]: value } : q
            ),
          }
        : s
    ));
  };

  // Select template for section (from slideout panel)
  const handleChooseTemplate = async () => {
    if (!selectedTemplateInPanel || !templateSheetSectionId) return;
    
    const section = sections.find(s => s.id === templateSheetSectionId);
    if (!section) return;

    // Increment usage count for the template
    try {
      const token = localStorage.getItem('accessToken') || localStorage.getItem('auth_token');
      await axios.post(
        `/api/surveys/templates/${selectedTemplateInPanel.id}/increment-usage`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
    } catch (error) {
      // Don't block the user if increment fails, just log it
      console.error('Failed to increment template usage count:', error);
    }

    // Add template questions to section (normalize options - ensure they're arrays)
    const templateQuestions: CustomQuestion[] = (selectedTemplateInPanel.customQuestions || []).map((q, idx) => {
      // Handle options - ensure it's an array
      // PostgreSQL TEXT[] arrays are automatically converted to JavaScript arrays by pg library
      let options: string[] | undefined;
      if (q.options) {
        if (Array.isArray(q.options)) {
          // Already an array - make a copy and filter out empty values
          options = q.options.filter(opt => opt && opt.trim()).map(opt => opt.trim());
        } else if (typeof q.options === 'string') {
          // If somehow it's a string, try to parse it or treat as single option
          // This shouldn't happen with TEXT[] but handle it gracefully
          try {
            const parsed = JSON.parse(q.options);
            options = Array.isArray(parsed) ? parsed : [q.options];
          } catch {
            options = [q.options];
          }
        }
      }

      // Detect preset type from options
      const detectedPresetType = q.type === 'multiple_choice' && options 
        ? detectPresetType(options) 
        : 'custom';

      return {
        id: `q-${Date.now()}-${idx}-${Math.random()}`,
        question: q.question || '',
        type: q.type || 'text',
        required: q.required || false,
        options: options && options.length > 0 ? options : undefined,
        presetType: q.type === 'multiple_choice' ? detectedPresetType : undefined,
        newOption: '',
      };
    });

    // Update section with title, description, eNPS question, and questions in a single state update
    setSections(sections.map(s =>
      s.id === templateSheetSectionId
        ? { 
            ...s, 
            title: selectedTemplateInPanel.title,
            description: selectedTemplateInPanel.description || '',
            enpsQuestion: selectedTemplateInPanel.enps_question || '',
            questions: [...s.questions, ...templateQuestions]
          }
        : s
    ));

    toast.success('Template imported to section!');
    setShowTemplateSheet(false);
    setSelectedTemplateInPanel(null);
    setExpandedTemplateId(null);
  };

  // Open template sheet for a section
  const handleOpenTemplateSheet = (sectionId: string) => {
    setTemplateSheetSectionId(sectionId);
    setShowTemplateSheet(true);
    setSelectedTemplateInPanel(null);
    setExpandedTemplateId(null);
    setTemplateSearchQuery('');
    setSelectedTemplateCategory('all');
  };

  const handleToggleDepartment = (deptId: string) => {
    setSelectedDepartments(
      selectedDepartments.includes(deptId)
        ? selectedDepartments.filter((id) => id !== deptId)
        : [...selectedDepartments, deptId]
    );
  };

  const handleToggleTeam = (teamId: string) => {
    setSelectedTeams(
      selectedTeams.includes(teamId)
        ? selectedTeams.filter((id) => id !== teamId)
        : [...selectedTeams, teamId]
    );
  };

  const handleToggleNoTeam = () => {
    const NO_TEAM_ID = 'no-team';
    setSelectedTeams(
      selectedTeams.includes(NO_TEAM_ID)
        ? selectedTeams.filter((id) => id !== NO_TEAM_ID)
        : [...selectedTeams, NO_TEAM_ID]
    );
  };

  // Navigate to section form
  const goToSection = (index: number) => {
    if (index >= 0 && index < sections.length) {
      setCurrentStep(index);
    }
  };

  // Calculate end date
  const calculateEndDate = (): string | undefined => {
    const startDate = scheduleType === 'immediate' ? new Date() : new Date(scheduledAt);
    
    if (durationType === '1week') {
      return new Date(startDate.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
    } else if (durationType === '1month') {
      return new Date(startDate.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
    } else if (durationType === 'custom' && customDurationDays) {
      const days = parseInt(customDurationDays);
      return new Date(startDate.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
    }
    return undefined;
  };


  // Upload media file if needed
  const uploadMedia = async (media: CoverMedia): Promise<string | null> => {
    if (!media || media.source === 'url') {
      return media?.url || null;
    }

    const token = localStorage.getItem('accessToken') || localStorage.getItem('auth_token');
    const formData = new FormData();
    
    if (media.file) {
      formData.append('file', media.file);
    } else if (media.blob) {
      // Convert blob to file for webcam recordings
      const file = new File([media.blob], `recording-${Date.now()}.webm`, { type: 'video/webm' });
      formData.append('file', file);
    } else {
      return media.url || null;
    }

    try {
      // Use relative URL to go through Vite proxy (works for both localhost and network IP)
      const uploadUrl = '/api/surveys/upload-media';
      
      const response = await axios.post(uploadUrl, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
      });
      
      // Return full URL if relative, otherwise return as-is
      const url = response.data.url;
      if (url && url.startsWith('/')) {
        // Static files are served at /uploads, not /api/uploads
        // For relative URLs, use current origin (works for both localhost and network IP)
        return `${window.location.origin}${url}`;
      }
      return url;
    } catch (error: any) {
      console.error('Media upload error:', error);
      toast.error(error.response?.data?.error || 'Failed to upload media');
      throw error;
    }
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    if (!title.trim()) {
      toast.error('Survey title is required');
      return;
    }

    if (!enpsQuestion.trim()) {
      toast.error('Survey eNPS question is required');
      return;
    }

    if (scheduleType === 'custom' && !scheduledAt) {
      toast.error('Please select a start date and time');
      return;
    }

    if (durationType === 'custom' && (!customDurationDays || parseInt(customDurationDays) < 1)) {
      toast.error('Please enter a valid number of days for duration');
      return;
    }

    if (sections.length === 0) {
      toast.error('Please add at least one section');
      return;
    }

    // Validate sections
    for (const section of sections) {
      if (!section.title.trim()) {
        toast.error(`Section "${section.title || 'Untitled'}" needs a title`);
        return;
      }
      if (!section.enpsQuestion || !section.enpsQuestion.trim()) {
        toast.error(`Section "${section.title}" needs an eNPS question`);
        return;
      }
    }

    try {
      setIsSubmitting(true);
      const endDate = calculateEndDate();

      // Upload media if needed
      let coverMediaUrl: string | null = null;
      if (coverMedia) {
        coverMediaUrl = await uploadMedia(coverMedia);
      }

      if (isEditMode && surveyId) {
        // For department managers: if "My Entire Department" is selected, set targetDepartments to their department
        let finalTargetDepartments = selectedDepartments;
        let finalTargetAllEmployees = targetAllEmployees;
        
        if (isDepartmentManager && targetAllEmployees && user?.departmentId) {
          // When department manager selects "My Entire Department", target their department specifically
          finalTargetAllEmployees = false;
          finalTargetDepartments = [user.departmentId];
        }

        // Update existing survey - use snake_case for backend
        const token = localStorage.getItem('accessToken') || localStorage.getItem('auth_token');
        await axios.patch(
          `/api/surveys/${surveyId}`,
          {
            title,
            description,
            enps_question: enpsQuestion,
            scheduled_at: scheduleType === 'immediate' ? undefined : scheduledAt,
            end_date: endDate,
            cover_message: coverMessage,
            cover_media: coverMediaUrl ? JSON.stringify({ type: coverMedia.type, source: coverMedia.source, url: coverMediaUrl }) : null,
            thank_you_message: thankYouMessage,
            target_all_employees: finalTargetAllEmployees,
            targetDepartments: finalTargetDepartments,
            targetTeams: selectedTeams.filter((id: string) => id !== 'no-team'), // Filter out "no-team" as it's not a valid UUID
            is_anonymous: isAnonymous,
            sections: sections.map(s => ({
              title: s.title,
              description: s.description,
              enpsQuestion: s.enpsQuestion,
              questions: s.questions.filter(q => q.question.trim()).map(q => ({
                question: q.question,
                type: q.type,
                required: q.required,
                options: q.options,
              })),
            })),
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        toast.success('Survey updated successfully!');
      } else {
      // For department managers: if "My Entire Department" is selected, set targetDepartments to their department
      let finalTargetDepartments = selectedDepartments;
      let finalTargetAllEmployees = targetAllEmployees;
      
      if (isDepartmentManager && targetAllEmployees && user?.departmentId) {
        // When department manager selects "My Entire Department", target their department specifically
        finalTargetAllEmployees = false;
        finalTargetDepartments = [user.departmentId];
      }

      await apiService.createSurvey({
        title,
        description,
        enpsQuestion,
        sections: sections.map(s => ({
          title: s.title,
          description: s.description,
          enpsQuestion: s.enpsQuestion,
          questions: s.questions.filter(q => q.question.trim()).map(q => ({
            question: q.question,
            type: q.type,
            required: q.required,
            options: q.options,
          })),
        })),
        status: scheduleType === 'immediate' ? 'active' : 'scheduled',
        scheduledAt: scheduleType === 'immediate' ? undefined : scheduledAt,
        endDate,
        coverMessage,
        coverMedia: coverMediaUrl ? { type: coverMedia.type, source: coverMedia.source, url: coverMediaUrl } : undefined,
        thankYouMessage,
        targetAllEmployees: finalTargetAllEmployees,
        targetDepartments: finalTargetDepartments,
        targetTeams: selectedTeams.filter((id: string) => id !== 'no-team'), // Filter out "no-team" as it's not a valid UUID
        isAnonymous,
      });
      toast.success('Survey created successfully!');
      }
      navigate('/surveys');
    } catch (error: any) {
      console.error('Error creating survey:', error);
      toast.error(error.response?.data?.error || 'Failed to create survey');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Render details form (step 1) - 2-column layout
  const renderDetailsForm = () => (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 w-full">
      {/* Left Column */}
          <div className="space-y-6">
            <Card className="bg-gradient-to-br from-blue-50 to-indigo-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-lg">Survey Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Survey Title *</Label>
                  <Input
                    id="title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Q1 2025 Employee Engagement Survey"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide context about this survey..."
                    rows={3}
                  />
                </div>

            <div className="space-y-2">
              <Label htmlFor="enps-question">Default eNPS Question *</Label>
              <Textarea
                id="enps-question"
                value={enpsQuestion}
                onChange={(e) => setEnpsQuestion(e.target.value)}
                placeholder="How likely are you to recommend this company as a place to work?"
                rows={3}
                required
              />
              <p className="text-xs text-slate-500">
                Note: Each section will also have its own eNPS question. This is the survey-level eNPS question.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="cover-message">Cover Message</Label>
              <RichTextEditor
                value={coverMessage}
                onChange={setCoverMessage}
                placeholder="Welcome message shown when users start the survey..."
              />
              <p className="text-xs text-slate-500">
                Use the formatting toolbar to add bold, italic, lists, and links to your message.
              </p>
            </div>

            <div className="space-y-2">
              <MediaUpload
                value={coverMedia}
                onChange={setCoverMedia}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="thank-you-message">Thank You Message</Label>
              <RichTextEditor
                value={thankYouMessage}
                onChange={setThankYouMessage}
                placeholder="Message shown after survey completion..."
              />
              <p className="text-xs text-slate-500">
                Use the formatting toolbar to add bold, italic, lists, and links to your message.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right Column */}
      <div className="space-y-6">
        <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Schedule & Duration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="schedule-type">Schedule *</Label>
                    <Select
                      value={scheduleType}
                      onValueChange={(value: 'immediate' | 'custom') => {
                        setScheduleType(value);
                        if (value === 'immediate') {
                          setScheduledAt('');
                        }
                      }}
                    >
                      <SelectTrigger id="schedule-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="immediate">Immediate</SelectItem>
                        <SelectItem value="custom">Custom Date</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {scheduleType === 'custom' && (
                    <div className="space-y-2">
                      <Label htmlFor="scheduled-at">Start Date & Time *</Label>
                      <Input
                        id="scheduled-at"
                        type="datetime-local"
                        value={scheduledAt}
                        onChange={(e) => setScheduledAt(e.target.value)}
                        className="w-full"
                        required={scheduleType === 'custom'}
                      />
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="duration-type">Active Duration *</Label>
                    <Select
                      value={durationType}
                      onValueChange={(value: '1week' | '1month' | 'custom') => {
                        setDurationType(value);
                        if (value !== 'custom') {
                          setCustomDurationDays('');
                        }
                      }}
                    >
                      <SelectTrigger id="duration-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1week">1 Week</SelectItem>
                        <SelectItem value="1month">1 Month</SelectItem>
                        <SelectItem value="custom">Custom (Days)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {durationType === 'custom' && (
                    <div className="space-y-2">
                      <Label htmlFor="custom-duration">Number of Days *</Label>
                      <Input
                        id="custom-duration"
                        type="number"
                        min="1"
                        value={customDurationDays}
                        onChange={(e) => setCustomDurationDays(e.target.value)}
                        placeholder="Enter number of days"
                        className="w-full"
                        required={durationType === 'custom'}
                      />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Target Audience
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                  <div className="space-y-0.5">
                    <Label htmlFor="is-anonymous">Anonymous Responses</Label>
                    <p className="text-xs text-slate-500">
                      When enabled, responses will be collected anonymously without identifying the respondent
                    </p>
                  </div>
                  <Switch
                    id="is-anonymous"
                    checked={isAnonymous}
                    onCheckedChange={setIsAnonymous}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label>{isDepartmentManager ? 'My Entire Department' : 'All Employees'}</Label>
                    <p className="text-sm text-slate-600">
                      {isDepartmentManager 
                        ? 'Send survey to all employees in your department'
                        : 'Send survey to all employees in the organization'}
                    </p>
                  </div>
                  <Switch
                    checked={targetAllEmployees}
                    onCheckedChange={setTargetAllEmployees}
                  />
                </div>

                {!targetAllEmployees && (
                  <>
                    {isDepartmentManager ? (
                      // For department managers, just show their department name
                      <div className="space-y-2">
                        <Label>Department</Label>
                        <div className="p-3 bg-slate-50 rounded-md border border-slate-200">
                          <p className="text-sm font-medium text-slate-900">
                            {userDepartment?.name || user?.department || 'Your Department'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      // For other users, show departments dropdown
                      <div className="space-y-2">
                        <Label>Departments</Label>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {departments.map((dept: any) => (
                            <div key={dept.id} className="flex items-center space-x-2">
                              <Checkbox
                                id={`dept-${dept.id}`}
                                checked={selectedDepartments.includes(dept.id)}
                                onCheckedChange={() => handleToggleDepartment(dept.id)}
                              />
                              <Label
                                htmlFor={`dept-${dept.id}`}
                                className="text-sm font-normal cursor-pointer"
                              >
                                {dept.name}
                              </Label>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label>Teams</Label>
                      <div className="space-y-2 max-h-40 overflow-y-auto">
                        {isDepartmentManager && hasUsersWithoutTeams && (
                          <div className="space-y-1">
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id="no-team"
                                checked={selectedTeams.includes('no-team')}
                                onCheckedChange={handleToggleNoTeam}
                              />
                              <Label
                                htmlFor="no-team"
                                className="text-sm font-normal cursor-pointer"
                              >
                                No Team Assigned
                              </Label>
                            </div>
                            {getUsersForTeam(null).length > 0 && (
                              <div className="ml-6 mt-1 p-2 bg-slate-50 rounded-md border border-slate-100">
                                <p className="text-xs text-slate-600 leading-relaxed">
                                  {getUsersForTeam(null).map((u: any) => u.name).join(', ')}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                        {filteredTeams.map((team: any) => {
                          const teamUsers = getUsersForTeam(team.id);
                          return (
                            <div key={team.id} className="space-y-1">
                              <div className="flex items-center space-x-2">
                                <Checkbox
                                  id={`team-${team.id}`}
                                  checked={selectedTeams.includes(team.id)}
                                  onCheckedChange={() => handleToggleTeam(team.id)}
                                />
                                <Label
                                  htmlFor={`team-${team.id}`}
                                  className="text-sm font-normal cursor-pointer"
                                >
                                  {team.name}
                                </Label>
                              </div>
                              {teamUsers.length > 0 && (
                                <div className="ml-6 mt-1 p-2 bg-slate-50 rounded-md border border-slate-100">
                                  <p className="text-xs text-slate-600 leading-relaxed">
                                    {teamUsers.map((u: any) => u.name).join(', ')}
                                  </p>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
    </div>
  );

  // Render section form - with Browse Template Library as separate section
  const renderSectionForm = (sectionIndex: number) => {
    const section = sections[sectionIndex];
    if (!section) return null;

    return (
      <div className="space-y-6 max-w-7xl mx-auto">
        {/* Browse Template Library Section - Simple button */}
        <Card className="bg-gradient-to-r from-purple-100 via-purple-200 to-indigo-200 border-purple-300 shadow-lg">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <CardTitle className="text-xl flex items-center gap-2 text-slate-900">
                  <BookOpen className="w-6 h-6" />
                  Browse Survey Template Library
                </CardTitle>
                <p className="text-sm text-slate-700 mt-2">
                  Import questions from pre-built survey templates to quickly build your survey section. 
                  Templates include questions organized by category and will automatically populate your section 
                  with the template's title, eNPS question, and all associated questions.
                </p>
              </div>
              <Badge variant="secondary" className="bg-white/20 text-slate-900 border-white/30 backdrop-blur-sm h-fit">
                {templates.length}+ Templates
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="bg-white/60 backdrop-blur-sm rounded-lg p-6">
            <div className="flex items-center justify-center">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => handleOpenTemplateSheet(section.id)}
                className="bg-white hover:bg-white border-purple-300 text-purple-700 hover:text-purple-900 shadow-md hover:shadow-lg transition-all"
              >
                <BookOpen className="w-5 h-5 mr-2" />
                Select a Template
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Section Form - 2-column layout */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          {/* Left Column - Section Details */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Section {sectionIndex + 1} Details</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDeleteSection(section.id)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    Delete Section
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor={`section-title-${section.id}`}>Section Title *</Label>
                  <Input
                    id={`section-title-${section.id}`}
                    value={section.title}
                    onChange={(e) => handleUpdateSection(section.id, { title: e.target.value })}
                    placeholder="e.g., Work Environment"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`section-description-${section.id}`}>Section Description</Label>
                  <Textarea
                    id={`section-description-${section.id}`}
                    value={section.description || ''}
                    onChange={(e) => handleUpdateSection(section.id, { description: e.target.value })}
                    placeholder="Optional description for this section..."
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`section-enps-${section.id}`}>eNPS Question *</Label>
                  <Textarea
                    id={`section-enps-${section.id}`}
                    value={section.enpsQuestion || ''}
                    onChange={(e) => handleUpdateSection(section.id, { enpsQuestion: e.target.value })}
                    placeholder="How likely are you to recommend this company as a place to work?"
                    rows={4}
                    required
                  />
                  <p className="text-xs text-slate-500">
                    This is the core eNPS question (0-10 scale) for this section. Required.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Questions */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Questions</CardTitle>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleAddQuestion(section.id)}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Question
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {section.questions.length > 0 ? (
                  <div className="space-y-4">
                    {section.questions.map((question, qIndex) => (
                  <div
                    key={question.id}
                        className="space-y-3 p-4 border rounded-lg bg-slate-50"
                  >
                    <div className="flex items-center gap-2">
                      <Input
                        value={question.question}
                        onChange={(e) =>
                              handleQuestionChange(section.id, question.id, 'question', e.target.value)
                        }
                            placeholder={`Question ${qIndex + 1}`}
                        className="flex-1"
                      />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                            onClick={() => handleRemoveQuestion(section.id, question.id)}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label className="text-sm">Type</Label>
                        <Select
                          value={question.type}
                              onValueChange={(value: 'text' | 'multiple_choice' | 'rating') => {
                                handleQuestionChange(section.id, question.id, 'type', value);
                                // Initialize presetType when switching to multiple_choice
                                if (value === 'multiple_choice' && !question.presetType) {
                                  handleQuestionChange(section.id, question.id, 'presetType', 'custom');
                                  if (!question.options || question.options.length === 0) {
                                    handleQuestionChange(section.id, question.id, 'options', []);
                                  }
                                }
                              }}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="text">Text</SelectItem>
                            <SelectItem value="multiple_choice">Multiple Choice</SelectItem>
                            <SelectItem value="rating">Rating</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-center space-x-2 pt-8">
                        <Checkbox
                          id={`required-${question.id}`}
                          checked={question.required}
                          onCheckedChange={(checked) =>
                                handleQuestionChange(section.id, question.id, 'required', checked)
                          }
                        />
                        <Label htmlFor={`required-${question.id}`} className="text-sm">
                          Required
                        </Label>
                      </div>
                    </div>

                        {question.type === 'multiple_choice' && (
                          <div className="space-y-4">
                            <div>
                              <Label className="text-sm">Preset Options</Label>
                              <div className="mt-2 grid grid-cols-2 gap-2">
                                <Button
                                  type="button"
                                  variant={(question.presetType || detectPresetType(question.options)) === 'agree' ? 'default' : 'outline'}
                                  onClick={() => applyPresetOptions(section.id, question.id, 'agree')}
                                  className="justify-start"
                                  size="sm"
                                >
                                  Agree Scale
                                </Button>
                                <Button
                                  type="button"
                                  variant={(question.presetType || detectPresetType(question.options)) === 'scale-1-5' ? 'default' : 'outline'}
                                  onClick={() => applyPresetOptions(section.id, question.id, 'scale-1-5')}
                                  className="justify-start"
                                  size="sm"
                                >
                                  1-5 Scale
                                </Button>
                                <Button
                                  type="button"
                                  variant={(question.presetType || detectPresetType(question.options)) === 'scale-1-10' ? 'default' : 'outline'}
                                  onClick={() => applyPresetOptions(section.id, question.id, 'scale-1-10')}
                                  className="justify-start"
                                  size="sm"
                                >
                                  1-10 Scale
                                </Button>
                                <Button
                                  type="button"
                                  variant={(question.presetType || detectPresetType(question.options)) === 'custom' ? 'default' : 'outline'}
                                  onClick={() => applyPresetOptions(section.id, question.id, 'custom')}
                                  className="justify-start"
                                  size="sm"
                                >
                                  Custom
                                </Button>
                  </div>
                            </div>

                            <div>
                              <Label className="text-sm">Options</Label>
                              <div className="mt-2 space-y-2">
                                {question.options && question.options.length > 0 ? (
                                  question.options.map((option, index) => (
                                    <div key={index} className="flex items-center gap-2">
                                      <Input
                                        value={option}
                                        readOnly={(question.presetType || detectPresetType(question.options)) !== 'custom'}
                                        className="flex-1"
                                        onChange={(e) => {
                                          const currentPresetType = question.presetType || detectPresetType(question.options);
                                          if (currentPresetType === 'custom') {
                                            const newOptions = [...(question.options || [])];
                                            newOptions[index] = e.target.value;
                                            handleQuestionChange(section.id, question.id, 'options', newOptions);
                                          }
                                        }}
                                      />
                                      {(question.presetType || detectPresetType(question.options)) === 'custom' && (
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => removeCustomOption(section.id, question.id, index)}
                                        >
                                          <X className="h-4 w-4" />
                                        </Button>
                                      )}
                                    </div>
                                  ))
                                ) : (
                                  <p className="text-sm text-slate-500 italic">No options yet. Select a preset or add custom options.</p>
                                )}
                                {(question.presetType || detectPresetType(question.options)) === 'custom' && (
                                  <div className="flex items-center gap-2">
                                    <Input
                                      placeholder="Add new option..."
                                      value={question.newOption || ''}
                                      onChange={(e) =>
                                        handleQuestionChange(section.id, question.id, 'newOption', e.target.value)
                                      }
                                      onKeyPress={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          addCustomOption(section.id, question.id, question.newOption || '');
                                        }
                                      }}
                                      className="flex-1"
                                    />
                <Button
                  type="button"
                  variant="outline"
                                      onClick={() => addCustomOption(section.id, question.id, question.newOption || '')}
                                      disabled={!question.newOption?.trim()}
                >
                                      <Plus className="h-4 w-4" />
                </Button>
                                  </div>
                                )}
                                {question.options && question.options.length === 0 && (
                                  <p className="text-sm text-red-600 mt-2">
                                    At least one option is required for multiple choice questions. Select a preset or add custom options.
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-slate-500 text-sm">
                    No questions yet. Add questions manually or import from templates above.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => navigate('/surveys')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
              {isEditMode ? 'Edit Survey' : 'Create New Survey'}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              {currentStep === 'details' 
                ? 'Step 1: Survey Details'
                : (() => {
                    const sectionIndex = currentStep as number;
                    const section = sections[sectionIndex];
                    const sectionTitle = section?.title.trim() || `Section ${sectionIndex + 1}`;
                    return `Step ${sectionIndex + 2}: ${sectionTitle}`;
                  })()
              }
            </p>
          </div>
        </div>
      </div>

      {/* Progress Indicator */}
      <Card className="bg-slate-50">
        <CardContent className="pt-6">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              <Button
                variant={currentStep === 'details' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setCurrentStep('details')}
              >
                Details
              </Button>
              <SortableContext
                items={sections.map(s => s.id)}
                strategy={horizontalListSortingStrategy}
              >
                {sections.map((section, idx) => (
                  <SortableSectionButton
                    key={section.id}
                    section={section}
                    index={idx}
                    isActive={currentStep === idx}
                    onClick={() => goToSection(idx)}
                  />
                ))}
              </SortableContext>
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddSection}
                className="text-green-600 border-green-300 hover:bg-green-50"
              >
                <Plus className="w-4 h-4 mr-1" />
                Add Section
              </Button>
            </div>
          </DndContext>
        </CardContent>
      </Card>

      {/* Form Content */}
      <div className="w-full">
        {currentStep === 'details' ? renderDetailsForm() : renderSectionForm(currentStep as number)}
        </div>

        {/* Action Buttons */}
      <div className="flex flex-col-reverse sm:flex-row justify-center gap-2 max-w-4xl mx-auto">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate('/surveys')}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button 
          type="button"
          onClick={handleSubmit} 
            className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-purple-600"
            disabled={isSubmitting}
          >
            {isSubmitting 
              ? (isEditMode ? 'Updating...' : 'Creating...') 
              : (isEditMode ? 'Update Survey' : 'Create Survey')}
          </Button>
        </div>

      {/* Template Selection Slideout Panel */}
      <Sheet open={showTemplateSheet} onOpenChange={setShowTemplateSheet}>
        <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="text-2xl flex items-center gap-2">
              <BookOpen className="w-6 h-6" />
              Browse Survey Template Library
            </SheetTitle>
            <SheetDescription>
              Select a template to import questions into your survey section
            </SheetDescription>
          </SheetHeader>

          <div className="mt-6 space-y-4 pb-24">
            {/* Search and Filter */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-5 h-5" />
                <Input
                  placeholder="Search templates..."
                  value={templateSearchQuery}
                  onChange={(e) => setTemplateSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <Select value={selectedTemplateCategory} onValueChange={setSelectedTemplateCategory}>
                <SelectTrigger>
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {(() => {
                    const uniqueCategories = Array.from(new Set(templates.map((t: SurveyTemplate) => t.category)));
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
                    return uniqueCategories.map((cat: string) => (
                      <SelectItem key={cat} value={cat}>
                        {categoryLabels[cat] || cat}
                      </SelectItem>
                    ));
                  })()}
                </SelectContent>
              </Select>
            </div>

            {/* Templates List with Expanding Cards */}
            <div className="space-y-3">
              {(() => {
                // Filter templates
                const filteredTemplates = templates.filter((template: SurveyTemplate) => {
                  const matchesSearch = !templateSearchQuery || 
                    template.title.toLowerCase().includes(templateSearchQuery.toLowerCase()) ||
                    template.description.toLowerCase().includes(templateSearchQuery.toLowerCase());
                  const matchesCategory = selectedTemplateCategory === 'all' || template.category === selectedTemplateCategory;
                  return matchesSearch && matchesCategory;
                });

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

                if (filteredTemplates.length === 0) {
                  return (
                    <div className="text-center py-12 text-slate-500">
                      <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                      <p className="text-sm">No templates found. Try adjusting your search or category filter.</p>
                    </div>
                  );
                }

                return filteredTemplates.map((template: SurveyTemplate) => {
                  const isExpanded = expandedTemplateId === template.id;
                  const isSelected = selectedTemplateInPanel?.id === template.id;

                  return (
                    <Card
                      key={template.id}
                      className={`transition-all ${
                        isSelected
                          ? 'ring-2 ring-purple-500 border-purple-300 bg-purple-50'
                          : 'hover:border-purple-300'
                      }`}
                    >
                      <CardContent className="p-0">
                        <div
                          className={`p-4 cursor-pointer ${isExpanded ? 'border-b' : ''}`}
                          onClick={() => {
                            setExpandedTemplateId(isExpanded ? null : template.id);
                            if (!isExpanded) {
                              setSelectedTemplateInPanel(template);
                            }
                          }}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h4 className="font-semibold text-base">{template.title}</h4>
                                {isSelected && (
                                  <Check className="w-5 h-5 text-purple-600 flex-shrink-0" />
                                )}
                              </div>
                              <p className="text-sm text-slate-600 line-clamp-2 mb-2">{template.description}</p>
                              <div className="flex items-center gap-2">
                                <Badge variant="outline" className="text-xs">
                                  {categoryLabels[template.category] || template.category}
                                </Badge>
                                <span className="text-xs text-slate-500">
                                  {template.customQuestions?.length || 0} questions
                                </span>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedTemplateId(isExpanded ? null : template.id);
                                if (!isExpanded) {
                                  setSelectedTemplateInPanel(template);
                                }
                              }}
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-5 h-5" />
                              ) : (
                                <ChevronDown className="w-5 h-5" />
                              )}
                            </Button>
                          </div>
                        </div>

                        {/* Expanded Questions */}
                        {isExpanded && template.customQuestions && template.customQuestions.length > 0 && (
                          <div className="p-4 bg-slate-50 border-t">
                            <h5 className="font-medium text-sm mb-3 text-slate-700">Questions in this template:</h5>
                            <div className="space-y-2">
                              {template.customQuestions.map((question, qIdx) => (
                                <Card key={qIdx} className="bg-white">
                                  <CardContent className="p-3">
                                    <div className="flex items-start justify-between gap-2">
                                      <div className="flex-1">
                                        <p className="text-sm font-medium text-slate-900 mb-1">
                                          {qIdx + 1}. {question.question}
                                        </p>
                                        <div className="flex items-center gap-2">
                                          <Badge variant="outline" className="text-xs">
                                            {question.type === 'text' && 'Text'}
                                            {question.type === 'multiple_choice' && 'Multiple Choice'}
                                            {question.type === 'rating' && 'Rating'}
                                          </Badge>
                                          {question.required && (
                                            <Badge variant="outline" className="text-xs bg-red-50 text-red-700 border-red-200">
                                              Required
                                            </Badge>
                                          )}
                                        </div>
                                        {question.type === 'multiple_choice' && question.options && (
                                          <div className="mt-2 space-y-1">
                                            {question.options.map((option, optIdx) => (
                                              <div key={optIdx} className="text-xs text-slate-600 flex items-center gap-2">
                                                <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                                <span>{option}</span>
                                              </div>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              ))}
                            </div>
                            {template.enps_question && (
                              <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                                <p className="text-xs font-medium text-blue-900 mb-1">eNPS Question:</p>
                                <p className="text-sm text-blue-700">{template.enps_question}</p>
                              </div>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                });
              })()}
            </div>
          </div>

          {/* Fixed Bottom Bar */}
          <div className="fixed bottom-0 right-0 w-full sm:max-w-2xl border-t bg-white p-4 flex items-center justify-between gap-3 shadow-lg z-50">
            <Button
              variant="outline"
              onClick={() => {
                setSelectedTemplateInPanel(null);
                setExpandedTemplateId(null);
              }}
              disabled={!selectedTemplateInPanel}
            >
              Clear Selection
            </Button>
            <Button
              onClick={handleChooseTemplate}
              disabled={!selectedTemplateInPanel}
              className="flex-1 bg-purple-600 hover:bg-purple-700"
            >
              Choose Template
            </Button>
          </div>
        </SheetContent>
      </Sheet>

    </div>
  );
}
