import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, RefreshCw } from 'lucide-react';
import {
  Button,
  Card,
  CardDescription,
  CardEyebrow,
  CardTitle,
  Skeleton,
  StatCard,
} from '@/components';
import { useAuth, useToast } from '@/hooks';
import {
  focusService,
  getErrorMessage,
  habitService,
  profileService,
  taskService,
} from '@/services';
import type { DistractionLogItem, FocusSessionRecord, HabitItem, TaskItem } from '@/types';

function escapeCsv(val: unknown): string {
  const s = String(val ?? '');
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function downloadBlob(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function ExportPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id ?? 0;

  const [isLoading, setIsLoading] = useState(true);
  const [sessions, setSessions] = useState<FocusSessionRecord[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [distractions, setDistractions] = useState<DistractionLogItem[]>([]);
  const [profileName, setProfileName] = useState(user?.name || 'FocusFlow User');

  const fetchAll = async () => {
    if (!userId) return;
    setIsLoading(true);
    try {
      const [prof, sess, tsk, hab, dist] = await Promise.all([
        profileService.getProfile(userId),
        focusService.getSessions(userId, 100),
        taskService.getTasks(userId),
        habitService.getHabits(userId),
        focusService.getDistractions(userId, 100),
      ]);
      if (prof.user?.name) setProfileName(prof.user.name);
      setSessions(sess);
      setTasks(tsk);
      setHabits(hab.habits);
      setDistractions(dist);
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Failed loading export data',
        description: getErrorMessage(err),
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!userId) return;
    let active = true;
    Promise.all([
      profileService.getProfile(userId),
      focusService.getSessions(userId, 100),
      taskService.getTasks(userId),
      habitService.getHabits(userId),
      focusService.getDistractions(userId, 100),
    ])
      .then(([prof, sess, tsk, hab, dist]) => {
        if (!active) return;
        if (prof.user?.name) setProfileName(prof.user.name);
        setSessions(sess);
        setTasks(tsk);
        setHabits(hab.habits);
        setDistractions(dist);
      })
      .catch((err) => {
        if (active) {
          showToast({
            variant: 'error',
            title: 'Failed loading export data',
            description: getErrorMessage(err),
          });
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [showToast, userId]);

  const exportCsv = () => {
    const lines: string[] = [
      'Section,ID,Title/Type,Category/Frequency,Status/Completed,Duration/Streak,Date',
    ];
    for (const s of sessions) {
      lines.push(
        [
          'Focus Session',
          s.id,
          s.task_title || s.tag || s.session_type,
          s.session_type,
          s.status,
          `${s.duration_minutes}m`,
          s.completed_at || s.started_at,
        ]
          .map(escapeCsv)
          .join(','),
      );
    }
    for (const t of tasks) {
      lines.push(
        [
          'Task',
          t.id,
          t.title,
          t.category,
          t.is_completed ? 'Completed' : 'Pending',
          t.priority,
          t.due_date,
        ]
          .map(escapeCsv)
          .join(','),
      );
    }
    for (const h of habits) {
      lines.push(
        [
          'Habit',
          h.id,
          h.title,
          h.frequency,
          h.is_completed_today ? 'Done Today' : 'Pending Today',
          `${h.streak_count}d streak`,
          '',
        ]
          .map(escapeCsv)
          .join(','),
      );
    }
    for (const d of distractions) {
      lines.push(
        [
          'Distraction',
          d.id,
          d.reason,
          d.category,
          'Logged',
          `${d.duration_seconds}s`,
          d.created_at,
        ]
          .map(escapeCsv)
          .join(','),
      );
    }
    downloadBlob(`focusflow_export_${new Date().toISOString().slice(0, 10)}.csv`, lines.join('\n'), 'text/csv;charset=utf-8;');
    showToast({ variant: 'success', title: 'CSV exported' });
  };

  const exportTxt = () => {
    const totalFocusMins = sessions
      .filter((s) => s.status === 'completed')
      .reduce((acc, s) => acc + s.duration_minutes, 0);
    const completedTasks = tasks.filter((t) => t.is_completed).length;
    const report = [
      `FOCUSFLOW PRODUCTIVITY REPORT`,
      `User: ${profileName}`,
      `Generated: ${new Date().toLocaleString()}`,
      `----------------------------------------`,
      `Focus Sessions: ${sessions.length} (${totalFocusMins} completed minutes)`,
      `Tasks: ${completedTasks}/${tasks.length} completed`,
      `Habits Tracked: ${habits.length}`,
      `Distractions Logged: ${distractions.length}`,
      ``,
      `RECENT TASKS:`,
      ...tasks.slice(0, 20).map((t) => `- [${t.is_completed ? 'x' : ' '}] ${t.title} (${t.priority})`),
      ``,
      `HABITS:`,
      ...habits.map((h) => `- ${h.title}: ${h.streak_count}d streak (${h.frequency})`),
    ].join('\n');

    downloadBlob(`focusflow_summary_${new Date().toISOString().slice(0, 10)}.txt`, report, 'text/plain;charset=utf-8;');
    showToast({ variant: 'success', title: 'Summary TXT exported' });
  };

  if (isLoading) {
    return <Skeleton className="h-64 w-full rounded-2xl" />;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Focus Sessions" value={sessions.length} icon={<Download className="h-4 w-4" />} accent="cyan" />
        <StatCard label="Tasks" value={tasks.length} icon={<FileSpreadsheet className="h-4 w-4" />} accent="success" />
        <StatCard label="Habits" value={habits.length} icon={<FileText className="h-4 w-4" />} accent="primary" />
        <StatCard label="Distractions" value={distractions.length} icon={<FileText className="h-4 w-4" />} accent="coral" />
      </div>

      <Card padding="lg" className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <CardEyebrow>Data Portability</CardEyebrow>
            <CardTitle className="mt-1">Export Productivity Reports</CardTitle>
            <CardDescription>
              Download your full FocusFlow records from MySQL as structured CSV or readable TXT.
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" leftIcon={<RefreshCw className="h-3.5 w-3.5" />} onClick={fetchAll}>
            Refresh Counts
          </Button>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="primary" size="lg" leftIcon={<FileSpreadsheet className="h-4 w-4" />} onClick={exportCsv}>
            Download Full CSV
          </Button>
          <Button variant="secondary" size="lg" leftIcon={<FileText className="h-4 w-4" />} onClick={exportTxt}>
            Download Summary TXT
          </Button>
        </div>
      </Card>
    </div>
  );
}
