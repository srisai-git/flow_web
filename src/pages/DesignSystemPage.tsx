import { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Lock,
  Mail,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardEyebrow,
  CardHeader,
  CardTitle,
  Checkbox,
  ConfirmDialog,
  DashboardSkeleton,
  DataTable,
  EmptyState,
  FlowSpinner,
  FocusFlowLogo,
  FocusShieldBadge,
  GrootAvatar,
  Input,
  Modal,
  PriorityBadge,
  SegmentedControl,
  Select,
  StatCard,
  Switch,
  TasksSkeleton,
  Textarea,
  type TableColumn,
} from '@/components';
import { useAppStore, useToast } from '@/hooks';
import type { TaskItem } from '@/types';

const sampleTasks: TaskItem[] = [
  {
    id: 1,
    user_id: 1,
    title: 'Finalize API contract mapping for FocusFlow Web',
    description: 'Verify endpoint signatures against flow_backend PHP controllers.',
    category: 'Coding',
    priority: 'high',
    due_date: 'Today',
    scheduled_time: '04:00 PM',
    is_completed: false,
  },
  {
    id: 2,
    user_id: 1,
    title: 'Design responsive desktop sidebar and mobile dock',
    description: 'Ensure breakpoints adapt cleanly across mobile, tablet, and desktop.',
    category: 'Deep Work',
    priority: 'medium',
    due_date: 'Today',
    scheduled_time: '06:30 PM',
    is_completed: true,
  },
  {
    id: 3,
    user_id: 1,
    title: 'Review Pomodoro break cadence defaults',
    description: 'Confirm 25m focus / 5m short break / 15m long break.',
    category: 'Study',
    priority: 'low',
    due_date: 'Tomorrow',
    scheduled_time: '09:00 AM',
    is_completed: false,
  },
];

