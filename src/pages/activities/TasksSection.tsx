import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Edit3,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  PriorityBadge,
  SegmentedControl,
  Select,
  TasksSkeleton,
  Textarea,
} from '@/components';
import { useAuth, useDebouncedValue, useToast } from '@/hooks';
import { getErrorMessage, taskService } from '@/services';
import type { TaskItem, TaskPriority } from '@/types';
import { cn } from '@/utils';

type TaskFilter = 'today' | 'upcoming' | 'completed' | 'all';

const FILTER_OPTIONS: Array<{ value: TaskFilter; label: string }> = [
  { value: 'today', label: 'Today' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
  { value: 'all', label: 'All' },
];

const CATEGORIES = ['Work', 'Study', 'Coding', 'Personal', 'Health', 'General'] as const;

interface TaskFormState {
  id?: number;
  title: string;
  description: string;
  category: string;
  priority: TaskPriority;
  due_date: string;
  scheduled_time: string;
}

function getTodayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function TasksSection() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id ?? 0;

  const [todayIso] = useState(() => getTodayIso());
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [filter, setFilter] = useState<TaskFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebouncedValue(searchQuery, 200);
  const [priorityFilter, setPriorityFilter] = useState<string>('all');

  // Create/Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<TaskFormState>({
    title: '',
    description: '',
    category: 'Work',
    priority: 'medium',
    due_date: todayIso,
    scheduled_time: '',
  });

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // AI Breakdown modal
  const [breakdownTask, setBreakdownTask] = useState<TaskItem | null>(null);
  const [breakdownLoading, setBreakdownLoading] = useState(false);
  const [subtasks, setSubtasks] = useState<string[]>([]);
  const [selectedSubtasks, setSelectedSubtasks] = useState<Record<number, boolean>>({});
  const [creatingSubtasks, setCreatingSubtasks] = useState(false);

  const loadTasks = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const list = await taskService.getTasks(userId);
      setTasks(list);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to load tasks.'));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    taskService
      .getTasks(userId)
      .then((list) => {
        if (!active) return;
        setTasks(list);
        setErrorMessage(null);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(getErrorMessage(err, 'Failed to load tasks.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const filteredTasks = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return tasks.filter((t) => {
      if (filter === 'today' && (t.is_completed || t.due_date > todayIso)) return false;
      if (filter === 'upcoming' && (t.is_completed || t.due_date <= todayIso)) return false;
      if (filter === 'completed' && !t.is_completed) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (q) {
        const hay = `${t.title} ${t.description} ${t.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [debouncedSearch, filter, priorityFilter, tasks, todayIso]);

  const openCreate = () => {
    setFormError(null);
    setForm({
      title: '',
      description: '',
      category: 'Work',
      priority: 'medium',
      due_date: todayIso,
      scheduled_time: '',
    });
    setFormOpen(true);
  };

  const openEdit = (task: TaskItem) => {
    setFormError(null);
    setForm({
      id: task.id,
      title: task.title,
      description: task.description || '',
      category: task.category || 'General',
      priority: task.priority || 'medium',
      due_date: task.due_date || todayIso,
      scheduled_time: task.scheduled_time || '',
    });
    setFormOpen(true);
  };

  const handleSaveTask = async () => {
    if (!userId) return;
    if (form.title.trim().length < 2) {
      setFormError('Task title must be at least 2 characters.');
      return;
    }

    setFormError(null);
    setIsSaving(true);
    try {
      if (form.id) {
        await taskService.updateTask({
          user_id: userId,
          task_id: form.id,
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category,
          priority: form.priority,
          due_date: form.due_date || todayIso,
          scheduled_time: form.scheduled_time.trim() || null,
        });
        showToast({ variant: 'success', title: 'Task updated' });
      } else {
        await taskService.createTask({
          user_id: userId,
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category,
          priority: form.priority,
          due_date: form.due_date || todayIso,
          scheduled_time: form.scheduled_time.trim() || null,
        });
        showToast({ variant: 'success', title: 'Task created' });
      }
      setFormOpen(false);
      window.dispatchEvent(new Event('ff:workspace-updated'));
      await loadTasks();
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not save task.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = async (task: TaskItem) => {
    if (!userId) return;
    const nextCompleted = !task.is_completed;
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, is_completed: nextCompleted } : t)),
    );
    try {
      await taskService.toggleTask({
        user_id: userId,
        task_id: task.id,
        is_completed: nextCompleted,
      });
      window.dispatchEvent(new Event('ff:workspace-updated'));
    } catch (err) {
      showToast({ variant: 'error', title: 'Update failed', description: getErrorMessage(err) });
      await loadTasks();
    }
  };

  const handleDelete = async () => {
    if (!userId || !deleteTarget) return;
    setIsDeleting(true);
    try {
      await taskService.deleteTask({ user_id: userId, task_id: deleteTarget.id });
      setTasks((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      window.dispatchEvent(new Event('ff:workspace-updated'));
      showToast({ variant: 'info', title: 'Task deleted', description: deleteTarget.title });
      setDeleteTarget(null);
    } catch (err) {
      showToast({ variant: 'error', title: 'Delete failed', description: getErrorMessage(err) });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleOpenBreakdown = async (task: TaskItem) => {
    setBreakdownTask(task);
    setSubtasks([]);
    setSelectedSubtasks({});
    setBreakdownLoading(true);
    try {
      const res = await taskService.breakdownTask({ task_title: task.title });
      setSubtasks(res.subtasks);
      const initialSel: Record<number, boolean> = {};
      res.subtasks.forEach((_, idx) => {
        initialSel[idx] = true;
      });
      setSelectedSubtasks(initialSel);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'AI breakdown failed',
        description: getErrorMessage(err),
      });
      setBreakdownTask(null);
    } finally {
      setBreakdownLoading(false);
    }
  };

  const handleCreateSelectedSubtasks = async () => {
    if (!userId || !breakdownTask) return;
    const chosen = subtasks.filter((_, idx) => selectedSubtasks[idx]);
    if (chosen.length === 0) return;

    setCreatingSubtasks(true);
    try {
      for (const title of chosen) {
        await taskService.createTask({
          user_id: userId,
          title,
          description: `Subtask of: ${breakdownTask.title}`,
          category: breakdownTask.category || 'General',
          priority: breakdownTask.priority || 'medium',
          due_date: breakdownTask.due_date || todayIso,
        });
      }
      window.dispatchEvent(new Event('ff:workspace-updated'));
      showToast({
        variant: 'success',
        title: 'Subtasks added',
        description: `Created ${chosen.length} actionable subtasks.`,
      });
      setBreakdownTask(null);
      await loadTasks();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Failed adding subtasks',
        description: getErrorMessage(err),
      });
    } finally {
      setCreatingSubtasks(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SegmentedControl value={filter} onChange={setFilter} options={FILTER_OPTIONS} />

          <Button variant="primary" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            New Task
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              placeholder="Search tasks by title, description, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <Select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            options={[
              { value: 'all', label: 'All Priorities' },
              { value: 'high', label: 'High Priority' },
              { value: 'medium', label: 'Medium Priority' },
              { value: 'low', label: 'Low Priority' },
            ]}
          />
        </div>
      </Card>

      {errorMessage && (
        <div className="flex items-center justify-between rounded-2xl border border-danger/35 bg-danger/10 px-4 py-3 text-xs text-danger">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4" />
            {errorMessage}
          </span>
          <Button size="sm" variant="outline" onClick={loadTasks}>
            Retry
          </Button>
        </div>
      )}

      {isLoading ? (
        <TasksSkeleton />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 className="h-5 w-5" />}
          title="No matching tasks"
          description={
            tasks.length === 0
              ? 'Create your first task to organize today’s deep work priorities.'
              : 'Try adjusting your search query, tab filter, or priority filter.'
          }
          actionLabel="Create Task"
          onAction={openCreate}
        />
      ) : (
        <div className="space-y-2.5">
          {filteredTasks.map((task) => (
            <Card
              key={task.id}
              padding="sm"
              className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <button
                  type="button"
                  onClick={() => handleToggle(task)}
                  aria-label={`Toggle "${task.title}"`}
                  className={cn(
                    'mt-0.5 flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-colors',
                    task.is_completed
                      ? 'border-primary bg-primary text-white'
                      : 'border-border-strong hover:border-primary',
                  )}
                >
                  {task.is_completed && <Check className="h-3 w-3" />}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p
                      className={cn(
                        'text-sm font-semibold text-text',
                        task.is_completed && 'text-muted line-through',
                      )}
                    >
                      {task.title}
                    </p>
                    <PriorityBadge priority={task.priority} />
                    <Badge variant="default">{task.category || 'General'}</Badge>
                  </div>
                  {task.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted">{task.description}</p>
                  )}
                  <p className="mt-1 text-[11px] text-muted">
                    Due {task.due_date}
                    {task.scheduled_time ? ` • ${task.scheduled_time}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleOpenBreakdown(task)}
                  leftIcon={<Sparkles className="h-3.5 w-3.5 text-primary-light" />}
                  title="Break down task with AI"
                >
                  AI Split
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => openEdit(task)}
                  aria-label="Edit task"
                  title="Edit task"
                >
                  <Edit3 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setDeleteTarget(task)}
                  aria-label="Delete task"
                  title="Delete task"
                  className="text-muted hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        eyebrow={form.id ? 'Edit Task' : 'New Task'}
        title={form.id ? 'Update Task Details' : 'Create Focus Task'}
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setFormOpen(false)} disabled={isSaving}>
              Cancel
            </Button>
            <Button variant="primary" isLoading={isSaving} onClick={handleSaveTask}>
              {form.id ? 'Save Changes' : 'Create Task'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError && (
            <p className="rounded-xl border border-danger/35 bg-danger/10 px-3 py-2 text-xs text-danger">
              {formError}
            </p>
          )}
          <Input
            label="Task Title"
            placeholder="e.g. Ship FocusFlow Timer Analytics"
            value={form.title}
            onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
          />
          <Textarea
            label="Description (Optional)"
            placeholder="Key acceptance criteria or notes..."
            rows={3}
            value={form.description}
            onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <Select
              label="Category"
              value={form.category}
              onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
              options={CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, priority: e.target.value as TaskPriority }))
              }
              options={[
                { value: 'high', label: 'High' },
                { value: 'medium', label: 'Medium' },
                { value: 'low', label: 'Low' },
              ]}
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Due Date"
              type="date"
              value={form.due_date}
              onChange={(e) => setForm((prev) => ({ ...prev, due_date: e.target.value }))}
            />
            <Input
              label="Scheduled Time (Optional)"
              type="time"
              value={form.scheduled_time}
              onChange={(e) => setForm((prev) => ({ ...prev, scheduled_time: e.target.value }))}
            />
          </div>
        </div>
      </Modal>

      {/* AI Breakdown Modal */}
      <Modal
        open={Boolean(breakdownTask)}
        onClose={() => setBreakdownTask(null)}
        eyebrow="AI Task Breakdown"
        title={breakdownTask?.title || 'Subtasks'}
        description="Generated actionable steps via tasks/breakdown.php. Select any steps to add as tasks."
        size="md"
        footer={
          <>
            <Button variant="ghost" onClick={() => setBreakdownTask(null)}>
              Close
            </Button>
            <Button
              variant="primary"
              isLoading={creatingSubtasks}
              disabled={breakdownLoading || subtasks.length === 0}
              onClick={handleCreateSelectedSubtasks}
            >
              Add Selected Subtasks
            </Button>
          </>
        }
      >
        {breakdownLoading ? (
          <div className="space-y-2.5 py-4 text-center text-sm text-muted">
            Generating subtasks...
          </div>
        ) : subtasks.length === 0 ? (
          <p className="py-4 text-sm text-muted">No subtasks generated for this task.</p>
        ) : (
          <div className="space-y-2">
            {subtasks.map((st, idx) => (
              <label
                key={idx}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-surface-variant/50 px-3.5 py-2.5 text-sm text-text"
              >
                <input
                  type="checkbox"
                  checked={Boolean(selectedSubtasks[idx])}
                  onChange={(e) =>
                    setSelectedSubtasks((prev) => ({ ...prev, [idx]: e.target.checked }))
                  }
                  className="h-4 w-4 accent-primary"
                />
                <span>{st}</span>
              </label>
            ))}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isLoading={isDeleting}
        title="Delete task?"
        description={`Remove "${deleteTarget?.title}" permanently from your task list?`}
        confirmLabel="Delete Task"
      />
    </div>
  );
}
