export function BrandMark() {
  return (
    <div className="inline-flex items-center gap-2 sm:gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-tide/95 to-amber-300/80 text-base font-bold text-ink shadow-glow sm:h-11 sm:w-11 sm:text-lg">
        K
      </div>
      <div>
        <p className="font-display text-base text-mist sm:text-xl">Kimi Chat</p>
        <p className="hidden text-xs uppercase tracking-[0.34em] text-cloud sm:block">Workspace</p>
      </div>
    </div>
  );
}
