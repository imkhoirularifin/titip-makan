import type { Metadata } from "next";
import { Suspense } from "react";
import { Page } from "@/components/page";
import { BackLink, PageTitle } from "@/components/page-frame";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk admin" };

export default function LoginPage(props: PageProps<"/masuk">) {
  return (
    <Page
      header={
        <>
          <BackLink href="/">Semua sesi</BackLink>
          <PageTitle sub="Admin membuka, menutup, dan menghapus sesi. Penitip tidak perlu masuk.">Masuk admin</PageTitle>
        </>
      }
    >
      <Suspense fallback={<LoginForm next="/" />}>
        <LoginFormWithNext searchParams={props.searchParams} />
      </Suspense>
    </Page>
  );
}

async function LoginFormWithNext({ searchParams }: { searchParams: PageProps<"/masuk">["searchParams"] }) {
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : "/"} />;
}
