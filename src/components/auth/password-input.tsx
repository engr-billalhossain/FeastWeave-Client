"use client";

import { useState, type ComponentProps } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PasswordInput(props: ComponentProps<typeof Input>) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  const label = props.name === "confirmPassword" ? "password confirmation" : "password";
  return (
    <div className="relative">
      <Input {...props} type={visible ? "text" : "password"} className="min-h-12 pr-12" />
      <Button
        size="icon"
        variant="ghost"
        aria-label={`${visible ? "Hide" : "Show"} ${label}`}
        onClick={() => setVisible(!visible)}
        className="absolute top-1/2 right-0.5 -translate-y-1/2 text-muted-foreground"
      >
        <Icon aria-hidden="true" />
      </Button>
    </div>
  );
}
