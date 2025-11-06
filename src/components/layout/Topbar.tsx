import { Bell, LogOut, ChevronDown, User, HelpCircle, Bot } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { useVortexoCoach } from '@/contexts/VortexoCoachContext';

interface TopbarProps {
  onMenuToggle?: () => void;
}

export function Topbar({ onMenuToggle }: TopbarProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { toggle: toggleVortexoCoach } = useVortexoCoach();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getUserInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const renderUserAvatar = (user: any) => {
    if (user?.profile_picture) {
      return (
        <AvatarImage src={user.profile_picture} alt={user.name} />
      );
    }
    
    return (
      <AvatarFallback className="bg-gradient-to-r from-blue-500 to-purple-500 text-white text-sm">
        {getUserInitials(user?.name || 'User')}
      </AvatarFallback>
    );
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-sm border-b border-slate-200 shadow-sm">
      <div className="flex items-center h-16 px-6">
        {/* Left side - Hamburger menu (mobile only) */}
        <div className="md:hidden flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 p-0 hover:bg-purple-50"
            onClick={onMenuToggle}
            aria-label="Toggle menu"
          >
            <div className="flex flex-col gap-1.5 w-5 h-4 justify-center">
              <div className="h-0.5 w-full bg-gradient-to-r from-purple-700 to-purple-900 rounded-full transition-all duration-200"></div>
              <div className="h-0.5 w-full bg-gradient-to-r from-purple-700 to-purple-900 rounded-full transition-all duration-200"></div>
              <div className="h-0.5 w-full bg-gradient-to-r from-purple-700 to-purple-900 rounded-full transition-all duration-200"></div>
            </div>
          </Button>
        </div>

        {/* Center - eNPS AI branding (centered on mobile) */}
        <div className="flex items-center gap-3 flex-1 justify-center md:justify-start">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 shadow-lg shadow-purple-500/25">
            <svg className="h-6 w-6 text-purple-600" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="2"/>
              <circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.5"/>
              <circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" strokeWidth="1.5"/>
              <circle cx="12" cy="12" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.5"/>
              <circle cx="12" cy="12" r="1" fill="currentColor"/>
            </svg>
          </div>
          <div className="text-left">
            <div className="text-xs font-medium text-gray-600">Vortexo</div>
            <div className="text-xl font-bold text-purple-800 tracking-wide">eNPS</div>
          </div>
        </div>

        {/* Right side - Actions and User */}
        <div className="flex items-center gap-2 md:gap-4 flex-shrink-0">
          {/* Vortexo Coach */}
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-8 w-8 p-0 hover:bg-purple-50"
            onClick={toggleVortexoCoach}
            aria-label="Vortexo Coach"
          >
            <Bot className="h-4 w-4 md:h-5 md:w-5 text-purple-600" />
          </Button>

          {/* Help Center */}
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-8 w-8 p-0 hover:bg-blue-50"
            onClick={() => navigate('/help')}
            aria-label="Help Center"
          >
            <HelpCircle className="h-4 w-4 md:h-5 md:w-5 text-slate-600" />
          </Button>

          {/* Notifications */}
          <Button variant="ghost" size="sm" className="relative h-8 w-8 p-0 md:h-auto md:w-auto md:p-2">
            <Bell className="h-4 w-4 md:h-5 md:w-5 text-slate-600" />
            <span className="absolute -top-1 -right-1 h-3 w-3 bg-red-500 rounded-full text-xs text-white flex items-center justify-center">
              3
            </span>
          </Button>

          {/* User Avatar with Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center gap-1 md:gap-2 p-1 md:p-2">
                <Avatar className="h-6 w-6 md:h-8 md:w-8">
                  {renderUserAvatar(user)}
                </Avatar>
                <div className="hidden md:block text-left">
                  <p className="text-sm font-medium text-slate-900">{user?.name}</p>
                  <p className="text-xs text-slate-500 capitalize">{user?.role}</p>
                </div>
                <ChevronDown className="h-3 w-3 md:h-4 md:w-4 text-slate-500" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-sm font-medium text-slate-900">{user?.name}</p>
                <p className="text-xs text-slate-500">{user?.email}</p>
              </div>
              
              <DropdownMenuItem onClick={() => navigate('/profile')}>
                <User className="h-4 w-4 mr-2" />
                Profile
              </DropdownMenuItem>
              
              <DropdownMenuSeparator />
              
              <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

