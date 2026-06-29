import { useState } from 'react';
import { Pencil, UserPlus, UserX } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { LoadingSkeleton } from '@/components/loading-skeleton';
import { PageHeader } from '@/components/page-header';
import { UserFormDialog } from '@/components/user-form-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuthUser } from '@/hooks/use-auth';
import { useCreateUser, useDeleteUser, useUpdateUser, useUsers } from '@/hooks/use-users';
import { formatDateTime } from '@/common/formatters';
import { getApiErrorMessage } from '@/lib/api-client';
import type { CreateUserPayload, UpdateUserPayload, User } from '@/types/api';

export const UsersPage = () => {
  const authUserQuery = useAuthUser();
  const canManageUsers = authUserQuery.data?.role === 'ADMIN';
  const usersQuery = useUsers(canManageUsers);
  const createUserMutation = useCreateUser();
  const deleteUserMutation = useDeleteUser();

  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [selectedUser, setSelectedUser] = useState<User | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<User | undefined>();
  const updateUserMutation = useUpdateUser(selectedUser?.id ?? '');

  const openCreate = () => {
    setSelectedUser(undefined);
    setFormMode('create');
    setFormOpen(true);
  };

  const openEdit = (user: User) => {
    setSelectedUser(user);
    setFormMode('edit');
    setFormOpen(true);
  };

  const handleSubmit = async (payload: CreateUserPayload | UpdateUserPayload) => {
    try {
      if (formMode === 'create') {
        await createUserMutation.mutateAsync(payload as CreateUserPayload);
        toast.success('User created');
      } else if (selectedUser) {
        await updateUserMutation.mutateAsync(payload as UpdateUserPayload);
        toast.success('User updated');
      }
      setFormOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to save user'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteUserMutation.mutateAsync(deleteTarget.id);
      toast.success('User deactivated');
      setDeleteTarget(undefined);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to deactivate user'));
    }
  };

  if (authUserQuery.isLoading || usersQuery.isLoading) {
    return <LoadingSkeleton variant="page" />;
  }

  if (!canManageUsers) {
    return <EmptyState title="Users unavailable" description="Your role cannot manage organization users." />;
  }

  if (usersQuery.isError || !usersQuery.data) {
    return <EmptyState title="Users unavailable" description="We could not load organization users right now." />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Administration"
        title="Users"
        description="Manage teammates, roles, and active access within the organization."
        action={
          <Button onClick={openCreate}>
            <UserPlus className="mr-2 h-4 w-4" />
            New user
          </Button>
        }
      />

      <div className="hidden overflow-hidden rounded-xl border bg-card shadow-soft lg:block">
        <table className="min-w-full divide-y divide-border text-sm">
          <thead className="bg-muted/60 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Updated</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {usersQuery.data.map((user) => (
              <tr key={user.id} className="hover:bg-muted/40">
                <td className="px-4 py-4">
                  <p className="font-medium">{user.name}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{user.email}</p>
                </td>
                <td className="px-4 py-4 text-muted-foreground">{user.role}</td>
                <td className="px-4 py-4 text-muted-foreground">{user.isActive ? 'Active' : 'Inactive'}</td>
                <td className="px-4 py-4 text-muted-foreground">{formatDateTime(user.updatedAt)}</td>
                <td className="px-4 py-4">
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={() => openEdit(user)}>
                      <Pencil className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                    <Button type="button" variant="destructive" size="sm" onClick={() => setDeleteTarget(user)} disabled={!user.isActive || user.id === authUserQuery.data?.id}>
                      <UserX className="mr-2 h-4 w-4" />
                      Deactivate
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 lg:hidden">
        {usersQuery.data.map((user) => (
          <Card key={user.id}>
            <CardContent className="space-y-4 p-5">
              <div>
                <p className="font-semibold">{user.name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground">Role</p>
                  <p className="mt-1 font-medium">{user.role}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Status</p>
                  <p className="mt-1 font-medium">{user.isActive ? 'Active' : 'Inactive'}</p>
                </div>
              </div>
              <div className="flex gap-2 border-t pt-4">
                <Button type="button" variant="outline" size="sm" onClick={() => openEdit(user)}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </Button>
                <Button type="button" variant="destructive" size="sm" onClick={() => setDeleteTarget(user)} disabled={!user.isActive || user.id === authUserQuery.data?.id}>
                  <UserX className="mr-2 h-4 w-4" />
                  Deactivate
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <UserFormDialog
        open={formOpen}
        mode={formMode}
        user={selectedUser}
        isPending={createUserMutation.isPending || updateUserMutation.isPending}
        onOpenChange={setFormOpen}
        onSubmit={handleSubmit}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Deactivate user"
        description={deleteTarget ? `Deactivate ${deleteTarget.name}? They will no longer be able to sign in.` : ''}
        confirmLabel="Deactivate"
        isPending={deleteUserMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(undefined);
        }}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
};
