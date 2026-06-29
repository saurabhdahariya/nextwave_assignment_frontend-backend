import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { AppHeader } from '@/components/app-header';
import { AppSidebar } from '@/components/app-sidebar';
import { LoadingSkeleton } from '@/components/loading-skeleton';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { useAuthUser, useLogout } from '@/hooks/use-auth';

export const AppShell = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const userQuery = useAuthUser();
  const logoutMutation = useLogout();

  if (userQuery.isLoading || !userQuery.data) {
    return <div className="p-6"><LoadingSkeleton variant="page" /></div>;
  }

  const handleLogout = async () => {
    await logoutMutation.mutateAsync();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-background lg:grid lg:grid-cols-[280px_1fr]">
      <div className="hidden lg:block">
        <AppSidebar user={userQuery.data} onLogout={() => void handleLogout()} isLoggingOut={logoutMutation.isPending} />
      </div>

      <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
        <SheetContent className="w-80 bg-slate-950 p-0 text-slate-100">
          <AppSidebar
            user={userQuery.data}
            onLogout={() => void handleLogout()}
            isLoggingOut={logoutMutation.isPending}
            onNavigate={() => setMobileSidebarOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="min-w-0">
        <AppHeader user={userQuery.data} onOpenSidebar={() => setMobileSidebarOpen(true)} />
        <main className="mx-auto max-w-7xl px-4 py-6 md:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};