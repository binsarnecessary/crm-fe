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
import { createProduct, isOfflineError, updateProduct } from "@/lib/services";
import { getErrorMessage } from "@/lib/api";
import type { Product } from "@/types";

const schema = z.object({
  sku: z.string().trim().min(1, "SKU is required."),
  name: z.string().trim().min(1, "Name is required."),
  category: z.string().trim().min(1, "Category is required."),
  price: z.coerce.number().min(0, "Price must be zero or more."),
  stock: z.coerce.number().int("Whole units only.").min(0, "Stock must be zero or more."),
  reorderLevel: z.coerce
    .number()
    .int("Whole units only.")
    .min(0, "Reorder level must be zero or more."),
});

type FormValues = z.infer<typeof schema>;

interface ProductFormModalProps {
  open: boolean;
  onClose: () => void;
  product?: Product | null;
}

export function ProductFormModal({ open, onClose, product }: ProductFormModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const isEdit = Boolean(product);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      sku: "",
      name: "",
      category: "",
      price: 0,
      stock: 0,
      reorderLevel: 0,
    },
  });

  useEffect(() => {
    if (!open) return;
    reset({
      sku: product?.sku ?? "",
      name: product?.name ?? "",
      category: product?.category ?? "",
      price: product?.price ?? 0,
      stock: product?.stock ?? 0,
      reorderLevel: product?.reorderLevel ?? 0,
    });
  }, [open, product, reset]);

  const mutation = useMutation({
    mutationFn: (values: FormValues) =>
      isEdit && product
        ? updateProduct(product.id, values)
        : createProduct(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-summary"] });
      toast(isEdit ? "Product updated." : "Product created.");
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
      title={isEdit ? "Edit product" : "Add product"}
      description={
        isEdit
          ? "Update this product's details."
          : "Add a new product to your inventory."
      }
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" form="product-form" loading={busy}>
            {isEdit ? "Save changes" : "Create product"}
          </Button>
        </>
      }
    >
      <form
        id="product-form"
        onSubmit={handleSubmit(onSubmit)}
        className="flex flex-col gap-3.5"
        noValidate
      >
        <div className="grid grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="prod-sku" className="mb-1.5 block text-[12.5px] font-semibold">
              SKU
            </label>
            <Input
              id="prod-sku"
              placeholder="SKU-1001"
              error={errors.sku?.message}
              {...register("sku")}
            />
          </div>
          <div>
            <label
              htmlFor="prod-category"
              className="mb-1.5 block text-[12.5px] font-semibold"
            >
              Category
            </label>
            <Input
              id="prod-category"
              placeholder="Hardware"
              error={errors.category?.message}
              {...register("category")}
            />
          </div>
        </div>

        <div>
          <label htmlFor="prod-name" className="mb-1.5 block text-[12.5px] font-semibold">
            Name
          </label>
          <Input
            id="prod-name"
            placeholder="Wireless Mouse"
            error={errors.name?.message}
            {...register("name")}
          />
        </div>

        <div className="grid grid-cols-3 gap-3.5">
          <div>
            <label htmlFor="prod-price" className="mb-1.5 block text-[12.5px] font-semibold">
              Price (USD)
            </label>
            <Input
              id="prod-price"
              type="number"
              min={0}
              step="0.01"
              className="tnum"
              error={errors.price?.message}
              {...register("price")}
            />
          </div>
          <div>
            <label htmlFor="prod-stock" className="mb-1.5 block text-[12.5px] font-semibold">
              Stock
            </label>
            <Input
              id="prod-stock"
              type="number"
              min={0}
              step="1"
              className="tnum"
              error={errors.stock?.message}
              {...register("stock")}
            />
          </div>
          <div>
            <label
              htmlFor="prod-reorder"
              className="mb-1.5 block text-[12.5px] font-semibold"
            >
              Reorder ≤
            </label>
            <Input
              id="prod-reorder"
              type="number"
              min={0}
              step="1"
              className="tnum"
              error={errors.reorderLevel?.message}
              {...register("reorderLevel")}
            />
          </div>
        </div>
      </form>
    </Modal>
  );
}
