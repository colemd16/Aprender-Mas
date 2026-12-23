import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";

type Variant = "primary" | "secondary" | "ink" | "white" | "ghost";
type Size = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2.5 font-semibold no-underline cursor-pointer select-none " +
  "transition-[transform,filter] duration-200 ease-spring hover:-translate-y-px hover:brightness-110 active:scale-[0.96] " +
  "disabled:cursor-default disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:brightness-100";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white glow-accent",
  secondary: "border border-white bg-white/70 text-fg shadow-[0_8px_20px_-12px_rgb(20_24_60/0.3)] backdrop-blur-xl",
  ink: "bg-fg text-white shadow-[0_12px_24px_-12px_rgb(13_15_20/0.6)]",
  white: "bg-white text-accent-strong", // on a color card
  ghost: "bg-transparent text-fg-soft hover:text-fg",
};

const sizes: Record<Size, string> = {
  md: "h-12 px-5 rounded-full text-[15px] font-bold",
  lg: "h-14 px-7 rounded-full text-base font-bold",
};

type Common = { variant?: Variant; size?: Size; className?: string; children: ReactNode };

export function buttonClasses({ variant = "primary", size = "md", className }: Omit<Common, "children">) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({ variant, size, className, ...props }: Common & ComponentProps<"button">) {
  return <button type="button" className={buttonClasses({ variant, size, className })} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }: Common & ComponentProps<typeof Link>) {
  return <Link className={buttonClasses({ variant, size, className })} {...props} />;
}
