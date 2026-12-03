"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CalendarClock, Package, PackagePlus, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, type Product } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { useDealer } from "@/lib/dealer-context";
import { errorMessage } from "@/lib/errors";
import { useT } from "@/i18n";
import { daysUntil, formatDate, formatINR, formatQty } from "@/lib/format";
import { categoryName } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DeleteConfirm } from "@/components/delete-confirm";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState } from "@/components/states";
import { Badge } from "@/components/status-badge";
import { ProductFormDialog } from "./product-form";
import { StockFormDialog } from "./stock-form";
import InventoryLoading from "./loading";

type Filter = "all" | "low" | "out";

const FILTERS: { value: Filter; key: "filterAll" | "filterLow" | "filterOut" }[] = [
  { value: "all", key: "filterAll" },
  { value: "low", key: "filterLow" },
  { value: "out", key: "filterOut" },
];

export default function InventoryPage() {
  return (
    <Suspense fallback={<InventoryLoading />}>
      <Inventory />
    </Suspense>
  );
}

function Inventory() {
  const t = useT();
  const params = useSearchParams();
  const { isOwner } = useDealer();
  const { data, error, reload } = useLoad(() => Promise.all([api.products.list(), api.products.expiring()]));
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>(params.get("filter") === "low" ? "low" : "all");
  const [formOpen, setFormOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [stockProduct, setStockProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const products = data?.[0];
  const expiring = data?.[1];

  const filtered = useMemo(() => {
    if (!products) return [];
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q) && !(p.hsnCode ?? "").includes(q)) return false;
      if (filter === "low") return p.lowStock;
      if (filter === "out") return p.totalQuantity <= 0;
      return true;
    });
  }, [products, search, filter]);

  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (!products || !expiring) return <InventoryLoading />;

  const lowCount = products.filter((p) => p.lowStock).length;
  const stockValue = products.reduce(
    (s, p) => s + p.stockBatches.reduce((t, b) => t + b.quantity * b.costPrice, 0), 0
  );

  function openNew() {
    setEditProduct(null);
    setFormOpen(true);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await api.products.delete(deleteTarget.id);
      toast.success(t.inventory.deleted);
      await reload();
    } catch (e) {
      toast.error(errorMessage(e, t.inventory.deleteFailed));
    }
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.inventory.title}
        subtitle={t.inventory.subtitle(products.length, formatINR(stockValue))}
        action={products.length > 0 && <Button onClick={openNew}><Plus className="h-4 w-4" /> {t.inventory.add}</Button>}
      />

      {expiring.length > 0 && (
        <section aria-labelledby="exp-title" className="rounded-xl border border-warning/40 bg-warning-soft p-4">
          <h2 id="exp-title" className="flex items-center gap-2 text-sm font-semibold text-warning-soft-foreground">
            <CalendarClock className="h-4 w-4" aria-hidden /> {t.inventory.expiringTitle}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {expiring.map((b) => {
              const d = daysUntil(b.expiryDate);
              return (
                <li key={b.id} className="rounded-lg border bg-card px-3 py-2 text-sm">
                  <span className="font-medium">{b.productName}</span>
                  {b.batchNo && <span className="text-muted-foreground"> #{b.batchNo}</span>}
                  <span className="text-muted-foreground"> · {formatQty(b.quantity)} {b.unit} · </span>
                  <span className={cn("font-medium", d <= 7 ? "text-destructive" : "text-warning")}>
                    {d <= 0 ? t.inventory.today : t.inventory.days(d)} ({formatDate(b.expiryDate)})
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {products.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              type="search"
              aria-label={t.inventory.searchLabel}
              placeholder={t.inventory.searchPlaceholder}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
          <div role="group" aria-label={t.inventory.filterLabel} className="flex gap-1 rounded-lg bg-muted p-1">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
                className={cn(
                  "h-8 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  filter === f.value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t.inventory[f.key]}
                {f.value === "low" && lowCount > 0 && <span className="ml-1 tabular text-warning">({lowCount})</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      {products.length === 0 ? (
        <div className="rounded-xl border bg-card shadow-sm">
          <EmptyState
            icon={Package}
            title={t.inventory.empty}
            hint={t.inventory.emptyHint}
            action={<Button size="sm" onClick={openNew}><Plus className="h-4 w-4" /> {t.inventory.addFirst}</Button>}
          />
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border bg-card shadow-sm">
          <EmptyState icon={Search} title={t.inventory.noMatch} hint={t.inventory.noMatchHint} />
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              isOwner={isOwner}
              onEdit={() => { setEditProduct(p); setFormOpen(true); }}
              onAddStock={() => setStockProduct(p)}
              onDelete={() => setDeleteTarget(p)}
            />
          ))}
        </ul>
      )}

      <ProductFormDialog
        open={formOpen}
        product={editProduct}
        onOpenChange={(o) => { setFormOpen(o); if (!o) setEditProduct(null); }}
        onSaved={reload}
      />
      <StockFormDialog product={stockProduct} onOpenChange={(o) => !o && setStockProduct(null)} onSaved={reload} />
      <DeleteConfirm
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={t.inventory.deleteTitle(deleteTarget?.name ?? "")}
        description={t.inventory.deleteDesc}
      />
    </div>
  );
}

function ProductCard({
  product: p, isOwner, onEdit, onAddStock, onDelete,
}: { product: Product; isOwner: boolean; onEdit: () => void; onAddStock: () => void; onDelete: () => void }) {
  const t = useT();
  const batches = [...p.stockBatches]
    .filter((b) => b.quantity > 0)
    .sort((a, b) => (a.expiryDate ?? "9999").localeCompare(b.expiryDate ?? "9999"));
  const out = p.totalQuantity <= 0;

  return (
    <li className="flex min-w-0 flex-col rounded-xl border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="truncate font-semibold text-foreground" title={p.name}>{p.name}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <Badge tone="muted">{categoryName(p.category)}</Badge>
            {p.hsnCode && <span>HSN {p.hsnCode}</span>}
            <span>GST {formatQty(p.gstRate)}%</span>
          </div>
        </div>
        <div className="flex shrink-0 gap-0.5">
          <Tooltip>
            <TooltipTrigger aria-label={t.inventory.editAria(p.name)} onClick={onEdit}
              className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground">
              <Pencil className="h-4 w-4" />
            </TooltipTrigger>
            <TooltipContent>{t.common.edit}</TooltipContent>
          </Tooltip>
          {isOwner && (
            <Tooltip>
              <TooltipTrigger aria-label={t.inventory.deleteAria(p.name)} onClick={onDelete}
                className="rounded-lg p-2 text-muted-foreground hover:bg-destructive-soft hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </TooltipTrigger>
              <TooltipContent>{t.common.delete}</TooltipContent>
            </Tooltip>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <div>
          <p className="text-sm text-muted-foreground">{t.inventory.totalStock}</p>
          <p className={cn("tabular text-2xl font-bold", out ? "text-destructive" : p.lowStock ? "text-warning" : "text-foreground")}>
            <span>{formatQty(p.totalQuantity)} {p.unit}</span>
          </p>
        </div>
        {out ? (
          <Badge tone="danger">{t.inventory.outOfStock}</Badge>
        ) : p.lowStock ? (
          <Badge tone="warning"><AlertTriangle className="mr-1 h-3 w-3" aria-hidden />{t.inventory.lowStock}</Badge>
        ) : null}
      </div>

      {batches.length > 0 && (
        <ul className="mt-3 space-y-1.5 border-t pt-3 text-sm" aria-label={t.inventory.batches}>
          {batches.slice(0, 3).map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate text-muted-foreground">
                {b.batchNo || "—"} · {formatQty(b.quantity)} {p.unit}
                {b.expiryDate && ` · ${formatDate(b.expiryDate)}`}
              </span>
              <span className="tabular shrink-0 font-medium">{formatINR(b.sellingPrice)}/{p.unit}</span>
            </li>
          ))}
          {batches.length > 3 && <li className="text-xs text-muted-foreground">{t.inventory.moreBatches(batches.length - 3)}</li>}
        </ul>
      )}

      <Button variant="outline" className="mt-4 w-full" onClick={onAddStock}>
        <PackagePlus className="h-4 w-4" /> {t.inventory.addStock}
      </Button>
    </li>
  );
}
