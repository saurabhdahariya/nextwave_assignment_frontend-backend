import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatDate } from '@/common/formatters';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { LoadingSkeleton } from '@/components/loading-skeleton';
import { PageHeader } from '@/components/page-header';
import { ProjectFormDialog } from '@/components/project-form-dialog';
import { TaskFormDialog } from '@/components/task-form-dialog';
import { TaskTable } from '@/components/task-table';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthUser } from '@/hooks/use-auth';
import { useProject, useProjectTasks } from '@/hooks/use-project';
import { useDeleteProject, useUpdateProject } from '@/hooks/use-projects';
import { useCreateTask, useDeleteTask, useUpdateTask } from '@/hooks/use-tasks';
import { useAssignableUsers } from '@/hooks/use-users';
import { getApiErrorMessage } from '@/lib/api-client';
import type { CreateTaskPayload, Project, Task, UpdateProjectPayload, UpdateTaskPayload, User } from '@/types/api';

export const ProjectDetailsPage = () => {
  const { projectId = '' } = useParams();
  const navigate = useNavigate();
  const projectQuery = useProject(projectId);
  const projectTasksQuery = useProjectTasks(projectId);
  const authUserQuery = useAuthUser();
  const canManageProjects = authUserQuery.data?.role === 'ADMIN' || authUserQuery.data?.role === 'MANAGER';
  const canManageTasks = canManageProjects;
  const usersQuery = useAssignableUsers(canManageTasks);
  const updateProjectMutation = useUpdateProject(projectId);
  const deleteProjectMutation = useDeleteProject();
  const createTaskMutation = useCreateTask();
  const deleteTaskMutation = useDeleteTask();
  const [projectFormOpen, setProjectFormOpen] = useState(false);
  const [taskFormOpen, setTaskFormOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | undefined>();
  const [deleteProjectTarget, setDeleteProjectTarget] = useState<Project | undefined>();
  const [deleteTaskTarget, setDeleteTaskTarget] = useState<Task | undefined>();
  const updateTaskMutation = useUpdateTask(selectedTask?.id ?? '');
  const projectTasks = projectTasksQuery.data ?? [];
  const assigneeUsers = useMemo(() => {
    const users = new Map<string, User>();
    usersQuery.data?.forEach((user) => {
      if (user.isActive) users.set(user.id, user);
    });
    projectTasks.forEach((task) => {
      if (task.assignee?.isActive) users.set(task.assignee.id, task.assignee);
    });
    if (authUserQuery.data?.isActive) users.set(authUserQuery.data.id, authUserQuery.data);
    return Array.from(users.values());
  }, [authUserQuery.data, projectTasks, usersQuery.data]);

  if (!projectId) {
    return <EmptyState title="Project not found" description="The requested project identifier is missing." />;
  }

  if (projectQuery.isLoading || projectTasksQuery.isLoading) {
    return <LoadingSkeleton variant="page" />;
  }

  if (projectQuery.isError || !projectQuery.data || projectTasksQuery.isError) {
    return <EmptyState title="Project unavailable" description="We could not load this project and its related tasks." />;
  }

  const project = projectQuery.data;
  const tasks = projectTasks;
  const completedTasks = tasks.filter((task) => task.status === 'DONE').length;
  const completionPercentage = tasks.length === 0 ? 0 : Math.round((completedTasks / tasks.length) * 100);

  const openCreateTask = () => {
    setSelectedTask(undefined);
    setTaskFormOpen(true);
  };

  const openEditTask = (task: Task) => {
    setSelectedTask(task);
    setTaskFormOpen(true);
  };

  const handleProjectSubmit = async (payload: UpdateProjectPayload) => {
    try {
      await updateProjectMutation.mutateAsync(payload);
      toast.success('Project updated');
      setProjectFormOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to save project'));
    }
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

  const handleDeleteProject = async () => {
    if (!deleteProjectTarget) return;

    try {
      await deleteProjectMutation.mutateAsync(deleteProjectTarget.id);
      toast.success('Project deleted');
      navigate('/projects');
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to delete project'));
    }
  };

  const handleDeleteTask = async () => {
    if (!deleteTaskTarget) return;

    try {
      await deleteTaskMutation.mutateAsync(deleteTaskTarget.id);
      toast.success('Task deleted');
      setDeleteTaskTarget(undefined);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to delete task'));
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Project detail"
        title={project.name}
        description={project.description?.trim() || 'Project overview, metadata, and related tasks.'}
        action={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/projects">Back to projects</Link>
            </Button>
            {canManageProjects ? (
              <>
                <Button type="button" variant="outline" onClick={() => setProjectFormOpen(true)}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </Button>
                <Button type="button" variant="destructive" onClick={() => setDeleteProjectTarget(project)}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              </>
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <Card>
          <CardHeader>
            <CardTitle>Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl bg-muted p-4">
                <p className="text-sm text-muted-foreground">Created</p>
                <p className="mt-1 text-lg font-semibold">{formatDate(project.createdAt)}</p>
              </div>
              <div className="rounded-xl bg-muted p-4">
                <p className="text-sm text-muted-foreground">Updated</p>
                <p className="mt-1 text-lg font-semibold">{formatDate(project.updatedAt)}</p>
              </div>
              <div className="rounded-xl bg-muted p-4">
                <p className="text-sm text-muted-foreground">Tasks</p>
                <p className="mt-1 text-lg font-semibold">{tasks.length}</p>
              </div>
              <div className="rounded-xl bg-muted p-4">
                <p className="text-sm text-muted-foreground">Completion</p>
                <p className="mt-1 text-lg font-semibold">{completionPercentage}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">Project tasks</h2>
            {canManageTasks ? (
              <Button type="button" onClick={openCreateTask}>
                <Plus className="mr-2 h-4 w-4" />
                New task
              </Button>
            ) : null}
          </div>
          <TaskTable
            tasks={tasks}
            emptyTitle="No tasks in this project"
            emptyDescription="Once tasks are created for this project, they will appear here."
            actions={canManageTasks ? (task) => (
              <>
                <Button type="button" variant="outline" size="sm" onClick={() => openEditTask(task)}>
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </Button>
                <Button type="button" variant="destructive" size="sm" onClick={() => setDeleteTaskTarget(task)}>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </Button>
              </>
            ) : undefined}
          />
        </section>
      </div>

      <ProjectFormDialog
        open={projectFormOpen}
        mode="edit"
        project={project}
        isPending={updateProjectMutation.isPending}
        onOpenChange={setProjectFormOpen}
        onSubmit={(payload) => handleProjectSubmit(payload as UpdateProjectPayload)}
      />
      <TaskFormDialog
        open={taskFormOpen}
        mode={selectedTask ? 'edit' : 'create'}
        task={selectedTask}
        defaultProjectId={project.id}
        projects={[project]}
        users={assigneeUsers}
        isPending={createTaskMutation.isPending || updateTaskMutation.isPending}
        onOpenChange={setTaskFormOpen}
        onSubmit={handleTaskSubmit}
      />
      <ConfirmDialog
        open={Boolean(deleteProjectTarget)}
        title="Delete project"
        description={`Delete "${project.name}"? Projects with tasks cannot be deleted.`}
        isPending={deleteProjectMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setDeleteProjectTarget(undefined);
        }}
        onConfirm={() => void handleDeleteProject()}
      />
      <ConfirmDialog
        open={Boolean(deleteTaskTarget)}
        title="Delete task"
        description={deleteTaskTarget ? `Delete "${deleteTaskTarget.title}"? This cannot be undone.` : ''}
        isPending={deleteTaskMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setDeleteTaskTarget(undefined);
        }}
        onConfirm={() => void handleDeleteTask()}
      />
    </div>
  );
};
