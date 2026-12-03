"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api, type Farmer } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { formatINR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FieldError } from "@/components/field-error";

export type EntryType = "credit" | "payment";

/** Record udhari given or a payment received. Pass `farmer` to lock it, or `farmers` to choose. */
export function LedgerEntryDialog({
  open, type, farmer, farmers, onOpenChange, onSaved,
}: {
  open: boolean;
  type: EntryType;
  farmer?: Farmer | null;
  farmers?: Farmer[];
  onOpenChange: (o: boolean) => void;
  onSaved: () => Promise<void> | void;
}) {
  const [selected, setSelected] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(false);

  const farmerId = farmer?.id ?? selected;
  const chosen = farmer ?? farmers?.find((f) => f.id === selected) ?? null;
  const amt = Number(amount);
  const isCredit = type === "credit";

  function reset() {
    setSelected(""); setAmount(""); setNote(""); setError(undefined);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!farmerId) { setError("किसान चुनें"); return; }
    if (!amt || amt <= 0) { setError("राशि डालें"); return; }
    setLoading(true);
    try {
      const body = { farmerId, amount: Math.round(amt * 100) / 100, note: note.trim() || undefined };
      if (isCredit) await api.ledger.addCredit(body);
      else await api.ledger.addPayment(body);
      toast.success(isCredit ? "उधारी दर्ज हो गई" : "भुगतान दर्ज हो गया");
      reset();
      onOpenChange(false);
      await onSaved();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const advance = !isCredit && chosen && amt > chosen.outstandingBalance && chosen.outstandingBalance >= 0;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) reset(); onOpenChange(o); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isCredit ? "उधारी दें / Give Credit" : "भुगतान लें / Receive Payment"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4" noValidate>
          {farmer ? (
            <p className="rounded-lg bg-muted px-3 py-2 text-sm">
              <span className="font-medium">{farmer.name}</span> · बाकी {formatINR(farmer.outstandingBalance)}
            </p>
          ) : (
            <div className="space-y-2">
              <Label>किसान *</Label>
              <Select value={selected} onValueChange={(v) => setSelected(v ?? "")}
                items={Object.fromEntries((farmers ?? []).map((f) => [f.id, `${f.name} (${f.phone})`]))}>
                <SelectTrigger className="w-full"><SelectValue placeholder="किसान चुनें" /></SelectTrigger>
                <SelectContent>
                  {(farmers ?? []).map((f) => (
                    <SelectItem key={f.id} value={f.id}>
                      {f.name} ({f.phone}){f.outstandingBalance > 0 ? ` — बाकी ${formatINR(f.outstandingBalance)}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="le-amount">राशि / Amount (₹) *</Label>
            <Input id="le-amount" name="amount" type="number" inputMode="decimal" min="0.01" step="0.01" required
              value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0"
              aria-invalid={!!error} aria-describedby="le-err" />
            {!isCredit && chosen && chosen.outstandingBalance > 0 && (
              <button type="button" className="text-xs font-medium text-primary hover:underline"
                onClick={() => setAmount(String(chosen.outstandingBalance))}>
                पूरा बाकी भरें: {formatINR(chosen.outstandingBalance)}
              </button>
            )}
            {advance && <p className="text-xs text-warning">बाकी से ज़्यादा राशि एडवांस के रूप में जमा होगी।</p>}
            <FieldError id="le-err" message={error} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="le-note">नोट / Note</Label>
            <Input id="le-note" name="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={255}
              placeholder={isCredit ? "जैसे: बीज, खाद..." : "जैसे: नकद, UPI..."} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>रद्द करें</Button>
            <Button type="submit" disabled={loading} aria-busy={loading}
              className={isCredit ? "bg-destructive hover:bg-destructive/90" : undefined}>
              {loading ? "सेव हो रहा है..." : isCredit ? "उधारी दर्ज करें" : "भुगतान दर्ज करें"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
