import { ReactNode } from "react";
import { Inbox } from "lucide-react";

export function EmptyState({
  title,
  message,
  icon,
}: {
  title: string;
  message?: string;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-4 py-10 text-center">
      <span className="grid h-11 w-11 place-items-center rounded-full bg-surface-2 text-muted [&_svg]:h-5 [&_svg]:w-5">
        {icon ?? <Inbox />}
      </span>
      <div className="text-[13.5px] font-bold">{title}</div>
      {message && <div className="max-w-xs text-[12px] text-muted">{message}</div>}
    </div>
  );
}
