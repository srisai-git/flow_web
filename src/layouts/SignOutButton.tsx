import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, ConfirmDialog } from '@/components';
import { useAuth, useToast } from '@/hooks';
import { ROUTES } from '@/routes/paths';

interface SignOutButtonProps {
  compact?: boolean;
  iconOnly?: boolean;
  onAfterTrigger?: () => void;
  className?: string;
}

export function SignOutButton({
  compact = false,
  iconOnly = false,
  onAfterTrigger,
  className,
}: SignOutButtonProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { logoutSession } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleConfirmLogout = () => {
    setConfirmOpen(false);
    onAfterTrigger?.();
    logoutSession();
    showToast({
      variant: 'info',
      title: 'Signed out',
      description: 'Your FocusFlow session has been closed.',
    });
    navigate(ROUTES.LOGIN, { replace: true });
  };

  return (
    <>
      {iconOnly ? (
        <Button
          variant="outline"
          size="icon"
          onClick={() => setConfirmOpen(true)}
          aria-label="Log out"
          title="Log out"
          className={className}
        >
          <LogOut className="h-4 w-4" />
        </Button>
      ) : (
        <Button
          variant="ghost"
          size={compact ? 'icon' : 'sm'}
          onClick={() => setConfirmOpen(true)}
          leftIcon={<LogOut className="h-4 w-4" />}
          aria-label="Log out"
          title="Log out"
          className={className}
        >
          {!compact && 'Log Out'}
        </Button>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Sign out of FocusFlow?"
        description="You will be returned to the login screen. All your tasks, habits, and focus history remain safely stored in your account."
        confirmLabel="Log Out"
        cancelLabel="Stay Signed In"
        variant="danger"
      />
    </>
  );
}
