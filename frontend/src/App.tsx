import { QueryClientProvider, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BrowserRouter, Link, Navigate, NavLink, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { Toaster, toast } from 'sonner';
import { useEffect, useState } from 'react';
import { queryClient } from '@/lib/query-client';
import { apiClient, getApiErrorMessage } from '@/lib/api-client';
import { clearStoredAuth, getStoredAuth, setStoredAuth } from '@/lib/storage';
import { authService } from '@/services/auth.service';
import { taskService } from '@/services/task.service';
import { projectService } from '@/services/project.service';
import { userService } from '@/services/user.service';
import { analyticsService } from '@/services/analytics.service';
import type { AuthResponse, CreateTaskPayload, CreateUserPayload, Priority, Project, Role, Task, TaskStatus, UpdateTaskPayload, UpdateUserPayload, User } from '@/types/api';

const managementRoles: Role[] = ['ADMIN', 'MANAGER'];
const allStatuses: TaskStatus[] = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE', 'BLOCKED'];
const allPriorities: Priority[] = ['LOW', 'MEDIUM', 'HIGH'];
const hasRole = (user: User | undefined | null, allowed: Role[]) => Boolean(user && allowed.includes(user.role));
const canManageTasks = (user?: User | null) => hasRole(user, managementRoles);
const defaultPath = (role: Role) => role === 'MEMBER' ? '/my-tasks' : '/dashboard';
const canUpdateStatus = (user: User | undefined | null, task: Task) => Boolean(user && (user.role === 'ADMIN' || user.role === 'MANAGER' || task.assigneeId === user.id));
const validTransition = (task: Pick<Task, 'status' | 'lastActiveStatus'>, next: TaskStatus) => {
  if (next === task.status) return true;
  if (task.status === 'BLOCKED') return Boolean(task.lastActiveStatus && next === task.lastActiveStatus);
  if (task.status !== 'DONE' && next === 'BLOCKED') return true;
  return (task.status === 'TODO' && next === 'IN_PROGRESS') || (task.status === 'IN_PROGRESS' && next === 'IN_REVIEW') || (task.status === 'IN_REVIEW' && next === 'DONE');
};

const useSession = () => {
  const [session, setSession] = useState(getStoredAuth());
  useEffect(() => {
    const sync = () => setSession(getStoredAuth());
    window.addEventListener('auth:changed', sync);
    return () => window.removeEventListener('auth:changed', sync);
  }, []);
  return session;
};

const useMe = () => {
  const session = useSession();
  return useQuery({ queryKey: ['auth', 'me'], queryFn: authService.getMe, enabled: Boolean(session?.accessToken || session?.refreshToken) });
};

const Button = ({ className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button className={`rounded-md bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60 ${className}`} {...props} />;
const SecondaryButton = ({ className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button className={`rounded-md border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60 ${className}`} {...props} />;
const DangerButton = ({ className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button className={`rounded-md bg-gradient-to-r from-red-600 to-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-red-700 hover:to-rose-700 disabled:opacity-60 ${className}`} {...props} />;
const Card = ({ className = '', ...props }: React.HTMLAttributes<HTMLDivElement>) => <div className={`rounded-xl border bg-white ${className}`} {...props} />;
const Input = (props: React.InputHTMLAttributes<HTMLInputElement>) => <input className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:border-blue-500" {...props} />;
const Textarea = (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:border-blue-500" {...props} />;
const Select = (props: React.SelectHTMLAttributes<HTMLSelectElement>) => <select className="w-full rounded-md border px-3 py-2 text-sm outline-none focus:border-blue-500" {...props} />;
const Label = ({ children }: { children: React.ReactNode }) => <label className="mb-1 block text-sm font-medium">{children}</label>;
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => <div><Label>{label}</Label>{children}</div>;
const Loader = () => <Card className="p-6 text-sm text-slate-600">Loading...</Card>;
const Empty = ({ title, text }: { title: string; text: string }) => <Card className="p-6"><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm text-slate-600">{text}</p></Card>;
const ErrorBox = ({ text }: { text: string }) => <Card className="border-red-200 p-6 text-sm text-red-700">{text}</Card>;
const Stat = ({ label, value }: { label: string; value: number }) => <Card className="p-4"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></Card>;

const Modal = ({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: React.ReactNode }) => !open ? null : (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"><div className="max-h-[90vh] w-full max-w-2xl overflow-auto rounded-xl bg-white p-6 shadow-xl"><div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-semibold">{title}</h3><button className="text-sm text-slate-500" onClick={onClose}>Close</button></div>{children}</div></div>
);
const Confirm = ({ open, title, message, busy, onClose, onConfirm }: { open: boolean; title: string; message: string; busy?: boolean; onClose: () => void; onConfirm: () => void }) => !open ? null : (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"><div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"><h3 className="text-lg font-semibold">{title}</h3><p className="mt-2 text-sm text-slate-600">{message}</p><div className="mt-6 flex justify-end gap-3"><SecondaryButton onClick={onClose} disabled={busy}>Cancel</SecondaryButton><DangerButton onClick={onConfirm} disabled={busy}>{busy ? 'Please wait...' : 'Confirm'}</DangerButton></div></div></div>
);

const AuthCard = ({ title, children }: { title: string; children: React.ReactNode }) => <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4"><Card className="w-full max-w-md space-y-6 p-6"><div><h1 className="text-2xl font-bold">{title}</h1><p className="mt-1 text-sm text-slate-500">Team Task Tracker</p></div>{children}</Card></div>;

function LoginPage() {
  const session = useSession();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [organizationSlug, setOrg] = useState('demo-org');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const login = useMutation({ mutationFn: () => authService.login({ organizationSlug, email, password }), onSuccess: (data) => { setStoredAuth({ accessToken: data.accessToken, refreshToken: data.refreshToken, organizationSlug }); qc.setQueryData(['auth', 'me'], data.user); toast.success(data.message || 'Login successful'); navigate('/', { replace: true }); }, onError: (e) => toast.error(getApiErrorMessage(e, 'Unable to login')) });
  if (session) return <Navigate to="/" replace />;
  return <AuthCard title="Login"><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); login.mutate(); }}><Field label="Organization Slug"><Input value={organizationSlug} onChange={e => setOrg(e.target.value)} required /></Field><Field label="Email"><Input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></Field><Field label="Password"><Input type="password" value={password} onChange={e => setPassword(e.target.value)} required /></Field><Button className="w-full" disabled={login.isPending}>{login.isPending ? 'Logging in...' : 'Login'}</Button></form><p className="text-sm text-slate-600">No account? <Link className="text-blue-600" to="/register">Register</Link></p></AuthCard>;
}

function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ organizationName: '', organizationSlug: '', name: '', email: '', password: '' });
  const register = useMutation({ mutationFn: async () => (await apiClient.post<AuthResponse>('/auth/register', form, { skipAuthRefresh: true })).data, onSuccess: (data) => { setStoredAuth({ accessToken: data.accessToken, refreshToken: data.refreshToken, organizationSlug: form.organizationSlug }); toast.success(data.message || 'Registration successful'); navigate('/', { replace: true }); }, onError: (e) => toast.error(getApiErrorMessage(e, 'Unable to register')) });
  const set = (key: keyof typeof form, value: string) => setForm(v => ({ ...v, [key]: value }));
  return <AuthCard title="Register"><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); register.mutate(); }}><Field label="Organization Name"><Input value={form.organizationName} onChange={e => set('organizationName', e.target.value)} required /></Field><Field label="Organization Slug"><Input value={form.organizationSlug} onChange={e => set('organizationSlug', e.target.value)} required /></Field><Field label="Name"><Input value={form.name} onChange={e => set('name', e.target.value)} required /></Field><Field label="Email"><Input type="email" value={form.email} onChange={e => set('email', e.target.value)} required /></Field><Field label="Password"><Input type="password" value={form.password} onChange={e => set('password', e.target.value)} required /></Field><Button className="w-full" disabled={register.isPending}>{register.isPending ? 'Registering...' : 'Register'}</Button></form><p className="text-sm text-slate-600">Have an account? <Link className="text-blue-600" to="/login">Login</Link></p></AuthCard>;
}

