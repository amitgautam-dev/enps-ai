import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Search, 
  BookOpen, 
  Play, 
  FileText, 
  Video, 
  ExternalLink,
  Clock,
  Star
} from 'lucide-react';

interface HowToItem {
  id: string;
  title: string;
  description: string;
  category: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedTime: string;
  type: 'article' | 'video' | 'tutorial';
  tags: string[];
}

export function HowToTab() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState('all');

  const howToItems: HowToItem[] = [
    {
      id: '1',
      title: 'How to Create Your First eNPS Survey',
      description: 'Step-by-step guide to creating your first employee engagement survey with best practices and examples.',
      category: 'Surveys',
      difficulty: 'beginner',
      estimatedTime: '5 min',
      type: 'tutorial',
      tags: ['survey', 'creation', 'beginner', 'enps']
    },
    {
      id: '2',
      title: 'Understanding Your eNPS Score',
      description: 'Learn how to interpret eNPS results and what your score means for employee engagement.',
      category: 'Analytics',
      difficulty: 'beginner',
      estimatedTime: '10 min',
      type: 'article',
      tags: ['enps', 'analytics', 'interpretation']
    },
    {
      id: '3',
      title: 'Improving Employee Engagement',
      description: 'Best practices for improving employee engagement based on survey feedback and sentiment analysis.',
      category: 'Engagement',
      difficulty: 'intermediate',
      estimatedTime: '15 min',
      type: 'article',
      tags: ['engagement', 'improvement', 'best-practices']
    },
    {
      id: '4',
      title: 'Analyzing Sentiment Data',
      description: 'Deep dive into sentiment analysis features and how to use AI insights for actionable improvements.',
      category: 'Analytics',
      difficulty: 'intermediate',
      estimatedTime: '12 min',
      type: 'tutorial',
      tags: ['sentiment', 'analytics', 'ai', 'insights']
    },
    {
      id: '5',
      title: 'Setting Up Department-Level Surveys',
      description: 'How to create targeted surveys for specific departments and analyze department-level engagement.',
      category: 'Surveys',
      difficulty: 'intermediate',
      estimatedTime: '10 min',
      type: 'tutorial',
      tags: ['survey', 'departments', 'targeting']
    },
    {
      id: '6',
      title: 'Using Predictive Analytics',
      description: 'Learn how to use AI-powered predictive analytics to identify at-risk employees and engagement trends.',
      category: 'Analytics',
      difficulty: 'advanced',
      estimatedTime: '20 min',
      type: 'tutorial',
      tags: ['predictive', 'analytics', 'ai', 'risk']
    },
    {
      id: '7',
      title: 'Creating Action Plans from Survey Results',
      description: 'Step-by-step process for turning survey feedback into actionable improvement plans.',
      category: 'Engagement',
      difficulty: 'intermediate',
      estimatedTime: '15 min',
      type: 'article',
      tags: ['action-planning', 'results', 'improvement']
    },
    {
      id: '8',
      title: 'Managing Recurring Surveys',
      description: 'How to set up and manage recurring surveys for continuous engagement tracking.',
      category: 'Surveys',
      difficulty: 'intermediate',
      estimatedTime: '8 min',
      type: 'tutorial',
      tags: ['survey', 'recurring', 'automation']
    }
  ];

  const categories = ['all', 'Surveys', 'Analytics', 'Engagement'];
  const difficulties = ['all', 'beginner', 'intermediate', 'advanced'];

  const filteredItems = howToItems.filter(item => {
    const matchesSearch = !searchQuery || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesDifficulty = selectedDifficulty === 'all' || item.difficulty === selectedDifficulty;
    return matchesSearch && matchesCategory && matchesDifficulty;
  });

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner':
        return 'bg-green-100 text-green-800';
      case 'intermediate':
        return 'bg-yellow-100 text-yellow-800';
      case 'advanced':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'video':
        return <Video className="h-4 w-4" />;
      case 'article':
        return <FileText className="h-4 w-4" />;
      case 'tutorial':
        return <BookOpen className="h-4 w-4" />;
      default:
        return <FileText className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900">How-To Guides</h2>
        <p className="text-slate-600 mt-1">Step-by-step guides and tutorials to help you get the most from the platform</p>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search how-to guides..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            {categories.map(cat => (
              <SelectItem key={cat} value={cat}>
                {cat === 'all' ? 'All Categories' : cat}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Levels" />
          </SelectTrigger>
          <SelectContent>
            {difficulties.map(diff => (
              <SelectItem key={diff} value={diff}>
                {diff === 'all' ? 'All Levels' : diff.charAt(0).toUpperCase() + diff.slice(1)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Results */}
      {filteredItems.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Search className="h-12 w-12 text-slate-400 mb-4" />
            <p className="text-slate-600">No guides match your search criteria.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filteredItems.map((item) => (
            <Card key={item.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {getTypeIcon(item.type)}
                      <CardTitle className="text-lg">{item.title}</CardTitle>
                    </div>
                    <CardContent className="p-0">
                      <p className="text-slate-600 text-sm mb-3">{item.description}</p>
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge className={getDifficultyColor(item.difficulty)}>
                          {item.difficulty}
                        </Badge>
                        <Badge variant="outline" className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {item.estimatedTime}
                        </Badge>
                        <Badge variant="outline">{item.category}</Badge>
                      </div>
                      <div className="flex items-center gap-1 mt-3">
                        {item.tags.slice(0, 3).map(tag => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </div>
                </div>
              </CardHeader>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

