import { AlertTriangle, CheckCircle2, Clock3, KanbanSquare, ListChecks, TimerReset } from 'lucide-react';
import { formatDate, formatRelativeDueDate } from '@/common/formatters';
import { EmptyState } from '@/components/empty-state';
import { LoadingSkeleton } from '@/components/loading-skeleton';
import { PageHeader } from '@/components/page-header';
import { StatCard } from '@/components/stat-card';
import { TaskStatusBadge } from '@/components/task-status-badge';
import { TaskTable } from '@/components/task-table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuthUser } from '@/hooks/use-auth';
import { useDashboardData } from '@/hooks/use-dashboard';

export const DashboardPage = () => {
  const userQuery = useAuthUser();
  const dashboardQuery = useDashboardData();

  if (dashboardQuery.isLoading || userQuery.isLoading) {
    return <LoadingSkeleton variant="page" />;
  }

  if (dashboardQuery.isError || !dashboardQuery.data || !userQuery.data) {
    return <EmptyState title="Dashboard unavailable" description="We could not load the latest workspace insights." />;
  }

  const { stats, prioritySummary, assignedTasks, upcomingDeadlines, recentTasks } = dashboardQuery.data;
  const canViewAnalytics = userQuery.data.role !== 'MEMBER';

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Overview"
        title={`Welcome back, ${userQuery.data.name.split(' ')[0]}`}
        description="Track delivery health, personal workload, and organization-wide task movement from one place."
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <StatCard title="Total tasks" value={stats.total} subtitle="Across all visible projects" icon={ListChecks} />
        <StatCard title="Completed" value={stats.done} subtitle="Closed work items" icon={CheckCircle2} />
        <StatCard title="In progress" value={stats.inProgress} subtitle="Active execution" icon={KanbanSquare} />
        <StatCard title="In review" value={stats.inReview} subtitle="Awaiting review or approval" icon={Clock3} />
        <StatCard title="Blocked" value={stats.blocked} subtitle="Needs attention" icon={AlertTriangle} />
        <StatCard title="Overdue" value={stats.overdue} subtitle="Past due date and not done" icon={TimerReset} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
        <div className="space-y-6">
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Assigned to you</h2>
            <TaskTable
              tasks={assignedTasks}
              emptyTitle="Nothing assigned yet"
              emptyDescription="Once tasks are assigned to you, they will show up here for quick access."
            />
          </section>

          <section className="space-y-4">
            <h2 className="text-lg font-semibold">Recently updated</h2>
            <TaskTable
              tasks={recentTasks}
              emptyTitle="No recent updates"
              emptyDescription="Recent task activity will appear here once the team starts moving work."
            />
          </section>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Priority summary</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              {[
                { label: 'High', value: prioritySummary.high, className: 'text-destructive' },
                { label: 'Medium', value: prioritySummary.medium, className: 'text-amber-600' },
                { label: 'Low', value: prioritySummary.low, className: 'text-emerald-600' },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-md border p-3">
                  <span className="text-sm text-muted-foreground">{item.label}</span>
                  <span className={`text-lg font-semibold ${item.className}`}>{item.value}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Upcoming deadlines</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {upcomingDeadlines.length === 0 ? (
                <p className="text-sm text-muted-foreground">No upcoming due dates yet.</p>
              ) : (
                upcomingDeadlines.map((task) => (
                  <div key={task.id} className="rounded-xl border p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{task.title}</p>
                        <p className="mt-1 text-sm text-muted-foreground">{task.project?.name ?? 'No project assigned'}</p>
                      </div>
                      <TaskStatusBadge status={task.status} />
                    </div>
                    <div className="mt-4 flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{formatDate(task.dueDate)}</span>
                      <span className="font-medium text-primary">{formatRelativeDueDate(task.dueDate)}</span>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {canViewAnalytics ? (
            <Card>
              <CardHeader>
                <CardTitle>Team analytics</CardTitle>
              </CardHeader>
              <CardContent>
                {dashboardQuery.analytics.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Analytics will appear after tasks start moving through completion.</p>
                ) : (
                  <div className="space-y-4">
                    {dashboardQuery.analytics.map((row) => (
                      <div key={row.userId} className="flex items-center justify-between rounded-xl border p-4">
                        <div>
                          <p className="font-medium">{row.userName}</p>
                          <p className="text-sm text-muted-foreground">Avg completion: {row.averageCompletionHours}h</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs uppercase tracking-wide text-muted-foreground">Overdue</p>
                          <p className="text-2xl font-semibold text-destructive">{row.overdueTaskCount}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
};
