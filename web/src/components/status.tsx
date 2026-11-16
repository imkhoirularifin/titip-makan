import { cn } from "@/lib/utils";
import { isPastDeadline, PAY_LABEL, type OrderPayStatus, type SessionDTO } from "@/lib/domain";

type Tone = "ok" | "warn" | "idle";

const TONE: Record<Tone, string> = {
  ok: "bg-ok text-ok-foreground",
  warn: "bg-warn text-warn-foreground",
  idle: "bg-idle text-idle-foreground",
};

export function StatusChip({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap", TONE[tone], className)}>
      {children}
    </span>
  );
}

export function SessionStatus({ s }: { s: Pick<SessionDTO, "status" | "batasPesan"> }) {
  if (s.status === "tutup") return <StatusChip tone="idle">Ditutup</StatusChip>;
  if (isPastDeadline(s)) return <StatusChip tone="warn">Lewat batas pesan</StatusChip>;
  return <StatusChip tone="ok">Dibuka</StatusChip>;
}

const PAY_TONE: Record<OrderPayStatus, Tone> = { belum: "idle", lunas: "ok" };

export const PayStatus = ({ status }: { status: OrderPayStatus }) => <StatusChip tone={PAY_TONE[status]}>{PAY_LABEL[status]}</StatusChip>;
