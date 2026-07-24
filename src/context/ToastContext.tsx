"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  ReactNode,
} from "react";
import { CheckCircle2, AlertTriangle, Info, XCircle } from "lucide-react";

type ToastKind = "success" | "error" | "info" | "warn";

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

interface ToastContextValue {
  toast: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const dotColor: Record<ToastKind, string> = {
  success: "var(--good)",
  error: "var(--bad)",
  warn: "var(--warn)",
  info: "var(--accent)",
};

const Icon = ({ kind }: { kind: ToastKind }) => {
  const cls = "h-4 w-4";
  const style = { color: dotColor[kind] };
  if (kind === "success") return <CheckCircle2 className={cls} style={style} />;
  if (kind === "error") return <XCircle className={cls} style={style} />;
  if (kind === "warn") return <AlertTriangle className={cls} style={style} />;
  return <Info className={cls} style={style} />;
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const remove = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, kind: ToastKind = "success") => {
      const id = Date.now() + Math.random();
      setItems((prev) => [...prev, { id, message, kind }]);
      setTimeout(() => remove(id), 3200);
    },
    [remove]
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2.5">
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className="glass flex items-center gap-2.5 rounded-control px-4 py-3 text-sm font-semibold shadow-glass-lg animate-toast-in"
          >
            <Icon kind={t.kind} />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a <ToastProvider>");
  return ctx;
}
