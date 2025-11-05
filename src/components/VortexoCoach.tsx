import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  MessageSquare, 
  Send, 
  Bot, 
  User, 
  X, 
  Minimize2, 
  Maximize2,
  Trash2,
  MoreHorizontal,
  Copy,
  Check,
  Menu,
  MessageSquarePlus,
  Lock
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ChatMessage {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  created_at: string;
  tokens_used?: number;
  response_time_ms?: number;
}

interface ChatConversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  is_archived: boolean;
  message_count: number;
}

interface VortexoCoachProps {
  isOpen: boolean;
  onToggle: () => void;
}

export function VortexoCoach({ isOpen, onToggle }: VortexoCoachProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [currentConversationId, setCurrentConversationId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [isMinimized, setIsMinimized] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [optimisticMessages, setOptimisticMessages] = useState<ChatMessage[]>([]);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const getAuthHeaders = () => {
    const token = localStorage.getItem('auth_token') || localStorage.getItem('accessToken');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Check if user has Vortexo Coach access
  const { data: hasAccess = false } = useQuery({
    queryKey: ['ai-access-check', 'vortexo-coach'],
    queryFn: async () => {
      const response = await axios.get('/api/ai-access-check/vortexo-coach', {
        headers: getAuthHeaders()
      });
      return response.data.hasAccess;
    },
    enabled: !!user,
  });

  // Fetch conversations
  const { data: conversations = [], refetch: refetchConversations } = useQuery({
    queryKey: ['chat-conversations'],
    queryFn: async () => {
      const response = await axios.get('/api/chat-conversations', {
        headers: getAuthHeaders()
      });
      return response.data;
    },
    enabled: !!user && hasAccess,
  });

  // Fetch messages for current conversation
  const { data: messages = [], refetch: refetchMessages } = useQuery({
    queryKey: ['chat-messages', currentConversationId],
    queryFn: async () => {
      if (!currentConversationId) return [];
      const response = await axios.get(`/api/chat-messages/${currentConversationId}`, {
        headers: getAuthHeaders()
      });
      return response.data;
    },
    enabled: !!user && hasAccess && !!currentConversationId,
  });

  // Create new conversation mutation
  const createConversationMutation = useMutation({
    mutationFn: async (title: string) => {
      const response = await axios.post('/api/chat-conversations', {
        title
      }, {
        headers: getAuthHeaders()
      });
      return response.data;
    },
    onSuccess: (newConversation) => {
      setCurrentConversationId(newConversation.id);
      refetchConversations();
    },
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async ({ conversationId, message }: { conversationId: string; message: string }) => {
      const response = await axios.post('/api/chat-messages', {
        conversation_id: conversationId,
        message
      }, {
        headers: getAuthHeaders()
      });
      return response.data;
    },
    onSuccess: () => {
      setOptimisticMessages([]);
      refetchMessages();
    },
  });

  // Delete conversation mutation
  const deleteConversationMutation = useMutation({
    mutationFn: async (conversationId: string) => {
      await axios.delete(`/api/chat-conversations/${conversationId}`, {
        headers: getAuthHeaders()
      });
    },
    onSuccess: () => {
      refetchConversations();
      if (currentConversationId) {
        setCurrentConversationId(null);
        setOptimisticMessages([]);
      }
      toast.success('Conversation deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || 'Failed to delete conversation');
    },
  });

  // Merge messages and optimistic messages, filtering out duplicates
  const allMessages = useMemo(() => {
    const messageMap = new Map<string, ChatMessage>();
    
    // Add all regular messages first
    messages.forEach(msg => {
      messageMap.set(msg.id, msg);
    });
    
    // Add optimistic messages that don't already exist
    optimisticMessages.forEach(msg => {
      // Check if a message with same content and role already exists in messages
      const exists = messages.some(m => 
        m.content === msg.content && 
        m.role === msg.role && 
        m.conversation_id === msg.conversation_id
      );
      
      // Only add if it doesn't exist and it's not a temp message that was already saved
      if (!exists && !messageMap.has(msg.id)) {
        messageMap.set(msg.id, msg);
      }
    });
    
    // Sort by created_at
    return Array.from(messageMap.values()).sort((a, b) => 
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  }, [messages, optimisticMessages]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [allMessages]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen && !isMinimized) {
      inputRef.current?.focus();
    }
  }, [isOpen, isMinimized]);

  const generateConversationTitle = (message: string): string => {
    const words = message.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 2)
      .slice(0, 4);
    
    if (words.length === 0) return 'New Chat';
    
    return words.map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  };

  const handleSendMessage = async () => {
    if (!message.trim() || isLoading) return;

    const userMessage = message.trim();
    const tempUserMessage: ChatMessage = {
      id: `temp-${Date.now()}`,
      conversation_id: currentConversationId || '',
      role: 'user',
      content: userMessage,
      created_at: new Date().toISOString()
    };

    setOptimisticMessages(prev => [...prev, tempUserMessage]);
    setMessage('');
    setIsLoading(true);

    try {
      let conversationId = currentConversationId;

      if (!conversationId) {
        const title = generateConversationTitle(userMessage);
        const newConversation = await createConversationMutation.mutateAsync(title);
        conversationId = newConversation.id;
        setCurrentConversationId(conversationId);
      }

      await sendMessageMutation.mutateAsync({
        conversationId,
        message: userMessage
      });
    } catch (error: any) {
      console.error('Error sending message:', error);
      const errorMessage = error.response?.data?.error || error.message || 'Failed to send message';
      toast.error(errorMessage);
      setOptimisticMessages(prev => prev.filter(msg => msg.id !== tempUserMessage.id));
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const startNewConversation = () => {
    setCurrentConversationId(null);
    setMessage('');
    setOptimisticMessages([]);
  };

  const selectConversation = (conversationId: string) => {
    setCurrentConversationId(conversationId);
    setOptimisticMessages([]);
  };

  const deleteConversation = (conversationId: string) => {
    deleteConversationMutation.mutate(conversationId);
  };

  const copyToClipboard = async (content: string, messageId: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMessageId(messageId);
      toast.success('Message copied to clipboard');
      setTimeout(() => setCopiedMessageId(null), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
      toast.error('Failed to copy message');
    }
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Card className={`w-96 h-[800px] shadow-2xl border-2 border-purple-200 ${isMinimized ? 'h-16' : ''}`}>
        <CardHeader className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              <CardTitle className="text-lg font-semibold">Vortexo Coach</CardTitle>
            </div>
            <div className="flex items-center gap-1">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-white hover:bg-white/20"
                    disabled={!hasAccess}
                  >
                    <Menu className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  <div className="px-3 py-2 border-b border-slate-100">
                    <p className="text-sm font-medium text-slate-900">Previous Chats</p>
                  </div>
                  <ScrollArea className="h-48">
                    <div className="space-y-1 p-1">
                      {hasAccess ? (
                        conversations.slice(0, 10).map((conversation: ChatConversation) => (
                          <div
                            key={conversation.id}
                            className="flex items-center justify-between p-2 rounded hover:bg-slate-100 cursor-pointer group"
                            onClick={() => selectConversation(conversation.id)}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium text-slate-900 truncate">
                                {conversation.title}
                              </div>
                              <div className="text-xs text-slate-500">
                                {formatDate(conversation.created_at)}
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-100 hover:text-red-600"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteConversation(conversation.id);
                              }}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        ))
                      ) : (
                        <div className="p-2 text-sm text-slate-500 text-center">
                          AI Access Required
                        </div>
                      )}
                      {hasAccess && conversations.length === 0 && (
                        <div className="p-2 text-sm text-slate-500 text-center">
                          No previous chats
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsMinimized(!isMinimized)}
                className="text-white hover:bg-white/20"
              >
                {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={onToggle}
                className="text-white hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>

        {!isMinimized && (
          <CardContent className="p-0 h-[calc(100%-80px)] flex flex-col">
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {!hasAccess ? (
                  <div className="text-center py-8">
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <Lock className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <h3 className="text-sm font-medium text-yellow-800 mb-1">
                            AI Access Required
                          </h3>
                          <p className="text-xs text-yellow-700">
                            You don't have access to the "Vortexo Coach" service. Please contact your CEO or Admin to request access.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : allMessages.length === 0 && (
                  <div className="text-center text-slate-500 py-8">
                    <Bot className="w-8 h-8 mx-auto mb-2 text-purple-400" />
                    <p className="text-sm">Start a conversation with Vortexo Coach</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Ask about eNPS, surveys, engagement, or employee feedback
                    </p>
                  </div>
                )}
                
                {allMessages.map((msg: ChatMessage) => (
                  <div
                    key={msg.id}
                    className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`flex gap-3 max-w-[80%] ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        msg.role === 'user' 
                          ? 'bg-blue-500 text-white' 
                          : 'bg-purple-500 text-white'
                      }`}>
                        {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                      </div>
                      <div className={`rounded-lg p-3 relative group ${
                        msg.role === 'user'
                          ? 'bg-blue-500 text-white'
                          : 'bg-slate-100 text-slate-900'
                      }`}>
                        <div className="text-sm whitespace-pre-wrap">{msg.content}</div>
                        <div className={`text-xs mt-1 flex items-center justify-between ${
                          msg.role === 'user' ? 'text-blue-100' : 'text-slate-500'
                        }`}>
                          <span>{formatTime(msg.created_at)}</span>
                          {msg.role === 'assistant' && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-slate-200"
                                >
                                  <MoreHorizontal className="h-3 w-3" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onClick={() => copyToClipboard(msg.content, msg.id)}
                                  className="flex items-center gap-2"
                                >
                                  {copiedMessageId === msg.id ? (
                                    <>
                                      <Check className="h-3 w-3" />
                                      Copied!
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3" />
                                      Copy
                                    </>
                                  )}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                
                {isLoading && (
                  <div className="flex gap-3 justify-start">
                    <div className="w-8 h-8 rounded-full bg-purple-500 text-white flex items-center justify-center">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="bg-slate-100 rounded-lg p-3">
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div ref={messagesEndRef} />
            </ScrollArea>

            <div className="border-t border-slate-200 p-4">
              <div className="flex gap-2">
                <Input
                  ref={inputRef}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={hasAccess ? "Ask about eNPS, surveys, engagement..." : "AI Access Required"}
                  disabled={!hasAccess || isLoading}
                  className="flex-1"
                />
                <Button
                  onClick={handleSendMessage}
                  disabled={!hasAccess || !message.trim() || isLoading}
                  size="sm"
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        )}

        {!isMinimized && hasAccess && (
          <Button
            onClick={startNewConversation}
            className="absolute top-20 right-4 h-10 w-10 p-0 bg-purple-600 hover:bg-purple-700 text-white shadow-lg rounded-lg z-10"
            title="Start New Chat"
          >
            <MessageSquarePlus className="w-4 h-4" />
          </Button>
        )}
      </Card>
    </div>
  );
}

