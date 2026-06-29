export type Role = 'ADMIN' | 'MANAGER' | 'MEMBER';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | 'BLOCKED';

export type User = {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Project = {
  id: string;
  organizationId: string;
  name: string;
  description?: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
};

export type Task = {
  id: string;
  organizationId: string;
  projectId: string;
  title: string;
  description?: string | null;
  priority: Priority;
  status: TaskStatus;
  assigneeId?: string | null;
  createdById: string;
  updatedById: string;
  assignee?: User | null;
  project?: Project;
  dueDate?: string | null;
  completedAt?: string | null;
  lastActiveStatus?: TaskStatus | null;
  statusHistory?: TaskStatusHistory[];
  createdAt: string;
  updatedAt: string;
};

export type TaskStatusHistory = {
  id: string;
  taskId: string;
  fromStatus?: TaskStatus | null;
  toStatus: TaskStatus;
  changedById: string;
  changedAt: string;
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type TaskListResponse = {
  items: Task[];
  meta: PaginationMeta;
  cached: boolean;
};

export type AuthResponse = {
  message: string;
  user: User;
  accessToken: string;
  refreshToken: string;
};

export type AnalyticsRow = {
  userId: string;
  userName: string;
  overdueTaskCount: number;
  averageCompletionHours: number;
};

export type ApiError = {
  status: number;
  code: string;
  message: string;
  details?: unknown;
};

export type CreateProjectPayload = {
  name: string;
  description?: string;
};

export type UpdateProjectPayload = {
  name?: string;
  description?: string | null;
};

export type CreateTaskPayload = {
  projectId: string;
  title: string;
  description?: string;
  priority?: Priority;
  assigneeId?: string;
  dueDate?: string;
};

export type UpdateTaskPayload = {
  projectId?: string;
  title?: string;
  description?: string | null;
  priority?: Priority;
  assigneeId?: string | null;
  dueDate?: string | null;
};

export type CreateUserPayload = {
  name: string;
  email: string;
  password: string;
  role: Role;
};

export type UpdateUserPayload = {
  name?: string;
  email?: string;
  password?: string;
  role?: Role;
  isActive?: boolean;
};
