import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, FunnelX, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatPriority, formatTaskStatus } from '@/common/formatters';
import { taskPriorities, taskStatuses } from '@/common/constants';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { LoadingSkeleton } from '@/components/loading-skeleton';
import { PageHeader } from '@/components/page-header';
import { TaskFormDialog } from '@/components/task-form-dialog';
import { TaskTable } from '@/components/task-table';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useAuthUser } from '@/hooks/use-auth';
import { useProjects } from '@/hooks/use-projects';
import { useCreateTask, useDeleteTask, useTaskFilters, useTaskPage, useUpdateTask } from '@/hooks/use-tasks';
import { useAssignableUsers } from '@/hooks/use-users';
import { getApiErrorMessage } from '@/lib/api-client';
import { canManageTasks as canManageTasksForUser } from '@/lib/permissions';
import type { CreateTaskPayload, Priority, Task, TaskStatus, UpdateTaskPayload, User } from '@/types/api';

type FilterValue<T extends string> = T | 'ALL';

type TasksPageProps = {
  mode?: 'management' | 'my-tasks';
};

const pageSizeOptions = [
  { label: '10 per page', value: '10' },
  { label: '25 per page', value: '25' },
  { label: '50 per page', value: '50' },
];

export const TasksPage = ({ mode = 'management' }: TasksPageProps) => {
  const [status, setStatus] = useState<FilterValue<TaskStatus>>('ALL');
  const [priority, setPriority] = useState<FilterValue<Priority>>('ALL');
  const [assigneeId, setAssigneeId] = useState<FilterValue<string>>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<Task | undefined>();

  const filters = useMemo(() => ({ status, priority, assigneeId, page, limit: pageSize }), [assigneeId, page, pageSize, priority, status]);
  const authUserQuery = useAuthUser();
  const tasksQuery = useTaskPage(filters);
  const projectsQuery = useProjects();
  const canManageTasks = canManageTasksForUser(authUserQuery.data) && mode === 'management';
  const usersQuery = useAssignableUsers(canManageTasks);
  const createTaskMutation = useCreateTask();
  const updateTaskMutation = useUpdateTask(selectedTask?.id ?? '');
  const deleteTaskMutation = useDeleteTask();
  const allVisibleTasksForFilters = tasksQuery.data?.items ?? [];
  const filterOptions = useTaskFilters(allVisibleTasksForFilters);
  const searchedTasks = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    if (!normalizedSearch) return allVisibleTasksForFilters;
    return allVisibleTasksForFilters.filter((task) => (
      task.title.toLowerCase().includes(normalizedSearch) ||
      task.description?.toLowerCase().includes(normalizedSearch) ||
      task.project?.name.toLowerCase().includes(normalizedSearch) ||
      task.assignee?.name.toLowerCase().includes(normalizedSearch)
    ));
  }, [allVisibleTasksForFilters, search]);
  const totalPages = Math.max(tasksQuery.data?.meta.totalPages ?? 1, 1);
  const visibleTasks = searchedTasks;

  useEffect(() => {
    setPage((value) => Math.min(value, totalPages));
  }, [totalPages]);
  const assigneeUsers = useMemo(() => {
    const users = new Map<string, User>();
    usersQuery.data?.forEach((user) => {
      if (user.isActive) users.set(user.id, user);
    });
    tasksQuery.data?.forEach((task) => {
      if (task.assignee?.isActive) users.set(task.assignee.id, task.assignee);
    });
    if (authUserQuery.data?.isActive) users.set(authUserQuery.data.id, authUserQuery.data);
    return Array.from(users.values());
  }, [authUserQuery.data, tasksQuery.data, usersQuery.data]);

  const clearFilters = () => {
    setStatus('ALL');
    setPriority('ALL');
    setAssigneeId('ALL');
    setSearch('');
    setPage(1);
  };

  const openCreate = () => {
    setSelectedTask(undefined);
    setTaskFormOpen(true);
  };

  const openEdit = (task: Task) => {
    setSelectedTask(task);
    setTaskFormOpen(true);
  };

  const handleTaskSubmit = async (payload: CreateTaskPayload | UpdateTaskPayload) => {
    try {
      if (selectedTask) {
        await updateTaskMutation.mutateAsync(payload as UpdateTaskPayload);
        toast.success('Task updated');
      } else {
        await createTaskMutation.mutateAsync(payload as CreateTaskPayload);
        toast.success('Task created');
      }
      setTaskFormOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to save task'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteTaskMutation.mutateAsync(deleteTarget.id);
      toast.success('Task deleted');
      setDeleteTarget(undefined);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to delete task'));
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={mode === 'my-tasks' ? 'Assigned work' : 'Work queue'}
        title={mode === 'my-tasks' ? 'My Tasks' : 'Tasks'}
        description={mode === 'my-tasks' ? 'Review your assigned tasks and update status when work moves forward.' : 'Review organization-scoped work items, drill into details, and track status across the pipeline.'}
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={clearFilters}>
              <FunnelX className="mr-2 h-4 w-4" />
              Clear filters
            </Button>
            {canManageTasks ? (
              <Button onClick={openCreate}>
                <Plus className="mr-2 h-4 w-4" />
                New task
              </Button>
            ) : null}
          </div>
        }
      />

      <Card>
        <CardContent className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search tasks"
              className="pl-9"
            />
          </div>
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as FilterValue<TaskStatus>);
              setPage(1);
            }}
            options={[{ label: 'All statuses', value: 'ALL' }, ...taskStatuses.map((item) => ({ label: formatTaskStatus(item), value: item }))]}
          />
          <Select
            value={priority}
            onChange={(event) => {
              setPriority(event.target.value as FilterValue<Priority>);
              setPage(1);
            }}
            options={[{ label: 'All priorities', value: 'ALL' }, ...taskPriorities.map((item) => ({ label: formatPriority(item), value: item }))]}
          />
          {mode === 'management' ? (
            <Select
              value={assigneeId}
              onChange={(event) => {
                setAssigneeId(event.target.value as FilterValue<string>);
                setPage(1);
              }}
              options={[{ label: 'All assignees', value: 'ALL' }, ...filterOptions.assignees]}
            />
          ) : null}
        </CardContent>
      </Card>

      {tasksQuery.isLoading ? <LoadingSkeleton variant="table" /> : null}
      {tasksQuery.isError ? <EmptyState title="Tasks unavailable" description="We could not load tasks right now. Please retry in a moment." /> : null}
      {tasksQuery.data ? (
        <>
          <TaskTable
            tasks={visibleTasks}
            emptyTitle="No tasks match these filters"
            emptyDescription="Try widening your filters to surface more work."
            actions={canManageTasks ? (task) => (
              <>
                <Button type="button" variant="outline" size="sm" onClick={() => openEdit(task)}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </Button>
                <Button type="button" variant="destructive" size="sm" onClick={() => setDeleteTarget(task)}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              </>
            ) : undefined}
          />

          <div className="flex flex-col gap-3 rounded-md border bg-card p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground">
              Showing {visibleTasks.length === 0 ? 0 : (page - 1) * pageSize + 1}-{Math.min((page - 1) * pageSize + visibleTasks.length, tasksQuery.data?.meta.total ?? visibleTasks.length)} of {tasksQuery.data?.meta.total ?? visibleTasks.length}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={String(pageSize)}
                onChange={(event) => {
                  setPageSize(Number(event.target.value));
                  setPage(1);
                }}
                options={pageSizeOptions}
                className="w-36"
              />
              <Button type="button" variant="outline" size="sm" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={page <= 1}>
                <ChevronLeft className="mr-2 h-4 w-4" />
                Previous
              </Button>
              <span className="px-2 text-muted-foreground">Page {page} of {totalPages}</span>
              <Button type="button" variant="outline" size="sm" onClick={() => setPage((value) => Math.min(totalPages, value + 1))} disabled={page >= totalPages}>
                Next
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        </>
      ) : null}

      <TaskFormDialog
        open={taskFormOpen}
        mode={selectedTask ? 'edit' : 'create'}
        task={selectedTask}
        projects={projectsQuery.data ?? []}
        users={assigneeUsers}
        isPending={createTaskMutation.isPending || updateTaskMutation.isPending}
        onOpenChange={setTaskFormOpen}
        onSubmit={handleTaskSubmit}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete task"
        description={deleteTarget ? `Delete "${deleteTarget.title}"? This cannot be undone.` : ''}
        isPending={deleteTaskMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(undefined);
        }}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
};
