"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Modal } from "./ui/Modal";
import { Input } from "./ui/Input";
import { Button } from "./ui/Button";
import { useToast } from "@/context/ToastContext";
import { createInvoice, isOfflineError, updateInvoice } from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import { invoiceStatusLabel } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Invoice, InvoiceStatus } from "@/types";

const STATUSES: InvoiceStatus[] = ["DRAFT", "SENT", "PAID", "OVERDUE"];

const schema = z.object({
  number: z.string().trim().min(1, "Invoice number is required."),
  clientName: z.string().trim().min(1, "Client is required."),
  amount: z.coerce.number().min(0, "Amount must be zero or more."),
  status: z.enum(["DRAFT", "SENT", "PAID", "OVERDUE"]),
  dueDate: z.string().trim().min(1, "Due date is required."),
});

type FormValues = z.infer<typeof schema>;

const selectClass = cn(
  "glass-2 w-full rounded-control px-3 py-2.5 text-[13px] text-text outline-none",
  "transition-all focus:ring-2 focus:ring-primary/60"
);

/** ISO string -> yyyy-mm-dd for <input type=date>. */
function toDateInput(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

interface InvoiceFormModalProps {
  open: boolean;
  onClose: () => void;
  invoice?: Invoice | null;
}

export function InvoiceFormModal({ open, onClose, invoice }: InvoiceFormModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEdit = Boolean(invoice);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      number: "",
      clientName: "",
      amount: 0,
      status: "DRAFT",
      dueDate: "",
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      number: invoice?.number ?? "",
      clientName: invoice?.clientName ?? "",
      amount: invoice?.amount ?? 0,
      status: invoice?.status ?? "DRAFT",
      dueDate: toDateInput(invoice?.dueDate),
    });
  }, [open, invoice, reset]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      const payload = {
        number: values.number,
        clientName: values.clientName,
        amount: values.amount,
        status: values.status,
        dueDate: new Date(values.dueDate).toISOString(),
      };
      return isEdit && invoice
        ? updateInvoice(invoice.id, payload)
        : createInvoice(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["finance-summary"] });
      toast(isEdit ? "Invoice updated." : "Invoice created.");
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
      title={isEdit ? "Edit invoice" : "Add invoice"}
      description={
        isEdit
          ? "Update this invoice's details."
          : "Create a new invoice for a client."
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="invoice-form" loading={busy}>
            {isEdit ? "Save changes" : "Create invoice"}
          </Button>
        </>
      }
    >
      <form
        id="invoice-form"
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-3.5"
        noValidate
      >
        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="inv-number" className="mb-1.5 block text-[12.5px] font-semibold">
              Number
            </label>
            <Input
              id="inv-number"
              placeholder="INV-1001"
              error={errors.number?.message}
              {...register("number")}
            />
          </div>
          <div>
            <label htmlFor="inv-amount" className="mb-1.5 block text-[12.5px] font-semibold">
              Amount (USD)
            </label>
            <Input
              id="inv-amount"
              type="number"
              min={0}
              step="0.01"
              className="tnum"
              error={errors.amount?.message}
              {...register("amount")}
            />
          </div>
        </div>

        <div>
          <label htmlFor="inv-client" className="mb-1.5 block text-[12.5px] font-semibold">
            Client
          </label>
          <Input
            id="inv-client"
            placeholder="Acme Inc."
            error={errors.clientName?.message}
            {...register("clientName")}
          />
        </div>

        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="inv-status" className="mb-1.5 block text-[12.5px] font-semibold">
              Status
            </label>
            <select id="inv-status" className={selectClass} {...register("status")}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {invoiceStatusLabel(s)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="inv-due" className="mb-1.5 block text-[12.5px] font-semibold">
              Due date
            </label>
            <Input
              id="inv-due"
              type="date"
              error={errors.dueDate?.message}
              {...register("dueDate")}
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
