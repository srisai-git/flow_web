import type {
  ApiResponse,
  DailyForestTree,
  PreferencesResponse,
  ProfileResponse,
  SavePreferencesRequest,
  SetupProfilePayload,
  UpdateAvatarPayload,
  UpdateProfilePayload,
  UpdateWorkspaceSettingsRequest,
  UserProfile,
  WorkspaceResponse,
} from '@/types';
import { getLocalClientDate, resolveImageUrl } from '@/utils';
import { apiClient } from './apiClient';

function normalizeProfileResponse(res: ProfileResponse): ProfileResponse {
  const rawDataUser = res.data && typeof res.data === 'object' ? (res.data as UserProfile) : undefined;
  const userObj: UserProfile | undefined = res.user ?? res.profile ?? rawDataUser;
  const rawAvatar =
    res.avatar_url ||
    res.avatar ||
    userObj?.avatar_url ||
    userObj?.avatar;
  const resolvedAvatarUrl = resolveImageUrl(rawAvatar);

  const normalizedUser = userObj
    ? {
        ...userObj,
        id: Number(userObj.id),
        avatar: userObj.avatar || res.avatar,
        avatar_url: resolvedAvatarUrl || userObj.avatar_url,
      }
    : undefined;

  const rawRecord = (res.data && typeof res.data === 'object' ? res.data : {}) as Record<string, unknown>;
  const rawStats = (res.stats ?? {}) as Record<string, unknown>;
  const mergedStats = {
    total_focus_minutes: Number(rawStats.total_focus_minutes ?? rawRecord.total_focus_minutes ?? 0),
    tasks_completed: Number(rawStats.tasks_completed ?? rawRecord.completed_tasks_count ?? 0),
    current_streak: Number(rawStats.current_streak ?? rawRecord.current_streak ?? 0),
    longest_streak: Number(rawStats.longest_streak ?? rawRecord.longest_streak ?? 0),
    consistency_score: Number(rawStats.consistency_score ?? rawRecord.consistency_score ?? 0),
    trees_grown: Number(
      rawStats.trees_grown ??
        rawRecord.trees_grown ??
        rawStats.total_sessions_completed ??
        rawRecord.total_sessions_completed ??
        0,
    ),
    trees_withered: Number(rawStats.trees_withered ?? rawRecord.trees_withered ?? 0),
    total_completed_minutes: Number(
      rawStats.total_completed_minutes ??
        rawRecord.total_completed_minutes ??
        rawStats.total_focus_minutes ??
        rawRecord.total_focus_minutes ??
        0,
    ),
    stem_segments: Number(rawStats.stem_segments ?? rawRecord.stem_segments ?? 0),
    leaf_clusters: Number(rawStats.leaf_clusters ?? rawRecord.leaf_clusters ?? 0),
    withered_count: Number(
      rawStats.withered_count ??
        rawRecord.withered_count ??
        rawStats.trees_withered ??
        rawRecord.trees_withered ??
        0,
    ),
    today_focus_minutes: Number(
      rawStats.today_focus_minutes ?? rawRecord.today_focus_minutes ?? 0,
    ),
    today_tree_stage: Number(rawStats.today_tree_stage ?? rawRecord.today_tree_stage ?? 0),
    today_tree_stage_label: String(
      rawStats.today_tree_stage_label ?? rawRecord.today_tree_stage_label ?? 'Ready to Sprout',
    ),
    today_stems_count: Number(rawStats.today_stems_count ?? rawRecord.today_stems_count ?? 0),
    today_branches_count: Number(
      rawStats.today_branches_count ?? rawRecord.today_branches_count ?? 0,
    ),
    today_leaves_count: Number(rawStats.today_leaves_count ?? rawRecord.today_leaves_count ?? 0),
    today_fruits_count: Number(rawStats.today_fruits_count ?? rawRecord.today_fruits_count ?? 0),
    today_withered_count: Number(
      rawStats.today_withered_count ?? rawRecord.today_withered_count ?? 0,
    ),
    stems_count: Number(rawStats.stems_count ?? rawRecord.stems_count ?? 0),
    branches_count: Number(rawStats.branches_count ?? rawRecord.branches_count ?? 0),
    leaves_count: Number(rawStats.leaves_count ?? rawRecord.leaves_count ?? 0),
    fruits_count: Number(rawStats.fruits_count ?? rawRecord.fruits_count ?? 0),
    daily_forest: Array.isArray(rawStats.daily_forest)
      ? (rawStats.daily_forest as DailyForestTree[])
      : Array.isArray(rawRecord.daily_forest)
        ? (rawRecord.daily_forest as DailyForestTree[])
        : [],
    total_sessions_completed: Number(
      rawStats.total_sessions_completed ?? rawRecord.total_sessions_completed ?? 0,
    ),
    active_focus_days: Number(rawStats.active_focus_days ?? rawRecord.active_focus_days ?? 0),
  };

  return {
    ...res,
    avatar_url: resolvedAvatarUrl || res.avatar_url,
    user: normalizedUser,
    stats: mergedStats,
  };
}

