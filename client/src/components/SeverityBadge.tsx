import { cn } from "@/lib/utils";

interface SeverityBadgeProps {
  level: number;
  className?: string;
}

export function SeverityBadge({ level, className }: SeverityBadgeProps) {
  const getStyles = (l: number) => {
    if (l >= 4) return "bg-red-100 text-red-700 border-red-200";
    if (l === 3) return "bg-orange-100 text-orange-700 border-orange-200";
    if (l === 2) return "bg-yellow-100 text-yellow-700 border-yellow-200";
    return "bg-green-100 text-green-700 border-green-200";
  };

  return (
    <span className={cn(
      "inline-flex h-6 w-6 items-center justify-center rounded-full border text-xs font-bold",
      getStyles(level),
      className
    )}>
      {level}
    </span>
  );
}
