import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Input } from '@/components';
import { useToast } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import { authService, getErrorMessage } from '@/services';
import {
  isSecurePassword,
  isValidEmail,
  validateConfirmPassword,
  validateEmail,
  validateNewPassword,
} from '@/utils';

export function ForgotPasswordPage() {
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [touched, setTouched] = useState({
    email: false,
    newPassword: false,
    confirmPassword: false,
  });
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const emailError = hasSubmitted || touched.email ? validateEmail(email) : undefined;
  const passwordError =
    hasSubmitted || touched.newPassword ? validateNewPassword(newPassword) : undefined;
  const confirmError =
    hasSubmitted || touched.confirmPassword
      ? validateConfirmPassword(newPassword, confirmPassword)
      : undefined;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);
    setServerError(null);

    const eErr = validateEmail(email);
    const pErr = validateNewPassword(newPassword);
    const cErr = validateConfirmPassword(newPassword, confirmPassword);
    if (eErr || pErr || cErr) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await authService.resetPassword({
        email: email.trim(),
        new_password: newPassword,
      });

      const msg = response.message || 'Password updated successfully.';
      setResetMessage(msg);
      showToast({
        variant: 'success',
        title: 'Password reset complete',
        description: msg,
      });
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to reset password. Please verify your email.');
      setServerError(msg);
      showToast({
        variant: 'error',
        title: 'Password reset failed',
        description: msg,
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (resetMessage) {
    return (
      <div className="space-y-6 py-2 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-success/35 bg-success/12 text-success">
          <CheckCircle2 className="h-8 w-8" />
        </div>

        <div className="space-y-2">
          <h2 className="text-xl font-bold text-text">Account recovery complete</h2>
          <p className="text-sm leading-relaxed text-muted">{resetMessage}</p>
        </div>

        <Link to={ROUTES.LOGIN} className="block">
          <Button size="lg" className="w-full">
            Back to Login
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {serverError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-danger/35 bg-danger/10 px-3.5 py-3 text-xs font-medium text-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <Input
        label="Registered Email Address"
        type="email"
        name="email"
        autoComplete="email"
        placeholder="name@example.com"
        value={email}
        onChange={(e) => {
          setEmail(e.target.value);
          if (serverError) setServerError(null);
        }}
        onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
        leftIcon={<Mail className="h-4 w-4" />}
        isValid={email.trim().length > 0 && isValidEmail(email)}
        error={emailError}
        disabled={isLoading}
      />

      <Input
        label="New Password"
        type={showNewPassword ? 'text' : 'password'}
        name="newPassword"
        autoComplete="new-password"
        placeholder="Minimum 6 characters"
        value={newPassword}
        onChange={(e) => {
          setNewPassword(e.target.value);
          if (serverError) setServerError(null);
        }}
        onBlur={() => setTouched((prev) => ({ ...prev, newPassword: true }))}
        leftIcon={<Lock className="h-4 w-4" />}
        isValid={isSecurePassword(newPassword)}
        error={passwordError}
        disabled={isLoading}
        rightSlot={
          <button
            type="button"
            onClick={() => setShowNewPassword((prev) => !prev)}
            className="cursor-pointer rounded-md p-1 text-muted transition-colors hover:text-text"
            aria-label={showNewPassword ? 'Hide password' : 'Show password'}
            tabIndex={-1}
          >
            {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        }
      />

      <Input
        label="Confirm New Password"
        type={showConfirmPassword ? 'text' : 'password'}
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Re-enter new password"
        value={confirmPassword}
        onChange={(e) => {
          setConfirmPassword(e.target.value);
          if (serverError) setServerError(null);
        }}
        onBlur={() => setTouched((prev) => ({ ...prev, confirmPassword: true }))}
        leftIcon={<Lock className="h-4 w-4" />}
        isValid={confirmPassword.length > 0 && confirmPassword === newPassword}
        error={confirmError}
        disabled={isLoading}
        rightSlot={
          <button
            type="button"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            className="cursor-pointer rounded-md p-1 text-muted transition-colors hover:text-text"
            aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
            tabIndex={-1}
          >
            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        }
      />

      <Button type="submit" size="lg" className="w-full" isLoading={isLoading}>
        {isLoading ? 'Updating password...' : 'Reset Password'}
      </Button>

      <div className="border-t border-border pt-4 text-center">
        <Link
          to={ROUTES.LOGIN}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-light transition-colors hover:text-primary hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Login
        </Link>
      </div>
    </form>
  );
}
