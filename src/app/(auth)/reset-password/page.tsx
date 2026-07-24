"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Lock, ArrowLeft, Loader2 } from "lucide-react";
import { resetPassword } from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useT } from "@/hooks/useT";

const schema = z
  .object({
    newPassword: z.string().min(6, "Password must be at least 6 characters."),
    confirm: z.string(),
  })
  .refine((d) => d.newPassword === d.confirm, {
    message: "Passwords do not match.",
    path: ["confirm"],
  });

type FormValues = z.infer<typeof schema>;

function ResetPasswordForm() {
  const t = useT();
  const router = useRouter();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await resetPassword(token, values.newPassword);
      toast(t("auth.reset.success"), "success");
      router.push("/login");
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <div className="glass-card w-full max-w-[400px] p-7 animate-fade-in">
      <div className="mb-6 flex items-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-control bg-primary text-lg font-extrabold text-primary-fg">
          N
        </span>
        <div>
          <div className="text-lg font-extrabold tracking-[-0.02em]">
            {t("auth.reset.title")}
          </div>
          <div className="text-[11.5px] text-muted">
            {t("auth.reset.subtitle")}
          </div>
        </div>
      </div>

      {!token ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-control bg-[var(--bad-bg)] px-3 py-2 text-[12.5px] font-medium text-bad">
            {t("auth.reset.missingToken")}
          </div>
          <Link href="/forgot-password">
            <Button variant="outline" className="w-full">
              {t("auth.reset.requestNew")}
            </Button>
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex flex-col gap-4"
          noValidate
        >
          <div>
            <label
              className="mb-1.5 block text-[12.5px] font-semibold"
              htmlFor="newPassword"
            >
              {t("auth.reset.newLabel")}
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
              {t("auth.reset.confirmLabel")}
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

          <Button type="submit" loading={isSubmitting} className="mt-1 w-full">
            {t("auth.reset.submit")}
          </Button>
        </form>
      )}

      <Link
        href="/login"
        className="mt-5 flex items-center justify-center gap-1.5 text-[12.5px] font-semibold text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> {t("auth.reset.back")}
      </Link>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="glass-card grid w-full max-w-[400px] place-items-center p-7">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
