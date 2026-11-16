import type { Metadata } from "next";
import { Suspense } from "react";
import { Backdrop } from "@/components/backdrop";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk admin" };

export default function LoginPage(props: PageProps<"/masuk">) {
  return (
    <>
      <Backdrop photo="leavesDark" />
      <section className="glass mx-auto mt-6 max-w-md rounded-3xl p-6 sm:p-8">
        <h1 className="text-3xl font-semibold">Masuk admin</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Admin bisa membuka, menutup, dan menghapus sesi, serta memeriksa bukti bayar. Penitip tidak perlu masuk.
        </p>
        <Suspense fallback={<LoginForm next="/" />}>
          <LoginFormWithNext searchParams={props.searchParams} />
        </Suspense>
      </section>
    </>
  );
}

async function LoginFormWithNext({ searchParams }: { searchParams: PageProps<"/masuk">["searchParams"] }) {
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : "/"} />;
}
