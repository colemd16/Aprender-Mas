import Link from "next/link";

// The mark: a lowercase m in one stroke, its last leg dripping into a tangerine drop,
// in an ultramarine squircle. The same drawing as the app icon (scripts/generate-icons.mjs).
export function Mark({ size = 26 }: { size?: number }) {
  return (
    <span
      aria-hidden="true"
      className="grid flex-none place-items-center overflow-hidden rounded-[30%] bg-[linear-gradient(150deg,#5b6bff,#3346ff_48%,#2230d4)] shadow-[0_6px_16px_rgb(51_70_255/0.35),inset_0_1px_1px_rgb(255_255_255/0.35)]"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox="0 40 1024 1024">
        <path
          d="M290 730 V470 a111 111 0 0 1 222 0 V730 M512 470 a111 111 0 0 1 222 0 V610"
          fill="none"
          stroke="#fff"
          strokeWidth="118"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M734 706 C756 742 794 770 794 806 a60 60 0 0 1 -120 0 C674 770 712 742 734 706 Z" fill="#ff8a5c" />
      </svg>
    </span>
  );
}

export function Wordmark() {
  return (
    <Link href="/" className="flex items-center gap-2.5 text-[17px] font-extrabold tracking-[-0.02em] text-fg no-underline">
      <Mark />
      morph
    </Link>
  );
}
