import Image from "next/image";
import { flag, type CountryCode } from "@/domain/countries";
import { cn } from "./cn";

// The stock figure, for someone without a photo.
function Person() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-full">
      <rect width="24" height="24" fill="#e7e9ff" />
      <circle cx="12" cy="9.6" r="4.1" fill="#9aa5ff" />
      <path d="M3.6 24c0-5 3.8-8.4 8.4-8.4s8.4 3.4 8.4 8.4z" fill="#9aa5ff" />
    </svg>
  );
}

// A person: their photo (or the stock figure) in a circle, with the flag of where
// they're from in the corner.
export function Avatar({ url, country, size = 44, className }: { url?: string | null; country?: CountryCode | null; size?: number; className?: string }) {
  const badge = Math.round(size * 0.44);
  return (
    <span className={cn("relative inline-grid flex-none", className)} style={{ width: size, height: size }}>
      <span className="overflow-hidden rounded-full border-2 border-white bg-white shadow-[0_6px_16px_-8px_rgb(20_24_60/0.4)]">
        {url ? (
          <Image
            src={url}
            alt=""
            width={size}
            height={size}
            // A photo just picked is shown from the device before it's uploaded.
            unoptimized={url.startsWith("blob:")}
            className="size-full object-cover"
          />
        ) : (
          <Person />
        )}
      </span>
      {country && (
        <span
          aria-hidden="true"
          className="absolute -right-1 -bottom-1 grid place-items-center rounded-full bg-white leading-none shadow-[0_2px_6px_rgb(20_24_60/0.25)] ring-2 ring-ground"
          style={{ width: badge, height: badge, fontSize: Math.round(badge * 0.68) }}
        >
          {flag(country)}
        </span>
      )}
    </span>
  );
}