function ProtectedLayout() {
  const session = useSession();
  const me = useMe();
  const navigate = useNavigate();
  const qc = useQueryClient();
  if (!session) return <Navigate to="/login" replace />;
  if (me.isLoading) return <div className="p-6"><Loader /></div>;
  if (!me.data) return <Navigate to="/login" replace />;
  const logout = () => { clearStoredAuth(); qc.clear(); navigate('/login', { replace: true }); };
  return <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[240px_1fr]"><Sidebar user={me.data} onLogout={logout} /><main className="p-4 md:p-6"><Outlet /></main></div>;
}

function Sidebar({ user, onLogout }: { user: User; onLogout: () => void }) {
  const items = [
    { to: '/dashboard', label: 'Dashboard', roles: ['ADMIN', 'MANAGER', 'MEMBER'] as Role[] },
    { to: '/tasks', label: 'Tasks', roles: ['ADMIN', 'MANAGER'] as Role[] },
    { to: '/my-tasks', label: 'My Tasks', roles: ['MEMBER'] as Role[] },
    { to: '/projects', label: 'Projects', roles: ['ADMIN', 'MANAGER'] as Role[] },
    { to: '/users', label: 'Users', roles: ['ADMIN'] as Role[] },
    { to: '/profile', label: 'Profile', roles: ['ADMIN', 'MANAGER', 'MEMBER'] as Role[] },
  ];
  return <aside className="hidden border-r bg-white lg:block"><div className="p-4"><h1 className="text-xl font-bold">Task Tracker</h1><p className="text-sm text-slate-500">{user.role}</p><nav className="mt-6 space-y-1">{items.filter(i => hasRole(user, i.roles)).map(i => <NavLink key={i.to} to={i.to} className={({ isActive }) => `block rounded-md px-3 py-2 text-sm ${isActive ? 'bg-blue-50 text-blue-700' : 'hover:bg-slate-50'}`}>{i.label}</NavLink>)}</nav></div><div className="fixed bottom-0 w-[239px] border-t bg-white p-4"><p className="font-medium">{user.name}</p><button onClick={onLogout} className="mt-2 text-sm text-red-600">Logout</button></div></aside>;
}

