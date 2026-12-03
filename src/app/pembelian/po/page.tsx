"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import clsx from "clsx";
import { Plus, Search } from "lucide-react";
import { api } from "@/lib/api";
import { PurchaseOrder, StatusPurchaseOrder, Supplier } from "@/lib/types";
import { formatDateLong, formatRupiah, withinLastDays } from "@/lib/format";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/Panel";
import { Pagination, paginate } from "@/components/ui/Pagination";
import { SortableTh, SortResetButton } from "@/components/ui/SortableTh";
import { useSort, compareMulti } from "@/lib/useSort";
import { DetailPurchaseOrderModal } from "@/components/pembelian/DetailPurchaseOrderModal";

type SortKey = "kode" | "namaMitra" | "tanggalTerbit" | "targetSelesai" | "total" | "status";

const STATUS_ORDER: Record<StatusPurchaseOrder, number> = {
  draft: 0,
  terbit: 1,
  dibatalkan: 2,
};

const TABS: { key: StatusPurchaseOrder; label: string }[] = [
  { key: "draft", label: "Draft" },
  { key: "terbit", label: "Terbit" },
  { key: "dibatalkan", label: "Dibatalkan" },
];

const PERIOD_OPTIONS = [
  { value: 30, label: "30 Hari Terakhir" },
  { value: 90, label: "90 Hari Terakhir" },
  { value: 36500, label: "Semua Waktu" },
];

function StatusBadge({ status }: { status: StatusPurchaseOrder }) {
  const config = {
    draft: { label: "Draft", className: "bg-zinc-100 text-zinc-600" },
    terbit: { label: "Terbit", className: "bg-emerald-50 text-emerald-600" },
    dibatalkan: { label: "Dibatalkan", className: "bg-red-50 text-red-500" },
  }[status];
  return (
    <span className={clsx("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold", config.className)}>{config.label}</span>
  );
}

export default function PurchaseOrderPage() {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const selectedId = params?.id ?? null;
  const [list, setList] = useState<PurchaseOrder[] | null>(null);
  const [supplier, setSupplier] = useState<Supplier[]>([]);
  const [tab, setTab] = useState<StatusPurchaseOrder>("draft");
  const [search, setSearch] = useState("");
  const [periodDays, setPeriodDays] = useState(90);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const { criteria, toggleSort, resetSort, isDefault } = useSort<SortKey>("kode", "asc");

  function reload() {
    api.purchaseOrder().then(setList);
  }

  useEffect(() => {
    reload();
    api.supplier().then(setSupplier);
  }, []);

  function sortValue(po: PurchaseOrder, key: SortKey): string | number {
    switch (key) {
      case "kode":
        return po.kode.toLowerCase();
      case "namaMitra":
        return po.namaMitra.toLowerCase();
      case "tanggalTerbit":
        return new Date(po.tanggalTerbit).getTime();
      case "targetSelesai":
        return po.targetSelesai ? new Date(po.targetSelesai).getTime() : 0;
      case "total":
        return po.total;
      case "status":
        return STATUS_ORDER[po.status];
    }
  }

  const filtered = useMemo(() => {
    if (!list) return null;
    const q = search.trim().toLowerCase();
    return list
      .filter((po) => po.status === tab)
      .filter((po) => withinLastDays(po.tanggalTerbit, periodDays))
      .filter((po) => {
        if (!q) return true;
        return po.kode.toLowerCase().includes(q) || po.namaMitra.toLowerCase().includes(q);
      })
      .sort((a, b) => compareMulti(a, b, criteria, sortValue));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list, tab, search, periodDays, criteria]);

  const ids = useMemo(() => (filtered ?? []).map((po) => po.id), [filtered]);
  const paged = filtered ? paginate(filtered, page, pageSize) : null;

  return (
    <div className="flex-1 space-y-6 px-4 py-5 sm:px-8 sm:py-6">
      <PageHeader
        title="Purchase Order / SPK"
        subtitle="Pemesanan barang ke supplier atau surat perintah kerja jasa ke vendor luar"
        action={
          <button
            type="button"
            onClick={() => router.push("/pembelian/po/baru")}
            className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-green-700"
          >
            <Plus className="h-4 w-4" />
            Buat PO / SPK
          </button>
        }
      />

      <div className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex border-b border-zinc-100">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTab(t.key);
                  setPage(1);
                }}
                className={clsx(
                  "border-b-2 px-4 py-2 text-sm font-semibold transition-colors",
                  tab === t.key ? "border-green-600 text-green-600" : "border-transparent text-zinc-400 hover:text-zinc-600"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <select
            value={periodDays}
            onChange={(e) => setPeriodDays(Number(e.target.value))}
            className="rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-700 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
          >
            {PERIOD_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari kode / nama vendor..."
              className="w-full rounded-lg border border-zinc-200 py-2 pl-9 pr-3 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
            />
          </div>
          <SortResetButton visible={!isDefault} onReset={resetSort} />
        </div>

        {!paged ? (
          <p className="text-sm text-zinc-400">Memuat…</p>
        ) : paged.length === 0 ? (
          <EmptyState label="Belum ada data" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-100 text-xs uppercase tracking-wide text-zinc-400">
                  <SortableTh label="Kode" sortKey="kode" criteria={criteria} onSort={toggleSort} />
                  <SortableTh label="Vendor / Pelaksana" sortKey="namaMitra" criteria={criteria} onSort={toggleSort} />
                  <SortableTh label="Tanggal Terbit" sortKey="tanggalTerbit" criteria={criteria} onSort={toggleSort} />
                  <SortableTh label="Target Selesai" sortKey="targetSelesai" criteria={criteria} onSort={toggleSort} />
                  <SortableTh label="Total" sortKey="total" criteria={criteria} onSort={toggleSort} align="right" />
                  <SortableTh label="Status" sortKey="status" criteria={criteria} onSort={toggleSort} />
                </tr>
              </thead>
              <tbody>
                {paged.map((po) => (
                  <tr
                    key={po.id}
                    onClick={() => router.push(`/pembelian/po/${po.id}`)}
                    className="cursor-pointer border-b border-zinc-50 last:border-0 hover:bg-zinc-50"
                  >
                    <td className="py-3 pr-4 font-medium text-green-600">{po.kode}</td>
                    <td className="py-3 pr-4 text-zinc-700">{po.namaMitra}</td>
                    <td className="py-3 pr-4 text-zinc-500">{formatDateLong(po.tanggalTerbit)}</td>
                    <td className="py-3 pr-4 text-zinc-500">{po.targetSelesai ? formatDateLong(po.targetSelesai) : "-"}</td>
                    <td className="py-3 pr-4 text-right font-semibold text-zinc-900">{formatRupiah(po.total)}</td>
                    <td className="py-3 pr-0">
                      <StatusBadge status={po.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filtered && filtered.length > 0 && (
          <Pagination
            page={page}
            pageSize={pageSize}
            totalItems={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
        )}
      </div>

      {selectedId && (
        <DetailPurchaseOrderModal
          purchaseOrderId={selectedId}
          ids={ids}
          supplierList={supplier}
          onClose={() => router.push("/pembelian/po")}
          onNavigate={(id) => router.push(`/pembelian/po/${id}`)}
          onDeleted={() => {
            router.push("/pembelian/po");
            reload();
          }}
          onUpdated={() => reload()}
        />
      )}
    </div>
  );
}
