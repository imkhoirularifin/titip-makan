"use client";

import { useId, useState, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/app/actions";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Props = {
  trigger: React.ReactNode;
  triggerVariant?: React.ComponentProps<typeof Button>["variant"];
  triggerSize?: React.ComponentProps<typeof Button>["size"];
  triggerClassName?: string;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  inputLabel?: string;
  successMessage?: string;
  onConfirm: (value: string) => Promise<ActionResult<unknown> | undefined | void>;
};

export function ConfirmButton(p: Props) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [pending, start] = useTransition();
  const inputId = useId();

  function confirm() {
    start(async () => {
      const res = await p.onConfirm(value.trim());
      if (res && !res.ok) {
        toast.error(res.error);
        return;
      }
      setOpen(false);
      setValue("");
      if (p.successMessage) toast.success(p.successMessage);
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant={p.triggerVariant ?? "outline"} size={p.triggerSize} className={p.triggerClassName} />}>
        {p.trigger}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{p.title}</AlertDialogTitle>
          <AlertDialogDescription>{p.description}</AlertDialogDescription>
        </AlertDialogHeader>
        {p.inputLabel && (
          <div className="grid grid-cols-1 gap-2">
            <Label htmlFor={inputId}>{p.inputLabel}</Label>
            <Input id={inputId} value={value} onChange={(e) => setValue(e.target.value)} autoComplete="off" />
          </div>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Batal</AlertDialogCancel>
          <Button variant={p.destructive ? "destructive" : "default"} onClick={confirm} disabled={pending}>
            {pending ? "Memproses..." : p.confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
