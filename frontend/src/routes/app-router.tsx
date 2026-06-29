import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from '@/layouts/app-shell';
import { ProtectedRoute } from '@/routes/protected-route';
import { RoleRoute } from '@/routes/role-route';
import { DashboardPage } from '@/pages/dashboard-page';
import { LoginPage } from '@/pages/login-page';
import { ProfilePage } from '@/pages/profile-page';
import { ProjectDetailsPage } from '@/pages/project-details-page';
import { ProjectsPage } from '@/pages/projects-page';
import { TaskDetailsPage } from '@/pages/task-details-page';
import { TasksPage } from '@/pages/tasks-page';
import { UsersPage } from '@/pages/users-page';
import { allRoles, managementRoles, roles } from '@/lib/permissions';

export const appRouter = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    path: '/',
    element: <ProtectedRoute><AppShell /></ProtectedRoute>,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'tasks', element: <RoleRoute allowedRoles={managementRoles}><TasksPage mode="management" /></RoleRoute> },
      { path: 'my-tasks', element: <RoleRoute allowedRoles={[roles.member]}><TasksPage mode="my-tasks" /></RoleRoute> },
      { path: 'tasks/:taskId', element: <RoleRoute allowedRoles={allRoles}><TaskDetailsPage /></RoleRoute> },
      { path: 'projects', element: <RoleRoute allowedRoles={managementRoles}><ProjectsPage /></RoleRoute> },
      { path: 'projects/:projectId', element: <RoleRoute allowedRoles={managementRoles}><ProjectDetailsPage /></RoleRoute> },
      { path: 'users', element: <RoleRoute allowedRoles={[roles.admin]}><UsersPage /></RoleRoute> },
      { path: 'profile', element: <ProfilePage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
