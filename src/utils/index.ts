export { APP_NAME, API_BASE_URL, BACKEND_TARGET, STORAGE_KEYS, AUTH_EVENTS } from './constants';
export { cn } from './cn';
export { getLocalClientDate } from './date';
export { isAvatarPreset, getAvatarPresetKey, resolveImageUrl } from './imageUrl';
export {
  buildSmartBreakPrompt,
  isEligibleSmartBreakSession,
  isMealWindow,
  nextSmartBreakMarkSeconds,
  SMART_BREAK_FIRST_MARK_SECONDS,
  SMART_BREAK_INTERVAL_SECONDS,
  SMART_BREAK_MIN_MINUTES,
  SMART_BREAK_SECOND_MARK_SECONDS,
  SMART_MICRO_BREAK_SECONDS,
  type SmartBreakCategory,
  type SmartBreakPrompt,
} from './smartBreak';
export {
  getPasswordStrength,
  isSecurePassword,
  isValidEmail,
  validateConfirmPassword,
  validateEmail,
  validateLoginPassword,
  validateName,
  validateNewPassword,
} from './authValidation';