export function DesignSystemPage() {
  const { themeMode, setThemeMode } = useAppStore();
  const { showToast } = useToast();

  const [emailInput, setEmailInput] = useState('alex@focusflow.app');
  const [searchInput, setSearchInput] = useState('');
  const [category, setCategory] = useState('Deep Work');
  const [segment, setSegment] = useState<'today' | 'upcoming' | 'completed'>('today');
  const [strictFocus, setStrictFocus] = useState(true);
  const [agreed, setAgreed] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [showSkeletons, setShowSkeletons] = useState(false);

  const columns: Array<TableColumn<TaskItem>> = [
    {
      key: 'title',
      header: 'Task',
      render: (row) => (
        <div>
          <p className="font-semibold text-text">{row.title}</p>
          <p className="text-xs text-muted">{row.description}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Category',
      render: (row) => <Badge variant="primary">{row.category}</Badge>,
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (row) => <PriorityBadge priority={row.priority} />,
    },
    {
      key: 'due',
      header: 'Schedule',
      render: (row) => (
        <span className="ff-tabular text-xs text-muted">
          {row.due_date} {row.scheduled_time ? `• ${row.scheduled_time}` : ''}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      align: 'right',
      render: (row) => (
        <Badge variant={row.is_completed ? 'success' : 'info'}>
          {row.is_completed ? 'Completed' : 'Pending'}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <Card padding="lg" className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <CardEyebrow>Design System & Component Foundation</CardEyebrow>
          <h2 className="text-2xl font-extrabold tracking-tight text-text">
            FocusFlow Web UI Kit
          </h2>
          <p className="max-w-2xl text-sm text-muted">
            Obsidian Dark & Clean Light design tokens adapted from the Android app for responsive
            desktop, tablet, and mobile browsers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            leftIcon={themeMode === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            onClick={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
          >
            {themeMode === 'dark' ? 'Clean Light' : 'Obsidian Dark'}
          </Button>
          <Button
            variant="primary"
            leftIcon={<Bell className="h-4 w-4" />}
            onClick={() =>
              showToast({
                variant: 'success',
                title: 'Design System Ready',
                description: 'Theme tokens, typography, and components are active.',
              })
            }
          >
            Trigger Toast
          </Button>
        </div>
      </Card>

      {/* Brand & KPI Stat Cards */}
      <section className="space-y-4">
        <CardEyebrow>Brand Identity & Metric Cards</CardEyebrow>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Focus Time Today"
            value="2.5h"
            subtext="150m logged of 4h target"
            accent="cyan"
            icon={<Clock className="h-4 w-4" />}
          />
          <StatCard
            label="Active Streak"
            value="12d"
            subtext="Longest streak: 18 days"
            accent="warning"
            icon={<Flame className="h-4 w-4" />}
          />
          <StatCard
            label="Tasks Completed"
            value="9"
            subtext="3 pending for today"
            accent="success"
            icon={<CheckCircle2 className="h-4 w-4" />}
          />
          <StatCard
            label="Groot AI Assistant"
            value="Active"
            subtext="Context-grounded actions"
            accent="primary"
            icon={<Sparkles className="h-4 w-4" />}
          />
        </div>

        <Card className="flex flex-wrap items-center justify-between gap-6">
          <FocusFlowLogo size={42} showWordmark subtitle="Flow-Clock Emblem" />
          <div className="flex items-center gap-3">
            <GrootAvatar size={42} />
            <div>
              <p className="text-sm font-bold text-text">Groot AI Companion</p>
              <p className="text-xs text-muted">Custom vector avatar adapted from Android</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <FocusShieldBadge active={strictFocus} />
            <div>
              <p className="text-sm font-bold text-text">Strict Focus Shield</p>
              <p className="text-xs text-muted">Distraction accountability badge</p>
            </div>
          </div>
        </Card>
      </section>

      {/* Buttons, Badges & Controls */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardEyebrow>Actions</CardEyebrow>
              <CardTitle>Buttons & Semantic Badges</CardTitle>
              <CardDescription>Consistent press feedback, loading states, and priority pills.</CardDescription>
            </div>
          </CardHeader>

          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="primary" leftIcon={<Plus className="h-4 w-4" />}>
                Primary
              </Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger" leftIcon={<Trash2 className="h-4 w-4" />}>
                Danger
              </Button>
              <Button variant="primary" isLoading>
                Saving
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge>Default</Badge>
              <Badge variant="primary">Deep Work</Badge>
              <Badge variant="info">Scheduled</Badge>
              <Badge variant="success">Completed</Badge>
              <Badge variant="warning">Sync Pending</Badge>
              <Badge variant="danger">Overdue</Badge>
              <PriorityBadge priority="high" />
              <PriorityBadge priority="medium" />
              <PriorityBadge priority="low" />
            </div>

            <SegmentedControl
              value={segment}
              onChange={setSegment}
              options={[
                { value: 'today', label: 'Today', count: 3 },
                { value: 'upcoming', label: 'Upcoming', count: 5 },
                { value: 'completed', label: 'Completed', count: 9 },
              ]}
            />
          </div>
        </Card>

        {/* Form Controls */}
        <Card>
          <CardHeader>
            <div>
              <CardEyebrow>Form Primitives</CardEyebrow>
              <CardTitle>Inputs, Selectors & Toggles</CardTitle>
              <CardDescription>Accessible labels, validation indicators, and clean borders.</CardDescription>
            </div>
          </CardHeader>

          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Email Address"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                leftIcon={<Mail className="h-4 w-4" />}
                isValid={emailInput.includes('@')}
              />
              <Input
                label="Search Tasks"
                placeholder="Search title or category..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Task Category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                options={[
                  { label: 'Deep Work', value: 'Deep Work' },
                  { label: 'Coding', value: 'Coding' },
                  { label: 'Study', value: 'Study' },
                  { label: 'Creative', value: 'Creative' },
                ]}
              />
              <Input
                label="Password Example"
                type="password"
                defaultValue="1234"
                leftIcon={<Lock className="h-4 w-4" />}
                error="Password must be at least 6 characters."
              />
            </div>

            <Textarea
              label="Session Intention Notes"
              placeholder="Write your primary goal for this focus sprint..."
              rows={2}
            />

            <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-variant p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <Switch
                checked={strictFocus}
                onChange={setStrictFocus}
                label="Strict Focus Mode"
                description="Log tab switches during active sprints"
              />
              <Checkbox
                checked={agreed}
                onChange={setAgreed}
                label="Enable daily summary"
              />
            </div>
          </div>
        </Card>
      </div>

      {/* Data Table */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardEyebrow>Desktop & Tablet Data View</CardEyebrow>
            <h3 className="text-lg font-bold text-text">Responsive DataTable</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setModalOpen(true)}>
              Open Modal
            </Button>
            <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
              Confirm Dialog
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                showToast({
                  variant: 'warning',
                  title: 'Toast Preview',
                  description: 'Supports success, error, warning, and info states.',
                })
              }
            >
              Warning Toast
            </Button>
          </div>
        </div>

        <DataTable
          columns={columns}
          data={sampleTasks}
          rowKey={(row) => row.id}
          isLoading={showSkeletons}
        />
      </section>

      {/* Loading Skeletons & Empty State */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <CardEyebrow>Async & Empty States</CardEyebrow>
            <h3 className="text-lg font-bold text-text">Skeletons, Spinners & Empty Cards</h3>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowSkeletons((prev) => !prev)}
          >
            {showSkeletons ? 'Hide Full Skeletons' : 'Preview Skeletons'}
          </Button>
        </div>

        {showSkeletons ? (
          <div className="space-y-6">
            <DashboardSkeleton />
            <TasksSkeleton />
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="flex items-center justify-between gap-4">
              <div className="space-y-1">
                <CardTitle>FocusFlow Loading Indicator</CardTitle>
                <CardDescription>Smooth rotating arc spinner + shimmer skeletons.</CardDescription>
              </div>
              <div className="flex items-center gap-4">
                <FlowSpinner size={34} />
                <FlowSpinner size={24} />
              </div>
            </Card>

            <EmptyState
              icon={<Layers className="h-6 w-6" />}
              title="No sessions logged today"
              description="Start a 25-minute Pomodoro sprint to ignite your daily focus streak."
              actionLabel="Start Focus Sprint"
              onAction={() =>
                showToast({
                  variant: 'info',
                  title: 'Action Triggered',
                  description: 'Ready to wire to Timer module in feature phase.',
                })
              }
            />
          </div>
        )}
      </section>

      {/* Modal & ConfirmDialog Examples */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        eyebrow="Task Composer"
        title="New Focus Task"
        description="Modal dialog with Escape support, backdrop dismiss, and sticky actions."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setModalOpen(false);
                showToast({
                  variant: 'success',
                  title: 'Modal Action Confirmed',
                  description: 'Dialog interaction verified.',
                });
              }}
            >
              Save Task
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input label="Task Title" placeholder="e.g. Complete FocusFlow Web Dashboard" />
          <Textarea label="Description" placeholder="Optional implementation notes..." />
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          showToast({
            variant: 'error',
            title: 'Destructive Action Confirmed',
            description: 'ConfirmDialog verified cleanly.',
          });
        }}
        title="Reset Productivity Stats?"
        description="Your account remains active, while focus sessions, task completions, and habit streaks will reset."
        confirmLabel="Yes, Reset All"
      />
    </div>
  );
}
