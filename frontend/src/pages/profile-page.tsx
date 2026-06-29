import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthSession, useAuthUser } from '@/hooks/use-auth';
import { formatDateTime } from '@/common/formatters';
import { EmptyState } from '@/components/empty-state';
import { LoadingSkeleton } from '@/components/loading-skeleton';

export const ProfilePage = () => {
  const session = useAuthSession();
  const userQuery = useAuthUser();

  if (userQuery.isLoading) {
    return <LoadingSkeleton variant="page" />;
  }

  if (userQuery.isError || !userQuery.data) {
    return <EmptyState title="Profile unavailable" description="We could not load your profile details." />;
  }

  const user = userQuery.data;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Account"
        title="Profile"
        description="Review your workspace identity, role, and current authenticated session details."
      />

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle>User details</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-sm text-muted-foreground">Name</p>
              <p className="mt-1 font-medium">{user.name}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Email</p>
              <p className="mt-1 font-medium">{user.email}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Role</p>
              <p className="mt-1 font-medium">{user.role}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Organization</p>
              <p className="mt-1 font-medium">{session?.organizationSlug ?? user.organizationId}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <p className="mt-1 font-medium">{user.isActive ? 'Active' : 'Inactive'}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Created</p>
              <p className="mt-1 font-medium">{formatDateTime(user.createdAt)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Updated</p>
              <p className="mt-1 font-medium">{formatDateTime(user.updatedAt)}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Session details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl bg-muted p-4">
              <p className="text-sm text-muted-foreground">Organization slug</p>
              <p className="mt-1 font-medium">{session?.organizationSlug ?? 'Unavailable'}</p>
            </div>
            <div className="rounded-xl bg-muted p-4">
              <p className="text-sm text-muted-foreground">Access token state</p>
              <p className="mt-1 font-medium">{session?.accessToken ? 'Stored locally with refresh rotation enabled' : 'No active access token'}</p>
            </div>
            <div className="rounded-xl bg-muted p-4">
              <p className="text-sm text-muted-foreground">Refresh token state</p>
              <p className="mt-1 font-medium">{session?.refreshToken ? 'Present and eligible for silent refresh' : 'No refresh token stored'}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};