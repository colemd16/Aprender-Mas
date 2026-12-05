import Link from "next/link";
import type { CountryCode } from "@/domain/countries";
import { Avatar } from "./avatar";

// Their avatar (photo or stock figure, flag in the corner), which opens Settings.
export function SettingsButton({ avatarUrl, country }: { avatarUrl?: string | null; country?: CountryCode | null }) {
  return (
    <Link href="/settings" aria-label="Settings" className="rounded-full transition-transform duration-300 ease-spring hover:scale-105 active:scale-90">
      <Avatar url={avatarUrl} country={country} size={44} />
    </Link>
  );
}
