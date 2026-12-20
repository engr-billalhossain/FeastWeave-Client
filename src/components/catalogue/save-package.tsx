"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useViewer } from "@/lib/auth-client";
import { isSaved, setSaved } from "@/lib/workspace";

export function SavePackage({ id }: { id: string }) {
  const { viewer } = useViewer();
  const cache = useQueryClient();
  const userId = viewer?.user.id;
  const key = ["wishlist-item", userId, id];
  const state = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => isSaved(id, signal),
    enabled: viewer?.role === "Customer",
    retry: false,
  });
  const save = useMutation({
    mutationFn: (value: boolean) => setSaved(id, value),
    onSuccess: (_, value) => {
      cache.setQueryData(key, value);
      void cache.invalidateQueries({ queryKey: ["wishlist", userId] });
      toast.success(value ? "Package saved." : "Removed from saved packages.");
    },
  });
  if (viewer?.role !== "Customer") return null;
  if (state.isError)
    return (
      <Button variant="ghost" onClick={() => void state.refetch()}>
        Retry saved status
      </Button>
    );
  return (
    <div className="mt-4">
      <Button
        variant="outline"
        aria-pressed={state.data ?? false}
        loading={save.isPending || state.isPending}
        onClick={() => save.mutate(!state.data)}
      >
        <Heart aria-hidden="true" className={state.data ? "fill-current" : ""} />
        {state.data ? "Saved" : "Save package"}
      </Button>
      {save.isError && (
        <p role="alert" className="mt-2 text-sm text-rose-800">
          {save.error.message}
        </p>
      )}
    </div>
  );
}
