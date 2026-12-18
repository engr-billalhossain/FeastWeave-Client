"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const schema = z.object({ seconds: z.int().min(5).max(300) });

type RefreshFormProps = {
  seconds: number;
  onSave: (seconds: number) => void;
};

export function RefreshForm({ seconds, onSave }: RefreshFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({
    defaultValues: { seconds },
    resolver: zodResolver(schema),
  });

  const submit = handleSubmit(({ seconds }) => {
    onSave(seconds);
    toast.success(`Checking every ${seconds} seconds.`);
  });

  return (
    <form onSubmit={submit} noValidate className="border-t pt-5 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor="seconds" className="font-medium">
          Check every
        </label>
        <Input
          id="seconds"
          type="number"
          min={5}
          max={300}
          className="w-21 tabular-nums"
          aria-invalid={!!errors.seconds}
          aria-describedby={errors.seconds ? "seconds-error" : undefined}
          {...register("seconds", { valueAsNumber: true })}
        />
        <span>seconds</span>
        <Button type="submit" variant="outline" className="w-full sm:w-auto">
          Apply
        </Button>
      </div>
      {errors.seconds && (
        <p id="seconds-error" role="alert" className="mt-2 text-destructive">
          Enter a whole number from 5 to 300.
        </p>
      )}
    </form>
  );
}
