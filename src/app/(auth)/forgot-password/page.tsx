"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail, ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";
import { forgotPassword } from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useT } from "@/hooks/useT";

const schema = z.object({
  email: z.string().email("Enter a valid email address."),
});

type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const t = useT();
  const [serverError, setServerError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [resetUrl, setResetUrl] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      const res = await forgotPassword(values.email);
      setResetUrl(res.resetUrl ?? null);
      setSentTo(values.email);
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
            {t("auth.forgot.title")}
          </div>
          <div className="text-[11.5px] text-muted">
            {t("auth.forgot.subtitle")}
          </div>
        </div>
      </div>

      {sentTo ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-2.5 rounded-control bg-[var(--good-bg)] px-3 py-3">
            <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-good" />
            <div>
              <div className="text-[13px] font-bold text-good">
                {t("auth.forgot.successTitle")}
              </div>
              <div className="mt-0.5 text-[12px] text-muted">
                {t("auth.forgot.successBody", { email: sentTo })}
              </div>
            </div>
          </div>

          {resetUrl && (
            <a href={resetUrl}>
              <Button variant="outline" className="w-full">
                <ExternalLink /> {t("auth.forgot.openLink")}
              </Button>
            </a>
          )}

          <Link
            href="/login"
            className="flex items-center justify-center gap-1.5 text-[12.5px] font-semibold text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {t("auth.forgot.back")}
          </Link>
        </div>
      ) : (
        <>
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
            noValidate
          >
            <div>
              <label
                className="mb-1.5 block text-[12.5px] font-semibold"
                htmlFor="email"
              >
                {t("auth.forgot.emailLabel")}
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                icon={<Mail />}
                error={errors.email?.message}
                {...register("email")}
              />
            </div>

            {serverError && (
              <div className="rounded-control bg-[var(--bad-bg)] px-3 py-2 text-[12.5px] font-medium text-bad">
                {serverError}
              </div>
            )}

            <Button type="submit" loading={isSubmitting} className="mt-1 w-full">
              {t("auth.forgot.submit")}
            </Button>
          </form>

          <Link
            href="/login"
            className="mt-5 flex items-center justify-center gap-1.5 text-[12.5px] font-semibold text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {t("auth.forgot.back")}
          </Link>
        </>
      )}
    </div>
  );
}
