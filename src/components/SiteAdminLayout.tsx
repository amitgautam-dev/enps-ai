import { SiteAdminSidebar } from "@/components/SiteAdminSidebar";
import { SidebarProvider } from "@/components/ui/sidebar";

interface SiteAdminLayoutProps {
  children: React.ReactNode;
}

export function SiteAdminLayout({ children }: SiteAdminLayoutProps) {
  return (
    <SidebarProvider>
      <div className="min-h-screen w-full bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="flex">
          <SiteAdminSidebar />
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
} 