import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Backdrop } from "@/components/backdrop";
import { isAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { SessionForm } from "../session-form";

export const metadata: Metadata = { title: "Buka sesi" };

export default async function NewSessionPage() {
  if (!(await isAdmin())) redirect("/masuk?next=/sesi/baru");
  return (
    <>
      <Backdrop photo="leavesDark" />
      <h1 className="mb-5 text-3xl font-semibold">Buka sesi titip</h1>
      <SessionForm initial={null} aiReady={!!env.OPENAI_API_KEY} />
    </>
  );
}
