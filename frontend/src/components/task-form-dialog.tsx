import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { taskPriorities } from '@/common/constants';
import { formatPriority } from '@/common/formatters';
import type { CreateTaskPayload, Priority, Project, Task, UpdateTaskPayload, User } from '@/types/api';

type TaskFormDialogProps = {
  open: boolean;
  mode: 'create' | 'edit';
  task?: Task;
  defaultProjectId?: string;
  projects: Project[];
  users: User[];
  isPending?: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: CreateTaskPayload | UpdateTaskPayload) => Promise<void>;
};

const toDatetimeLocalValue = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
};

export const TaskFormDialog = ({
  open,
  mode,
  task,
  defaultProjectId,
  projects,
  users,
  isPending = false,
  onOpenChange,
  onSubmit,
}: TaskFormDialogProps) => {
  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');

  useEffect(() => {
    if (!open) return;
    setProjectId(task?.projectId ?? defaultProjectId ?? projects[0]?.id ?? '');
    setTitle(task?.title ?? '');
    setDescription(task?.description ?? '');
    setPriority(task?.priority ?? 'MEDIUM');
    setAssigneeId(task?.assigneeId ?? '');
    setDueDate(toDatetimeLocalValue(task?.dueDate));
  }, [defaultProjectId, open, projects, task]);

  const projectOptions = useMemo(() => projects.map((project) => ({ label: project.name, value: project.id })), [projects]);
  const assigneeOptions = useMemo(() => users.map((user) => ({ label: `${user.name} (${user.role})`, value: user.id })), [users]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedDescription = description.trim();
    const normalizedDueDate = dueDate ? new Date(dueDate).toISOString() : null;

    await onSubmit(mode === 'create'
      ? {
        projectId,
        title: title.trim(),
        priority,
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
        ...(assigneeId ? { assigneeId } : {}),
        ...(normalizedDueDate ? { dueDate: normalizedDueDate } : {}),
      }
      : {
        projectId,
        title: title.trim(),
        description: trimmedDescription || null,
        priority,
        assigneeId: assigneeId || null,
        dueDate: normalizedDueDate,
      });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{mode === 'create' ? 'Create task' : 'Edit task'}</DialogTitle>
          <DialogDescription>{mode === 'create' ? 'Add a task to a project and optionally assign it.' : 'Update task ownership, priority, and due date.'}</DialogDescription>
        </DialogHeader>

        <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={(event) => void handleSubmit(event)}>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="task-title">Title</Label>
            <Input id="task-title" value={title} onChange={(event) => setTitle(event.target.value)} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-project">Project</Label>
            <Select id="task-project" value={projectId} onChange={(event) => setProjectId(event.target.value)} options={projectOptions} required />
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-priority">Priority</Label>
            <Select
              id="task-priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value as Priority)}
              options={taskPriorities.map((item) => ({ label: formatPriority(item), value: item }))}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-assignee">Assignee</Label>
            <Select
              id="task-assignee"
              value={assigneeId}
              onChange={(event) => setAssigneeId(event.target.value)}
              options={[{ label: 'Unassigned', value: '' }, ...assigneeOptions]}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="task-due-date">Due date</Label>
            <Input id="task-due-date" type="datetime-local" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="task-description">Description</Label>
            <Textarea id="task-description" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={2000} />
          </div>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:col-span-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" disabled={isPending || projects.length === 0}>
              {isPending ? 'Saving...' : mode === 'create' ? 'Create task' : 'Save changes'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
