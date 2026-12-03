import { useEffect, useState } from 'react';
import { Save, Sparkles } from 'lucide-react';
import {
  Button,
  Card,
  CardDescription,
  CardEyebrow,
  CardTitle,
  Input,
  Skeleton,
  Switch,
} from '@/components';
import { useAppStore, useAuth, useToast } from '@/hooks';
import { getErrorMessage, profileService } from '@/services';

export function DataAiPage() {
  const { user } = useAuth();
  const { themeMode, setThemeMode } = useAppStore();
  const { showToast } = useToast();
  const userId = user?.id ?? 0;

  const [isLoading, setIsLoading] = useState(true);
  const [strictMode, setStrictMode] = useState(false);
  const [soundEffects, setSoundEffects] = useState(true);
  const [dailyGoal, setDailyGoal] = useState('240');
  const [focusDuration, setFocusDuration] = useState('25');
  const [breakDuration, setBreakDuration] = useState('5');
  const [longBreakDuration, setLongBreakDuration] = useState('15');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    profileService
      .getWorkspace(userId)
      .then((res) => {
        if (!active) return;
        const settings = res.settings ?? res.data?.settings ?? res.workspace?.settings;
        if (settings) {
          setStrictMode(Boolean(settings.strict_mode_enabled));
          setSoundEffects(Boolean(settings.sound_effects_enabled ?? true));
          if (settings.daily_goal_minutes) setDailyGoal(String(settings.daily_goal_minutes));
          if (settings.focus_duration_minutes) {
            setFocusDuration(String(settings.focus_duration_minutes));
          }
          if (settings.break_duration_minutes) {
            setBreakDuration(String(settings.break_duration_minutes));
          }
          if (settings.long_break_duration_minutes) {
            setLongBreakDuration(String(settings.long_break_duration_minutes));
          }
        }
      })
      .catch(() => {
        // Fallback to local defaults
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const handleSave = async () => {
    if (!userId) return;
    setIsSaving(true);
    try {
      await profileService.updateWorkspaceSettings({
        user_id: userId,
        theme_mode: themeMode,
        strict_mode_enabled: strictMode ? 1 : 0,
        sound_effects_enabled: soundEffects ? 1 : 0,
        daily_goal_minutes: Math.max(15, Number(dailyGoal) || 240),
        focus_duration_minutes: Math.max(1, Number(focusDuration) || 25),
        break_duration_minutes: Math.max(1, Number(breakDuration) || 5),
        long_break_duration_minutes: Math.max(1, Number(longBreakDuration) || 15),
      });
      showToast({ variant: 'success', title: 'Workspace & AI settings updated' });
    } catch (err) {
      showToast({ variant: 'error', title: 'Save failed', description: getErrorMessage(err) });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <Skeleton className="h-72 w-full rounded-2xl" />;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card padding="lg" className="space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <CardEyebrow>Privacy & Workspace</CardEyebrow>
            <CardTitle className="mt-1">Data & Groot AI Settings</CardTitle>
            <CardDescription>
              Configure workspace defaults synchronized with workspace/update_settings.php.
            </CardDescription>
          </div>
          <Sparkles className="h-5 w-5 text-primary-light" />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between rounded-xl border border-border bg-surface-variant/50 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-text">Strict Focus Mode Default</p>
              <p className="text-xs text-muted">Monitor tab switches during focus blocks</p>
            </div>
            <Switch checked={strictMode} onChange={setStrictMode} />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border bg-surface-variant/50 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-text">Timer Sound Effects</p>
              <p className="text-xs text-muted">Play chime when intervals complete</p>
            </div>
            <Switch checked={soundEffects} onChange={setSoundEffects} />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border bg-surface-variant/50 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-text">Dark Theme</p>
              <p className="text-xs text-muted">Use Obsidian Dark workspace appearance</p>
            </div>
            <Switch
              checked={themeMode === 'dark'}
              onChange={(checked) => setThemeMode(checked ? 'dark' : 'light')}
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Daily Goal (min)"
            type="number"
            value={dailyGoal}
            onChange={(e) => setDailyGoal(e.target.value)}
          />
          <Input
            label="Focus Duration (min)"
            type="number"
            value={focusDuration}
            onChange={(e) => setFocusDuration(e.target.value)}
          />
          <Input
            label="Short Break (min)"
            type="number"
            value={breakDuration}
            onChange={(e) => setBreakDuration(e.target.value)}
          />
          <Input
            label="Long Break (min)"
            type="number"
            value={longBreakDuration}
            onChange={(e) => setLongBreakDuration(e.target.value)}
          />
        </div>

        <div className="flex justify-end">
          <Button
            variant="primary"
            isLoading={isSaving}
            leftIcon={<Save className="h-4 w-4" />}
            onClick={handleSave}
          >
            Save Settings
          </Button>
        </div>
      </Card>
    </div>
  );
}
