"use client";

import { useCallback, useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  AlertCircle,
  ChevronDown,
  Clock3,
  CreditCard,
  KeyRound,
  Loader2,
  MessageSquareText,
  Save,
  ShieldCheck,
  Store,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import type {
  AdminAccount,
  AdminSettings,
  MessageTemplates,
} from "@/admin/data/types";
import { getSettings, saveSettings } from "@/admin/data/mockApi";
import {
  EmptyState,
  FormField,
  PageHeader,
  PageLoading,
  StatusBadge,
} from "@/admin/components/ui/Primitives";
import { ConfirmDialog } from "@/admin/components/ui/Modal";
import { useToast } from "@/admin/components/ui/Toast";
import { cn, uid } from "@/admin/utils/format";
import { addLogEntry } from "@/admin/data/activityLog";
import { getAdminName } from "@/admin/utils/auth";

type SectionKey = "turf" | "bkash" | "rules" | "admins" | "templates";

const PLACEHOLDERS = ["{name}", "{date}", "{time}", "{amount}"];

function isBdPhone(value: string): boolean {
  const digits = value.replace(/\D/g, "");
  return /^01[3-9]\d{8}$/.test(digits);
}

function SettingsSection({
  title,
  description,
  icon: Icon,
  children,
  onSave,
  saving,
  error,
  saveLabel = "Save changes",
  defaultOpen = false,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  children: React.ReactNode;
  onSave: () => void;
  saving: boolean;
  error?: string;
  saveLabel?: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="admin-card mb-4 overflow-hidden">
      <button
        type="button"
        className="flex w-full items-start gap-3 p-4 text-left sm:p-5 md:cursor-default"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--admin-accent-soft)] text-[var(--admin-accent)]">
          <Icon size={20} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold text-[var(--admin-text)]">
            {title}
          </span>
          <span className="mt-0.5 block text-sm leading-relaxed text-[var(--admin-muted)]">
            {description}
          </span>
        </span>
        <ChevronDown
          size={19}
          className={cn(
            "mt-2 shrink-0 text-[var(--admin-muted)] transition-transform md:hidden",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      <div className={cn("border-t border-[var(--admin-border)]", !open && "hidden md:block")}>
        <div className="space-y-4 p-4 sm:p-5">
          {error ? (
            <div
              className="rounded-[10px] border border-[var(--admin-rejected-border)] bg-[var(--admin-rejected-bg)] px-3 py-2.5 text-sm font-medium text-[var(--admin-rejected-text)]"
              role="alert"
            >
              {error}
            </div>
          ) : null}
          {children}
        </div>
        <div className="flex justify-end border-t border-[var(--admin-border)] p-4 sm:px-5">
          <button
            type="button"
            className="admin-btn admin-btn-primary admin-btn-block sm:w-auto"
            onClick={onSave}
            disabled={saving}
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
            ) : (
              <Save size={17} aria-hidden="true" />
            )}
            {saving ? "Saving…" : saveLabel}
          </button>
        </div>
      </div>
    </section>
  );
}

