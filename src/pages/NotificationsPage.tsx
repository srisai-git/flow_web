import { useEffect, useState } from 'react';
import { Bell, Save, Send } from 'lucide-react';
import {
  Button,
  Card,
  CardDescription,
  CardEyebrow,
  CardTitle,
  Input,
  Switch,
} from '@/components';
import { useAuth, useToast } from '@/hooks';
import { getErrorMessage, profileService } from '@/services';

export function NotificationsPage() {
  const { user, preferences, updateSessionPreferences } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id ?? 0;

  const [notificationsEnabled, setNotificationsEnabled] = useState(
    Boolean(preferences?.notifications_enabled ?? 1),
  );
  const [dailyReminder, setDailyReminder] = useState(
    Boolean(preferences?.daily_reminder_enabled ?? 1),
  );
  const [deadlineReminder, setDeadlineReminder] = useState(
    Boolean(preferences?.deadline_reminder_enabled ?? 1),
  );
  const [breakReminder, setBreakReminder] = useState(
    Boolean(preferences?.break_reminder_enabled ?? 1),
  );
  const [reminderTime, setReminderTime] = useState(preferences?.reminder_time || '09:00 AM');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    profileService
      .getPreferences(userId)
      .then((res) => {
        const p = res.preferences ?? res.data;
        if (!active || !p) return;
        setNotificationsEnabled(Boolean(p.notifications_enabled ?? 1));
        setDailyReminder(Boolean(p.daily_reminder_enabled ?? 1));
        setDeadlineReminder(Boolean(p.deadline_reminder_enabled ?? 1));
        setBreakReminder(Boolean(p.break_reminder_enabled ?? 1));
        if (p.reminder_time) setReminderTime(p.reminder_time);
      })
      .catch(() => {
        // Keep cached prefs
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const handleSave = async () => {
    if (!userId) return;
    setIsSaving(true);
    try {
      const res = await profileService.updatePreferences({
        user_id: userId,
        notifications_enabled: notificationsEnabled ? 1 : 0,
        daily_reminder_enabled: dailyReminder ? 1 : 0,
        deadline_reminder_enabled: deadlineReminder ? 1 : 0,
        break_reminder_enabled: breakReminder ? 1 : 0,
        reminder_time: reminderTime.trim() || '09:00 AM',
      });
      if (res.preferences) updateSessionPreferences(res.preferences);
      showToast({ variant: 'success', title: 'Notification settings saved' });
    } catch (err) {
      showToast({ variant: 'error', title: 'Save failed', description: getErrorMessage(err) });
    } finally {
      setIsSaving(false);
    }
  };

  const handleTestNotification = async () => {
    if (!('Notification' in window)) {
      showToast({
        variant: 'warning',
        title: 'Browser notifications unsupported',
        description: 'This browser does not support the Web Notification API.',
      });
      return;
    }

    let perm = Notification.permission;
    if (perm === 'default') {
      perm = await Notification.requestPermission();
    }
    if (perm === 'granted') {
      new Notification('FocusFlow Test Reminder', {
        body: 'Browser alerts are active for your focus sprints and deadlines.',
      });
      showToast({ variant: 'success', title: 'Test notification sent' });
    } else {
      showToast({
        variant: 'warning',
        title: 'Notification permission blocked',
        description: 'Allow notifications in your browser site settings to receive alerts.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card padding="lg" className="space-y-5">
        <div>
          <CardEyebrow>Alerts & Schedule</CardEyebrow>
          <CardTitle className="mt-1">Notifications & Reminders</CardTitle>
          <CardDescription>
            Configure reminder toggles stored in MySQL and test desktop browser notifications.
          </CardDescription>
        </div>

        <div className="space-y-3">
          {[
            {
              title: 'Master Notifications',
              desc: 'Enable all FocusFlow reminders and session completion alerts',
              value: notificationsEnabled,
              onChange: setNotificationsEnabled,
            },
            {
              title: 'Daily Focus Check-In',
              desc: 'Remind me daily at my preferred reminder time',
              value: dailyReminder,
              onChange: setDailyReminder,
            },
            {
              title: 'Task Deadline Alerts',
              desc: 'Highlight upcoming task deadlines',
              value: deadlineReminder,
              onChange: setDeadlineReminder,
            },
            {
              title: 'Break Reminders',
              desc: 'Notify when focus intervals transition into breaks',
              value: breakReminder,
              onChange: setBreakReminder,
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-center justify-between gap-4 rounded-xl border border-border bg-surface-variant/50 px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-text">{item.title}</p>
                <p className="text-xs text-muted">{item.desc}</p>
              </div>
              <Switch checked={item.value} onChange={item.onChange} />
            </div>
          ))}
        </div>

        <Input
          label="Daily Reminder Time"
          value={reminderTime}
          onChange={(e) => setReminderTime(e.target.value)}
          placeholder="09:00 AM"
          leftIcon={<Bell className="h-4 w-4" />}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Button
            variant="outline"
            leftIcon={<Send className="h-4 w-4" />}
            onClick={handleTestNotification}
          >
            Send Test Browser Alert
          </Button>
          <Button
            variant="primary"
            isLoading={isSaving}
            leftIcon={<Save className="h-4 w-4" />}
            onClick={handleSave}
          >
            Save Preferences
          </Button>
        </div>
      </Card>
    </div>
  );
}
