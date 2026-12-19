import { useState, type ReactNode } from "react";
import { Check, CodeXml, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

function Snippet({ title, code }: { title: string; code: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }
  return (
    <Dialog onOpenChange={() => setStatus("idle")}>
      <DialogTrigger asChild>
        <Button
          aria-label={"Show code for " + title}
          variant="ghost"
          size="icon"
          className="-mr-3 text-muted-foreground hover:text-primary"
        >
          <CodeXml aria-hidden="true" className="size-[19px]" />
        </Button>
      </DialogTrigger>
      <DialogContent className="w-[min(42rem,calc(100%-2rem))]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>React example using FeastWeave components.</DialogDescription>
        </DialogHeader>
        <pre
          tabIndex={0}
          className="min-h-24 overflow-auto rounded-xl bg-forest-deep p-5 text-[13px] leading-relaxed text-ivory"
        >
          <code>{code}</code>
        </pre>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <p className="text-sm text-muted-foreground" role="status">
            {status === "copied" && "Copied to clipboard."}
            {status === "error" && "Select the code above to copy it manually."}
          </p>
          <Button onClick={copy}>
            {status === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} Copy
            code
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function Specimen({
  title,
  code,
  children,
  className,
}: {
  title: string;
  code: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className="h-full">
      <div className="mx-5 flex min-h-16 items-center justify-between gap-2 border-b sm:mx-6">
        <h2 className="font-heading text-lg font-bold tracking-[-0.025em] text-primary">{title}</h2>
        <Snippet title={title} code={code} />
      </div>
      <CardContent className={cn("flex flex-1 flex-col justify-center p-5 sm:p-6", className)}>
        {children}
      </CardContent>
    </Card>
  );
}
