"use client";

export default function FormActionBar({
  onSave,
  isSubmitting,
  savedLabel,
  idleLabel,
  error,
}: {
  onSave: () => void;
  isSubmitting: boolean;
  savedLabel?: string | null;
  idleLabel: string;
  error: string | null;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-2 border-t border-line bg-ivory/95 px-4 sm:-mx-8 sm:px-8 py-4 backdrop-blur">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onSave}
          disabled={isSubmitting}
          className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-maroon px-[18px] text-sm font-extrabold text-ivory transition-colors hover:bg-maroonDeep disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Saving..." : savedLabel ? savedLabel : idleLabel}
        </button>
        {error && <p className="font-mulish text-xs text-maroon">{error}</p>}
      </div>
    </div>
  );
}
