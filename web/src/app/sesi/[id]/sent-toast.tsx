"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { toast } from "sonner";

// Shows the confirmation once after the payment page redirects here, then drops the query flag.
export function SentToast() {
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    toast.success("Bukti terkirim. Titipan yang dibayar sekarang Lunas.");
    router.replace(pathname, { scroll: false });
  }, [router, pathname]);
  return null;
}
