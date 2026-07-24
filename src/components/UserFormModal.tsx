"use client";

import { useEffect, useMemo } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Modal } from "./ui/Modal";
import { Input } from "./ui/Input";
import { Button } from "./ui/Button";
import { useToast } from "@/context/ToastContext";
import { createUser, isOfflineError, updateUser } from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import { cn } from "@/lib/cn";
import type { Role, User } from "@/types";

const ROLES: Role[] = ["ADMIN", "MANAGER", "STAFF"];

interface FormValues {
  name: string;
  email: string;
  password: string;
  role: Role;
}

const selectClass = cn(
  "glass-2 w-full rounded-control px-3 py-2.5 text-[13px] text-text outline-none",
  "transition-all focus:ring-2 focus:ring-primary/60"
);

interface UserFormModalProps {
  open: boolean;
  onClose: () => void;
  /** When provided the modal is in edit mode (name + role only). */
  user?: User | null;
}

export function UserFormModal({ open, onClose, user }: UserFormModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEdit = Boolean(user);

  const schema = useMemo(
    () =>
      z.object({
        name: z.string().trim().min(1, "Name is required."),
        email: isEdit
          ? z.string().optional()
          : z.string().trim().email("Enter a valid email address."),
        password: isEdit
          ? z.string().optional()
          : z.string().min(8, "Password must be at least 8 characters."),
        role: z.enum(["ADMIN", "MANAGER", "STAFF"]),
      }),
    [isEdit]
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues: { name: "", email: "", password: "", role: "STAFF" },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      name: user?.name ?? "",
      email: user?.email ?? "",
      password: "",
      role: user?.role ?? "STAFF",
    });
  }, [open, user, reset]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      isEdit && user
        ? updateUser(user.id, { name: values.name, role: values.role })
        : createUser({
            name: values.name,
            email: values.email,
            password: values.password,
            role: values.role,
          }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      toast(isEdit ? "User updated." : "User created.");
      onClose();
    },
    onError: (err) =>
      toast(
        isOfflineError(err)
          ? "Mode demo: perubahan tidak tersimpan."
          : getErrorMessage(err),
        "error"
      ),
  });

  const onSubmit = (values: FormValues) => mutation.mutate(values);
  const busy = isSubmitting || mutation.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit user" : "Add user"}
      description={
        isEdit
          ? "Update this user's name or role."
          : "Invite a new user to the workspace."
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="user-form" loading={busy}>
            {isEdit ? "Save changes" : "Create user"}
          </Button>
        </>
      }
    >
      <form
        id="user-form"
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-3.5"
        noValidate
      >
        <div>
          <label
            htmlFor="user-name"
            className="mb-1.5 block text-[12.5px] font-semibold"
          >
            Name
          </label>
          <Input
            id="user-name"
            placeholder="Jane Cooper"
            error={errors.name?.message}
            {...register("name")}
          />
        </div>

        {!isEdit && (
          <>
            <div>
              <label
                htmlFor="user-email"
                className="mb-1.5 block text-[12.5px] font-semibold"
              >
                Email
              </label>
              <Input
                id="user-email"
                type="email"
                placeholder="jane@company.com"
                error={errors.email?.message}
                {...register("email")}
              />
            </div>

            <div>
              <label
                htmlFor="user-password"
                className="mb-1.5 block text-[12.5px] font-semibold"
              >
                Password
              </label>
              <Input
                id="user-password"
                type="password"
                placeholder="At least 8 characters"
                error={errors.password?.message}
                {...register("password")}
              />
            </div>
          </>
        )}

        <div>
          <label
            htmlFor="user-role"
            className="mb-1.5 block text-[12.5px] font-semibold"
          >
            Role
          </label>
          <select id="user-role" className={selectClass} {...register("role")}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r.charAt(0) + r.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </div>
      </form>
    </Modal>
  );
}
