import React, { useId, useRef, useState } from 'react';
import { Lock, Palette, ShieldCheck, Users } from 'lucide-react';
import { Button } from '../../../components/common/AppButton';
import { FormField, TextInput } from '../../../components/common/AppInput';
import { ThemeSelector } from '../../../components/common/ThemeToggle';
import { focusFirstInvalidControl, isValidEmailFormat } from '../../../utils/validation';
import {
  ADMIN_ROLE_LABELS,
  ADMIN_ROLE_VALUES,
  hasPermission,
  type AccountStatus,
  type AdminRole,
  type AdminUser,
} from '../../../types';

interface SettingsTabProps {
  currentAdmin: AdminUser;
  teamAdmins: AdminUser[];
  teamLoading: boolean;
  profileForm: { name: string; email: string; password: string };
  profileBusy: boolean;
  onProfileChange: (next: { name: string; email: string; password: string }) => void;
  onUpdateProfile: () => Promise<void>;
  newAdminForm: { name: string; email: string; password: string; role: AdminRole };
  createBusy: boolean;
  onNewAdminChange: (next: {
    name: string;
    email: string;
    password: string;
    role: AdminRole;
  }) => void;
  onCreateAdmin: () => Promise<void>;
  onUpdateAdminAccess: (
    targetId: number,
    patch: { role?: AdminRole; status?: AccountStatus }
  ) => Promise<void>;
}

