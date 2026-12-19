import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Retry({
  message,
  retry,
  pending,
}: {
  message: string;
  retry: () => void;
  pending: boolean;
}) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-4 text-sm text-muted-foreground"
    >
      {message}
      <Button variant="link" className="px-0" loading={pending} onClick={retry}>
        {!pending && <RefreshCw aria-hidden="true" className="size-4" />}
        {pending ? "Retrying…" : "Try again"}
      </Button>
    </div>
  );
}
