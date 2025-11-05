import { Building2, Settings, LogOut, BarChart3, MessageSquare, FileText } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Sidebar as SidebarComponent,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
} from "@/components/ui/sidebar";

const getNavigationItems = () => {
  return [
    {
      title: "Dashboard",
      icon: BarChart3,
      href: "/site-admin/dashboard",
    },
    {
      title: "Tenants",
      icon: Building2,
      href: "/site-admin/tenants",
    },
    {
      title: "Survey Templates",
      icon: FileText,
      href: "/site-admin/survey-templates",
    },
    {
      title: "Tickets",
      icon: MessageSquare,
      href: "/site-admin/tickets",
    },
    {
      title: "Settings",
      icon: Settings,
      href: "/site-admin/settings",
    },
  ];
};

export function SiteAdminSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationItems = getNavigationItems();

  const handleLogout = () => {
    localStorage.removeItem('siteAdminAccessToken');
    localStorage.removeItem('siteAdminRefreshToken');
    localStorage.removeItem('siteAdminUser');
    navigate('/site-admin/login');
  };

  return (
    <SidebarComponent 
      collapsible="none"
      className="border-r border-slate-200 bg-white/80 backdrop-blur-sm"
    >
      <SidebarHeader className="p-6">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-purple-600" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2"/>
              <circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.5"/>
              <circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="1.5"/>
              <circle cx="12" cy="12" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.5"/>
              <circle cx="12" cy="12" r="1" fill="currentColor"/>
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              eNPS AI
            </h1>
            <p className="text-xs text-slate-500">Site Administration</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="px-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-slate-500 text-xs font-medium mb-2">
            ADMINISTRATION
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navigationItems.map((item) => {
                const isActive = location.pathname === item.href;
                
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild
                      className={`w-full justify-start gap-3 px-3 py-2 rounded-lg transition-all ${
                        isActive 
                          ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg' 
                          : 'hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <Link to={item.href} className="flex items-center gap-3 w-full">
                        <item.icon className="w-4 h-4" />
                        <span className="font-medium">{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Logout Section */}
        <SidebarGroup className="mt-auto">
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton 
                  className="w-full justify-start gap-3 px-3 py-2 rounded-lg transition-all hover:bg-slate-100 text-slate-700"
                  onClick={handleLogout}
                >
                  <LogOut className="w-4 h-4" />
                  <span className="font-medium">Logout</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </SidebarComponent>
  );
}

