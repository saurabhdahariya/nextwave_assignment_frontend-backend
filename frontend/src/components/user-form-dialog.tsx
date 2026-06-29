import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { userRoles } from '@/common/constants';
import type { CreateUserPayload, Role, UpdateUserPayload, User } from '@/types/api';

type UserFormDialogProps = {
  open: boolean;
  mode: 'create' | 'edit';
  user?: User;
  isPending?: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: CreateUserPayload | UpdateUserPayload) => Promise<void>;
};

export const UserFormDialog = ({ open, mode, user, isPending = false, onOpenChange, onSubmit }: UserFormDialogProps) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('MEMBER');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    setName(user?.name ?? '');
    setEmail(user?.email ?? '');
    setPassword('');
    setRole(user?.role ?? 'MEMBER');
    setIsActive(user?.isActive ?? true);
  }, [open, user]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role,
      ...(mode === 'create' || password ? { password } : {}),
      ...(mode === 'edit' ? { isActive } : {}),
    };

    await onSubmit(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'Create user' : 'Edit user'}</DialogTitle>
          <DialogDescription>{mode === 'create' ? 'Add a teammate to this organization.' : 'Update identity, role, status, or password.'}</DialogDescription>
        </DialogHeader>

        <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={(event) => void handleSubmit(event)}>
          <div className="space-y-2">
            <Label htmlFor="user-name">Name</Label>
            <Input id="user-name" value={name} onChange={(event) => setName(event.target.value)} required minLength={2} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="user-email">Email</Label>
            <Input id="user-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="user-role">Role</Label>
            <Select
              id="user-role"
              value={role}
              onChange={(event) => setRole(event.target.value as Role)}
              options={userRoles.map((item) => ({ label: item, value: item }))}
            />
          </div>

          {mode === 'edit' ? (
            <div className="space-y-2">
              <Label htmlFor="user-status">Status</Label>
              <Select
                id="user-status"
                value={String(isActive)}
                onChange={(event) => setIsActive(event.target.value === 'true')}
                options={[
                  { label: 'Active', value: 'true' },
                  { label: 'Inactive', value: 'false' },
                ]}
              />
            </div>
          ) : null}

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="user-password">Password</Label>
            <Input
              id="user-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required={mode === 'create'}
              minLength={mode === 'create' || password ? 8 : undefined}
            />
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:col-span-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : mode === 'create' ? 'Create user' : 'Save changes'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
