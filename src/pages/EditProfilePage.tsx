import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, Mail, Save, Upload, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Card,
  CardDescription,
  CardEyebrow,
  CardTitle,
  Input,
  Textarea,
} from '@/components';
import { useAuth, useToast } from '@/hooks';
import { ROUTES } from '@/routes/paths';
import { getErrorMessage, profileService } from '@/services';
import { cn, resolveImageUrl, validateEmail, validateName } from '@/utils';

const AVATAR_PRESETS = [
  { key: 'avatar:bolt', label: 'Bolt' },
  { key: 'avatar:code', label: 'Code' },
  { key: 'avatar:rocket', label: 'Rocket' },
  { key: 'avatar:brain', label: 'Focus' },
  { key: 'avatar:coffee', label: 'Coffee' },
  { key: 'avatar:star', label: 'Star' },
  { key: 'avatar:art', label: 'Creative' },
  { key: 'avatar:school', label: 'Study' },
] as const;

export function EditProfilePage() {
  const navigate = useNavigate();
  const { user, updateSessionUser } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id ?? 0;

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [selectedPreset, setSelectedPreset] = useState(user?.avatar || 'avatar:bolt');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>(() =>
    resolveImageUrl(user?.avatar_url || user?.avatar),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    profileService
      .getProfile(userId)
      .then((res) => {
        if (!active || !res.user) return;
        setName(res.user.name || '');
        setEmail(res.user.email || '');
        setBio(res.user.bio || '');
        if (res.user.avatar) setSelectedPreset(res.user.avatar);
        setPreviewUrl(resolveImageUrl(res.avatar_url || res.user.avatar_url || res.user.avatar));
      })
      .catch(() => {
        // Use cached session fields on transient error
      });
    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    return () => {
      if (previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a valid image file (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Image size must be 5 MB or smaller.');
      return;
    }
    setFormError(null);
    if (previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setAvatarFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    const nErr = validateName(name);
    const eErr = validateEmail(email);
    if (nErr || eErr) {
      setFormError(nErr || eErr || null);
      return;
    }

    setFormError(null);
    setIsSaving(true);
    try {
      const res = await profileService.updateProfile({
        user_id: userId,
        name: name.trim(),
        email: email.trim(),
        bio: bio.trim(),
        avatar: avatarFile ? undefined : selectedPreset,
        avatarFile,
      });

      if (res.user) {
        updateSessionUser(res.user);
      } else {
        updateSessionUser({
          name: name.trim(),
          email: email.trim(),
          bio: bio.trim(),
          avatar: avatarFile ? res.avatar : selectedPreset,
          avatar_url: res.avatar_url || previewUrl,
        });
      }

      showToast({
        variant: 'success',
        title: 'Profile updated',
        description: 'Your account details and avatar have been saved.',
      });
      navigate(ROUTES.PROFILE);
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not update profile.'));
    } finally {
      setIsSaving(false);
    }
  };

  const isPhotoPreview = Boolean(previewUrl && !previewUrl.startsWith('avatar:'));

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Button
        variant="ghost"
        size="sm"
        leftIcon={<ArrowLeft className="h-4 w-4" />}
        onClick={() => navigate(ROUTES.PROFILE)}
      >
        Back to Profile
      </Button>

      <Card padding="lg">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <CardEyebrow>Account Profile</CardEyebrow>
            <CardTitle className="mt-1">Edit Profile & Avatar</CardTitle>
            <CardDescription>
              Upload a custom profile image (multipart upload) or choose a preset badge.
            </CardDescription>
          </div>

          {formError && (
            <p className="rounded-xl border border-danger/35 bg-danger/10 px-3.5 py-2.5 text-xs text-danger">
              {formError}
            </p>
          )}

          {/* Avatar Upload & Presets */}
          <div className="space-y-3 rounded-2xl border border-border bg-surface-variant/50 p-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-primary/40 bg-primary-subtle text-lg font-bold text-primary-light">
                {isPhotoPreview ? (
                  <img
                    src={previewUrl}
                    alt="Avatar preview"
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  (name || 'FF').slice(0, 2).toUpperCase()
                )}
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-text transition-colors hover:bg-surface-hover">
                <Upload className="h-4 w-4 text-primary-light" />
                <span>Upload Photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {AVATAR_PRESETS.map((preset) => {
                const active = !avatarFile && selectedPreset === preset.key;
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => {
                      setAvatarFile(null);
                      setSelectedPreset(preset.key);
                      setPreviewUrl(preset.key);
                    }}
                    className={cn(
                      'cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors',
                      active
                        ? 'border-primary bg-primary-subtle text-primary-light'
                        : 'border-border bg-surface text-muted hover:text-text',
                    )}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <Input
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            leftIcon={<User className="h-4 w-4" />}
          />

          <Input
            label="Email Address"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leftIcon={<Mail className="h-4 w-4" />}
          />

          <Textarea
            label="Bio (Optional)"
            rows={3}
            placeholder="What are you focusing on this season?"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />

          <div className="flex justify-end gap-2.5">
            <Button variant="ghost" onClick={() => navigate(ROUTES.PROFILE)} disabled={isSaving}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              isLoading={isSaving}
              leftIcon={<Save className="h-4 w-4" />}
            >
              Save Profile
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
