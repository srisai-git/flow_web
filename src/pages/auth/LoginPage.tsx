import { useState, type FormEvent } from 'react';
import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button, Input } from '@/components';
import { useAuth, useToast } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import { authService, getErrorMessage } from '@/services';
import { isValidEmail, validateEmail, validateLoginPassword } from '@/utils';

interface LocationState {
  from?: string;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { loginSession } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState({ email: false, password: false });
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const emailError = hasSubmitted || touched.email ? validateEmail(email) : undefined;
  const passwordError =
    hasSubmitted || touched.password ? validateLoginPassword(password) : undefined;

  const isEmailValid = email.trim().length > 0 && isValidEmail(email);
  const isPasswordValid = password.length >= 6;

  const fromPath = (location.state as LocationState | null)?.from;
  const destination =
    fromPath && !['/welcome', '/login', '/signup', '/forgot-password', '/onboarding'].includes(fromPath)
      ? fromPath
      : ROUTES.DASHBOARD;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);
    setServerError(null);

    const eErr = validateEmail(email);
    const pErr = validateLoginPassword(password);
    if (eErr || pErr) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await authService.login({
        email: email.trim(),
        password,
      });

      if (!response.user || !response.user.id) {
        throw new Error(response.message || 'Unable to load user account.');
      }

      loginSession(
        response.user,
        true,
        response.token || String(response.user.id),
        response.preferences ?? null,
      );

      showToast({
        variant: 'success',
        title: `Welcome back, ${response.user.name}`,
        description: response.message || 'Signed in to your FocusFlow workspace.',
      });

      navigate(destination, { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Login failed. Please check your credentials.');
      setServerError(msg);
      showToast({
        variant: 'error',
        title: 'Sign in failed',
        description: msg,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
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
        label="Email Address"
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
        isValid={isEmailValid}
        error={emailError}
        disabled={isLoading}
      />

      <div className="space-y-2">
        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (serverError) setServerError(null);
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
          leftIcon={<Lock className="h-4 w-4" />}
          isValid={isPasswordValid}
          error={passwordError}
          disabled={isLoading}
          rightSlot={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="cursor-pointer rounded-md p-1 text-muted transition-colors hover:text-text"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              tabIndex={-1}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          }
        />

        <div className="flex justify-end">
          <Link
            to={ROUTES.FORGOT_PASSWORD}
            className="text-xs font-semibold text-primary-light transition-colors hover:text-primary hover:underline"
          >
            Forgot password?
          </Link>
        </div>
      </div>

      <Button type="submit" size="lg" className="w-full" isLoading={isLoading}>
        {isLoading ? 'Signing in...' : 'Log In'}
      </Button>

      <div className="border-t border-border pt-4 text-center text-sm text-muted">
        New to FocusFlow?{' '}
        <Link
          to={ROUTES.SIGNUP}
          className="font-semibold text-primary-light transition-colors hover:text-primary hover:underline"
        >
          Create an account
        </Link>
      </div>
    </form>
  );
}