function RoleRoute({ allowed }: { allowed: Role[] }) { const me = useMe(); if (me.isLoading) return <Loader />; if (!me.data) return <Navigate to="/login" replace />; return hasRole(me.data, allowed) ? <Outlet /> : <AccessDenied />; }
function AccessDenied() { return <div className="mx-auto max-w-xl py-16"><ErrorBox text="Access denied. You do not have permission to view this page." /></div>; }
function IndexRedirect() { const me = useMe(); if (me.isLoading) return <Loader />; if (!me.data) return <Navigate to="/login" replace />; return <Navigate to={defaultPath(me.data.role)} replace />; }

function PageTitle({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) { return <div className="space-y-6"><div><h1 className="text-2xl font-bold">{title}</h1>{subtitle ? <p className="mt-1 text-sm text-slate-500">{subtitle}</p> : null}</div>{children}</div>; }

function DashboardPage() {
  const me = useMe();
  const tasks = useQuery({ queryKey: ['dashboard', 'tasks'], queryFn: () => taskService.getAllTasks() });
  const analytics = useQuery({ queryKey: ['analytics'], queryFn: analyticsService.getTaskAnalytics, enabled: me.data?.role !== 'MEMBER' });
  if (me.isLoading || tasks.isLoading) return <Loader />;
  if (!me.data || tasks.isError) return <ErrorBox text="Unable to load dashboard." />;
  const list = tasks.data ?? [];
  const overdue = me.data.role === 'MEMBER' ? list.filter(t => t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'DONE').length : (analytics.data ?? []).reduce((s, r) => s + r.overdueTaskCount, 0);
  const recent = [...list].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 5);
  return <PageTitle title="Dashboard" subtitle="Overview of your visible tasks"><div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5"><Stat label="Total Tasks" value={list.length} /><Stat label="Completed" value={list.filter(t => t.status === 'DONE').length} /><Stat label="In Progress" value={list.filter(t => t.status === 'IN_PROGRESS').length} /><Stat label="In Review" value={list.filter(t => t.status === 'IN_REVIEW').length} /><Stat label="Blocked" value={list.filter(t => t.status === 'BLOCKED').length} /><Stat label="Overdue" value={overdue} /><Stat label="High Priority" value={list.filter(t => t.priority === 'HIGH').length} /><Stat label="Medium Priority" value={list.filter(t => t.priority === 'MEDIUM').length} /><Stat label="Low Priority" value={list.filter(t => t.priority === 'LOW').length} /></div><section><h2 className="mb-3 text-lg font-semibold">Recent Tasks</h2><TaskTable tasks={recent} /></section></PageTitle>;
}

