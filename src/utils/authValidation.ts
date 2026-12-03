const EMAIL_PATTERN = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

const COMMON_BREACHED_PASSWORDS = new Set([
  '123456',
  '12345678',
  'password',
  'password123',
  'admin123',
  'qwerty',
  '111111',
]);

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed) return false;
  return EMAIL_PATTERN.test(trimmed);
}

export function isSecurePassword(password: string): boolean {
  if (password.length < 6) return false;
  return !COMMON_BREACHED_PASSWORDS.has(password.toLowerCase());
}

export function getPasswordStrength(password: string): {
  label: 'Weak' | 'Fair' | 'Strong';
  score: number;
} {
  if (!password || password.length < 6 || COMMON_BREACHED_PASSWORDS.has(password.toLowerCase())) {
    return { label: 'Weak', score: 1 };
  }
  let points = 1;
  if (password.length >= 8) points += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) points += 1;
  if (/\d/.test(password)) points += 1;
  if (/[^A-Za-z0-9]/.test(password)) points += 1;

  if (points >= 4) return { label: 'Strong', score: 3 };
  if (points >= 2) return { label: 'Fair', score: 2 };
  return { label: 'Weak', score: 1 };
}

export function validateName(name: string): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) return 'Please enter your full name.';
  if (trimmed.length < 2) return 'Name must be at least 2 characters long.';
  return undefined;
}

export function validateEmail(email: string): string | undefined {
  const trimmed = email.trim();
  if (!trimmed) return 'Please enter your email address.';
  if (!isValidEmail(trimmed)) return 'Please enter a valid email address.';
  return undefined;
}

export function validateLoginPassword(password: string): string | undefined {
  if (!password) return 'Please enter your password.';
  if (password.length < 6) return 'Password must be at least 6 characters.';
  return undefined;
}

export function validateNewPassword(password: string): string | undefined {
  if (!password) return 'Please enter a password.';
  if (password.length < 6) return 'Password must be at least 6 characters.';
  if (!isSecurePassword(password)) {
    return 'Please choose a stronger password (avoid common passwords like 123456 or password).';
  }
  return undefined;
}

export function validateConfirmPassword(
  password: string,
  confirmPassword: string,
): string | undefined {
  if (!confirmPassword) return 'Please confirm your password.';
  if (password !== confirmPassword) return 'Passwords do not match.';
  return undefined;
}
