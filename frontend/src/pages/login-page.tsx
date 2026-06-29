import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Navigate, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthSession } from '@/hooks/use-auth';
import { useLogin } from '@/hooks/use-login';
import { getApiErrorMessage } from '@/lib/api-client';

const loginSchema = z.object({
  organizationSlug: z.string().min(2, 'Organization slug is required'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage = () => {
  const navigate = useNavigate();
  const session = useAuthSession();
  const loginMutation = useLogin();
  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      organizationSlug: 'demo-org',
      email: '',
      password: '',
    },
  });

  useEffect(() => {
    if (loginMutation.isSuccess) {
      toast.success('Welcome back');
      navigate('/', { replace: true });
    }
  }, [loginMutation.isSuccess, navigate]);

  if (session) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = form.handleSubmit(async (values) => {
    try {
      await loginMutation.mutateAsync(values);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to sign in'));
    }
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.15),_transparent_35%),linear-gradient(180deg,#f8fafc_0%,#eef2ff_100%)] px-4 py-10">
      <div className="grid w-full max-w-5xl gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="hidden rounded-3xl bg-slate-950 p-10 text-slate-100 shadow-soft lg:block">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-sky-300">Team Task Tracker</p>
          <h1 className="mt-5 text-4xl font-semibold leading-tight">Keep delivery clear, fast, and visible across every team.</h1>
          <p className="mt-4 max-w-md text-sm leading-6 text-slate-300">
            A focused Jira-style workspace for task operations, project health, and organization-scoped collaboration.
          </p>
          <div className="mt-10 space-y-4 rounded-2xl border border-slate-800 bg-slate-900/80 p-5">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Starter setup</p>
              <p className="mt-2 text-sm text-slate-200">Use your seeded backend credentials and the default org slug `demo-org` to get started.</p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl bg-slate-950 p-4">
                <p className="text-xs text-slate-400">Backend</p>
                <p className="mt-1 text-sm font-medium">localhost:3000</p>
              </div>
              <div className="rounded-2xl bg-slate-950 p-4">
                <p className="text-xs text-slate-400">Frontend</p>
                <p className="mt-1 text-sm font-medium">localhost:3001</p>
              </div>
            </div>
          </div>
        </div>

        <Card className="border-white/70 bg-white/90 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-2xl">Sign in</CardTitle>
            <CardDescription>Authenticate with your organization workspace.</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <Label htmlFor="organizationSlug">Organization slug</Label>
                <Input id="organizationSlug" {...form.register('organizationSlug')} />
                {form.formState.errors.organizationSlug ? <p className="text-sm text-destructive">{form.formState.errors.organizationSlug.message}</p> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" autoComplete="email" {...form.register('email')} />
                {form.formState.errors.email ? <p className="text-sm text-destructive">{form.formState.errors.email.message}</p> : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" autoComplete="current-password" {...form.register('password')} />
                {form.formState.errors.password ? <p className="text-sm text-destructive">{form.formState.errors.password.message}</p> : null}
              </div>

              <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
                {loginMutation.isPending ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
