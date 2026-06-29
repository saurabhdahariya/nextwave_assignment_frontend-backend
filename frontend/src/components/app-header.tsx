import { Bell, Menu, Search } from 'lucide-react';
import type { User } from '@/types/api';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type AppHeaderProps = {
  user: User;
  onOpenSidebar: () => void;
};

export const AppHeader = ({ user, onOpenSidebar }: AppHeaderProps) => (
  <header className="sticky top-0 z-20 border-b bg-background/90 backdrop-blur">
    <div className="flex h-16 items-center gap-3 px-4 md:px-6">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onOpenSidebar} aria-label="Open navigation">
        <Menu className="h-5 w-5" />
      </Button>

      <div className="relative hidden flex-1 md:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-10" placeholder="Search tasks, projects, or people" aria-label="Global search" />
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div className="hidden text-right md:block">
          <p className="text-sm font-medium">{user.name}</p>
          <p className="text-xs text-muted-foreground">{user.email}</p>
        </div>
        <Button variant="ghost" size="icon" aria-label="Notifications">
          <Bell className="h-5 w-5" />
        </Button>
        <Avatar name={user.name} />
      </div>
    </div>
  </header>
);
