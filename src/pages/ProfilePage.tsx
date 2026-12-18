import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Download,
  Edit3,
  Flame,
  Hourglass,
  Info,
  Moon,
  RotateCcw,
  Save,
  Sparkles,
  Sun,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  CardDescription,
  CardEyebrow,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Input,
  MeditoFocusStats,
  Skeleton,
  StatCard,
  Switch,
} from '@/components';
import { useAppStore, useAuth, useToast } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import { focusService, getErrorMessage, profileService } from '@/services';
import type { DailyForestTree, FocusSessionRecord, ProfileResponse } from '@/types';
import { resolveImageUrl } from '@/utils';

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, preferences, updateSessionUser, updateSessionPreferences } = useAuth();
  const { themeMode, setThemeMode } = useAppStore();
  const { showToast } = useToast();
  const userId = user?.id ?? 0;

  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [, setRecentSessions] = useState<FocusSessionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [dailyGoal, setDailyGoal] = useState<string>(
    String(preferences?.daily_focus_goal_minutes ?? 240),
  );
  const [focusDuration, setFocusDuration] = useState<string>(
    String(preferences?.preferred_focus_duration ?? 25),
  );
  const [shortBreak, setShortBreak] = useState<string>(
    String(preferences?.short_break_duration ?? 5),
  );
  const [longBreak, setLongBreak] = useState<string>(
    String(preferences?.long_break_duration ?? 15),
  );
  const [strictDefault, setStrictDefault] = useState<boolean>(
    Boolean(preferences?.strict_mode_default),
  );
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);

  const [resetOpen, setResetOpen] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const loadProfile = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [res, sessionsRes] = await Promise.all([
        profileService.getProfile(userId),
        focusService.getRecentSessions(userId, 20).catch(() => []),
      ]);
      setProfile(res);
      setRecentSessions(sessionsRes);
      if (res.user) {
        updateSessionUser(res.user);
      }
      if (res.preferences) {
        updateSessionPreferences(res.preferences);
        setDailyGoal(String(res.preferences.daily_focus_goal_minutes ?? 240));
        setFocusDuration(String(res.preferences.preferred_focus_duration ?? 25));
        setShortBreak(String(res.preferences.short_break_duration ?? 5));
        setLongBreak(String(res.preferences.long_break_duration ?? 15));
        setStrictDefault(Boolean(res.preferences.strict_mode_default));
      }
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to load profile.'));
    } finally {
      setIsLoading(false);
    }
  }, [updateSessionPreferences, updateSessionUser, userId]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    Promise.all([
      profileService.getProfile(userId),
      focusService.getRecentSessions(userId, 20).catch(() => []),
    ])
      .then(([res, sessionsRes]) => {
        if (!active) return;
        setProfile(res);
        setRecentSessions(sessionsRes);
        if (res.preferences) {
          setDailyGoal(String(res.preferences.daily_focus_goal_minutes ?? 240));
          setFocusDuration(String(res.preferences.preferred_focus_duration ?? 25));
          setShortBreak(String(res.preferences.short_break_duration ?? 5));
          setLongBreak(String(res.preferences.long_break_duration ?? 15));
          setStrictDefault(Boolean(res.preferences.strict_mode_default));
        }
      })
      .catch((err) => {
        if (active) setErrorMessage(getErrorMessage(err, 'Failed to load profile.'));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    const handleStatsEvent = (evt: Event) => {
      const detail = (evt as CustomEvent<Record<string, unknown>>).detail;
      if (!detail || !active) return;
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              stats: {
                ...(prev.stats ?? {}),
                consistency_score: Number(detail.consistency_score ?? prev.stats?.consistency_score ?? 0),
                trees_grown: Number(detail.trees_grown ?? prev.stats?.trees_grown ?? 0),
                trees_withered: Number(detail.trees_withered ?? prev.stats?.trees_withered ?? 0),
                today_focus_minutes: Number(
                  detail.today_focus_minutes ?? prev.stats?.today_focus_minutes ?? 0,
                ),
                today_tree_stage: Number(
                  detail.today_tree_stage ?? prev.stats?.today_tree_stage ?? 0,
                ),
                today_stems_count: Number(
                  detail.today_stems_count ?? prev.stats?.today_stems_count ?? 0,
                ),
                today_branches_count: Number(
                  detail.today_branches_count ?? prev.stats?.today_branches_count ?? 0,
                ),
                today_leaves_count: Number(
                  detail.today_leaves_count ?? prev.stats?.today_leaves_count ?? 0,
                ),
                today_fruits_count: Number(
                  detail.today_fruits_count ?? prev.stats?.today_fruits_count ?? 0,
                ),
                today_withered_count: Number(
                  detail.today_withered_count ?? prev.stats?.today_withered_count ?? 0,
                ),
                daily_forest: Array.isArray(detail.daily_forest)
                  ? (detail.daily_forest as DailyForestTree[])
                  : prev.stats?.daily_forest,
                current_streak: Number(detail.current_streak ?? prev.stats?.current_streak ?? 0),
                longest_streak: Number(detail.longest_streak ?? prev.stats?.longest_streak ?? 0),
                total_sessions_completed: Number(
                  detail.total_sessions_completed ?? prev.stats?.total_sessions_completed ?? 0,
                ),
                active_focus_days: Number(detail.active_focus_days ?? prev.stats?.active_focus_days ?? 0),
              },
            }
          : prev,
      );
    };

    const handleRefresh = () => {
      if (active) {
        void loadProfile();
      }
    };

    window.addEventListener('ff:focus-stats-updated', handleStatsEvent);
    window.addEventListener('ff:workspace-updated', handleRefresh);
    window.addEventListener('focus', handleRefresh);

    return () => {
      active = false;
      window.removeEventListener('ff:focus-stats-updated', handleStatsEvent);
      window.removeEventListener('ff:workspace-updated', handleRefresh);
      window.removeEventListener('focus', handleRefresh);
    };
  }, [loadProfile, userId]);

  const handleSavePreferences = async () => {
    if (!userId) return;
    const dg = Number(dailyGoal);
    const fd = Number(focusDuration);
    const sb = Number(shortBreak);
    const lb = Number(longBreak);

    if (dg < 15 || dg > 720 || fd < 1 || fd > 720 || sb < 1 || sb > 60 || lb < 1 || lb > 90) {
      showToast({
        variant: 'warning',
        title: 'Invalid preference values',
        description: 'Check ranges: Daily goal (15–720m), Focus (1–720m), Breaks (1–90m).',
      });
      return;
    }

    setIsSavingPrefs(true);
    try {
      const res = await profileService.updatePreferences({
        user_id: userId,
        daily_focus_goal_minutes: dg,
        preferred_focus_duration: fd,
        short_break_duration: sb,
        long_break_duration: lb,
        strict_mode_default: strictDefault ? 1 : 0,
      });
      if (res.preferences) {
        updateSessionPreferences(res.preferences);
      }
      showToast({ variant: 'success', title: 'Focus preferences updated' });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Could not save preferences',
        description: getErrorMessage(err),
      });
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const handleResetStats = async () => {
    if (!userId) return;
    setIsResetting(true);
    try {
      await profileService.resetStats(userId);
      window.dispatchEvent(new Event('ff:workspace-updated'));
      showToast({
        variant: 'info',
        title: 'Stats reset',
        description: 'Your focus sessions, habit logs, and streaks have been cleared.',
      });
      setResetOpen(false);
      await loadProfile();
    } catch (err) {
      showToast({ variant: 'error', title: 'Reset failed', description: getErrorMessage(err) });
    } finally {
      setIsResetting(false);
    }
  };

  if (isLoading && !profile) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  const profileUser = profile?.user ?? user;
  const displayName = profileUser?.name || 'FocusFlow User';
  const avatarSrc = resolveImageUrl(
    profile?.avatar_url || profileUser?.avatar_url || profileUser?.avatar,
  );
  const stats = profile?.stats;

  return (
    <div className="space-y-6">
      {errorMessage && (
        <div className="flex items-center justify-between rounded-2xl border border-danger/35 bg-danger/10 px-4 py-3 text-xs text-danger">
          <span className="flex items-center gap-2 font-medium">
            <AlertCircle className="h-4 w-4" />
            {errorMessage}
          </span>
          <Button size="sm" variant="outline" onClick={loadProfile}>
            Retry
          </Button>
        </div>
      )}

      {/* User Card */}
      <Card padding="lg" className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/40 bg-primary-subtle text-lg font-bold text-primary-light">
            {avatarSrc && !avatarSrc.startsWith('avatar:') ? (
              <img
                src={avatarSrc}
                alt={displayName}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              displayName.slice(0, 2).toUpperCase()
            )}
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-text">{displayName}</h2>
            <p className="text-sm text-muted">{profileUser?.email}</p>
            {profileUser?.bio && <p className="mt-1 text-xs text-text-secondary">{profileUser.bio}</p>}
          </div>
        </div>

        <Button
          variant="primary"
          leftIcon={<Edit3 className="h-4 w-4" />}
          onClick={() => navigate(ROUTES.EDIT_PROFILE)}
        >
          Edit Profile & Avatar
        </Button>
      </Card>

      {/* Stats */}
      {stats && (
        <>
          <MeditoFocusStats
            consistencyScore={Number(stats.consistency_score ?? 0)}
            treesGrown={Number(stats.trees_grown ?? stats.total_sessions_completed ?? 0)}
            treesWithered={Number(stats.trees_withered ?? 0)}
            currentStreak={Number(stats.current_streak ?? 0)}
            longestStreak={Number(stats.longest_streak ?? 0)}
            totalSessions={Number(stats.total_sessions_completed ?? 0)}
            activeFocusDays={Number(stats.active_focus_days ?? 0)}
            onTreesGrownClick={() => navigate(ROUTES.GARDEN)}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Total Focus Time"
              value={`${Math.floor(Number(stats.total_focus_minutes ?? 0) / 60)}h ${Number(stats.total_focus_minutes ?? 0) % 60}m`}
              icon={<Hourglass className="h-4 w-4" />}
              accent="cyan"
            />
            <StatCard
              label="Active Focus Days"
              value={Number(stats.active_focus_days ?? 0)}
              subtext={`Current Streak: ${Number(stats.current_streak ?? 0)}d`}
              icon={<Flame className="h-4 w-4" />}
              accent="warning"
            />
            <StatCard
              label="Tasks Completed"
              value={Number(stats.tasks_completed ?? 0)}
              icon={<Sparkles className="h-4 w-4" />}
              accent="success"
            />
          </div>
        </>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Focus Preferences */}
        <Card padding="lg" className="space-y-4 lg:col-span-7">
          <CardHeader className="mb-0">
            <div>
              <CardEyebrow>Timer & Goals</CardEyebrow>
              <CardTitle className="mt-1">Focus Preferences</CardTitle>
              <CardDescription>
                Synced directly to your FocusFlow account via update_preferences.php
              </CardDescription>
            </div>
          </CardHeader>

          <div className="grid gap-3 sm:grid-cols-2">
            <Input
              label="Daily Focus Goal (minutes)"
              type="number"
              min={15}
              max={720}
              value={dailyGoal}
              onChange={(e) => setDailyGoal(e.target.value)}
            />
            <Input
              label="Preferred Focus Sprint (minutes)"
              type="number"
              min={1}
              max={720}
              value={focusDuration}
              onChange={(e) => setFocusDuration(e.target.value)}
            />
            <Input
              label="Short Break (minutes)"
              type="number"
              min={1}
              max={60}
              value={shortBreak}
              onChange={(e) => setShortBreak(e.target.value)}
            />
            <Input
              label="Long Break (minutes)"
              type="number"
              min={1}
              max={90}
              value={longBreak}
              onChange={(e) => setLongBreak(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-border bg-surface-variant/50 px-4 py-3">
            <div>
              <p className="text-sm font-semibold text-text">Strict Focus Default</p>
              <p className="text-xs text-muted">Enable Strict Focus monitoring automatically</p>
            </div>
            <Switch checked={strictDefault} onChange={setStrictDefault} />
          </div>

          <Button
            variant="primary"
            isLoading={isSavingPrefs}
            leftIcon={<Save className="h-4 w-4" />}
            onClick={handleSavePreferences}
          >
            Save Focus Preferences
          </Button>
        </Card>

        {/* Workspace Links & Danger Zone */}
        <div className="space-y-4 lg:col-span-5">
          <Card padding="lg" className="space-y-3">
            <CardEyebrow>Workspace Settings</CardEyebrow>
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface-variant/50 px-4 py-3">
              <div className="flex items-center gap-2.5">
                {themeMode === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                <span className="text-sm font-semibold text-text">
                  {themeMode === 'dark' ? 'Obsidian Dark Theme' : 'Clean Light Theme'}
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
              >
                Switch
              </Button>
            </div>

            <div className="grid gap-2">
              <Button
                variant="secondary"
                className="justify-start"
                leftIcon={<Bell className="h-4 w-4" />}
                onClick={() => navigate(ROUTES.NOTIFICATIONS)}
              >
                Notifications & Reminders
              </Button>
              <Button
                variant="secondary"
                className="justify-start"
                leftIcon={<Sparkles className="h-4 w-4" />}
                onClick={() => navigate(ROUTES.DATA_AI)}
              >
                Data & Groot AI Settings
              </Button>
              <Button
                variant="secondary"
                className="justify-start"
                leftIcon={<Download className="h-4 w-4" />}
                onClick={() => navigate(ROUTES.EXPORT)}
              >
                Export Productivity Reports (CSV / TXT)
              </Button>
              <Button
                variant="secondary"
                className="justify-start"
                leftIcon={<Info className="h-4 w-4" />}
                onClick={() => navigate(ROUTES.ABOUT)}
              >
                About FocusFlow & Health Check
              </Button>
            </div>
          </Card>

          <Card padding="lg" className="space-y-3 border-danger/30">
            <CardEyebrow>Danger Zone</CardEyebrow>
            <CardDescription>
              Reset all focus session logs, habit completion history, and streaks for this account.
            </CardDescription>
            <Button
              variant="danger"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={() => setResetOpen(true)}
            >
              Reset Productivity Stats
            </Button>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={handleResetStats}
        isLoading={isResetting}
        title="Reset all productivity stats?"
        description="This permanently clears your logged focus sessions, streaks, and habit check-ins in MySQL. Your account profile remains intact."
        confirmLabel="Reset Stats"
      />
    </div>
  );
}
