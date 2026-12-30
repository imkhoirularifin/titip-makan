"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { XIcon } from "lucide-react"

/** Shared by Dialog and AlertDialog: a sheet from the bottom on phones, a centred window from 640px. */
export const sheetOverlayClass =
  "fixed inset-0 z-50 bg-[rgb(39_47_50/0.55)] transition-opacity duration-300 data-ending-style:opacity-0 data-starting-style:opacity-0"
export const sheetClass =
  "fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] w-full flex-col overscroll-contain rounded-t-2xl bg-popover text-base text-popover-foreground shadow-[0_-10px_50px_rgb(39_47_50/0.3)] outline-none transition-[translate,opacity] duration-300 ease-soft data-ending-style:translate-y-full data-ending-style:opacity-0 data-starting-style:translate-y-full data-starting-style:opacity-0 sm:inset-0 sm:m-auto sm:h-fit sm:max-w-[36rem] sm:rounded-2xl sm:shadow-[0_20px_70px_rgb(39_47_50/0.35)] sm:data-ending-style:translate-y-8 sm:data-starting-style:translate-y-8 [@media(max-height:560px)]:overflow-y-auto"
export const sheetFooterClass =
  "flex shrink-0 flex-wrap gap-3 border-t border-border px-5 pt-3.5 pb-[max(1.1rem,env(safe-area-inset-bottom))] *:flex-auto *:px-3"

function Dialog({ ...props }: DialogPrimitive.Root.Props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({ ...props }: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogClose({ ...props }: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogContent({ className, children, ...props }: DialogPrimitive.Popup.Props) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop className={sheetOverlayClass} />
      <DialogPrimitive.Popup data-slot="dialog-content" className={cn(sheetClass, className)} {...props}>
        {children}
      </DialogPrimitive.Popup>
    </DialogPrimitive.Portal>
  )
}

function DialogHeader({ className, children, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="dialog-header" className={cn("flex shrink-0 items-start justify-between gap-4 px-5 pt-5 pb-2.5", className)} {...props}>
      <div className="grid min-w-0 gap-1 pt-1.5">{children}</div>
      <DialogPrimitive.Close render={<Button type="button" variant="outline" size="icon" aria-label="Tutup jendela ini" />}>
        <XIcon aria-hidden />
      </DialogPrimitive.Close>
    </div>
  )
}

function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn("min-h-0 flex-auto overflow-y-auto overscroll-contain px-5 pt-1 pb-5 [@media(max-height:560px)]:flex-none [@media(max-height:560px)]:overflow-visible", className)}
      {...props}
    />
  )
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="dialog-footer" className={cn(sheetFooterClass, className)} {...props} />
}

function DialogTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={cn("text-[1.15rem]", className)} {...props} />
}

function DialogDescription({ className, ...props }: DialogPrimitive.Description.Props) {
  return <DialogPrimitive.Description data-slot="dialog-description" className={cn("text-base text-muted-foreground", className)} {...props} />
}

export { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger }
