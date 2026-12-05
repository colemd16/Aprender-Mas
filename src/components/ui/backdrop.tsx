// Soft color drifting behind every screen — what the frosted glass on top picks up.
// Fixed and behind the page, so it never scrolls or catches a tap.
export function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-24 -right-28 size-[420px] animate-drift rounded-full bg-[#9aa5ff] opacity-45 blur-[90px]" />
      <div className="absolute -bottom-20 -left-24 size-[380px] animate-drift rounded-full bg-[#8fe3c8] opacity-45 blur-[90px] [animation-delay:-5s] [animation-direction:reverse]" />
      <div className="absolute right-[-10%] bottom-[18%] size-[300px] animate-drift rounded-full bg-[#ffb08f] opacity-40 blur-[90px] [animation-delay:-9s]" />
    </div>
  );
}
