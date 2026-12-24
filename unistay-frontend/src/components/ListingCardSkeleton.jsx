export default function ListingCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="ui-card flex h-full animate-pulse flex-col overflow-hidden"
    >
      <div className="h-52 w-full bg-ink/10" />
      <div className="flex flex-1 flex-col space-y-3 p-5">
        <div className="h-5 w-3/4 rounded bg-ink/10" />
        <div className="h-3.5 w-full rounded bg-ink/10" />
        <div className="h-6 w-1/3 rounded bg-brand-soft" />
        <div className="h-3.5 w-2/3 rounded bg-ink/10" />
        <div className="mt-auto flex items-center justify-between border-t border-ink/10 pt-3.5">
          <div className="h-5 w-20 rounded-full bg-ink/10" />
          <div className="h-4 w-24 rounded bg-ink/10" />
        </div>
      </div>
    </div>
  );
}

