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
import { createDeal, fetchContacts, updateDeal } from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import { stageLabel } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Deal, DealStage } from "@/types";

const STAGES: DealStage[] = [
  "LEAD",
  "QUALIFIED",
  "PROPOSAL",
  "NEGOTIATION",
  "WON",
  "LOST",
];

const schema = z.object({
  title: z.string().trim().min(1, "Title is required."),
  contactId: z.string().trim().min(1, "Select a contact."),
  value: z.coerce.number().min(0, "Value must be zero or more."),
  stage: z.enum(["LEAD", "QUALIFIED", "PROPOSAL", "NEGOTIATION", "WON", "LOST"]),
});

type FormValues = z.infer<typeof schema>;

const selectClass = cn(
  "glass-2 w-full rounded-control px-3 py-2.5 text-[13px] text-text outline-none",
  "transition-all focus:ring-2 focus:ring-primary/60"
);

interface DealFormModalProps {
  open: boolean;
  onClose: () => void;
  /** When provided the modal is in edit mode. */
  deal?: Deal | null;
}

export function DealFormModal({ open, onClose, deal }: DealFormModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEdit = Boolean(deal);

  const { data: contactsData, isLoading: contactsLoading } = useQuery({
    queryKey: ["contacts", { forDealForm: true }],
    queryFn: () => fetchContacts({ page: 1, limit: 200 }),
    enabled: open,
  });
  const contacts = contactsData?.data ?? [];

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", contactId: "", value: 0, stage: "LEAD" },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      title: deal?.title ?? "",
      contactId: deal?.contact?.id ?? "",
      value: deal?.value ?? 0,
      stage: deal?.stage ?? "LEAD",
    });
  }, [open, deal, reset]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      isEdit && deal
        ? updateDeal(deal.id, values)
        : createDeal(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["deals"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      toast(isEdit ? "Deal updated." : "Deal created.");
      onClose();
    },
    onError: (err) => toast(getErrorMessage(err), "error"),
  });

  const onSubmit = (values: FormValues) => mutation.mutate(values);

  const busy = isSubmitting || mutation.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit deal" : "Add deal"}
      description={
        isEdit
          ? "Update this deal's details or move its stage."
          : "Create a new deal in your pipeline."
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="deal-form" loading={busy}>
            {isEdit ? "Save changes" : "Create deal"}
          </Button>
        </>
      }
    >
      <form
        id="deal-form"
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-3.5"
        noValidate
      >
        <div>
          <label
            htmlFor="deal-title"
            className="mb-1.5 block text-[12.5px] font-semibold"
          >
            Title
          </label>
          <Input
            id="deal-title"
            placeholder="Enterprise plan renewal"
            error={errors.title?.message}
            {...register("title")}
          />
        </div>

        <div>
          <label
            htmlFor="deal-contact"
            className="mb-1.5 block text-[12.5px] font-semibold"
          >
            Contact
          </label>
          <select
            id="deal-contact"
            className={selectClass}
            disabled={contactsLoading}
            {...register("contactId")}
          >
            <option value="">
              {contactsLoading ? "Loading contacts…" : "Select a contact"}
            </option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.company ? ` · ${c.company}` : ""}
              </option>
            ))}
          </select>
          {errors.contactId?.message && (
            <p className="mt-1 text-xs font-medium text-bad">
              {errors.contactId.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="deal-value"
            className="mb-1.5 block text-[12.5px] font-semibold"
          >
            Value (USD)
          </label>
          <Input
            id="deal-value"
            type="number"
            min={0}
            step="1"
            placeholder="0"
            className="tnum"
            error={errors.value?.message}
            {...register("value")}
          />
        </div>

        <div>
          <label
            htmlFor="deal-stage"
            className="mb-1.5 block text-[12.5px] font-semibold"
          >
            Stage
          </label>
          <select id="deal-stage" className={selectClass} {...register("stage")}>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {stageLabel(s)}
              </option>
            ))}
          </select>
        </div>
      </form>
    </Modal>
  );
}