function appendIfDefined(formData: FormData, key: string, value: unknown): void {
  if (value === undefined || value === null) return;
  if (typeof value === 'boolean') {
    formData.append(key, value ? '1' : '0');
    return;
  }
  formData.append(key, String(value));
}

export const profileService = {
  async getProfile(userId: number): Promise<ProfileResponse> {
    const { data } = await apiClient.get<ProfileResponse>('get_profile.php', {
      params: { user_id: userId, client_date: getLocalClientDate(), _t: Date.now() },
    });
    const normalized = normalizeProfileResponse(data);
    const p = normalized.data;
    if (p) {
      const totalSessions = p.total_sessions_completed ?? 0;
      const todayTrees = p.trees_grown ?? 0;
      console.info(
        `[SYNC] user_id=${userId} base_url=${apiClient.defaults.baseURL ?? ''} total_sessions=${totalSessions} today_trees=${todayTrees}`
      );
      console.info(
        `[WEB_SYNC] user_id=${userId} trees_grown=${todayTrees} current_streak=${p.current_streak ?? 0} total_sessions=${totalSessions}`
      );
      console.info(
        `[STREAK_DEBUG] user_id=${userId} trees_grown=${todayTrees} current_streak=${p.current_streak ?? 0} total_sessions=${totalSessions} distinct_dates=${p.active_focus_days ?? 0}`
      );
    }
    return normalized;
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<ProfileResponse> {
    const { avatarFile, ...fields } = payload;

    if (avatarFile instanceof File) {
      const formData = new FormData();
      formData.append('avatar', avatarFile);
      for (const [key, value] of Object.entries(fields)) {
        appendIfDefined(formData, key, value);
      }
      const { data } = await apiClient.post<ProfileResponse>('update_profile.php', formData);
      return normalizeProfileResponse(data);
    }

    const { data } = await apiClient.post<ProfileResponse>('update_profile.php', fields);
    return normalizeProfileResponse(data);
  },

  async setupProfile(payload: SetupProfilePayload): Promise<ProfileResponse> {
    const formData = new FormData();
    appendIfDefined(formData, 'user_id', payload.user_id);
    appendIfDefined(formData, 'name', payload.name);
    appendIfDefined(formData, 'bio', payload.bio);
    appendIfDefined(formData, 'avatar', payload.avatar);
    if (payload.profile_image instanceof File) {
      formData.append('profile_image', payload.profile_image);
    }

    const { data } = await apiClient.post<ProfileResponse>('profile/setup_profile.php', formData);
    return normalizeProfileResponse(data);
  },

  async updateAvatar(payload: UpdateAvatarPayload): Promise<ProfileResponse> {
    const { data } = await apiClient.post<ProfileResponse>('profile/update_avatar.php', payload);
    return normalizeProfileResponse(data);
  },

  async getPreferences(userId: number): Promise<PreferencesResponse> {
    const { data } = await apiClient.get<PreferencesResponse>('preferences/get_preferences.php', {
      params: { user_id: userId },
    });
    return data;
  },

  async savePreferences(payload: SavePreferencesRequest): Promise<PreferencesResponse> {
    const { data } = await apiClient.post<PreferencesResponse>('save_preferences.php', payload);
    return data;
  },

  async updatePreferences(payload: SavePreferencesRequest): Promise<PreferencesResponse> {
    const { data } = await apiClient.post<PreferencesResponse>('update_preferences.php', payload);
    return data;
  },

  async getWorkspace(userId: number): Promise<WorkspaceResponse> {
    const { data } = await apiClient.get<WorkspaceResponse>('workspace/get_workspace.php', {
      params: { user_id: userId },
    });
    return data;
  },

  async updateWorkspaceSettings(payload: UpdateWorkspaceSettingsRequest): Promise<WorkspaceResponse> {
    const { data } = await apiClient.post<WorkspaceResponse>(
      'workspace/update_settings.php',
      payload,
    );
    return data;
  },

  async resetStats(userId: number): Promise<ApiResponse> {
    const { data } = await apiClient.post<ApiResponse>('reset_stats.php', { user_id: userId });
    return data;
  },

  async updateToken(userId: number, fcmToken: string): Promise<ApiResponse> {
    const { data } = await apiClient.post<ApiResponse>('update_token.php', {
      user_id: userId,
      fcm_token: fcmToken,
    });
    return data;
  },
};
