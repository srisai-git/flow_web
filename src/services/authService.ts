import type {
  ApiResponse,
  AuthResponse,
  LoginRequest,
  RegisterRequest,
  ResetPasswordRequest,
  UserProfile,
} from '@/types';
import { resolveImageUrl } from '@/utils';
import { apiClient } from './apiClient';

function normalizeAuthUser(
  response: AuthResponse,
  fallback?: { name?: string; email: string },
): AuthResponse {
  const fallbackId = response.user_id != null ? Number(response.user_id) : 0;
  const sourceUser: UserProfile | undefined =
    response.user ??
    (fallbackId > 0 && fallback
      ? {
          id: fallbackId,
          name: fallback.name || fallback.email.split('@')[0],
          email: fallback.email,
        }
      : undefined);

  if (!sourceUser) {
    return response;
  }

  const rawAvatar =
    response.avatar_url ||
    sourceUser.avatar_url ||
    response.avatar ||
    sourceUser.avatar;
  const resolvedAvatarUrl = resolveImageUrl(rawAvatar);

  const normalizedUser: UserProfile = {
    ...sourceUser,
    id: Number(sourceUser.id || fallbackId),
    avatar: sourceUser.avatar || response.avatar,
    avatar_url: resolvedAvatarUrl || sourceUser.avatar_url,
  };

  return {
    ...response,
    avatar_url: resolvedAvatarUrl || response.avatar_url,
    user: normalizedUser,
  };
}

export const authService = {
  async login(payload: LoginRequest): Promise<AuthResponse> {
    const cleanEmail = payload.email.trim();
    const { data } = await apiClient.post<AuthResponse>('login.php', {
      email: cleanEmail,
      password: payload.password,
    });
    return normalizeAuthUser(data, { email: cleanEmail });
  },

  async register(payload: RegisterRequest): Promise<AuthResponse> {
    const cleanName = payload.name.trim();
    const cleanEmail = payload.email.trim();
    const { data } = await apiClient.post<AuthResponse>('register.php', {
      name: cleanName,
      email: cleanEmail,
      password: payload.password,
    });
    return normalizeAuthUser(data, { name: cleanName, email: cleanEmail });
  },

  async resetPassword(payload: ResetPasswordRequest): Promise<ApiResponse> {
    const { data } = await apiClient.post<ApiResponse>('auth/reset_password.php', {
      email: payload.email.trim(),
      new_password: payload.new_password,
    });
    return data;
  },
};
