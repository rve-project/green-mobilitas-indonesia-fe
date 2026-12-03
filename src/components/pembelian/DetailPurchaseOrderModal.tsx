"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight, FileText, Pencil, Printer, Trash2, X } from "lucide-react";
import { api } from "@/lib/api";
import { confirmDelete } from "@/lib/confirm";
import { Kendaraan, PurchaseOrder, StatusPurchaseOrder, Supplier } from "@/lib/types";
import { formatDateLong, formatRupiah, hitungTotalSetelahDiskon, labelDiskon } from "@/lib/format";
import { Select } from "@/components/ui/Select";

interface DetailPurchaseOrderModalProps {
  purchaseOrderId: string;
  ids: string[];
  supplierList: Supplier[];
  onClose: () => void;
  onNavigate: (id: string) => void;
  onDeleted: (id: string) => void;
  onUpdated: () => void;
}

const STATUS_OPTIONS = [
  { value: "draft", label: "Draft" },
  { value: "terbit", label: "Terbit" },
  { value: "dibatalkan", label: "Dibatalkan" },
];

export function DetailPurchaseOrderModal({
  purchaseOrderId,
  ids,
  supplierList,
  onClose,
  onNavigate,
  onDeleted,
  onUpdated,
}: DetailPurchaseOrderModalProps) {
  const router = useRouter();
  const [fetched, setFetched] = useState<{ id: string; po: PurchaseOrder | null; notFound: boolean }>({
    id: "",
    po: null,
    notFound: false,
  });
  const [kendaraanList, setKendaraanList] = useState<Kendaraan[]>([]);
  const [statusSaving, setStatusSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    api.kendaraan().then(setKendaraanList);
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .getPurchaseOrder(purchaseOrderId)
      .then((po) => {
        if (!cancelled) setFetched({ id: purchaseOrderId, po, notFound: false });
      })
      .catch(() => {
        if (!cancelled) setFetched({ id: purchaseOrderId, po: null, notFound: true });
      });
    return () => {
      cancelled = true;
    };
  }, [purchaseOrderId]);

  const po = fetched.id === purchaseOrderId ? fetched.po : null;
  const notFound = fetched.id === purchaseOrderId && fetched.notFound;
  const index = ids.indexOf(purchaseOrderId);
  const supplier = supplierList.find((s) => s.id === po?.supplierId);
  const kendaraan = kendaraanList.find((k) => k.id === po?.kendaraanId);

  async function handleStatusChange(status: string) {
    if (!po) return;
    setStatusSaving(true);
    try {
      const updated = await api.updatePurchaseOrder(po.id, { status: status as StatusPurchaseOrder });
      setFetched({ id: po.id, po: updated, notFound: false });
      onUpdated();
    } finally {
      setStatusSaving(false);
    }
  }

  async function handleDelete() {
    if (!po) return;
    if (!(await confirmDelete(`Hapus ${po.kode}? Tindakan ini tidak bisa dibatalkan.`))) return;
    setDeleting(true);
    try {
      await api.deletePurchaseOrder(po.id);
      onDeleted(po.id);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={index <= 0}
              onClick={() => index > 0 && onNavigate(ids[index - 1])}
              aria-label="Sebelumnya"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={index === -1 || index >= ids.length - 1}
              onClick={() => index < ids.length - 1 && onNavigate(ids[index + 1])}
              aria-label="Berikutnya"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-green-50 text-green-600">
              <FileText className="h-4 w-4" />
            </span>
            <p className="text-sm font-bold text-zinc-900">#{po?.kode ?? "..."}</p>
            {po && (
              <Select
                value={po.status}
                onChange={handleStatusChange}
                options={STATUS_OPTIONS}
                className="w-32"
                disabled={statusSaving}
              />
            )}
          </div>
          <div className="flex items-center gap-2">
            {po && (
              <Link
                href={`/pembelian/po/${purchaseOrderId}/cetak`}
                className="flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Cetak
              </Link>
            )}
            {po && (
              <Link
                href={`/pembelian/po/${purchaseOrderId}/edit`}
                className="flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </Link>
            )}
            {po && (
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? "Menghapus..." : "Hapus"}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {notFound && <p className="text-sm text-zinc-400">Data tidak ditemukan.</p>}
          {!po && !notFound && <p className="text-sm text-zinc-400">Memuat…</p>}
          {po && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-zinc-200 p-3">
                  <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-400">Vendor / Pelaksana</p>
                  <p className="text-sm font-semibold text-zinc-900">{po.namaMitra}</p>
                  {supplier && <p className="text-xs text-zinc-400">Terhubung ke Supplier: {supplier.nama}</p>}
                  {po.alamatMitra && <p className="mt-1 text-xs text-zinc-600">{po.alamatMitra}</p>}
                  {po.kontakMitra && <p className="text-xs text-zinc-600">{po.kontakMitra}</p>}
                  {po.upJabatan && <p className="text-xs text-zinc-600">UP: {po.upJabatan}</p>}
                </div>
                <div className="rounded-lg border border-zinc-200 p-3 text-xs">
                  <div className="flex justify-between py-0.5">
                    <span className="text-zinc-500">Tanggal Terbit</span>
                    <span className="font-medium text-zinc-900">{formatDateLong(po.tanggalTerbit)}</span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-zinc-500">Target Selesai</span>
                    <span className="font-medium text-zinc-900">{po.targetSelesai ? formatDateLong(po.targetSelesai) : "-"}</span>
                  </div>
                  <div className="flex justify-between py-0.5">
                    <span className="text-zinc-500">Ref. Penawaran</span>
                    <span className="font-medium text-zinc-900">{po.refPenawaran || "-"}</span>
                  </div>
                  {(kendaraan || po.lokasiKerja) && (
                    <>
                      <div className="mt-1 border-t border-zinc-100 pt-1" />
                      {kendaraan && (
                        <div className="flex justify-between py-0.5">
                          <span className="text-zinc-500">Kendaraan</span>
                          <span className="font-medium text-zinc-900">
                            {kendaraan.merk} {kendaraan.model} ({kendaraan.platNomor})
                          </span>
                        </div>
                      )}
                      {po.lokasiKerja && (
                        <div className="flex justify-between py-0.5">
                          <span className="text-zinc-500">Lokasi Kerja</span>
                          <span className="font-medium text-zinc-900">{po.lokasiKerja}</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-zinc-400">Rincian Item</p>
                <div className="overflow-x-auto rounded-lg border border-zinc-100">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-zinc-100 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-400">
                        <th className="px-3 py-2 font-medium">Deskripsi</th>
                        <th className="px-3 py-2 text-right font-medium">Qty</th>
                        <th className="px-3 py-2 font-medium">Satuan</th>
                        <th className="px-3 py-2 text-right font-medium">Harga Satuan</th>
                        <th className="px-3 py-2 font-medium">Diskon</th>
                        <th className="px-3 py-2 text-right font-medium">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-50">
                      {po.items.map((item, i) => {
                        const total = hitungTotalSetelahDiskon(item.qty * item.hargaSatuan, item.diskonTipe, item.diskonPersen, item.diskonRp ?? 0);
                        return (
                          <tr key={i}>
                            <td className="px-3 py-2 text-zinc-900">{item.deskripsi}</td>
                            <td className="px-3 py-2 text-right text-zinc-700">{item.qty}</td>
                            <td className="px-3 py-2 text-zinc-500">{item.satuan}</td>
                            <td className="px-3 py-2 text-right text-zinc-700">{formatRupiah(item.hargaSatuan)}</td>
                            <td className="px-3 py-2 text-zinc-500">{labelDiskon(item) || "-"}</td>
                            <td className="px-3 py-2 text-right font-medium text-zinc-900">{formatRupiah(total)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {po.catatan && (
                <div className="rounded-lg bg-zinc-50 p-3 text-sm text-zinc-700">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-zinc-400">Catatan</p>
                  {po.catatan}
                </div>
              )}

              <div className="flex justify-end">
                <table className="w-64 text-sm">
                  <tbody>
                    <tr className="border-b border-zinc-100">
                      <td className="py-1 text-zinc-500">Subtotal</td>
                      <td className="py-1 text-right font-medium text-zinc-900">{formatRupiah(po.subtotal)}</td>
                    </tr>
                    <tr className="border-b border-zinc-100">
                      <td className="py-1 text-zinc-500">Pajak / PPN ({po.pajakPersen}%)</td>
                      <td className="py-1 text-right font-medium text-zinc-900">{formatRupiah(po.pajak)}</td>
                    </tr>
                    <tr>
                      <td className="py-1.5 text-sm font-bold text-zinc-900">Grand Total</td>
                      <td className="py-1.5 text-right text-sm font-bold text-green-600">{formatRupiah(po.total)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
