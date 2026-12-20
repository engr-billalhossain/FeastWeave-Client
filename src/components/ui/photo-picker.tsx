"use client";

import { useEffect, useId, useState } from "react";
import Image from "next/image";
import { Camera, ImagePlus, UserRound, X } from "lucide-react";
import { imageAccept, imageError } from "@/lib/media";
import { cn } from "@/lib/utils";
import { Button } from "./button";

type Props = {
  label: string;
  current?: string | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
  avatar?: boolean;
};

// Preview locally until the parent form is submitted.
export function PhotoPicker({ label, current, onChange, disabled, avatar }: Props) {
  const hint = useId();
  const [preview, setPreview] = useState<string | null>();
  const [error, setError] = useState<string>();
  const src = preview === undefined ? current : preview;
  const Icon = avatar ? UserRound : ImagePlus;

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function select(file: File | null) {
    const problem = file ? imageError(file) : undefined;
    setError(problem);
    if (problem) return;
    setPreview(file ? URL.createObjectURL(file) : null);
    onChange(file);
  }

  return (
    <div className="flex min-w-0 items-center gap-4">
      <div
        className={cn(
          "relative grid size-16 shrink-0 place-items-center overflow-hidden bg-secondary text-forest ring-1 ring-border",
          avatar ? "rounded-full" : "rounded-xl",
        )}
      >
        {src ? (
          <Image
            src={src}
            alt={label + " preview"}
            fill
            unoptimized
            referrerPolicy="no-referrer"
            className="object-cover"
          />
        ) : (
          <Icon className="size-7" strokeWidth={1.5} aria-hidden="true" />
        )}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium">
          {label} <span className="font-normal text-muted-foreground">(optional)</span>
        </p>
        <div className="-my-1 flex flex-wrap items-center gap-x-4">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-sm text-sm font-semibold text-primary hover:underline has-focus-visible:ring-2 has-disabled:cursor-default has-disabled:opacity-60">
            <Camera className="size-4" aria-hidden="true" /> {src ? "Change photo" : "Choose photo"}
            <input
              type="file"
              className="sr-only"
              aria-label={label}
              aria-describedby={hint}
              disabled={disabled}
              accept={imageAccept}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) select(file);
                event.currentTarget.value = "";
              }}
            />
          </label>
          {src && (
            <Button
              variant="ghost"
              size="sm"
              disabled={disabled}
              className="gap-1 px-0 text-destructive hover:bg-transparent hover:underline"
              onClick={() => select(null)}
            >
              <X aria-hidden="true" className="size-4" /> Remove
            </Button>
          )}
        </div>
        <p id={hint} className="text-xs leading-relaxed text-muted-foreground">
          JPEG, PNG or WebP up to 10 MB. Anyone with the ImgBB link can view it.
        </p>
        {error && (
          <p role="alert" className="mt-1 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
