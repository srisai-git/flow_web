import { useState, type FormEvent } from 'react';
import { AlertCircle, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Checkbox, Input } from '@/components';
import { useAuth, useToast } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import { authService, getErrorMessage } from '@/services';
import {
  cn,
  getPasswordStrength,
  isSecurePassword,
  isValidEmail,
  validateConfirmPassword,
  validateEmail,
  validateName,
  validateNewPassword,
} from '@/utils';

export function SignupPage() {
  const navigate = useNavigate();
  const { loginSession } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
    confirmPassword: false,
  });
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const nameError = hasSubmitted || touched.name ? validateName(name) : undefined;
  const emailError = hasSubmitted || touched.email ? validateEmail(email) : undefined;
  const passwordError =
    hasSubmitted || touched.password ? validateNewPassword(password) : undefined;
  const confirmError =
    hasSubmitted || touched.confirmPassword
      ? validateConfirmPassword(password, confirmPassword)
      : undefined;

  const strength = password ? getPasswordStrength(password) : null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setHasSubmitted(true);
    setServerError(null);

    if (!agreedToTerms) {
      setServerError('Please agree to the Terms of Service & Privacy Policy to continue.');
      return;
    }

    const nErr = validateName(name);
    const eErr = validateEmail(email);
    const pErr = validateNewPassword(password);
    const cErr = validateConfirmPassword(password, confirmPassword);
    if (nErr || eErr || pErr || cErr) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await authService.register({
        name: name.trim(),
        email: email.trim(),
        password,
      });

      if (!response.user || !response.user.id) {
        throw new Error(response.message || 'Account created, but user ID was missing.');
      }

      loginSession(
        response.user,
        false,
        response.token || String(response.user.id),
        null,
      );

      showToast({
        variant: 'success',
        title: 'Account created',
        description: 'Let’s customize your daily focus goals before entering your workspace.',
      });

      navigate(ROUTES.ONBOARDING, { replace: true });
    } catch (err) {
      const msg = getErrorMessage(err, 'Signup failed. Please try again.');
      setServerError(msg);
      showToast({
        variant: 'error',
        title: 'Could not create account',
        description: msg,
      });
    } finally {
      setIsLoading(false);
    }
  };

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
        label="Full Name"
        type="text"
        name="name"
        autoComplete="name"
        placeholder="Alex Morgan"
        value={name}
        onChange={(e) => {
          setName(e.target.value);
          if (serverError) setServerError(null);
        }}
        onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
        leftIcon={<User className="h-4 w-4" />}
        isValid={name.trim().length >= 2}
        error={nameError}
        disabled={isLoading}
      />

      <Input
        label="Email Address"
        type="email"
        name="email"
        autoComplete="email"
        placeholder="alex@example.com"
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

      <div className="space-y-2">
        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          name="password"
          autoComplete="new-password"
          placeholder="Minimum 6 characters"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (serverError) setServerError(null);
          }}
          onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
          leftIcon={<Lock className="h-4 w-4" />}
          isValid={isSecurePassword(password)}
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

        {strength && (
          <div className="flex items-center gap-2 pt-0.5">
            <div className="grid flex-1 grid-cols-3 gap-1.5">
              {[1, 2, 3].map((step) => (
                <span
                  key={step}
                  className={cn(
                    'h-1.5 rounded-full transition-colors',
                    strength.score >= step
                      ? strength.score === 3
                        ? 'bg-success'
                        : strength.score === 2
                          ? 'bg-warning'
                          : 'bg-danger'
                      : 'bg-border',
                  )}
                />
              ))}
            </div>
            <span className="text-[11px] font-semibold text-muted">{strength.label}</span>
          </div>
        )}
      </div>

      <Input
        label="Confirm Password"
        type={showConfirmPassword ? 'text' : 'password'}
        name="confirmPassword"
        autoComplete="new-password"
        placeholder="Re-enter your password"
        value={confirmPassword}
        onChange={(e) => {
          setConfirmPassword(e.target.value);
          if (serverError) setServerError(null);
        }}
        onBlur={() => setTouched((prev) => ({ ...prev, confirmPassword: true }))}
        leftIcon={<Lock className="h-4 w-4" />}
        isValid={confirmPassword.length > 0 && confirmPassword === password}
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

      <Checkbox
        checked={agreedToTerms}
        onChange={(checked) => {
          setAgreedToTerms(checked);
          if (checked && serverError) setServerError(null);
        }}
        label="I agree to the Terms of Service & Privacy Policy"
        disabled={isLoading}
      />

      <Button
        type="submit"
        size="lg"
        className="w-full"
        isLoading={isLoading}
        disabled={!agreedToTerms}
      >
        {isLoading ? 'Creating account...' : 'Create Account'}
      </Button>

      <div className="border-t border-border pt-4 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link
          to={ROUTES.LOGIN}
          className="font-semibold text-primary-light transition-colors hover:text-primary hover:underline"
        >
          Log In
        </Link>
      </div>
    </form>
  );
}
