import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Search, 
  Filter, 
  MoreHorizontal, 
  MessageSquare, 
  Clock, 
  CheckCircle, 
  XCircle,
  AlertCircle,
  Building2,
  User,
  Calendar,
  Tag,
  Eye,
  Reply,
  Edit,
  ArrowLeft,
  FileText,
  Paperclip,
  Flag
} from 'lucide-react';
import { toast } from 'sonner';

interface Ticket {
  id: string;
  ticket_id: string;
  tenant_id: string;
  user_id: string;
  title: string;
  description: string;
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  type: 'bug' | 'feature-request' | 'general' | 'technical';
  page?: string;
  assigned_to?: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string;
  closed_at?: string;
  user_name?: string;
  user_email?: string;
  assigned_to_name?: string;
  tenant_name?: string;
  messages: any[];
  attachments: any[];
}

interface Tenant {
  id: string;
  name: string;
  domain?: string;
  subdomain?: string;
  status: string;
}

interface TicketStats {
  open: number;
  'in-progress': number;
  resolved: number;
  closed: number;
  total: number;
}

export function SiteAdminTickets() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [stats, setStats] = useState<TicketStats>({ open: 0, 'in-progress': 0, resolved: 0, closed: 0, total: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [responseDialogOpen, setResponseDialogOpen] = useState(false);
  const [responseContent, setResponseContent] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [statusUpdateDialogOpen, setStatusUpdateDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [selectedTicketDetails, setSelectedTicketDetails] = useState<Ticket | null>(null);
  const [ticketDetailsOpen, setTicketDetailsOpen] = useState(false);
  const [inlineResponse, setInlineResponse] = useState('');
  const [inlineIsInternal, setInlineIsInternal] = useState(false);
  const [inlineAttachment, setInlineAttachment] = useState<File | null>(null);
  const [inlineStatus, setInlineStatus] = useState('');
  const [showRecentFirst, setShowRecentFirst] = useState(false);

  // Filters
  const [filters, setFilters] = useState({
    search: '',
    tenantId: '',
    status: '',
    priority: '',
    type: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    fetchData();
  }, [filters.tenantId, filters.status, filters.priority, filters.type]);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Build query parameters, filtering out 'all' values
      const queryParams = new URLSearchParams();
      if (filters.tenantId && filters.tenantId !== 'all') queryParams.append('tenantId', filters.tenantId);
      if (filters.status && filters.status !== 'all') queryParams.append('status', filters.status);
      if (filters.priority && filters.priority !== 'all') queryParams.append('priority', filters.priority);
      if (filters.type && filters.type !== 'all') queryParams.append('type', filters.type);
      
      const [ticketsRes, tenantsRes, statsRes] = await Promise.all([
        fetch(`/api/site-admin/tickets?${queryParams.toString()}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('siteAdminAccessToken')}`
          }
        }),
        fetch('/api/site-admin/tenants-for-tickets', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('siteAdminAccessToken')}`
          }
        }),
        fetch('/api/site-admin/tickets/stats', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('siteAdminAccessToken')}`
          }
        })
      ]);

      if (ticketsRes.ok) {
        const ticketsData = await ticketsRes.json();
        setTickets(ticketsData);
      }

      if (tenantsRes.ok) {
        const tenantsData = await tenantsRes.json();
        setTenants(tenantsData);
      }

      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleTicketClick = async (ticket: Ticket) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/site-admin/tickets/${ticket.ticket_id}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('siteAdminAccessToken')}`
        }
      });

      if (response.ok) {
        const ticketDetails = await response.json();
        setSelectedTicketDetails(ticketDetails);
        setTicketDetailsOpen(true);
      } else {
        toast.error('Failed to fetch ticket details');
      }
    } catch (error) {
      console.error('Error fetching ticket details:', error);
      toast.error('Failed to fetch ticket details');
    } finally {
      setLoading(false);
    }
  };

  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = !filters.search || 
      ticket.title.toLowerCase().includes(filters.search.toLowerCase()) ||
      ticket.ticket_id.toLowerCase().includes(filters.search.toLowerCase()) ||
      ticket.user_name?.toLowerCase().includes(filters.search.toLowerCase());
    
    const matchesTenant = !filters.tenantId || filters.tenantId === 'all' || ticket.tenant_id === filters.tenantId;
    const matchesStatus = !filters.status || filters.status === 'all' || ticket.status === filters.status;
    const matchesPriority = !filters.priority || filters.priority === 'all' || ticket.priority === filters.priority;
    const matchesType = !filters.type || filters.type === 'all' || ticket.type === filters.type;

    return matchesSearch && matchesTenant && matchesStatus && matchesPriority && matchesType;
  });

  const handleRespondToTicket = async () => {
    if (!selectedTicket || !responseContent.trim()) return;

    try {
      const response = await fetch(`/api/site-admin/tickets/${selectedTicket.ticket_id}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('siteAdminAccessToken')}`
        },
        body: JSON.stringify({
          content: responseContent,
          isInternal
        })
      });

      if (response.ok) {
        toast.success('Response sent successfully');
        setResponseDialogOpen(false);
        setResponseContent('');
        setIsInternal(false);
        fetchData(); // Refresh data
        // Refresh ticket details if viewing a specific ticket
        if (selectedTicketDetails) {
          handleTicketClick(selectedTicketDetails);
        }
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to send response');
      }
    } catch (error) {
      console.error('Error responding to ticket:', error);
      toast.error('Failed to send response');
    }
  };

  const handleUpdateStatus = async () => {
    if (!selectedTicket || !newStatus) return;

    try {
      const response = await fetch(`/api/site-admin/tickets/${selectedTicket.ticket_id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('siteAdminAccessToken')}`
        },
        body: JSON.stringify({
          status: newStatus,
          assignedTo: assignedTo || undefined
        })
      });

      if (response.ok) {
        toast.success('Status updated successfully');
        setStatusUpdateDialogOpen(false);
        setNewStatus('');
        setAssignedTo('');
        fetchData(); // Refresh data
        // Refresh ticket details if viewing a specific ticket
        if (selectedTicketDetails) {
          handleTicketClick(selectedTicketDetails);
        }
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to update status');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update status');
    }
  };

  const handleInlineAttachmentUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setInlineAttachment(file);
    }
  };

  const handleInlineResponse = async () => {
    if (!selectedTicketDetails || !inlineResponse.trim()) return;

    try {
      const formData = new FormData();
      formData.append('content', inlineResponse);
      formData.append('isInternal', inlineIsInternal.toString());
      if (inlineAttachment) {
        formData.append('attachment', inlineAttachment);
      }
      if (inlineStatus) {
        formData.append('status', inlineStatus);
      }

      const response = await fetch(`/api/site-admin/tickets/${selectedTicketDetails.ticket_id}/respond`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('siteAdminAccessToken')}`
        },
        body: formData
      });

      if (response.ok) {
        toast.success('Response sent successfully');
        setInlineResponse('');
        setInlineIsInternal(false);
        setInlineAttachment(null);
        setInlineStatus('');
        fetchData(); // Refresh data
        // Refresh ticket details
        handleTicketClick(selectedTicketDetails);
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to send response');
      }
    } catch (error) {
      console.error('Error responding to ticket:', error);
      toast.error('Failed to send response');
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!selectedTicketDetails) return;

    try {
      const response = await fetch(`/api/site-admin/tickets/${selectedTicketDetails.ticket_id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('siteAdminAccessToken')}`
        },
        body: JSON.stringify({
          status: newStatus
        })
      });

      if (response.ok) {
        toast.success('Status updated successfully');
        fetchData(); // Refresh data
        // Refresh ticket details
        handleTicketClick(selectedTicketDetails);
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to update status');
      }
    } catch (error) {
      console.error('Error updating status:', error);
      toast.error('Failed to update status');
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'open': return <AlertCircle className="h-4 w-4 text-blue-500" />;
      case 'in-progress': return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'resolved': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'closed': return <Flag className="h-4 w-4 text-green-700" />;
      default: return <AlertCircle className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'bg-blue-100 text-blue-800';
      case 'in-progress': return 'bg-yellow-100 text-yellow-800';
      case 'resolved': return 'bg-green-100 text-green-800';
      case 'closed': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800';
      case 'high': return 'bg-orange-100 text-orange-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'low': return 'bg-green-100 text-green-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'bug': return 'bg-red-100 text-red-800';
      case 'feature-request': return 'bg-blue-100 text-blue-800';
      case 'technical': return 'bg-purple-100 text-purple-800';
      case 'general': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading tickets...</p>
        </div>
      </div>
    );
  }

  // If viewing ticket details, show full page
  if (ticketDetailsOpen && selectedTicketDetails) {
    return (
      <div className="w-full max-w-none space-y-6 p-6">
          {/* Header with back button */}
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setTicketDetailsOpen(false)}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Tickets
            </Button>
            <div className="h-6 w-px bg-gray-300" />
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-3">
                <Badge variant="outline" className="font-mono text-sm">
                  {selectedTicketDetails.ticket_id}
                </Badge>
                {selectedTicketDetails.title}
              </h1>
              <p className="text-gray-600">
                Ticket from {selectedTicketDetails.tenant_name} • Created by {selectedTicketDetails.user_name}
              </p>
            </div>
          </div>

          {/* Two Column Layout */}
          <div className="w-full max-w-none grid grid-cols-1 lg:grid-cols-[40%_60%] gap-6 h-[calc(100vh-200px)]">
            {/* Left Column - Summary, Description, Response Form */}
            <div className="w-full space-y-6 overflow-y-auto pr-2">
              {/* Ticket Info */}
              <div className="grid grid-cols-2 gap-4 p-6 bg-gray-50 rounded-lg">
                <div>
                  <Label className="text-sm font-medium text-gray-600">Status</Label>
                  <div className="flex items-center mt-1 gap-2">
                    <Badge className={getStatusColor(selectedTicketDetails.status)}>
                      {getStatusIcon(selectedTicketDetails.status)}
                      <span className="ml-1 capitalize">{selectedTicketDetails.status.replace('-', ' ')}</span>
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Priority</Label>
                  <div className="mt-1">
                    <Badge className={getPriorityColor(selectedTicketDetails.priority)}>
                      {selectedTicketDetails.priority}
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Type</Label>
                  <div className="mt-1">
                    <Badge className={getTypeColor(selectedTicketDetails.type)}>
                      {selectedTicketDetails.type.replace('-', ' ')}
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-600">Created</Label>
                  <div className="mt-1 text-sm">
                    {new Date(selectedTicketDetails.created_at).toLocaleString()}
                  </div>
                </div>
              </div>


              {/* Inline Response Form */}
              <Card>
                <CardHeader>
                  <CardTitle>Respond to Ticket</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <Textarea
                        id="inlineResponse"
                        placeholder="Type your response here..."
                        value={inlineResponse}
                        onChange={(e) => setInlineResponse(e.target.value)}
                        rows={4}
                      />
                    </div>
                    <div>
                      <Label htmlFor="inlineStatus">Update Status</Label>
                      <Select value={inlineStatus || selectedTicketDetails?.status} onValueChange={setInlineStatus}>
                        <SelectTrigger className="w-auto">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="open">Open</SelectItem>
                          <SelectItem value="in-progress">In Progress</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                          <SelectItem value="closed">Closed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label htmlFor="inlineAttachment">Attachment (max 1 file)</Label>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                        <input
                          type="file"
                          onChange={handleInlineAttachmentUpload}
                          className="hidden"
                          id="inlineAttachment"
                          accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg"
                        />
                        <label htmlFor="inlineAttachment" className="cursor-pointer flex items-center gap-2 text-gray-600">
                          <Paperclip className="h-4 w-4" />
                          Click to upload file (optional)
                        </label>
                        {inlineAttachment && (
                          <div className="mt-2">
                            <div className="flex items-center justify-between bg-gray-50 p-2 rounded">
                              <span className="text-sm text-gray-700">{inlineAttachment.name}</span>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setInlineAttachment(null)}
                                className="h-6 w-6 p-0"
                              >
                                <XCircle className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="inlineInternal"
                        checked={inlineIsInternal}
                        onChange={(e) => setInlineIsInternal(e.target.checked)}
                      />
                      <Label htmlFor="inlineInternal">Internal note (not visible to user)</Label>
                    </div>
                    <div className="flex justify-end">
                      <Button 
                        onClick={handleInlineResponse} 
                        disabled={!inlineResponse.trim()}
                        className="flex items-center gap-2"
                      >
                        <Reply className="h-4 w-4" />
                        Send Response
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Communication Thread */}
            <div className="w-full overflow-y-auto">
              <Card className="h-full">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Communication Thread</CardTitle>
                      <CardDescription>All messages and responses for this ticket</CardDescription>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="showRecentFirstAdmin"
                        checked={showRecentFirst}
                        onChange={(e) => setShowRecentFirst(e.target.checked)}
                        className="rounded"
                      />
                      <label htmlFor="showRecentFirstAdmin" className="text-sm text-gray-600">
                        Show recent first
                      </label>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                {selectedTicketDetails.messages?.sort((a: any, b: any) => {
                  const dateA = new Date(a.created_at || a.timestamp || 0);
                  const dateB = new Date(b.created_at || b.timestamp || 0);
                  return showRecentFirst ? dateB.getTime() - dateA.getTime() : dateA.getTime() - dateB.getTime();
                }).map((message: any, index: number) => (
                  <div key={message.id || index} className={`p-4 rounded-lg ${
                    message.sender_type === 'user' 
                      ? 'bg-blue-50 border-l-4 border-blue-500' 
                      : message.sender_type === 'support'
                      ? 'bg-green-50 border-l-4 border-green-500'
                      : 'bg-gray-50 border-l-4 border-gray-500'
                  }`}>
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {message.sender_type === 'user' 
                            ? selectedTicketDetails.user_name 
                            : message.sender_type === 'support'
                            ? 'Vortexo OKR Support'
                            : 'System'
                          }
                        </span>
                        {message.is_internal && (
                          <Badge variant="secondary" className="text-xs">Internal</Badge>
                        )}
                      </div>
                      <span className="text-sm text-gray-500">
                        {new Date(message.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="whitespace-pre-wrap">{message.content}</p>
                    {message.attachments && message.attachments.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <p className="text-sm font-medium text-gray-700 mb-2">Attachments:</p>
                        <div className="flex flex-wrap gap-2">
                          {message.attachments.map((attachment: any, index: number) => (
                            <a
                              key={index}
                              href={attachment.file_path}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-3 py-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md text-sm transition-colors"
                            >
                              <FileText className="h-4 w-4" />
                              <span>{attachment.file_name}</span>
                              <span className="text-xs text-gray-500">
                                ({(attachment.file_size / 1024).toFixed(1)} KB)
                              </span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Ticket Management</h1>
            <p className="text-gray-600">Manage support tickets across all tenants</p>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <AlertCircle className="h-8 w-8 text-blue-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Open</p>
                  <p className="text-2xl font-bold">{stats.open}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Clock className="h-8 w-8 text-yellow-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">In Progress</p>
                  <p className="text-2xl font-bold">{stats['in-progress']}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <CheckCircle className="h-8 w-8 text-green-500" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Resolved</p>
                  <p className="text-2xl font-bold">{stats.resolved}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center">
                <Flag className="h-8 w-8 text-green-700" />
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">Closed</p>
                  <p className="text-2xl font-bold">{stats.closed}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle>Filters</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div>
                <Label htmlFor="search">Search</Label>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="search"
                    placeholder="Search tickets..."
                    value={filters.search}
                    onChange={(e) => handleFilterChange('search', e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="tenant">Tenant</Label>
                <Select value={filters.tenantId} onValueChange={(value) => handleFilterChange('tenantId', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="All tenants" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All tenants</SelectItem>
                    {tenants.map(tenant => (
                      <SelectItem key={tenant.id} value={tenant.id}>
                        {tenant.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="status">Status</Label>
                <Select value={filters.status} onValueChange={(value) => handleFilterChange('status', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="in-progress">In Progress</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="priority">Priority</Label>
                <Select value={filters.priority} onValueChange={(value) => handleFilterChange('priority', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="All priorities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All priorities</SelectItem>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="type">Type</Label>
                <Select value={filters.type} onValueChange={(value) => handleFilterChange('type', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="All types" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All types</SelectItem>
                    <SelectItem value="bug">Bug</SelectItem>
                    <SelectItem value="feature-request">Feature Request</SelectItem>
                    <SelectItem value="technical">Technical</SelectItem>
                    <SelectItem value="general">General</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tickets Cards */}
        <Card>
          <CardHeader>
            <CardTitle>Tickets ({filteredTickets.length})</CardTitle>
            <CardDescription>Click on any ticket to view details and manage</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredTickets.length === 0 ? (
                <div className="text-center py-8">
                  <div className="bg-gray-50 rounded-full p-4 mb-4 w-fit mx-auto">
                    <MessageSquare className="h-8 w-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No tickets found</h3>
                  <p className="text-gray-600">
                    No tickets match your current filters. Try adjusting your search criteria.
                  </p>
                </div>
              ) : (
                filteredTickets.map((ticket) => (
                  <Card 
                    key={ticket.id} 
                    className="hover:bg-purple-100 transition-colors duration-200 cursor-pointer border border-gray-200"
                    onClick={() => handleTicketClick(ticket)}
                  >
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg font-medium text-gray-900 mb-2">
                            {ticket.title}
                          </CardTitle>
                          <div className="flex items-center gap-4 text-sm text-gray-600 flex-wrap">
                            <Badge variant="outline" className="font-mono text-xs">
                              {ticket.ticket_id}
                            </Badge>
                            <div className="flex items-center">
                              <Building2 className="h-4 w-4 mr-2 text-gray-500" />
                              <Badge variant="secondary" className="bg-blue-100 text-blue-800">
                                {ticket.tenant_name}
                              </Badge>
                            </div>
                            <div className="flex items-center">
                              <User className="h-4 w-4 mr-2 text-gray-500" />
                              <span>{ticket.user_name}</span>
                            </div>
                            <Badge className={getTypeColor(ticket.type)}>
                              {ticket.type.replace('-', ' ')}
                            </Badge>
                            <div className="flex items-center">
                              <Calendar className="h-4 w-4 mr-2 text-gray-500" />
                              <span>{new Date(ticket.created_at).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(ticket.status)}>
                            {getStatusIcon(ticket.status)}
                            <span className="ml-1 uppercase">{ticket.status.replace('-', ' ')}</span>
                          </Badge>
                          <Badge className={getPriorityColor(ticket.priority)}>
                            {ticket.priority}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="flex items-center gap-4 text-sm text-gray-600 flex-wrap">
                        <span>Created: {new Date(ticket.created_at).toLocaleString()}</span>
                        <Badge variant="secondary" className="bg-gray-100 text-gray-700">
                          {ticket.messages?.length || 0} messages
                        </Badge>
                        {ticket.updated_at && (
                          <span>• Last updated: {new Date(ticket.updated_at).toLocaleString()}</span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
  );
}