export function SettingsTab({
  currentAdmin,
  teamAdmins,
  teamLoading,
  profileForm,
  profileBusy,
  onProfileChange,
  onUpdateProfile,
  newAdminForm,
  createBusy,
  onNewAdminChange,
  onCreateAdmin,
  onUpdateAdminAccess,
}: SettingsTabProps) {
  const roleSelectId = useId();
  const [profTouched, setProfTouched] = useState<Record<string, boolean>>({});
  const [profSubmitted, setProfSubmitted] = useState(false);
  const [newTouched, setNewTouched] = useState<Record<string, boolean>>({});
  const [newSubmitted, setNewSubmitted] = useState(false);
  const profFormRef = useRef<HTMLFormElement>(null);
  const newFormRef = useRef<HTMLFormElement>(null);

  const canManageAdmins = hasPermission(currentAdmin.permissions, 'admins:manage');

  const profErrors = {
    name: profileForm.name.trim().length < 2 ? 'Name must be at least 2 characters.' : '',
    email: !isValidEmailFormat(profileForm.email) ? 'Enter a valid email address.' : '',
    password:
      profileForm.password.length > 0 && profileForm.password.length < 6
        ? 'New password must be at least 6 characters.'
        : '',
  };

  const newErrors = {
    name: newAdminForm.name.trim().length < 2 ? 'Full name is required.' : '',
    email: !isValidEmailFormat(newAdminForm.email) ? 'Enter a valid email address.' : '',
    password:
      newAdminForm.password.length < 6 ? 'Password must be at least 6 characters.' : '',
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfSubmitted(true);
    if (profErrors.name || profErrors.email || profErrors.password) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(profFormRef.current));
      return;
    }
    await onUpdateProfile();
    setProfSubmitted(false);
    setProfTouched({});
  };

  const handleNewAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewSubmitted(true);
    if (newErrors.name || newErrors.email || newErrors.password) {
      window.requestAnimationFrame(() => focusFirstInvalidControl(newFormRef.current));
      return;
    }
    await onCreateAdmin();
    setNewSubmitted(false);
    setNewTouched({});
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          ref={profFormRef}
          noValidate
          onSubmit={handleProfileSubmit}
          className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[var(--accent-text)]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[var(--text-main)]">
                Operator Profile
              </h2>
            </div>
            <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-[var(--accent-text)]">
              {ADMIN_ROLE_LABELS[currentAdmin.role] || currentAdmin.role}
            </span>
          </div>

          <FormField
            label="Name"
            required
            error={profSubmitted || profTouched.name ? profErrors.name : ''}
          >
            {(props) => (
              <TextInput
                {...props}
                type="text"
                autoComplete="name"
                value={profileForm.name}
                onChange={(e) => onProfileChange({ ...profileForm, name: e.target.value })}
                onBlur={() => setProfTouched((p) => ({ ...p, name: true }))}
              />
            )}
          </FormField>

          <FormField
            label="Email"
            required
            error={profSubmitted || profTouched.email ? profErrors.email : ''}
          >
            {(props) => (
              <TextInput
                {...props}
                type="email"
                autoComplete="email"
                value={profileForm.email}
                onChange={(e) => onProfileChange({ ...profileForm, email: e.target.value })}
                onBlur={() => setProfTouched((p) => ({ ...p, email: true }))}
              />
            )}
          </FormField>

          <FormField
            label="New Password"
            hint="Leave blank to keep your current password (min 6 chars if changing)."
            error={profSubmitted || profTouched.password ? profErrors.password : ''}
          >
            {(props) => (
              <TextInput
                {...props}
                type="password"
                autoComplete="new-password"
                value={profileForm.password}
                onChange={(e) => onProfileChange({ ...profileForm, password: e.target.value })}
                onBlur={() => setProfTouched((p) => ({ ...p, password: true }))}
              />
            )}
          </FormField>

          <Button type="submit" loading={profileBusy}>
            {profileBusy ? 'Saving...' : 'Save Profile'}
          </Button>
        </form>

        {canManageAdmins ? (
          <form
            ref={newFormRef}
            noValidate
            onSubmit={handleNewAdminSubmit}
            className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
          >
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-[var(--accent-text)]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[var(--text-main)]">
                Create Admin Operator
              </h2>
            </div>

            <FormField
              label="Full Name"
              required
              error={newSubmitted || newTouched.name ? newErrors.name : ''}
            >
              {(props) => (
                <TextInput
                  {...props}
                  type="text"
                  value={newAdminForm.name}
                  onChange={(e) => onNewAdminChange({ ...newAdminForm, name: e.target.value })}
                  onBlur={() => setNewTouched((p) => ({ ...p, name: true }))}
                />
              )}
            </FormField>

            <FormField
              label="Operator Email"
              required
              error={newSubmitted || newTouched.email ? newErrors.email : ''}
            >
              {(props) => (
                <TextInput
                  {...props}
                  type="email"
                  value={newAdminForm.email}
                  onChange={(e) => onNewAdminChange({ ...newAdminForm, email: e.target.value })}
                  onBlur={() => setNewTouched((p) => ({ ...p, email: true }))}
                />
              )}
            </FormField>

            <div className="space-y-1.5">
              <label
                htmlFor={roleSelectId}
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]"
              >
                RBAC Role
              </label>
              <select
                id={roleSelectId}
                value={newAdminForm.role}
                onChange={(e) =>
                  onNewAdminChange({ ...newAdminForm, role: e.target.value as AdminRole })
                }
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-sm text-[var(--text-main)]"
              >
                {ADMIN_ROLE_VALUES.map((r) => (
                  <option key={r} value={r}>
                    {ADMIN_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>

            <FormField
              label="Temporary Password"
              hint="Minimum 6 characters."
              required
              error={newSubmitted || newTouched.password ? newErrors.password : ''}
            >
              {(props) => (
                <TextInput
                  {...props}
                  type="password"
                  autoComplete="new-password"
                  value={newAdminForm.password}
                  onChange={(e) => onNewAdminChange({ ...newAdminForm, password: e.target.value })}
                  onBlur={() => setNewTouched((p) => ({ ...p, password: true }))}
                />
              )}
            </FormField>

            <Button type="submit" loading={createBusy}>
              {createBusy ? 'Provisioning...' : 'Provision Operator'}
            </Button>
          </form>
        ) : (
          <div className="flex flex-col justify-center space-y-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-center gap-2 text-[var(--text-muted)]">
              <Lock className="h-4 w-4" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[var(--text-main)]">
                Role Permissions
              </h2>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              Signed in as <strong className="text-[var(--text-main)]">{ADMIN_ROLE_LABELS[currentAdmin.role]}</strong>.
              Granted permissions:{' '}
              <span className="font-mono">{currentAdmin.permissions.join(', ')}</span>.
            </p>
          </div>
        )}
      </div>

      {canManageAdmins && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-[var(--text-main)]">
              Team Access & RBAC Controls
            </h2>
            <span className="font-mono text-xs text-[var(--text-muted)]">
              {teamLoading ? 'Loading...' : `${teamAdmins.length} operator(s)`}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <th scope="col" className="px-4 py-2.5">Operator</th>
                  <th scope="col" className="px-4 py-2.5">Role</th>
                  <th scope="col" className="px-4 py-2.5">Status</th>
                  <th scope="col" className="px-4 py-2.5 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {teamAdmins.map((member) => {
                  const isSelf = member.id === currentAdmin.id;
                  const isSuspended = member.status === 'suspended';
                  return (
                    <tr key={member.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[var(--text-main)]">
                          {member.name} {isSelf ? '(You)' : ''}
                        </p>
                        <p className="text-xs text-[var(--text-muted)]">{member.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          aria-label={`Role for ${member.name}`}
                          disabled={isSelf}
                          value={member.role}
                          onChange={(e) =>
                            onUpdateAdminAccess(member.id, { role: e.target.value as AdminRole })
                          }
                          className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-main)] disabled:opacity-60"
                        >
                          {ADMIN_ROLE_VALUES.map((r) => (
                            <option key={r} value={r}>
                              {ADMIN_ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            isSuspended
                              ? 'bg-[var(--danger-bg)] text-[var(--danger-text)]'
                              : 'bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          }`}
                        >
                          {isSuspended ? 'Suspended' : 'Active'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateAdminAccess(member.id, {
                                status: isSuspended ? 'active' : 'suspended',
                              })
                            }
                            className="rounded-lg border border-[var(--border-strong)] px-2.5 py-1 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-muted)]"
                          >
                            {isSuspended ? 'Activate' : 'Suspend'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="max-w-xl space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex items-center gap-2">
          <Palette className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
          <h2 className="font-display text-base font-semibold text-[var(--text-main)]">
            Console Theme
          </h2>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          Choose system automatic theme detection or force Light / Dark mode.
        </p>
        <ThemeSelector />
      </div>
    </div>
  );
}
