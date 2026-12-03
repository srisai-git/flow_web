import { API_BASE_URL, BACKEND_TARGET } from './constants';

const KNOWN_AVATAR_PRESETS = new Set([
  'person',
  'school',
  'code',
  'computer',
  'palette',
  'art',
  'rocket',
  'bolt',
  'energy',
  'brain',
  'psychology',
  'coffee',
  'sparkle',
  'star',
  'camera',
  'gallery',
]);

/**
 * Checks whether an avatar string is a built-in icon preset (e.g. "avatar:code").
 */
export function isAvatarPreset(avatar?: string | null): boolean {
  if (!avatar) return false;
  const trimmed = avatar.trim();
  if (trimmed.startsWith('avatar:')) {
    return KNOWN_AVATAR_PRESETS.has(trimmed.slice('avatar:'.length).toLowerCase());
  }
  return false;
}

/**
 * Extracts preset key from "avatar:code" -> "code".
 */
export function getAvatarPresetKey(avatar?: string | null): string | null {
  if (!avatar) return null;
  const trimmed = avatar.trim();
  if (!trimmed.startsWith('avatar:')) return null;
  return trimmed.slice('avatar:'.length).toLowerCase();
}

/**
 * Resolves any avatar string stored in MySQL (relative uploads/, stale ngrok URL,
 * Android local URI, Base64 data URL, or preset) into a browser-safe URL or empty string.
 */
export function resolveImageUrl(rawUrl?: string | null): string {
  if (!rawUrl) return '';
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('avatar:')) {
    return trimmed;
  }

  // Android-local URIs cannot be loaded by a web browser
  if (
    trimmed.startsWith('content://') ||
    trimmed.startsWith('file://') ||
    trimmed.startsWith('/data/') ||
    trimmed.startsWith('/storage/')
  ) {
    return '';
  }

  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }

  const assetRoot = API_BASE_URL.startsWith('http') ? API_BASE_URL : BACKEND_TARGET;

  if (trimmed.startsWith('uploads/') || trimmed.startsWith('/uploads/')) {
    return `${assetRoot}/${trimmed.replace(/^\/+/, '')}`;
  }

  // Rewrite stale ngrok or LAN/emulator upload URLs to the configured backend host
  const uploadMatch = trimmed.match(/^https?:\/\/[^/]+(?:\/flow_backend)?(\/uploads\/.+)$/i);
  if (uploadMatch?.[1]) {
    return `${assetRoot}${uploadMatch[1]}`;
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  return '';
}
