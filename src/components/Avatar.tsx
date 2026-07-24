import { colorFromString, initials } from "@/lib/format";
import { cn } from "@/lib/cn";

interface AvatarProps {
  name: string;
  size?: number;
  className?: string;
}

export function Avatar({ name, size = 30, className }: AvatarProps) {
  return (
    <span
      className={cn(
        "grid flex-none place-items-center rounded-full font-extrabold text-white",
        className
      )}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        background: colorFromString(name),
      }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
