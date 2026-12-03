"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Pencil, Trash2, MapPin, Phone, Users, ChevronRight, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { api, type Farmer } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { useDealer } from "@/lib/dealer-context";
import { errorMessage } from "@/lib/errors";
import { useT } from "@/i18n";
import { formatINR, initials } from "@/lib/format";
import { openWhatsApp, reminderMessage } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DeleteConfirm } from "@/components/delete-confirm";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState } from "@/components/states";
import { Balance } from "@/components/money";
import { FarmerFormDialog } from "./farmer-form";
import FarmersLoading from "./loading";

export default function FarmersPage() {
  const t = useT();
  const router = useRouter();
  const { isOwner, shopName } = useDealer();
  const { data: farmers, error, reload } = useLoad(() => api.farmers.list());
  const [search, setSearch] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [editFarmer, setEditFarmer] = useState<Farmer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Farmer | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!farmers || !q) return farmers ?? [];
    return farmers.filter(
      (f) => f.name.toLowerCase().includes(q) || f.phone.includes(q) || (f.village ?? "").toLowerCase().includes(q)
    );
  }, [farmers, search]);

  if (error && !farmers) return <ErrorState error={error} onRetry={reload} />;
  if (!farmers) return <FarmersLoading />;

  const totalUdhari = farmers.reduce((s, f) => s + Math.max(0, f.outstandingBalance), 0);

  function openNew() {
    setEditFarmer(null);
    setFormOpen(true);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await api.farmers.delete(deleteTarget.id);
      toast.success(t.farmers.deleted);
      await reload();
    } catch (e) {
      toast.error(errorMessage(e, t.farmers.deleteFailed));
    }
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.farmers.title}
        subtitle={t.farmers.subtitle(farmers.length, formatINR(totalUdhari))}
        action={<Button onClick={openNew}><Plus className="h-4 w-4" /> {t.farmers.add}</Button>}
      />

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          type="search"
          aria-label={t.farmers.searchLabel}
          placeholder={t.farmers.searchPlaceholder}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted hover:bg-muted">
              <TableHead>{t.farmers.colName}</TableHead>
              <TableHead className="hidden sm:table-cell">{t.farmers.colPhone}</TableHead>
              <TableHead className="hidden sm:table-cell">{t.farmers.colVillage}</TableHead>
              <TableHead className="hidden md:table-cell">{t.farmers.colCrops}</TableHead>
              <TableHead className="text-right">{t.farmers.colCredit}</TableHead>
              <TableHead className="w-10 sm:w-28"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  {search ? (
                    <EmptyState icon={Search} title={t.farmers.noMatch} hint={t.farmers.noMatchHint} />
                  ) : (
                    <EmptyState
                      icon={Users}
                      title={t.farmers.empty}
                      hint={t.farmers.emptyHint}
                      action={<Button size="sm" onClick={openNew}><Plus className="h-4 w-4" /> {t.farmers.addFirst}</Button>}
                    />
                  )}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((f) => (
                <TableRow
                  key={f.id}
                  className="cursor-pointer"
                  onClick={() => router.push(`/dashboard/farmers/view?id=${f.id}`)}
                >
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground sm:flex">
                        {initials(f.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="max-w-[10.5rem] truncate font-medium sm:max-w-[14rem]">{f.name}</p>
                        <p className="truncate text-xs text-muted-foreground sm:hidden">{f.phone}{f.village ? ` · ${f.village}` : ""}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground"><Phone className="h-3.5 w-3.5" aria-hidden />{f.phone}</span>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {f.village ? (
                      <span className="flex items-center gap-1.5 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" aria-hidden />{f.village}</span>
                    ) : <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell className="hidden max-w-[12rem] truncate text-sm text-muted-foreground md:table-cell">{f.crops || "—"}</TableCell>
                  <TableCell className="text-right"><Balance value={f.outstandingBalance} /></TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-0.5">
                      {f.outstandingBalance > 0 && (
                        <Tooltip>
                          <TooltipTrigger
                            aria-label={t.farmers.remind}
                            className="rounded-lg p-2 text-whatsapp hover:bg-success-soft"
                            onClick={() => openWhatsApp(f.phone, reminderMessage(f.name, f.outstandingBalance, shopName))}
                          >
                            <MessageCircle className="h-4 w-4" />
                          </TooltipTrigger>
                          <TooltipContent>{t.farmers.remind}</TooltipContent>
                        </Tooltip>
                      )}
                      <Tooltip>
                        <TooltipTrigger
                          aria-label={t.common.edit}
                          className="hidden rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground sm:inline-flex"
                          onClick={() => { setEditFarmer(f); setFormOpen(true); }}
                        >
                          <Pencil className="h-4 w-4" />
                        </TooltipTrigger>
                        <TooltipContent>{t.common.edit}</TooltipContent>
                      </Tooltip>
                      {isOwner && (
                        <Tooltip>
                          <TooltipTrigger
                            aria-label={t.common.delete}
                            className="hidden rounded-lg p-2 text-muted-foreground hover:bg-destructive-soft hover:text-destructive sm:inline-flex"
                            onClick={() => setDeleteTarget(f)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </TooltipTrigger>
                          <TooltipContent>{t.common.delete}</TooltipContent>
                        </Tooltip>
                      )}
                      <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <FarmerFormDialog
        open={formOpen}
        farmer={editFarmer}
        onOpenChange={(o) => { setFormOpen(o); if (!o) setEditFarmer(null); }}
        onSaved={reload}
      />

      <DeleteConfirm
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={t.farmers.deleteTitle(deleteTarget?.name ?? "")}
        description={t.farmers.deleteDesc}
      />
    </div>
  );
}
