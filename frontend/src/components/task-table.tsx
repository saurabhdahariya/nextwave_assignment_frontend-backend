import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { formatDate, formatRelativeDueDate, isTaskOverdue } from '@/common/formatters';
import { EmptyState } from '@/components/empty-state';
import { TaskPriorityBadge } from '@/components/task-priority-badge';
import { TaskStatusBadge } from '@/components/task-status-badge';
import { Card, CardContent } from '@/components/ui/card';
import type { Task } from '@/types/api';

type TaskTableProps = {
  tasks: Task[];
  emptyTitle?: string;
  emptyDescription?: string;
  actions?: (task: Task) => ReactNode;
};

export const TaskTable = ({
  tasks,
  emptyTitle = 'No tasks found',
  emptyDescription = 'Adjust your filters or create new work to populate this view.',
  actions,
}: TaskTableProps) => {
  if (tasks.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border bg-card shadow-soft lg:block">
        <table className="min-w-full divide-y divide-border text-sm">
          <thead className="bg-muted/60 text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Task</th>
              <th className="px-4 py-3 font-medium">Project</th>
              <th className="px-4 py-3 font-medium">Assignee</th>
              <th className="px-4 py-3 font-medium">Priority</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Due</th>
              {actions ? <th className="px-4 py-3 text-right font-medium">Actions</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tasks.map((task) => {
              const overdue = isTaskOverdue(task.dueDate, task.status);

              return (
                <tr key={task.id} className="hover:bg-muted/40">
                  <td className="px-4 py-4">
                    <Link to={`/tasks/${task.id}`} className="font-medium hover:text-primary">
                      {task.title}
                    </Link>
                    {task.description ? <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{task.description}</p> : null}
                  </td>
                  <td className="px-4 py-4 text-muted-foreground">{task.project?.name ?? '—'}</td>
                  <td className="px-4 py-4 text-muted-foreground">{task.assignee?.name ?? 'Unassigned'}</td>
                  <td className="px-4 py-4"><TaskPriorityBadge priority={task.priority} /></td>
                  <td className="px-4 py-4"><TaskStatusBadge status={task.status} /></td>
                  <td className={`px-4 py-4 ${overdue ? 'font-medium text-destructive' : 'text-muted-foreground'}`}>
                    {formatDate(task.dueDate)}
                  </td>
                  {actions ? <td className="px-4 py-4"><div className="flex justify-end gap-2">{actions(task)}</div></td> : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 lg:hidden">
        {tasks.map((task) => {
          const overdue = isTaskOverdue(task.dueDate, task.status);

          return (
            <Card key={task.id}>
              <CardContent className="space-y-4 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <Link to={`/tasks/${task.id}`} className="font-semibold hover:text-primary">
                      {task.title}
                    </Link>
                    <p className="mt-1 text-sm text-muted-foreground">{task.project?.name ?? 'No project assigned'}</p>
                  </div>
                  <TaskStatusBadge status={task.status} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <TaskPriorityBadge priority={task.priority} />
                  {task.assignee?.name ? <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">{task.assignee.name}</span> : null}
                </div>
                <div className={`text-sm ${overdue ? 'font-medium text-destructive' : 'text-muted-foreground'}`}>
                  {formatRelativeDueDate(task.dueDate)}
                </div>
                {actions ? <div className="flex gap-2 border-t pt-4">{actions(task)}</div> : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
};
