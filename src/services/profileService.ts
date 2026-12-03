import type {
  ApiResponse,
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
import { resolveImageUrl } from '@/utils';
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

  return {
    ...res,
    avatar_url: resolvedAvatarUrl || res.avatar_url,
    user: normalizedUser,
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
      params: { user_id: userId },
    });
    return normalizeProfileResponse(data);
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
