"use client";

import { useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClientComponentClient();

  useEffect(() => {
    const handleAuth = async () => {
      const tokenHash = searchParams.get("token_hash");
      const type = searchParams.get("type");
      const next = searchParams.get("next") || "/reset-password";

      if (tokenHash && type) {
        // Verifiziere das Server-Token aus der E-Mail
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: type as any,
        });

        if (!error) {
          router.push(next);
          return;
        }
      }

      // Fallback für alte Links mit Hash (#)
      const hash = window.location.hash;
      if (hash && hash.includes("access_token")) {
        router.push("/reset-password");
      } else {
        router.push("/login");
      }
    };

    handleAuth();
  }, [router, searchParams, supabase]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-mono text-sm">
      Authentifiziere Account...
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-mono text-sm">
        Lade Callback...
      </div>
    }>
      <CallbackHandler />
    </Suspense>
  );
}
