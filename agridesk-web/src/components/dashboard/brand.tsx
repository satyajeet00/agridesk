import { Leaf } from "lucide-react";

export function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-8 w-8" : "h-9 w-9";
  return (
    <div className={`${box} flex shrink-0 items-center justify-center rounded-lg bg-primary`}>
      <Leaf className="h-[55%] w-[55%] text-primary-foreground" aria-hidden />
    </div>
  );
}
