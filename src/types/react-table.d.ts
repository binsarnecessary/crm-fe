import "@tanstack/react-table";

declare module "@tanstack/react-table" {
  // Augment column meta so `meta: { align: "right" }` type-checks.
  interface ColumnMeta<TData extends unknown, TValue> {
    align?: "left" | "right" | "center";
  }
}
