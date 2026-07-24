"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Moon, Sun, LogOut, Lock } from "lucide-react";
import { GlassCard, CardHead } from "@/components/GlassCard";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Avatar } from "@/components/Avatar";
import { RoleBadge } from "@/components/RoleBadge";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useT } from "@/hooks/useT";
import { changePassword } from "@/lib/services";
import { getErrorMessage } from "@/lib/api";

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "This field is required."),
    newPassword: z.string().min(6, "Password must be at least 6 characters."),
    confirm: z.string(),
  })
  .refine((d) => d.newPassword === d.confirm, {
    message: "Passwords do not match.",
    path: ["confirm"],
  });

type PasswordValues = z.infer<typeof passwordSchema>;

function ChangePasswordCard() {
  const t = useT();
  const { toast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordValues>({ resolver: zodResolver(passwordSchema) });

  const onSubmit = async (values: PasswordValues) => {
    setServerError(null);
    try {
      await changePassword(values.currentPassword, values.newPassword);
      toast(t("settings.password.success"), "success");
      reset();
    } catch (err) {
      const message = getErrorMessage(err);
      setServerError(message);
      toast(message, "error");
    }
  };

  return (
    <GlassCard>
      <CardHead title={t("settings.password.title")} sub={t("settings.password.sub")} />
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex max-w-[420px] flex-col gap-4"
        noValidate
      >
        <div>
          <label
            className="mb-1.5 block text-[12.5px] font-semibold"
            htmlFor="currentPassword"
          >
            {t("settings.password.currentLabel")}
          </label>
          <Input
            id="currentPassword"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            icon={<Lock />}
            error={errors.currentPassword?.message}
            {...register("currentPassword")}
          />
        </div>

        <div>
          <label
            className="mb-1.5 block text-[12.5px] font-semibold"
            htmlFor="newPassword"
          >
            {t("settings.password.newLabel")}
          </label>
          <Input
            id="newPassword"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            icon={<Lock />}
            error={errors.newPassword?.message}
            {...register("newPassword")}
          />
        </div>

        <div>
          <label
            className="mb-1.5 block text-[12.5px] font-semibold"
            htmlFor="confirm"
          >
            {t("settings.password.confirmLabel")}
          </label>
          <Input
            id="confirm"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            icon={<Lock />}
            error={errors.confirm?.message}
            {...register("confirm")}
          />
        </div>

        {serverError && (
          <div className="rounded-control bg-[var(--bad-bg)] px-3 py-2 text-[12.5px] font-medium text-bad">
            {serverError}
          </div>
        )}

        <Button type="submit" loading={isSubmitting} className="self-start">
          {t("settings.password.submit")}
        </Button>
      </form>
    </GlassCard>
  );
}

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const t = useT();

  return (
    <>
      <GlassCard>
        <CardHead title={t("settings.profile.title")} sub={t("settings.profile.sub")} />
        {user && (
          <div className="flex items-center gap-3.5">
            <Avatar name={user.name} size={52} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold">{user.name}</span>
                <RoleBadge role={user.role} />
              </div>
              <div className="text-[12.5px] text-muted">{user.email}</div>
            </div>
          </div>
        )}
      </GlassCard>

      <ChangePasswordCard />

      <GlassCard>
        <CardHead
          title={t("settings.appearance.title")}
          sub={t("settings.appearance.sub")}
        />
        <Button variant="outline" onClick={toggle}>
          {theme === "dark" ? <Sun /> : <Moon />}
          {theme === "dark"
            ? t("settings.appearance.switchLight")
            : t("settings.appearance.switchDark")}
        </Button>
      </GlassCard>

      <GlassCard>
        <CardHead
          title={t("settings.language.title")}
          sub={t("settings.language.sub")}
        />
        <LanguageSwitcher />
      </GlassCard>

      <GlassCard>
        <CardHead title={t("settings.session.title")} sub={t("settings.session.sub")} />
        <Button variant="danger" onClick={logout}>
          <LogOut /> {t("common.signOut")}
        </Button>
      </GlassCard>
    </>
  );
}
