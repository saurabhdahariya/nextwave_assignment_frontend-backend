import { NavLink } from 'react-router-dom';
import { navigationItems } from '@/common/navigation';
import { cn } from '@/lib/utils';
import { hasRole } from '@/lib/permissions';
import type { User } from '@/types/api';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

type AppSidebarProps = {
  user: User;
  onLogout: () => void;
  isLoggingOut?: boolean;
  onNavigate?: () => void;
};

export const AppSidebar = ({ user, onLogout, isLoggingOut = false, onNavigate }: AppSidebarProps) => (
  <aside className="flex h-full flex-col justify-between bg-slate-950 text-slate-100">
    <div className="space-y-8 p-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">Workspace</p>
        <h2 className="mt-2 text-xl font-semibold">Team Task Tracker</h2>
        <p className="mt-2 text-sm text-slate-400">A focused SaaS workspace for task delivery and team visibility.</p>
      </div>

      <nav className="space-y-2">
        {navigationItems.filter((item) => hasRole(user, item.roles)).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-900 hover:text-white',
              )
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>

    <div className="border-t border-slate-800 p-5">
      <div className="mb-4 flex items-center gap-3">
        <Avatar name={user.name} className="bg-slate-800 text-slate-100" />
        <div>
          <p className="text-sm font-medium">{user.name}</p>
          <p className="text-xs uppercase tracking-wide text-slate-400">{user.role}</p>
        </div>
      </div>
      <Button variant="secondary" className="w-full justify-center bg-slate-800 text-slate-100 hover:bg-slate-700" onClick={onLogout} disabled={isLoggingOut}>
        {isLoggingOut ? 'Signing out…' : 'Logout'}
      </Button>
    </div>
  </aside>
);
