"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useT();
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main role="alert" className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive-soft">
        <AlertTriangle className="h-8 w-8 text-destructive" aria-hidden />
      </div>
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t.crash.title}</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">
          {t.crash.body}
          {error.digest && <span className="mt-1 block text-xs">Ref: {error.digest}</span>}
        </p>
      </div>
      <Button onClick={reset}><RotateCw className="h-4 w-4" /> {t.common.retry}</Button>
    </main>
  );
}
