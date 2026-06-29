import { CheckSquare, FolderKanban, LayoutDashboard, LogOut, UserCircle2, Users } from 'lucide-react';
import { managementRoles, roles } from '@/lib/permissions';
import type { Role } from '@/types/api';

export const navigationItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, roles: [roles.admin, roles.manager, roles.member] satisfies Role[] },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare, roles: managementRoles },
  { to: '/my-tasks', label: 'My Tasks', icon: CheckSquare, roles: [roles.member] satisfies Role[] },
  { to: '/projects', label: 'Projects', icon: FolderKanban, roles: managementRoles },
  { to: '/users', label: 'Users', icon: Users, roles: [roles.admin] satisfies Role[] },
  { to: '/profile', label: 'Profile', icon: UserCircle2, roles: [roles.admin, roles.manager, roles.member] satisfies Role[] },
] as const;

export const utilityNavigationItem = { label: 'Logout', icon: LogOut };
