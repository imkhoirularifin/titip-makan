import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Page } from "@/components/page";
import { BackLink, PageTitle } from "@/components/page-frame";
import { isAdmin } from "@/lib/auth";
import { env } from "@/lib/env";
import { SessionForm } from "../session-form";

export const metadata: Metadata = { title: "Buka sesi baru" };

export default async function NewSessionPage() {
  if (!(await isAdmin())) redirect("/masuk?next=/sesi/baru");
  return (
    <Page
      header={
        <>
          <BackLink href="/">Semua sesi</BackLink>
          <PageTitle>Buka sesi baru</PageTitle>
        </>
      }
    >
      <SessionForm initial={null} aiReady={!!env.OPENAI_API_KEY} />
    </Page>
  );
}
