import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate, formatDateTime, formatPriority, formatTaskStatus } from '@/common/formatters';
import { taskStatuses } from '@/common/constants';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { LoadingSkeleton } from '@/components/loading-skeleton';
import { PageHeader } from '@/components/page-header';
import { TaskFormDialog } from '@/components/task-form-dialog';
import { TaskPriorityBadge } from '@/components/task-priority-badge';
import { TaskStatusBadge } from '@/components/task-status-badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { useAuthUser } from '@/hooks/use-auth';
import { useProjects } from '@/hooks/use-projects';
import { useTask } from '@/hooks/use-task';
import { useDeleteTask, useUpdateTask, useUpdateTaskStatus } from '@/hooks/use-tasks';
import { useAssignableUsers } from '@/hooks/use-users';
import { getApiErrorMessage } from '@/lib/api-client';
import { canManageTasks, canUpdateTaskStatus, getDefaultPathForRole, isValidTaskStatusTransition } from '@/lib/permissions';
import type { UpdateTaskPayload, User } from '@/types/api';

export const TaskDetailsPage = () => {
  const { taskId = '' } = useParams();
  const navigate = useNavigate();
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const authUserQuery = useAuthUser();
  const taskQuery = useTask(taskId);
  const projectsQuery = useProjects();
  const canManageTask = canManageTasks(authUserQuery.data);
  const usersQuery = useAssignableUsers(canManageTask);
  const updateTaskMutation = useUpdateTask(taskId);
  const updateStatusMutation = useUpdateTaskStatus(taskId);
  const deleteTaskMutation = useDeleteTask();
  const taskAssigneeUsers = useMemo(() => {
    const users = new Map<string, User>();
    usersQuery.data?.forEach((user) => {
      if (user.isActive) users.set(user.id, user);
    });
    if (taskQuery.data?.assignee?.isActive) users.set(taskQuery.data.assignee.id, taskQuery.data.assignee);
    if (authUserQuery.data?.isActive) users.set(authUserQuery.data.id, authUserQuery.data);
    return Array.from(users.values());
  }, [authUserQuery.data, taskQuery.data?.assignee, usersQuery.data]);

  if (!taskId) {
    return <EmptyState title="Task not found" description="The requested task identifier is missing." />;
  }

  if (taskQuery.isLoading) {
    return <LoadingSkeleton variant="page" />;
  }

  if (taskQuery.isError || !taskQuery.data) {
    return <EmptyState title="Task unavailable" description="We could not load this task. It may have been removed or is no longer accessible." />;
  }

  const task = taskQuery.data;
  const canChangeStatus = canUpdateTaskStatus(authUserQuery.data, task);
  const backPath = authUserQuery.data ? getDefaultPathForRole(authUserQuery.data.role) === '/my-tasks' ? '/my-tasks' : '/tasks' : '/tasks';
  const statusOptions = taskStatuses.map((status) => ({
    label: formatTaskStatus(status),
    value: status,
    disabled: !isValidTaskStatusTransition(task, status),
  }));

  const handleTaskSubmit = async (payload: UpdateTaskPayload) => {
    try {
      await updateTaskMutation.mutateAsync(payload);
      await taskQuery.refetch();
      toast.success('Task updated');
      setTaskFormOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to update task'));
    }
  };

  const handleStatusChange = async (value: string) => {
    if (value === task.status) return;

    try {
      await updateStatusMutation.mutateAsync(value as (typeof taskStatuses)[number]);
      await taskQuery.refetch();
      toast.success('Task status updated');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to update task status'));
    }
  };

  const handleDelete = async () => {
    try {
      await deleteTaskMutation.mutateAsync(task.id);
      toast.success('Task deleted');
      navigate('/tasks');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to delete task'));
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Task detail"
        title={task.title}
        description={task.project?.name ? `Part of ${task.project.name}` : 'Detailed task timeline and ownership context.'}
        action={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to={backPath}>Back to tasks</Link>
            </Button>
            {canManageTask ? (
              <>
                <Button type="button" variant="outline" onClick={() => setTaskFormOpen(true)}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </Button>
                <Button type="button" variant="destructive" onClick={() => setDeleteOpen(true)}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              </>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                {task.description?.trim() || 'No detailed description has been added yet.'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status history</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {task.statusHistory?.length ? (
                task.statusHistory.map((entry) => (
                  <div key={entry.id} className="rounded-xl border p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      {entry.fromStatus ? <TaskStatusBadge status={entry.fromStatus} /> : <span className="text-sm text-muted-foreground">Created</span>}
                      <span className="text-sm text-muted-foreground">→</span>
                      <TaskStatusBadge status={entry.toStatus} />
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">Changed {formatDateTime(entry.changedAt)}</p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No status history available yet.</p>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <TaskStatusBadge status={task.status} />
                <TaskPriorityBadge priority={task.priority} />
              </div>

              <div className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-muted-foreground">Assignee</p>
                  <p className="mt-1 font-medium">{task.assignee?.name ?? 'Unassigned'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Project</p>
                  <p className="mt-1 font-medium">{task.project?.name ?? '—'}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Priority</p>
                  <p className="mt-1 font-medium">{formatPriority(task.priority)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Due date</p>
                  <p className="mt-1 font-medium">{formatDate(task.dueDate)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Created</p>
                  <p className="mt-1 font-medium">{formatDateTime(task.createdAt)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Last updated</p>
                  <p className="mt-1 font-medium">{formatDateTime(task.updatedAt)}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick action</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">Move the task through its workflow without leaving the detail view.</p>
              <Select
                value={task.status}
                onChange={(event) => void handleStatusChange(event.target.value)}
                options={statusOptions}
                disabled={updateStatusMutation.isPending || !canChangeStatus}
              />
              {!canChangeStatus ? <p className="text-xs text-muted-foreground">Only the assignee or an authorized management role can update this status.</p> : null}
            </CardContent>
          </Card>
        </div>
      </div>

      {canManageTask ? (
        <>
          <TaskFormDialog
            open={taskFormOpen}
            mode="edit"
            task={task}
            projects={projectsQuery.data ?? (task.project ? [task.project] : [])}
            users={taskAssigneeUsers}
            isPending={updateTaskMutation.isPending}
            onOpenChange={setTaskFormOpen}
            onSubmit={(payload) => handleTaskSubmit(payload as UpdateTaskPayload)}
          />
          <ConfirmDialog
            open={deleteOpen}
            title="Delete task"
            description={`Delete "${task.title}"? This cannot be undone.`}
            isPending={deleteTaskMutation.isPending}
            onOpenChange={setDeleteOpen}
            onConfirm={() => void handleDelete()}
          />
        </>
      ) : null}
    </div>
  );
};
