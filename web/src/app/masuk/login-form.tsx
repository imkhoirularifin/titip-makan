"use client";

import { LogInIcon } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { login } from "@/app/actions";
import { describe, Field, pointTo } from "@/components/field";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state?.error) pointTo(input.current);
  }, [state]);
  return (
    <form action={action} className="surface mx-auto mt-[clamp(0rem,4vw,3rem)] max-w-[29rem] px-[1.1rem] pt-5 pb-6 sm:px-7 sm:pt-6 sm:pb-7">
      <input type="hidden" name="next" value={next} />
      <Field id="password" label="Password admin" error={state?.error} className="mt-0">
        <Input ref={input} id="password" name="password" type="password" autoComplete="current-password" required {...describe("password", { error: state?.error })} />
      </Field>
      <Button type="submit" className="mt-6 w-full" disabled={pending} focusableWhenDisabled>
        {pending ? <Spinner /> : <LogInIcon aria-hidden />}
        {pending ? "Memeriksa…" : "Masuk"}
      </Button>
    </form>
  );
}
