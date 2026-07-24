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
import { createContact, updateContact } from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import type { Contact, ContactInput } from "@/types";

const schema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.string().trim().email("Enter a valid email address."),
  company: z.string().trim().optional(),
  phone: z.string().trim().optional(),
});

type FormValues = z.infer<typeof schema>;

interface ContactFormModalProps {
  open: boolean;
  onClose: () => void;
  /** When provided the modal is in edit mode. */
  contact?: Contact | null;
}

export function ContactFormModal({
  open,
  onClose,
  contact,
}: ContactFormModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEdit = Boolean(contact);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", email: "", company: "", phone: "" },
  });

  // Sync form values whenever the target contact (or open state) changes.
  useEffect(() => {
    if (!open) return;
    reset({
      name: contact?.name ?? "",
      email: contact?.email ?? "",
      company: contact?.company ?? "",
      phone: contact?.phone ?? "",
    });
  }, [open, contact, reset]);

  const mutation = useMutation({
    mutationFn: (input: ContactInput) =>
      isEdit && contact
        ? updateContact(contact.id, input)
        : createContact(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      toast(isEdit ? "Contact updated." : "Contact created.");
      onClose();
    },
    onError: (err) => toast(getErrorMessage(err), "error"),
  });

  const onSubmit = (values: FormValues) => {
    mutation.mutate({
      name: values.name,
      email: values.email,
      company: values.company || undefined,
      phone: values.phone || undefined,
    });
  };

  const busy = isSubmitting || mutation.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit contact" : "Add contact"}
      description={
        isEdit
          ? "Update this contact's details."
          : "Create a new contact in your workspace."
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="contact-form" loading={busy}>
            {isEdit ? "Save changes" : "Create contact"}
          </Button>
        </>
      }
    >
      <form
        id="contact-form"
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-3.5"
        noValidate
      >
        <div>
          <label
            htmlFor="contact-name"
            className="mb-1.5 block text-[12.5px] font-semibold"
          >
            Name
          </label>
          <Input
            id="contact-name"
            placeholder="Jane Cooper"
            error={errors.name?.message}
            {...register("name")}
          />
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="mb-1.5 block text-[12.5px] font-semibold"
          >
            Email
          </label>
          <Input
            id="contact-email"
            type="email"
            placeholder="jane@company.com"
            error={errors.email?.message}
            {...register("email")}
          />
        </div>

        <div>
          <label
            htmlFor="contact-company"
            className="mb-1.5 block text-[12.5px] font-semibold"
          >
            Company
          </label>
          <Input
            id="contact-company"
            placeholder="Acme Inc."
            error={errors.company?.message}
            {...register("company")}
          />
        </div>

        <div>
          <label
            htmlFor="contact-phone"
            className="mb-1.5 block text-[12.5px] font-semibold"
          >
            Phone
          </label>
          <Input
            id="contact-phone"
            placeholder="+1 555 000 0000"
            error={errors.phone?.message}
            {...register("phone")}
          />
        </div>
      </form>
    </Modal>
  );
}
