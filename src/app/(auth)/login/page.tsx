"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Mail, Lock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useT } from "@/hooks/useT";

const schema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const t = useT();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "admin@crm.test", password: "password123" },
  });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await login(values.email, values.password);
      router.push("/dashboard");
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
            {t("auth.login.brand")}
          </div>
          <div className="text-[11.5px] text-muted">
            {t("auth.login.subtitle")}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <div>
          <label className="mb-1.5 block text-[12.5px] font-semibold" htmlFor="email">
            {t("auth.login.emailLabel")}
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

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="block text-[12.5px] font-semibold" htmlFor="password">
              {t("auth.login.passwordLabel")}
            </label>
            <Link
              href="/forgot-password"
              className="text-[11.5px] font-semibold text-primary"
            >
              {t("auth.login.forgot")}
            </Link>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            icon={<Lock />}
            error={errors.password?.message}
            {...register("password")}
          />
        </div>

        {serverError && (
          <div className="rounded-control bg-[var(--bad-bg)] px-3 py-2 text-[12.5px] font-medium text-bad">
            {serverError}
          </div>
        )}

        <Button type="submit" loading={isSubmitting} className="mt-1 w-full">
          {t("auth.login.submit")}
        </Button>
      </form>

      <p className="mt-5 text-center text-[12.5px] text-muted">
        {t("auth.login.noAccount")}{" "}
        <Link href="/register" className="font-semibold text-primary">
          {t("auth.login.createOne")}
        </Link>
      </p>

      <div className="glass-2 mt-5 rounded-control px-3 py-2.5 text-center text-[11.5px] text-muted">
        {t("auth.login.demo")}{" "}
        <span className="font-semibold text-text">admin@crm.test</span> /{" "}
        <span className="font-semibold text-text">password123</span>
      </div>
    </div>
  );
}
