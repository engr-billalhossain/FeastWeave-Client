import { type Ref } from "react";
import { MessageCircle, LoaderCircle } from "lucide-react";

export function AssistantToggle({
  ref,
  open = false,
  loading = false,
  onClick,
}: {
  ref?: Ref<HTMLButtonElement>;
  open?: boolean;
  loading?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      ref={ref}
      aria-label={loading ? "Opening assistant" : "Open FeastWeave catering assistant"}
      aria-busy={loading}
      disabled={loading}
      aria-expanded={open}
      aria-controls={open ? "assistant-panel" : undefined}
      onClick={onClick}
      className={`fixed right-4 bottom-4 z-50 grid size-14 place-items-center rounded-full bg-forest px-0 text-champagne shadow-[0_10px_30px_rgba(16,55,46,0.3)] transition hover:bg-forest-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:right-5 sm:bottom-5 ${open ? "invisible" : ""}`}
      data-assistant-toggle
    >
      {loading ? (
        <LoaderCircle className="size-5 motion-safe:animate-spin" aria-hidden="true" />
      ) : (
        <MessageCircle aria-hidden="true" className="size-5" />
      )}
    </button>
  );
}
