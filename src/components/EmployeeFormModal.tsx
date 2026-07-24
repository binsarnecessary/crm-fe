"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Modal } from "./ui/Modal";
import { Input } from "./ui/Input";
import { Button } from "./ui/Button";
import { useToast } from "@/context/ToastContext";
import {
  createEmployee,
  fetchDepartments,
  isOfflineError,
  updateEmployee,
} from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import { employeeStatusLabel } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Employee, EmployeeStatus } from "@/types";

const STATUSES: EmployeeStatus[] = ["ACTIVE", "ON_LEAVE", "TERMINATED"];

const schema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.string().trim().email("Enter a valid email address."),
  position: z.string().trim().min(1, "Position is required."),
  departmentId: z.string().trim().min(1, "Select a department."),
  salary: z.coerce.number().min(0, "Salary must be zero or more."),
  status: z.enum(["ACTIVE", "ON_LEAVE", "TERMINATED"]),
});

type FormValues = z.infer<typeof schema>;

const selectClass = cn(
  "glass-2 w-full rounded-control px-3 py-2.5 text-[13px] text-text outline-none",
  "transition-all focus:ring-2 focus:ring-primary/60"
);

interface EmployeeFormModalProps {
  open: boolean;
  onClose: () => void;
  employee?: Employee | null;
}

export function EmployeeFormModal({
  open,
  onClose,
  employee,
}: EmployeeFormModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEdit = Boolean(employee);

  const { data: departments = [], isLoading: depsLoading } = useQuery({
    queryKey: ["departments"],
    queryFn: fetchDepartments,
    enabled: open,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      position: "",
      departmentId: "",
      salary: 0,
      status: "ACTIVE",
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      name: employee?.name ?? "",
      email: employee?.email ?? "",
      position: employee?.position ?? "",
      departmentId: employee?.department?.id ?? "",
      salary: employee?.salary ?? 0,
      status: employee?.status ?? "ACTIVE",
    });
  }, [open, employee, reset]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      isEdit && employee
        ? updateEmployee(employee.id, values)
        : createEmployee(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
      queryClient.invalidateQueries({ queryKey: ["hr-summary"] });
      toast(isEdit ? "Employee updated." : "Employee created.");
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
      title={isEdit ? "Edit employee" : "Add employee"}
      description={
        isEdit
          ? "Update this employee's record."
          : "Add a new employee to the directory."
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="employee-form" loading={busy}>
            {isEdit ? "Save changes" : "Create employee"}
          </Button>
        </>
      }
    >
      <form
        id="employee-form"
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-3.5"
        noValidate
      >
        <div>
          <label htmlFor="emp-name" className="mb-1.5 block text-[12.5px] font-semibold">
            Name
          </label>
          <Input
            id="emp-name"
            placeholder="Jane Cooper"
            error={errors.name?.message}
            {...register("name")}
          />
        </div>

        <div>
          <label htmlFor="emp-email" className="mb-1.5 block text-[12.5px] font-semibold">
            Email
          </label>
          <Input
            id="emp-email"
            type="email"
            placeholder="jane@company.com"
            error={errors.email?.message}
            {...register("email")}
          />
        </div>

        <div>
          <label htmlFor="emp-position" className="mb-1.5 block text-[12.5px] font-semibold">
            Position
          </label>
          <Input
            id="emp-position"
            placeholder="Software Engineer"
            error={errors.position?.message}
            {...register("position")}
          />
        </div>

        <div>
          <label htmlFor="emp-dept" className="mb-1.5 block text-[12.5px] font-semibold">
            Department
          </label>
          <select
            id="emp-dept"
            className={selectClass}
            disabled={depsLoading}
            {...register("departmentId")}
          >
            <option value="">
              {depsLoading ? "Loading departments…" : "Select a department"}
            </option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          {errors.departmentId?.message && (
            <p className="mt-1 text-xs font-medium text-bad">
              {errors.departmentId.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="emp-salary" className="mb-1.5 block text-[12.5px] font-semibold">
            Salary (USD)
          </label>
          <Input
            id="emp-salary"
            type="number"
            min={0}
            step="1"
            placeholder="0"
            className="tnum"
            error={errors.salary?.message}
            {...register("salary")}
          />
        </div>

        <div>
          <label htmlFor="emp-status" className="mb-1.5 block text-[12.5px] font-semibold">
            Status
          </label>
          <select id="emp-status" className={selectClass} {...register("status")}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {employeeStatusLabel(s)}
              </option>
            ))}
          </select>
        </div>
      </form>
    </Modal>
  );
}
