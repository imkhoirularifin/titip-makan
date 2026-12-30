"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/app/actions";
import { FieldError } from "@/components/field";
import { Spinner } from "@/components/spinner";
import {
  AlertDialog,
  AlertDialogBody,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type Props = {
  /** The button that opens the question, without its handler. */
  trigger: React.ReactElement;
  icon: React.ReactNode;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  successMessage?: string;
  onConfirm: () => Promise<ActionResult<unknown> | undefined | void>;
};

export function ConfirmButton(p: Props) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  function confirm() {
    setError("");
    start(async () => {
      const res = await p.onConfirm();
      if (res && !res.ok) {
        setError(res.error);
        return;
      }
      setOpen(false);
      if (p.successMessage) toast.success(p.successMessage);
    });
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setError("");
      }}
    >
      <AlertDialogTrigger render={p.trigger} />
      <AlertDialogContent>
        <AlertDialogBody>
          <AlertDialogTitle>{p.title}</AlertDialogTitle>
          <AlertDialogDescription>{p.description}</AlertDialogDescription>
          <FieldError>{error}</FieldError>
        </AlertDialogBody>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Tidak jadi</AlertDialogCancel>
          <Button variant={p.destructive ? "destructive-solid" : "secondary"} onClick={confirm} disabled={pending} focusableWhenDisabled>
            {pending ? <Spinner /> : p.icon}
            {pending ? "Memproses…" : p.confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
