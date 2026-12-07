"use client";

import { useState } from "react";
import { AlertTriangle, Check, Crown, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { useDealer } from "@/lib/dealer-context";
import { errorMessage } from "@/lib/errors";
import { useT } from "@/i18n";
import { formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayCtor = new (o: Record<string, unknown>) => { open: () => void };

let checkoutScript: Promise<RazorpayCtor> | null = null;

/** Loads Razorpay Checkout once, on demand. */
function loadCheckout(): Promise<RazorpayCtor> {
  const w = window as unknown as { Razorpay?: RazorpayCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  checkoutScript ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("razorpay_missing")));
    s.onerror = () => { checkoutScript = null; reject(new Error("razorpay_load_failed")); };
    document.body.appendChild(s);
  });
  return checkoutScript;
}

export default function UpgradePage() {
  const { dealer, isOwner, session, refreshDealer } = useDealer();
  const t = useT();
  const [busy, setBusy] = useState(false);

  if (!dealer) {
    return (
      <div className="space-y-6">
        <PageHeader title={t.upgrade.title} />
        <p className="text-sm text-muted-foreground" role="status">{t.common.loading}</p>
      </div>
    );
  }

  const status = dealer.subscriptionStatus;

  async function handlePay() {
    setBusy(true);
    try {
      const [Razorpay, order] = await Promise.all([loadCheckout(), api.payment.createOrder()]);
      const rzp = new Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "Beejaank",
        description: t.upgrade.checkoutDesc,
        order_id: order.orderId,
        prefill: { email: session.email ?? undefined, contact: session.phone ?? undefined, name: session.name },
        theme: { color: "#15803d" },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (r: RazorpayResponse) => {
          try {
            const res = await api.payment.verify({
              razorpayOrderId: r.razorpay_order_id,
              razorpayPaymentId: r.razorpay_payment_id,
              razorpaySignature: r.razorpay_signature,
            });
            toast.success(t.upgrade.paidOk, {
              description: res.paidUntil ? t.upgrade.until(formatDate(res.paidUntil)) : undefined,
            });
            await refreshDealer();
          } catch (e) {
            // The webhook still activates the plan if the payment went through.
            toast.error(errorMessage(e, t.upgrade.verifyFailed));
          } finally {
            setBusy(false);
          }
        },
      });
      rzp.open();
    } catch (e) {
      setBusy(false);
      if (e instanceof ApiError && e.status === 503) toast.error(t.upgrade.notEnabled);
      else if (e instanceof Error && e.message.startsWith("razorpay")) toast.error(t.upgrade.checkoutFailed);
      else toast.error(errorMessage(e));
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t.upgrade.title} subtitle={t.upgrade.subtitle} />

      <div className="mx-auto max-w-md space-y-5">
        {status === "expired" && (
          <StatusNote tone="danger" icon={AlertTriangle} title={t.upgrade.expiredTitle}
            text={t.upgrade.expiredText} />
        )}
        {status === "trial" && (
          <StatusNote tone="warning" icon={Crown} title={t.upgrade.trialTitle(dealer.daysLeft)}
            text={dealer.trialEndsAt ? t.upgrade.trialText(formatDate(dealer.trialEndsAt)) : ""} />
        )}
        {status === "active" && (
          <StatusNote tone="success" icon={ShieldCheck} title={t.upgrade.activeTitle}
            text={dealer.paidUntil ? t.upgrade.activeText(formatDate(dealer.paidUntil), dealer.daysLeft) : ""} />
        )}

        <Card className="border-2 border-primary/30 shadow-md">
          <CardContent className="p-6 sm:p-8">
            <div className="text-center">
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">{t.upgrade.everything}</span>
              <p className="mt-4">
                <span className="tabular text-5xl font-bold text-foreground">₹499</span>
                <span className="text-sm text-muted-foreground">{t.upgrade.perMonth}</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{t.upgrade.note}</p>
            </div>

            <ul className="mt-6 space-y-2.5">
              {t.upgrade.benefits.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm text-foreground">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent">
                    <Check className="h-3 w-3 text-primary" aria-hidden />
                  </span>
                  {f}
                </li>
              ))}
            </ul>

            {isOwner ? (
              <Button size="lg" className="mt-6 w-full" onClick={handlePay} disabled={busy} aria-busy={busy}>
                <Crown className="h-4 w-4" />
                {busy ? t.upgrade.opening : status === "active" ? t.upgrade.payAhead : t.upgrade.subscribeNow}
              </Button>
            ) : (
              <p className="mt-6 flex items-center justify-center gap-2 rounded-lg bg-muted px-3 py-2.5 text-sm text-muted-foreground">
                <Lock className="h-4 w-4" aria-hidden /> {t.upgrade.ownerOnly}
              </p>
            )}
            <p className="mt-3 text-center text-xs text-muted-foreground">{t.upgrade.secure}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

const NOTE_TONES = {
  danger: "border-destructive/30 bg-destructive-soft text-destructive-soft-foreground",
  warning: "border-warning/40 bg-warning-soft text-warning-soft-foreground",
  success: "border-success/30 bg-success-soft text-success-soft-foreground",
} as const;

function StatusNote({
  tone, icon: Icon, title, text,
}: { tone: keyof typeof NOTE_TONES; icon: typeof Crown; title: string; text: string }) {
  return (
    <div role="status" className={`flex items-start gap-3 rounded-xl border p-4 ${NOTE_TONES[tone]}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
      <div>
        <p className="font-semibold">{title}</p>
        {text && <p className="mt-1 text-sm">{text}</p>}
      </div>
    </div>
  );
}