function TaskTable({ tasks, actions }: { tasks: Task[]; actions?: (task: Task) => React.ReactNode }) {
  if (tasks.length === 0) return <Empty title="No Tasks Found" text="There are no tasks to show." />;
  return <div className="overflow-x-auto rounded-xl border bg-white"><table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-slate-500"><tr>{['Title', 'Description', 'Priority', 'Status', 'Assignee', 'Due Date'].map(h => <th key={h} className="px-4 py-3">{h}</th>)}{actions ? <th className="px-4 py-3">Actions</th> : null}</tr></thead><tbody>{tasks.map(t => <tr key={t.id} className="border-t align-top"><td className="px-4 py-3 font-medium">{t.title}</td><td className="px-4 py-3">{t.description || '—'}</td><td className="px-4 py-3">{t.priority}</td><td className="px-4 py-3">{t.status}</td><td className="px-4 py-3">{t.assignee?.name || 'Unassigned'}</td><td className="px-4 py-3">{t.dueDate ? new Date(t.dueDate).toLocaleString() : '—'}</td>{actions ? <td className="px-4 py-3">{actions(t)}</td> : null}</tr>)}</tbody></table></div>;
}

function TasksPage({ member = false }: { member?: boolean }) {
  const me = useMe(); const qc = useQueryClient();
  const [page, setPage] = useState(1), [limit, setLimit] = useState(10), [search, setSearch] = useState(''), [status, setStatus] = useState<'ALL' | TaskStatus>('ALL'), [priority, setPriority] = useState<'ALL' | Priority>('ALL'), [assigneeId, setAssignee] = useState('ALL');
  const [open, setOpen] = useState(false), [edit, setEdit] = useState<Task | undefined>(), [del, setDel] = useState<Task | undefined>();
  const tasks = useQuery({ queryKey: ['tasks', { page, limit, status, priority, assigneeId, member }], queryFn: () => taskService.getTasksPage({ page, limit, status, priority, assigneeId: member ? 'ALL' : assigneeId }) });
  const all = useQuery({ queryKey: ['tasks', 'all'], queryFn: () => taskService.getAllTasks() });
  const projects = useQuery({ queryKey: ['projects'], queryFn: projectService.getProjects, enabled: !member });
  const users = useQuery({ queryKey: ['users', 'assignable'], queryFn: userService.getAssignableUsers, enabled: !member });
  const save = useMutation({ mutationFn: (payload: CreateTaskPayload | UpdateTaskPayload) => edit ? taskService.updateTask(edit.id, payload as UpdateTaskPayload) : taskService.createTask(payload as CreateTaskPayload), onSuccess: () => { toast.success(edit ? 'Task updated' : 'Task created'); setOpen(false); setEdit(undefined); qc.invalidateQueries({ queryKey: ['tasks'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); }, onError: e => toast.error(getApiErrorMessage(e, 'Unable to save task')) });
  const remove = useMutation({ mutationFn: (id: string) => taskService.deleteTask(id), onSuccess: () => { toast.success('Task deleted'); setDel(undefined); qc.invalidateQueries({ queryKey: ['tasks'] }); }, onError: e => toast.error(getApiErrorMessage(e, 'Unable to delete task')) });
  const updateStatus = useMutation({ mutationFn: ({ id, status }: { id: string; status: TaskStatus }) => taskService.updateTaskStatus(id, status), onSuccess: () => { toast.success('Status updated'); qc.invalidateQueries({ queryKey: ['tasks'] }); qc.invalidateQueries({ queryKey: ['dashboard'] }); }, onError: e => toast.error(getApiErrorMessage(e, 'Unable to update status')) });
  if (me.isLoading || tasks.isLoading) return <Loader />; if (!me.data || tasks.isError) return <ErrorBox text="Unable to load tasks." />;
  const canManage = canManageTasks(me.data) && !member; const rows = (tasks.data?.items ?? []).filter(t => !search || t.title.toLowerCase().includes(search.toLowerCase())); const assignees = Array.from(new Map((all.data ?? []).filter(t => t.assignee).map(t => [t.assignee!.id, t.assignee!])).values());
  return <PageTitle title={member ? 'My Tasks' : 'Tasks'} subtitle="Track and manage work"><div className="flex flex-wrap gap-2">{canManage ? <Button onClick={() => { setEdit(undefined); setOpen(true); }}>Create Task</Button> : null}<SecondaryButton onClick={() => qc.invalidateQueries({ queryKey: ['tasks'] })}>Refresh</SecondaryButton></div><Card className="p-4"><div className="grid gap-3 md:grid-cols-5"><Field label="Search"><Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Title" /></Field><Field label="Status"><Select value={status} onChange={e => { setStatus(e.target.value as 'ALL' | TaskStatus); setPage(1); }}><option>ALL</option>{allStatuses.map(s => <option key={s}>{s}</option>)}</Select></Field><Field label="Priority"><Select value={priority} onChange={e => { setPriority(e.target.value as 'ALL' | Priority); setPage(1); }}><option>ALL</option>{allPriorities.map(p => <option key={p}>{p}</option>)}</Select></Field>{!member ? <Field label="Assignee"><Select value={assigneeId} onChange={e => { setAssignee(e.target.value); setPage(1); }}><option value="ALL">ALL</option>{assignees.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</Select></Field> : null}<Field label="Limit"><Select value={String(limit)} onChange={e => { setLimit(Number(e.target.value)); setPage(1); }}><option value="10">10</option><option value="25">25</option><option value="50">50</option></Select></Field></div></Card><TaskTable tasks={rows} actions={t => <div className="flex flex-wrap gap-2">{canUpdateStatus(me.data, t) ? <Select value={t.status} onChange={e => updateStatus.mutate({ id: t.id, status: e.target.value as TaskStatus })}>{allStatuses.map(s => <option key={s} value={s} disabled={!validTransition(t, s)}>{s}</option>)}</Select> : null}{canManage ? <SecondaryButton onClick={() => { setEdit(t); setOpen(true); }}>Edit</SecondaryButton> : null}{canManage ? <DangerButton onClick={() => setDel(t)}>Delete</DangerButton> : null}</div>} /><div className="flex items-center justify-between rounded-xl border bg-white p-4 text-sm"><span>Page {tasks.data?.meta.page ?? page} of {tasks.data?.meta.totalPages ?? 1}</span><div className="flex gap-2"><SecondaryButton disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Previous</SecondaryButton><SecondaryButton disabled={page >= (tasks.data?.meta.totalPages ?? 1)} onClick={() => setPage(p => p + 1)}>Next</SecondaryButton></div></div><Modal open={open} title={edit ? 'Edit Task' : 'Create Task'} onClose={() => { setOpen(false); setEdit(undefined); }}><TaskForm task={edit} projects={projects.data ?? []} users={users.data ?? []} busy={save.isPending} onSubmit={p => save.mutateAsync(p)} /></Modal><Confirm open={Boolean(del)} title="Delete Task" message={del ? `Delete ${del.title}?` : ''} busy={remove.isPending} onClose={() => setDel(undefined)} onConfirm={() => del && remove.mutate(del.id)} /></PageTitle>;
}

function TaskForm({ task, projects, users, busy, onSubmit }: { task?: Task; projects: Project[]; users: User[]; busy?: boolean; onSubmit: (p: CreateTaskPayload | UpdateTaskPayload) => Promise<unknown> }) {
  const [title, setTitle] = useState(task?.title ?? ''), [description, setDescription] = useState(task?.description ?? ''), [projectId, setProject] = useState(task?.projectId ?? projects[0]?.id ?? ''), [priority, setPriority] = useState<Priority>(task?.priority ?? 'MEDIUM'), [assigneeId, setAssignee] = useState(task?.assigneeId ?? ''), [dueDate, setDue] = useState(task?.dueDate ? new Date(task.dueDate).toISOString().slice(0, 16) : '');
  return <form className="space-y-4" onSubmit={e => { e.preventDefault(); const payload = task ? { title, description: description || null, projectId, priority, assigneeId: assigneeId || null, dueDate: dueDate ? new Date(dueDate).toISOString() : null } : { title, description: description || undefined, projectId, priority, assigneeId: assigneeId || undefined, dueDate: dueDate ? new Date(dueDate).toISOString() : undefined }; void onSubmit(payload); }}><Field label="Title"><Input value={title} onChange={e => setTitle(e.target.value)} required /></Field><Field label="Description"><Textarea value={description} onChange={e => setDescription(e.target.value)} /></Field><div className="grid gap-3 md:grid-cols-2"><Field label="Project"><Select value={projectId} onChange={e => setProject(e.target.value)} required>{projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</Select></Field><Field label="Priority"><Select value={priority} onChange={e => setPriority(e.target.value as Priority)}>{allPriorities.map(p => <option key={p}>{p}</option>)}</Select></Field><Field label="Assignee"><Select value={assigneeId} onChange={e => setAssignee(e.target.value)}><option value="">Unassigned</option>{users.map(u => <option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}</Select></Field><Field label="Due Date"><Input type="datetime-local" value={dueDate} onChange={e => setDue(e.target.value)} /></Field></div><Button disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></form>;
}

function ProjectsPage() {
  const qc = useQueryClient(); const [open, setOpen] = useState(false), [edit, setEdit] = useState<Project | undefined>(), [del, setDel] = useState<Project | undefined>(); const projects = useQuery({ queryKey: ['projects'], queryFn: projectService.getProjects });
  const save = useMutation({ mutationFn: (p: { name: string; description?: string | null }) => edit ? projectService.updateProject(edit.id, p) : projectService.createProject({ name: p.name, description: p.description ?? undefined }), onSuccess: () => { toast.success(edit ? 'Project updated' : 'Project created'); setOpen(false); setEdit(undefined); qc.invalidateQueries({ queryKey: ['projects'] }); }, onError: e => toast.error(getApiErrorMessage(e, 'Unable to save project')) });
  const remove = useMutation({ mutationFn: (id: string) => projectService.deleteProject(id), onSuccess: () => { toast.success('Project deleted'); setDel(undefined); qc.invalidateQueries({ queryKey: ['projects'] }); }, onError: e => toast.error(getApiErrorMessage(e, 'Unable to delete project')) });
  if (projects.isLoading) return <Loader />; if (projects.isError) return <ErrorBox text="Unable to load projects." />;
  return <PageTitle title="Projects" subtitle="Manage projects"><Button onClick={() => { setEdit(undefined); setOpen(true); }}>Create Project</Button>{(projects.data ?? []).length === 0 ? <Empty title="No Projects Found" text="Create a project to get started." /> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{(projects.data ?? []).map(p => <Card key={p.id} className="p-4"><h3 className="font-semibold">{p.name}</h3><p className="mt-2 text-sm text-slate-600">{p.description || 'No description'}</p><div className="mt-4 flex gap-2"><SecondaryButton onClick={() => { setEdit(p); setOpen(true); }}>Edit</SecondaryButton><DangerButton onClick={() => setDel(p)}>Delete</DangerButton></div></Card>)}</div>}<Modal open={open} title={edit ? 'Edit Project' : 'Create Project'} onClose={() => { setOpen(false); setEdit(undefined); }}><ProjectForm project={edit} busy={save.isPending} onSubmit={p => save.mutateAsync(p)} /></Modal><Confirm open={Boolean(del)} title="Delete Project" message={del ? `Delete ${del.name}?` : ''} busy={remove.isPending} onClose={() => setDel(undefined)} onConfirm={() => del && remove.mutate(del.id)} /></PageTitle>;
}
function ProjectForm({ project, busy, onSubmit }: { project?: Project; busy?: boolean; onSubmit: (p: { name: string; description?: string | null }) => Promise<unknown> }) { const [name, setName] = useState(project?.name ?? ''), [description, setDesc] = useState(project?.description ?? ''); return <form className="space-y-4" onSubmit={e => { e.preventDefault(); void onSubmit({ name, description: description || null }); }}><Field label="Name"><Input value={name} onChange={e => setName(e.target.value)} required /></Field><Field label="Description"><Textarea value={description} onChange={e => setDesc(e.target.value)} /></Field><Button disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></form>; }

function UsersPage() {
  const qc = useQueryClient(); const [open, setOpen] = useState(false), [edit, setEdit] = useState<User | undefined>(), [del, setDel] = useState<User | undefined>(); const users = useQuery({ queryKey: ['users'], queryFn: userService.getUsers });
  const save = useMutation({ mutationFn: (p: CreateUserPayload | UpdateUserPayload) => edit ? userService.updateUser(edit.id, p as UpdateUserPayload) : userService.createUser(p as CreateUserPayload), onSuccess: () => { toast.success(edit ? 'User updated' : 'User created'); setOpen(false); setEdit(undefined); qc.invalidateQueries({ queryKey: ['users'] }); }, onError: e => toast.error(getApiErrorMessage(e, 'Unable to save user')) });
  const remove = useMutation({ mutationFn: (id: string) => userService.deleteUser(id), onSuccess: () => { toast.success('User deleted'); setDel(undefined); qc.invalidateQueries({ queryKey: ['users'] }); }, onError: e => toast.error(getApiErrorMessage(e, 'Unable to delete user')) });
  if (users.isLoading) return <Loader />; if (users.isError) return <ErrorBox text="Unable to load users." />;
  return <PageTitle title="Users" subtitle="Manage users and roles"><Button onClick={() => { setEdit(undefined); setOpen(true); }}>Create User</Button>{(users.data ?? []).length === 0 ? <Empty title="No Users Found" text="Create a user to get started." /> : <div className="overflow-x-auto rounded-xl border bg-white"><table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-slate-500"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Actions</th></tr></thead><tbody>{(users.data ?? []).map(u => <tr key={u.id} className="border-t"><td className="px-4 py-3 font-medium">{u.name}</td><td className="px-4 py-3">{u.email}</td><td className="px-4 py-3">{u.role}</td><td className="px-4 py-3">{u.isActive ? 'Active' : 'Inactive'}</td><td className="px-4 py-3"><div className="flex gap-2"><SecondaryButton onClick={() => { setEdit(u); setOpen(true); }}>Edit</SecondaryButton><DangerButton disabled={!u.isActive} onClick={() => setDel(u)}>Delete</DangerButton></div></td></tr>)}</tbody></table></div>}<Modal open={open} title={edit ? 'Edit User' : 'Create User'} onClose={() => { setOpen(false); setEdit(undefined); }}><UserForm user={edit} busy={save.isPending} onSubmit={p => save.mutateAsync(p)} /></Modal><Confirm open={Boolean(del)} title="Delete User" message={del ? `Delete ${del.name}?` : ''} busy={remove.isPending} onClose={() => setDel(undefined)} onConfirm={() => del && remove.mutate(del.id)} /></PageTitle>;
}
function UserForm({ user, busy, onSubmit }: { user?: User; busy?: boolean; onSubmit: (p: CreateUserPayload | UpdateUserPayload) => Promise<unknown> }) { const [name, setName] = useState(user?.name ?? ''), [email, setEmail] = useState(user?.email ?? ''), [password, setPassword] = useState(''), [role, setRole] = useState<Role>(user?.role ?? 'MEMBER'), [isActive, setActive] = useState(user?.isActive ?? true); return <form className="space-y-4" onSubmit={e => { e.preventDefault(); const p = user ? { name, email, role, isActive, ...(password ? { password } : {}) } : { name, email, password, role }; void onSubmit(p); }}><Field label="Name"><Input value={name} onChange={e => setName(e.target.value)} required /></Field><Field label="Email"><Input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></Field><Field label="Role"><Select value={role} onChange={e => setRole(e.target.value as Role)}>{(['ADMIN', 'MANAGER', 'MEMBER'] as Role[]).map(r => <option key={r}>{r}</option>)}</Select></Field><Field label={`Password ${user ? '(optional)' : ''}`}><Input type="password" value={password} onChange={e => setPassword(e.target.value)} required={!user} /></Field>{user ? <Field label="Status"><Select value={String(isActive)} onChange={e => setActive(e.target.value === 'true')}><option value="true">Active</option><option value="false">Inactive</option></Select></Field> : null}<Button disabled={busy}>{busy ? 'Saving...' : 'Save'}</Button></form>; }

function ProfilePage() { const me = useMe(); const session = useSession(); if (me.isLoading) return <Loader />; if (!me.data) return <ErrorBox text="Unable to load profile." />; return <PageTitle title="Profile" subtitle="Your account"><Card className="grid gap-4 p-6 md:grid-cols-2"><Info label="Name" value={me.data.name} /><Info label="Email" value={me.data.email} /><Info label="Role" value={me.data.role} /><Info label="Organization" value={session?.organizationSlug ?? me.data.organizationId} /></Card></PageTitle>; }
const Info = ({ label, value }: { label: string; value: string }) => <div><p className="text-sm text-slate-500">{label}</p><p className="mt-1 font-medium">{value}</p></div>;

function AppRoutes() { return <BrowserRouter><Routes><Route path="/login" element={<LoginPage />} /><Route path="/register" element={<RegisterPage />} /><Route element={<ProtectedLayout />}><Route index element={<IndexRedirect />} /><Route path="dashboard" element={<DashboardPage />} /><Route path="profile" element={<ProfilePage />} /><Route element={<RoleRoute allowed={managementRoles} />}><Route path="tasks" element={<TasksPage />} /><Route path="projects" element={<ProjectsPage />} /></Route><Route element={<RoleRoute allowed={['MEMBER']} />}><Route path="my-tasks" element={<TasksPage member />} /></Route><Route element={<RoleRoute allowed={['ADMIN']} />}><Route path="users" element={<UsersPage />} /></Route></Route><Route path="*" element={<Navigate to="/" replace />} /></Routes></BrowserRouter>; }

const App = () => <QueryClientProvider client={queryClient}><AppRoutes /><Toaster richColors position="top-right" /></QueryClientProvider>;
export default App;