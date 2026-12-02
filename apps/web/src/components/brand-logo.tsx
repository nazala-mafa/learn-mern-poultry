import { cn } from "@/lib/utils";

/** Brand image with a separate artwork for the dark theme. Size it with `className`. */
export function BrandLogo({ variant = "mark", className }: { variant?: "mark" | "horizontal"; className?: string }) {
  return (
    <>
      <img src={`/brand/logo-${variant}.webp`} alt="MERN Poultry" className={cn("dark:hidden", className)} />
      <img src={`/brand/logo-${variant}-dark.webp`} alt="MERN Poultry" className={cn("hidden dark:block", className)} />
    </>
  );
}
