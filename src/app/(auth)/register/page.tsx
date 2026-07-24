"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { User as UserIcon, Mail, Lock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getErrorMessage } from "@/lib/api";
import { useToast } from "@/context/ToastContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useT } from "@/hooks/useT";

const schema = z
  .object({
    name: z.string().min(2, "Enter your full name."),
    email: z.string().email("Enter a valid email address."),
    password: z.string().min(6, "Password must be at least 6 characters."),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords do not match.",
    path: ["confirm"],
  });

type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerUser, login } = useAuth();
  const { toast } = useToast();
  const t = useT();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await registerUser(values.name, values.email, values.password);
      toast(t("auth.register.created"));
      await login(values.email, values.password);
      router.push("/dashboard");
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <div className="glass-card w-full max-w-[420px] p-7 animate-fade-in">
      <div className="mb-6 flex items-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-control bg-primary text-lg font-extrabold text-primary-fg">
          N
        </span>
        <div>
          <div className="text-lg font-extrabold tracking-[-0.02em]">
            {t("auth.register.title")}
          </div>
          <div className="text-[11.5px] text-muted">
            {t("auth.register.subtitle")}
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <div>
          <label className="mb-1.5 block text-[12.5px] font-semibold" htmlFor="name">
            {t("auth.register.nameLabel")}
          </label>
          <Input
            id="name"
            placeholder="Jane Doe"
            icon={<UserIcon />}
            error={errors.name?.message}
            {...register("name")}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-[12.5px] font-semibold" htmlFor="email">
            {t("auth.register.emailLabel")}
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

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[12.5px] font-semibold" htmlFor="password">
              {t("auth.register.passwordLabel")}
            </label>
            <Input
              id="password"
              type="password"
              autoComplete="new-password"
              placeholder="••••••••"
              icon={<Lock />}
              error={errors.password?.message}
              {...register("password")}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-[12.5px] font-semibold" htmlFor="confirm">
              {t("auth.register.confirmLabel")}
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
        </div>

        {serverError && (
          <div className="rounded-control bg-[var(--bad-bg)] px-3 py-2 text-[12.5px] font-medium text-bad">
            {serverError}
          </div>
        )}

        <Button type="submit" loading={isSubmitting} className="mt-1 w-full">
          {t("auth.register.submit")}
        </Button>
      </form>

      <p className="mt-5 text-center text-[12.5px] text-muted">
        {t("auth.register.haveAccount")}{" "}
        <Link href="/login" className="font-semibold text-primary">
          {t("auth.register.signIn")}
        </Link>
      </p>
    </div>
  );
}