export default function SettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [savingSection, setSavingSection] = useState<SectionKey | null>(null);
  const [errors, setErrors] = useState<Partial<Record<SectionKey, string>>>({});
  const [removeTarget, setRemoveTarget] = useState<AdminAccount | null>(null);

  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminUsername, setNewAdminUsername] = useState("");
  const [newAdminRole, setNewAdminRole] =
    useState<AdminAccount["role"]>("Manager");
  const [adminFormError, setAdminFormError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      setSettings(await getSettings());
    } catch {
      setLoadError("Could not load settings. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const mutate = (updater: (current: AdminSettings) => AdminSettings) => {
    setSettings((current) => (current ? updater(current) : current));
  };

  const handleSave = async (
    section: SectionKey,
    label: string,
    validate?: (current: AdminSettings) => string | null,
  ) => {
    if (!settings) return;
    const validationError = validate?.(settings) ?? null;
    if (validationError) {
      setErrors((current) => ({ ...current, [section]: validationError }));
      return;
    }
    setErrors((current) => {
      const next = { ...current };
      delete next[section];
      return next;
    });
    setSavingSection(section);
    try {
      const previousSettings = await getSettings();
      const saved = await saveSettings(settings);
      setSettings(saved);
      if (section !== "admins") {
        const labelBySection: Record<Exclude<SectionKey, "admins">, string> = {
          turf: "turf information",
          bkash: "bKash details",
          rules: "booking rules",
          templates: "message templates",
        };
        const key = section as Exclude<SectionKey, "admins">;
        const beforeValue = JSON.stringify(previousSettings[key]);
        const afterValue = JSON.stringify(saved[key]);
        if (beforeValue !== afterValue) {
          addLogEntry({
            actionType: "Settings",
            description: `${getAdminName()} changed ${labelBySection[key]}.`,
            before: "Previous saved settings",
            after: labelBySection[key],
          });
        }
      }
      toast(`${label} saved.`);
    } catch {
      toast("Could not save settings.", "error");
    } finally {
      setSavingSection(null);
    }
  };

  const addAdmin = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!settings) return;
    setAdminFormError("");
    const name = newAdminName.trim();
    const username = newAdminUsername.trim();
    if (!name) {
      setAdminFormError("Enter the admin's name.");
      return;
    }
    if (!username) {
      setAdminFormError("Enter a username.");
      return;
    }
    if (
      settings.admins.some(
        (admin) => admin.username.toLowerCase() === username.toLowerCase(),
      )
    ) {
      setAdminFormError("That username is already used.");
      return;
    }
    const admin: AdminAccount = {
      id: uid("admin"),
      name,
      username,
      role: newAdminRole,
    };
    mutate((current) => ({
      ...current,
      admins: [...current.admins, admin],
    }));
    setNewAdminName("");
    setNewAdminUsername("");
    setNewAdminRole("Manager");
    addLogEntry({ actionType: "Admin", description: `${getAdminName()} added admin ${admin.name}.`, after: `${admin.name} · ${admin.role}`, searchText: `${admin.name} ${admin.username}` });
    toast("Admin added. Save admin accounts to keep the change.", "info");
  };

  const removeAdmin = () => {
    if (!removeTarget) return;
    addLogEntry({ actionType: "Admin", description: `${getAdminName()} removed admin ${removeTarget.name}.`, before: `${removeTarget.name} · ${removeTarget.role}`, after: "Removed", searchText: `${removeTarget.name} ${removeTarget.username}` });
    mutate((current) => ({
      ...current,
      admins: current.admins.filter((admin) => admin.id !== removeTarget.id),
    }));
    setRemoveTarget(null);
    toast("Admin removed. Save admin accounts to keep the change.", "info");
  };

  const changePassword = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError("");
    if (!currentPassword) {
      setPasswordError("Enter your current password.");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    addLogEntry({ actionType: "Admin", description: `${getAdminName()} changed their demo password.`, before: "Previous password", after: "Password updated" });
    toast("Password updated in this demo. No server was contacted.", "info");
  };

  if (loading) return <PageLoading cards={4} />;

  if (loadError || !settings) {
    return (
      <div>
        <PageHeader title="Settings" />
        <div className="admin-card">
          <EmptyState
            icon={AlertCircle}
            title="Could not load settings"
            description={loadError || "Please refresh the page."}
            action={
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={() => void load()}
              >
                Try again
              </button>
            }
          />
        </div>
      </div>
    );
  }

  const templates: MessageTemplates = settings.templates;

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Turf details, payment instructions, booking rules and the messages you send to customers."
      />

      <SettingsSection
        title="Turf information"
        description="The basic details customers see in messages and on their booking."
        icon={Store}
        defaultOpen
        saving={savingSection === "turf"}
        error={errors.turf}
        onSave={() =>
          void handleSave("turf", "Turf information", (current) => {
            if (!current.turf.name.trim()) return "Enter the turf name.";
            if (!current.turf.address.trim()) return "Enter the turf address.";
            if (!isBdPhone(current.turf.phone)) {
              return "Enter a valid phone number like 01973-613818.";
            }
            if (!current.turf.openingHours.trim()) {
              return "Enter the opening hours.";
            }
            return null;
          })
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Turf name" htmlFor="settings-turf-name" required>
            <input
              id="settings-turf-name"
              className="admin-input"
              value={settings.turf.name}
              onChange={(event) =>
                mutate((current) => ({
                  ...current,
                  turf: { ...current.turf, name: event.target.value },
                }))
              }
            />
          </FormField>
          <FormField
            label="Contact phone"
            htmlFor="settings-turf-phone"
            hint="Customers can tap this number in messages."
            required
          >
            <input
              id="settings-turf-phone"
              type="tel"
              inputMode="tel"
              className="admin-input"
              value={settings.turf.phone}
              onChange={(event) =>
                mutate((current) => ({
                  ...current,
                  turf: { ...current.turf, phone: event.target.value },
                }))
              }
            />
          </FormField>
          <FormField
            label="Address"
            htmlFor="settings-turf-address"
            className="sm:col-span-2"
            required
          >
            <textarea
              id="settings-turf-address"
              className="admin-textarea"
              rows={3}
              value={settings.turf.address}
              onChange={(event) =>
                mutate((current) => ({
                  ...current,
                  turf: { ...current.turf, address: event.target.value },
                }))
              }
            />
          </FormField>
          <FormField
            label="Opening hours"
            htmlFor="settings-turf-hours"
            hint="Display text, for example: 6:00 AM – 3:30 AM"
            required
          >
            <input
              id="settings-turf-hours"
              className="admin-input"
              value={settings.turf.openingHours}
              onChange={(event) =>
                mutate((current) => ({
                  ...current,
                  turf: { ...current.turf, openingHours: event.target.value },
                }))
              }
            />
          </FormField>
        </div>
      </SettingsSection>

      <SettingsSection
        title="bKash details"
        description="The number customers send money to, and the instructions shown when they book."
        icon={CreditCard}
        saving={savingSection === "bkash"}
        error={errors.bkash}
        onSave={() =>
          void handleSave("bkash", "bKash details", (current) => {
            if (!isBdPhone(current.bkash.number)) {
              return "Enter a valid bKash number like 01712-345678.";
            }
            if (!current.bkash.instructions.trim()) {
              return "Enter the payment instructions.";
            }
            return null;
          })
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="bKash number"
            htmlFor="settings-bkash-number"
            required
          >
            <input
              id="settings-bkash-number"
              type="tel"
              inputMode="tel"
              className="admin-input"
              value={settings.bkash.number}
              onChange={(event) =>
                mutate((current) => ({
                  ...current,
                  bkash: { ...current.bkash, number: event.target.value },
                }))
              }
            />
          </FormField>
          <FormField
            label="Account type"
            htmlFor="settings-bkash-type"
            required
          >
            <select
              id="settings-bkash-type"
              className="admin-select"
              value={settings.bkash.accountType}
              onChange={(event) =>
                mutate((current) => ({
                  ...current,
                  bkash: {
                    ...current.bkash,
                    accountType: event.target.value as "Personal" | "Agent",
                  },
                }))
              }
            >
              <option value="Personal">Personal</option>
              <option value="Agent">Agent</option>
            </select>
          </FormField>
          <FormField
            label="Payment instructions"
            htmlFor="settings-bkash-instructions"
            className="sm:col-span-2"
            required
          >
            <textarea
              id="settings-bkash-instructions"
              className="admin-textarea"
              rows={4}
              value={settings.bkash.instructions}
              onChange={(event) =>
                mutate((current) => ({
                  ...current,
                  bkash: {
                    ...current.bkash,
                    instructions: event.target.value,
                  },
                }))
              }
            />
          </FormField>
        </div>

        <div className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card-muted)] p-3.5">
          <p className="text-xs font-semibold uppercase tracking-[0.05em] text-[var(--admin-muted)]">
            Customer preview
          </p>
          <div className="mt-2 rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card)] p-3">
            <p className="text-sm font-semibold text-[var(--admin-text)]">
              Pay with bKash
            </p>
            <p className="mt-1 text-sm text-[var(--admin-muted)]">
              {settings.bkash.number} · {settings.bkash.accountType}
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[var(--admin-text)]">
              {settings.bkash.instructions ||
                "Payment instructions will appear here."}
            </p>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Booking rules"
        description="How long a slot is held and what customers are told about cancellations."
        icon={Clock3}
        saving={savingSection === "rules"}
        error={errors.rules}
        onSave={() =>
          void handleSave("rules", "Booking rules", (current) => {
            const minutes = current.rules.pendingTimeoutMinutes;
            if (!Number.isFinite(minutes) || minutes < 15) {
              return "Pending timeout must be at least 15 minutes.";
            }
            if (minutes > 180) {
              return "Pending timeout looks too long. Use 180 minutes or less.";
            }
            if (!current.rules.cancellationPolicy.trim()) {
              return "Enter the cancellation policy.";
            }
            return null;
          })
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Pending timeout (minutes)"
            htmlFor="settings-timeout"
            hint="Minimum 15 minutes. The slot is held for this long while payment is checked."
            required
          >
            <input
              id="settings-timeout"
              type="number"
              inputMode="numeric"
              min={15}
              max={180}
              className="admin-input"
              value={settings.rules.pendingTimeoutMinutes}
              onChange={(event) =>
                mutate((current) => ({
                  ...current,
                  rules: {
                    ...current.rules,
                    pendingTimeoutMinutes: Number(event.target.value),
                  },
                }))
              }
            />
          </FormField>
          <div className="hidden sm:block" />
          <FormField
            label="Cancellation policy"
            htmlFor="settings-cancellation"
            className="sm:col-span-2"
            required
          >
            <textarea
              id="settings-cancellation"
              className="admin-textarea"
              rows={4}
              value={settings.rules.cancellationPolicy}
              onChange={(event) =>
                mutate((current) => ({
                  ...current,
                  rules: {
                    ...current.rules,
                    cancellationPolicy: event.target.value,
                  },
                }))
              }
            />
          </FormField>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Admin accounts"
        description="People who can sign in to this admin panel."
        icon={Users}
        saving={savingSection === "admins"}
        error={errors.admins}
        saveLabel="Save admin accounts"
        onSave={() =>
          void handleSave("admins", "Admin accounts", (current) => {
            if (current.admins.length === 0) {
              return "Keep at least one admin account.";
            }
            return null;
          })
        }
      >
        <div className="divide-y divide-[var(--admin-border)] rounded-[10px] border border-[var(--admin-border)]">
          {settings.admins.map((admin) => (
            <div
              key={admin.id}
              className="flex items-center justify-between gap-3 px-3.5 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[var(--admin-text)]">
                  {admin.name}
                </p>
                <p className="mt-0.5 text-xs text-[var(--admin-muted)]">
                  @{admin.username}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <StatusBadge
                  tone={admin.role === "Owner" ? "confirmed" : "regular"}
                >
                  {admin.role}
                </StatusBadge>
                <button
                  type="button"
                  className="admin-icon-btn admin-icon-btn-sm text-[var(--admin-rejected-text)]"
                  onClick={() => setRemoveTarget(admin)}
                  aria-label={`Remove ${admin.name}`}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
        <p className="text-xs text-[var(--admin-muted)]">
          Add or remove an account, then use Save admin accounts at the bottom
          of this section.
        </p>

        <form
          className="rounded-[10px] border border-[var(--admin-border)] bg-[var(--admin-card-muted)] p-3.5"
          onSubmit={addAdmin}
          noValidate
        >
          <p className="text-sm font-semibold text-[var(--admin-text)]">
            Add admin
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <FormField label="Name" htmlFor="new-admin-name" required>
              <input
                id="new-admin-name"
                className="admin-input"
                placeholder="Full name"
                value={newAdminName}
                onChange={(event) => {
                  setNewAdminName(event.target.value);
                  setAdminFormError("");
                }}
              />
            </FormField>
            <FormField label="Username" htmlFor="new-admin-username" required>
              <input
                id="new-admin-username"
                className="admin-input"
                placeholder="e.g. rafiq"
                value={newAdminUsername}
                onChange={(event) => {
                  setNewAdminUsername(event.target.value);
                  setAdminFormError("");
                }}
              />
            </FormField>
            <FormField label="Role" htmlFor="new-admin-role" required>
              <select
                id="new-admin-role"
                className="admin-select"
                value={newAdminRole}
                onChange={(event) =>
                  setNewAdminRole(event.target.value as AdminAccount["role"])
                }
              >
                <option value="Manager">Manager</option>
                <option value="Owner">Owner</option>
              </select>
            </FormField>
          </div>
          {adminFormError ? (
            <p className="admin-error-text" role="alert">
              {adminFormError}
            </p>
          ) : null}
          <button
            type="submit"
            className="admin-btn admin-btn-secondary admin-btn-sm mt-3"
          >
            <UserPlus size={16} aria-hidden="true" />
            Add admin
          </button>
        </form>

        <form
          className="rounded-[10px] border border-[var(--admin-border)] p-3.5"
          onSubmit={changePassword}
          noValidate
        >
          <div className="flex items-center gap-2">
            <KeyRound size={17} className="text-[var(--admin-accent)]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[var(--admin-text)]">
              Change password
            </p>
          </div>
          <p className="mt-1 text-xs text-[var(--admin-muted)]">
            Demo only. This does not change a real server password.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <FormField label="Current password" htmlFor="current-password" required>
              <input
                id="current-password"
                type="password"
                autoComplete="current-password"
                className="admin-input"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </FormField>
            <FormField label="New password" htmlFor="new-password" required>
              <input
                id="new-password"
                type="password"
                autoComplete="new-password"
                className="admin-input"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </FormField>
            <FormField label="Confirm password" htmlFor="confirm-password" required>
              <input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                className="admin-input"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </FormField>
          </div>
          {passwordError ? (
            <p className="admin-error-text" role="alert">
              {passwordError}
            </p>
          ) : null}
          <button
            type="submit"
            className="admin-btn admin-btn-secondary admin-btn-sm mt-3"
          >
            <ShieldCheck size={16} aria-hidden="true" />
            Update password
          </button>
        </form>
      </SettingsSection>

      <SettingsSection
        title="Message templates"
        description="Used by the Copy message button on pending payments."
        icon={MessageSquareText}
        saving={savingSection === "templates"}
        error={errors.templates}
        onSave={() =>
          void handleSave("templates", "Message templates", (current) => {
            if (!current.templates.confirmation.trim()) {
              return "Enter the confirmation message.";
            }
            if (!current.templates.rejection.trim()) {
              return "Enter the rejection message.";
            }
            return null;
          })
        }
      >
        <div className="rounded-[10px] border border-dashed border-[var(--admin-border-strong)] bg-[var(--admin-card-muted)] p-3 text-xs leading-relaxed text-[var(--admin-muted)]">
          Available placeholders:{" "}
          <span className="ml-1 inline-flex flex-wrap gap-1 align-middle">
            {PLACEHOLDERS.map((placeholder) => (
              <code
                key={placeholder}
                className="rounded bg-[var(--admin-card)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--admin-text)]"
              >
                {placeholder}
              </code>
            ))}
          </span>
        </div>
        <FormField
          label="Confirmation message"
          htmlFor="settings-template-confirm"
          required
        >
          <textarea
            id="settings-template-confirm"
            className="admin-textarea"
            rows={4}
            value={templates.confirmation}
            onChange={(event) =>
              mutate((current) => ({
                ...current,
                templates: {
                  ...current.templates,
                  confirmation: event.target.value,
                },
              }))
            }
          />
        </FormField>
        <FormField
          label="Rejection message"
          htmlFor="settings-template-reject"
          required
        >
          <textarea
            id="settings-template-reject"
            className="admin-textarea"
            rows={4}
            value={templates.rejection}
            onChange={(event) =>
              mutate((current) => ({
                ...current,
                templates: {
                  ...current.templates,
                  rejection: event.target.value,
                },
              }))
            }
          />
        </FormField>
      </SettingsSection>

      <p className="pt-1 text-center text-xs leading-relaxed text-[var(--admin-faint)]">
        Settings are saved in this browser for the demo. Connect the mock API
        functions to your backend to keep real data.
      </p>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => setRemoveTarget(null)}
        onConfirm={removeAdmin}
        title={removeTarget ? `Remove ${removeTarget.name}?` : "Remove admin?"}
        description="They will no longer appear in the admin account list after you save."
        confirmLabel="Remove admin"
        requireReason
        reasonLabel="Why are you removing this admin?"
      />
    </div>
  );
}
