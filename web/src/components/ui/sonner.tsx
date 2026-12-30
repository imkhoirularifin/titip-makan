"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleAlertIcon, CircleCheckIcon, Loader2Icon } from "lucide-react"

const Toaster = (props: ToasterProps) => (
  <Sonner
    theme="light"
    icons={{
      success: <CircleCheckIcon className="size-5" />,
      error: <CircleAlertIcon className="size-5" />,
      loading: <Loader2Icon className="size-5 animate-spin" />,
    }}
    style={
      {
        "--normal-bg": "var(--foreground)",
        "--normal-text": "#fff",
        "--normal-border": "var(--foreground)",
        "--border-radius": "0.8rem",
        fontFamily: "inherit",
      } as React.CSSProperties
    }
    toastOptions={{
      duration: 5000,
      style: { fontSize: "1rem", fontWeight: 600, gap: "0.6rem" },
      actionButtonStyle: { background: "#fff", color: "var(--foreground)", height: "2.75rem", paddingInline: "1rem", fontSize: "0.9rem", fontWeight: 600 },
    }}
    {...props}
  />
)

export { Toaster }
