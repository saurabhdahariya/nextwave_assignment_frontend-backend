import { ArrowRight } from 'lucide-react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { EmptyState } from '@/components/empty-state';
import { LoadingSkeleton } from '@/components/loading-skeleton';
import { PageHeader } from '@/components/page-header';
import { ProjectFormDialog } from '@/components/project-form-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthUser } from '@/hooks/use-auth';
import { useCreateProject, useDeleteProject, useProjectCards, useUpdateProject } from '@/hooks/use-projects';
import { getApiErrorMessage } from '@/lib/api-client';
import type { CreateProjectPayload, Project, UpdateProjectPayload } from '@/types/api';

export const ProjectsPage = () => {
  const projectsQuery = useProjectCards();
  const authUserQuery = useAuthUser();
  const createProjectMutation = useCreateProject();
  const deleteProjectMutation = useDeleteProject();
  const [projectFormOpen, setProjectFormOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | undefined>();
  const [deleteTarget, setDeleteTarget] = useState<Project | undefined>();
  const updateProjectMutation = useUpdateProject(selectedProject?.id ?? '');
  const canManageProjects = authUserQuery.data?.role === 'ADMIN' || authUserQuery.data?.role === 'MANAGER';

  const openCreate = () => {
    setSelectedProject(undefined);
    setProjectFormOpen(true);
  };

  const openEdit = (project: Project) => {
    setSelectedProject(project);
    setProjectFormOpen(true);
  };

  const handleProjectSubmit = async (payload: CreateProjectPayload | UpdateProjectPayload) => {
    try {
      if (selectedProject) {
        await updateProjectMutation.mutateAsync(payload as UpdateProjectPayload);
        toast.success('Project updated');
      } else {
        await createProjectMutation.mutateAsync(payload as CreateProjectPayload);
        toast.success('Project created');
      }
      setProjectFormOpen(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to save project'));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      await deleteProjectMutation.mutateAsync(deleteTarget.id);
      toast.success('Project deleted');
      setDeleteTarget(undefined);
    } catch (error) {
      toast.error(getApiErrorMessage(error, 'Unable to delete project'));
    }
  };

  if (projectsQuery.isLoading) {
    return <LoadingSkeleton variant="cards" />;
  }

  if (projectsQuery.isError) {
    return <EmptyState title="Projects unavailable" description="We could not load projects right now. Please try again shortly." />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Portfolio"
        title="Projects"
        description="View active initiatives, completion health, and project-level task volume."
        action={canManageProjects ? (
          <Button onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            New project
          </Button>
        ) : undefined}
      />

      {projectsQuery.cards.length === 0 ? (
        <EmptyState title="No projects yet" description="Create a project from the backend or seed data to start organizing work." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projectsQuery.cards.map((project) => (
            <Card key={project.id} className="h-full transition-transform hover:-translate-y-0.5">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between gap-3">
                    <Link to={`/projects/${project.id}`} className="hover:text-primary">
                      {project.name}
                    </Link>
                    <Link to={`/projects/${project.id}`} aria-label={`Open ${project.name}`}>
                      <ArrowRight className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="line-clamp-3 text-sm text-muted-foreground">{project.description?.trim() || 'No project description available.'}</p>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-muted p-3">
                      <p className="text-muted-foreground">Tasks</p>
                      <p className="mt-1 text-2xl font-semibold">{project.taskCount}</p>
                    </div>
                    <div className="rounded-xl bg-muted p-3">
                      <p className="text-muted-foreground">Done</p>
                      <p className="mt-1 text-2xl font-semibold">{project.completionPercentage}%</p>
                    </div>
                  </div>
                  {canManageProjects ? (
                    <div className="flex gap-2 border-t pt-4">
                      <Button type="button" variant="outline" size="sm" onClick={() => openEdit(project)}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Edit
                      </Button>
                      <Button type="button" variant="destructive" size="sm" onClick={() => setDeleteTarget(project)}>
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
          ))}
        </div>
      )}

      <ProjectFormDialog
        open={projectFormOpen}
        mode={selectedProject ? 'edit' : 'create'}
        project={selectedProject}
        isPending={createProjectMutation.isPending || updateProjectMutation.isPending}
        onOpenChange={setProjectFormOpen}
        onSubmit={handleProjectSubmit}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete project"
        description={deleteTarget ? `Delete "${deleteTarget.name}"? Projects with tasks cannot be deleted.` : ''}
        isPending={deleteProjectMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(undefined);
        }}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
};
