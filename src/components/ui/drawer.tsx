"use client";

import type { ComponentProps } from "react";
import { DialogContent } from "@/components/ui/dialog";

export {
  Dialog as Drawer,
  DialogTrigger as DrawerTrigger,
  DialogClose as DrawerClose,
  DialogHeader as DrawerHeader,
  DialogTitle as DrawerTitle,
  DialogDescription as DrawerDescription,
  DialogFooter as DrawerFooter,
} from "@/components/ui/dialog";

type DrawerContentProps = Omit<ComponentProps<typeof DialogContent>, "side"> & {
  side?: "left" | "right" | "bottom";
};
export function DrawerContent({ side = "right", ...props }: DrawerContentProps) {
  return <DialogContent side={side} {...props} />;
}
