"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Calendar, Package, Plus, Save, Trash2, Truck } from "lucide-react";
import { api } from "@/lib/api";
import { Kendaraan, PajakSetting, Pelanggan, PurchaseOrderItem, Supplier } from "@/lib/types";
import { formatNumberId, formatRupiah, hitungTotalSetelahDiskon, parseNumberId } from "@/lib/format";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { DiskonItemInput } from "@/components/ui/DiskonItemInput";
import { IdSearchSelectField } from "@/components/ui/IdSearchSelectField";
import { RupiahInput } from "@/components/ui/RupiahInput";
import { DateInput } from "@/components/ui/DateInput";
import { TambahSupplierModal } from "@/components/supplier/TambahSupplierModal";
import { TambahKendaraanModal } from "@/components/pelanggan/TambahKendaraanModal";

type WorkingItem = PurchaseOrderItem;

const inputClass =
  "w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500";

function roundToNearest(value: number, step: number) {
  if (!step) return value;
  return Math.round(value / step) * step;
}

function todayInputDate() {
  return new Date().toISOString().slice(0, 10);
}

function blankItem(): WorkingItem {
  return { deskripsi: "", qty: 1, satuan: "PCS", hargaSatuan: 0, diskonTipe: "persen", diskonPersen: 0, diskonRp: 0 };
}

interface PurchaseOrderFormProps {
  mode: "create" | "edit";
  purchaseOrderId?: string;
}

export function PurchaseOrderForm({ mode, purchaseOrderId }: PurchaseOrderFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit";

  const [loading, setLoading] = useState(isEdit);
  const [kode, setKode] = useState<string | null>(null);
  const [supplierList, setSupplierList] = useState<Supplier[]>([]);
  const [kendaraanList, setKendaraanList] = useState<Kendaraan[]>([]);
  const [pelangganList, setPelangganList] = useState<Pelanggan[]>([]);
  const [pajakSetting, setPajakSetting] = useState<PajakSetting | null>(null);

  const [supplierId, setSupplierId] = useState("");
  const [supplierPickerOpen, setSupplierPickerOpen] = useState(false);
  const [showTambahSupplier, setShowTambahSupplier] = useState(false);
  const [namaMitra, setNamaMitra] = useState("");
  const [alamatMitra, setAlamatMitra] = useState("");
  const [kontakMitra, setKontakMitra] = useState("");
  const [upJabatan, setUpJabatan] = useState("");

  const [kendaraanId, setKendaraanId] = useState("");
  const [kendaraanPickerOpen, setKendaraanPickerOpen] = useState(false);
  const [lokasiKerja, setLokasiKerja] = useState("");
  // Kendaraan belongs to a Pelanggan (required field on the entity) -- creating a brand-new
  // vehicle from this vendor-facing PO/SPK form still needs to know whose customer it is, so
  // "Tambah Kendaraan" here is a 2-step flow: pick/search the Pelanggan first, then the usual
  // TambahKendaraanModal for that id.
  const [kendaraanAddStep, setKendaraanAddStep] = useState<"pelanggan" | "kendaraan" | null>(null);
  const [kendaraanAddPelangganId, setKendaraanAddPelangganId] = useState("");

  const [tanggalTerbit, setTanggalTerbit] = useState(todayInputDate());
  const [targetSelesai, setTargetSelesai] = useState("");
  const [refPenawaran, setRefPenawaran] = useState("");
  const [catatan, setCatatan] = useState("");
  const [status, setStatus] = useState<"draft" | "terbit" | "dibatalkan">("draft");

  const [items, setItems] = useState<WorkingItem[]>([blankItem()]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.supplier().then(setSupplierList);
    api.kendaraan().then(setKendaraanList);
    api.pelanggan().then(setPelangganList);
    api.getPajak().then(setPajakSetting);
  }, []);

  useEffect(() => {
    if (!isEdit || !purchaseOrderId) return;
    let cancelled = false;
    api.getPurchaseOrder(purchaseOrderId).then((po) => {
      if (cancelled) return;
      setKode(po.kode);
      setSupplierId(po.supplierId ?? "");
      setNamaMitra(po.namaMitra);
      setAlamatMitra(po.alamatMitra ?? "");
      setKontakMitra(po.kontakMitra ?? "");
      setUpJabatan(po.upJabatan ?? "");
      setKendaraanId(po.kendaraanId ?? "");
      setLokasiKerja(po.lokasiKerja ?? "");
      setTanggalTerbit(po.tanggalTerbit.slice(0, 10));
      setTargetSelesai(po.targetSelesai ? po.targetSelesai.slice(0, 10) : "");
      setRefPenawaran(po.refPenawaran ?? "");
      setCatatan(po.catatan ?? "");
      setStatus(po.status);
      setItems(po.items.length > 0 ? po.items : [blankItem()]);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [isEdit, purchaseOrderId]);

  const supplierTerpilih = supplierList.find((s) => s.id === supplierId);
  const kendaraanTerpilih = kendaraanList.find((k) => k.id === kendaraanId);

  function pickSupplier(id: string) {
    setSupplierId(id);
    setSupplierPickerOpen(false);
    const s = supplierList.find((sup) => sup.id === id);
    if (s) {
      setNamaMitra(s.nama);
      setAlamatMitra(s.alamat ?? "");
      setKontakMitra(s.telepon || s.kontakPIC || "");
      setUpJabatan(s.namaPIC ?? "");
    }
  }

  function updateItem(index: number, patch: Partial<WorkingItem>) {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, ...patch } : it)));
  }

  function removeItem(index: number) {
    setItems((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : prev));
  }

  const subtotal = useMemo(
    () =>
      items.reduce(
        (sum, it) => sum + hitungTotalSetelahDiskon(it.qty * it.hargaSatuan, it.diskonTipe, it.diskonPersen, it.diskonRp ?? 0),
        0
      ),
    [items]
  );
  const pajakPersen = pajakSetting?.aktif ? pajakSetting.persentase : 0;
  const pajakNominal = pajakSetting ? roundToNearest(subtotal * (pajakPersen / 100), pajakSetting.pembulatan) : 0;
  const total = subtotal + pajakNominal;

  async function handleSubmit() {
    setError(null);
    if (!namaMitra.trim()) {
      setError("Nama vendor/mitra wajib diisi");
      return;
    }
    const validItems = items.filter((it) => it.deskripsi.trim());
    if (validItems.length === 0) {
      setError("Minimal 1 item harus diisi");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        tanggalTerbit: new Date(tanggalTerbit).toISOString(),
        targetSelesai: targetSelesai ? new Date(targetSelesai).toISOString() : undefined,
        refPenawaran: refPenawaran || undefined,
        supplierId: supplierId || undefined,
        namaMitra,
        alamatMitra: alamatMitra || undefined,
        kontakMitra: kontakMitra || undefined,
        upJabatan: upJabatan || undefined,
        kendaraanId: kendaraanId || undefined,
        lokasiKerja: lokasiKerja || undefined,
        catatan: catatan || undefined,
        status,
        items: validItems,
      };
      const saved = isEdit && purchaseOrderId
        ? await api.updatePurchaseOrder(purchaseOrderId, payload)
        : await api.createPurchaseOrder(payload);
      router.push(`/pembelian/po/${saved.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan Purchase Order / SPK");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex-1 px-4 py-5 sm:px-8 sm:py-6">
        <p className="text-sm text-zinc-400">Memuat...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-6 px-4 py-5 sm:px-8 sm:py-6">
      <div>
        <Breadcrumb
          items={[
            { label: "Purchase Order / SPK", href: "/pembelian/po" },
            { label: isEdit ? `Edit ${kode ?? ""}` : "Buat Baru" },
          ]}
        />
        <h1 className="text-2xl font-bold text-zinc-900">{isEdit ? "Edit Purchase Order / SPK" : "Buat Purchase Order / SPK"}</h1>
        <p className="text-sm text-zinc-500">Pemesanan barang ke supplier atau surat perintah kerja jasa ke vendor luar</p>
      </div>

      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <p className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <Building2 className="h-4 w-4 text-green-600" /> Vendor / Pelaksana
          </p>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-zinc-700">Pilih dari Supplier (opsional)</span>
            {!supplierId && !supplierPickerOpen && (
              <button
                type="button"
                onClick={() => setSupplierPickerOpen(true)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-green-200 p-3 text-sm font-medium text-green-600 hover:bg-green-50"
              >
                <Plus className="h-4 w-4" />
                Pilih dari Supplier
              </button>
            )}
            {!supplierId && supplierPickerOpen && (
              <IdSearchSelectField
                value={supplierId}
                onChange={(id) => id && pickSupplier(id)}
                options={supplierList.map((s) => ({ id: s.id, label: s.nama, sublabel: s.telepon }))}
                onAddNew={() => setShowTambahSupplier(true)}
                placeholder="Cari nama supplier..."
              />
            )}
            {supplierId && (
              <div className="flex items-center justify-between rounded-lg border border-zinc-200 p-2.5">
                <p className="text-sm font-medium text-zinc-900">{supplierTerpilih?.nama}</p>
                <button
                  type="button"
                  onClick={() => setSupplierId("")}
                  className="text-xs font-medium text-green-600 hover:underline"
                >
                  Lepas
                </button>
              </div>
            )}
            <p className="mt-1 text-xs text-zinc-400">Memilih supplier otomatis mengisi field di bawah -- tetap bisa diedit manual.</p>
          </div>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-zinc-700">
              Nama Mitra <span className="text-red-500">*</span>
            </span>
            <input value={namaMitra} onChange={(e) => setNamaMitra(e.target.value)} placeholder="Nama perusahaan/bengkel/PIC" className={inputClass} />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-zinc-700">Alamat</span>
            <textarea value={alamatMitra} onChange={(e) => setAlamatMitra(e.target.value)} rows={2} className={inputClass} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-zinc-700">Kontak / WA</span>
              <input value={kontakMitra} onChange={(e) => setKontakMitra(e.target.value)} className={inputClass} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-zinc-700">UP / Jabatan</span>
              <input value={upJabatan} onChange={(e) => setUpJabatan(e.target.value)} placeholder="Nama penerima order" className={inputClass} />
            </label>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <p className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
              <Calendar className="h-4 w-4 text-green-600" /> Dokumen
            </p>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-zinc-700">Tanggal Terbit</span>
                <DateInput value={tanggalTerbit} onChange={setTanggalTerbit} />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-zinc-700">Target Selesai</span>
                <DateInput value={targetSelesai} onChange={setTargetSelesai} />
              </label>
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-zinc-700">Ref. Penawaran</span>
              <input value={refPenawaran} onChange={(e) => setRefPenawaran(e.target.value)} className={inputClass} />
            </label>
          </div>

          <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <p className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
              <Truck className="h-4 w-4 text-green-600" /> Detail Objek / Unit Kerja (opsional)
            </p>
            <div>
              {!kendaraanId && !kendaraanPickerOpen && (
                <button
                  type="button"
                  onClick={() => setKendaraanPickerOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-zinc-200 p-3 text-sm font-medium text-zinc-600 hover:bg-zinc-50"
                >
                  <Plus className="h-4 w-4" />
                  Pilih Kendaraan
                </button>
              )}
              {!kendaraanId && kendaraanPickerOpen && (
                <IdSearchSelectField
                  value={kendaraanId}
                  onChange={(id) => {
                    if (id) {
                      setKendaraanId(id);
                      setKendaraanPickerOpen(false);
                    }
                  }}
                  options={kendaraanList.map((k) => ({ id: k.id, label: `${k.merk} ${k.model}`, sublabel: k.platNomor }))}
                  onAddNew={() => setKendaraanAddStep("pelanggan")}
                  placeholder="Cari plat nomor / model..."
                />
              )}
              {kendaraanId && (
                <div className="flex items-center justify-between rounded-lg border border-zinc-200 p-2.5">
                  <p className="text-sm font-medium text-zinc-900">
                    {kendaraanTerpilih?.merk} {kendaraanTerpilih?.model} ({kendaraanTerpilih?.platNomor})
                  </p>
                  <button
                    type="button"
                    onClick={() => setKendaraanId("")}
                    className="text-xs font-medium text-green-600 hover:underline"
                  >
                    Lepas
                  </button>
                </div>
              )}
            </div>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-zinc-700">Lokasi Kerja</span>
              <input value={lokasiKerja} onChange={(e) => setLokasiKerja(e.target.value)} placeholder="Workshop / On-Site" className={inputClass} />
            </label>
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <Package className="h-4 w-4 text-green-600" /> Rincian Pemesanan Barang / Tindakan Jasa
          </p>
          <button
            type="button"
            onClick={() => setItems((prev) => [...prev, blankItem()])}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-600 hover:bg-zinc-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Baris
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-100 text-xs uppercase tracking-wide text-zinc-400">
                <th className="w-8 px-2 py-1.5 font-medium">No</th>
                <th className="px-2 py-1.5 font-medium">Deskripsi Barang / Jenis Tindakan / Jasa</th>
                <th className="w-20 px-2 py-1.5 text-right font-medium">Qty</th>
                <th className="w-24 px-2 py-1.5 font-medium">Satuan</th>
                <th className="w-36 px-2 py-1.5 text-right font-medium">Harga Satuan</th>
                <th className="w-32 px-2 py-1.5 font-medium">Diskon</th>
                <th className="w-32 px-2 py-1.5 text-right font-medium">Total</th>
                <th className="w-8 px-2 py-1.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50">
              {items.map((item, i) => {
                const itemTotal = hitungTotalSetelahDiskon(item.qty * item.hargaSatuan, item.diskonTipe, item.diskonPersen, item.diskonRp ?? 0);
                return (
                  <tr key={i}>
                    <td className="px-2 py-1.5 text-zinc-500">{i + 1}</td>
                    <td className="px-2 py-1.5">
                      <input
                        value={item.deskripsi}
                        onChange={(e) => updateItem(i, { deskripsi: e.target.value })}
                        placeholder="Deskripsi item / tindakan"
                        className={inputClass}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatNumberId(item.qty)}
                        onChange={(e) => updateItem(i, { qty: parseNumberId(e.target.value) || 1 })}
                        className={`${inputClass} text-right`}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input value={item.satuan} onChange={(e) => updateItem(i, { satuan: e.target.value })} className={inputClass} />
                    </td>
                    <td className="px-2 py-1.5">
                      <RupiahInput
                        value={String(item.hargaSatuan)}
                        onChange={(v) => updateItem(i, { hargaSatuan: Number(v) || 0 })}
                        className={`${inputClass} text-right`}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <DiskonItemInput
                        tipe={item.diskonTipe ?? "persen"}
                        persen={item.diskonPersen}
                        rupiah={item.diskonRp ?? 0}
                        onChange={(patch) => updateItem(i, patch)}
                      />
                    </td>
                    <td className="px-2 py-1.5 text-right font-medium text-zinc-900">{formatRupiah(itemTotal)}</td>
                    <td className="px-2 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => removeItem(i)}
                        disabled={items.length <= 1}
                        className="text-zinc-400 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label="Hapus baris"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <p className="text-sm font-semibold text-zinc-900">Catatan Khusus / Instruksi Tambahan</p>
          <textarea
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
            rows={4}
            placeholder="Instruksi teknis, spesifikasi khusus, atau catatan pengiriman..."
            className={inputClass}
          />
        </div>

        <div className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="flex justify-between text-sm">
            <span className="text-zinc-500">Subtotal</span>
            <span className="font-medium text-zinc-900">{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-zinc-500">Pajak / PPN ({pajakPersen}%)</span>
            <span className="font-medium text-zinc-900">{formatRupiah(pajakNominal)}</span>
          </div>
          <div className="flex justify-between border-t border-zinc-100 pt-2">
            <span className="text-sm font-bold text-zinc-900">Grand Total</span>
            <span className="text-lg font-bold text-green-600">{formatRupiah(total)}</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
        <label className="flex items-center gap-2 text-sm font-medium text-zinc-700">
          Status
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "draft" | "terbit" | "dibatalkan")}
            className="rounded-lg border border-zinc-200 px-3 py-1.5 text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
          >
            <option value="draft">Draft</option>
            <option value="terbit">Terbit</option>
            <option value="dibatalkan">Dibatalkan</option>
          </select>
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.push("/pembelian/po")}
            className="rounded-lg border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-600 hover:bg-zinc-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={handleSubmit}
            className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-700 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {submitting ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </div>

      {showTambahSupplier && (
        <TambahSupplierModal
          onClose={() => setShowTambahSupplier(false)}
          onSaved={(s) => {
            setSupplierList((prev) => [s, ...prev]);
            setSupplierId(s.id);
            setSupplierPickerOpen(false);
            setNamaMitra(s.nama);
            setAlamatMitra(s.alamat ?? "");
            setKontakMitra(s.telepon || s.kontakPIC || "");
            setUpJabatan(s.namaPIC ?? "");
            setShowTambahSupplier(false);
          }}
        />
      )}

      {kendaraanAddStep === "pelanggan" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
            <p className="mb-1 text-sm font-semibold text-zinc-900">Kendaraan baru ini milik pelanggan mana?</p>
            <p className="mb-3 text-xs text-zinc-400">Setiap kendaraan di sistem tercatat atas nama satu pelanggan.</p>
            <IdSearchSelectField
              value={kendaraanAddPelangganId}
              onChange={(id) => {
                if (id) {
                  setKendaraanAddPelangganId(id);
                  setKendaraanAddStep("kendaraan");
                }
              }}
              options={pelangganList.map((p) => ({ id: p.id, label: p.nama, sublabel: p.telepon }))}
              placeholder="Cari nama pelanggan..."
            />
            <button
              type="button"
              onClick={() => setKendaraanAddStep(null)}
              className="mt-3 rounded-lg border border-zinc-200 px-4 py-2 text-sm font-semibold text-zinc-600 hover:bg-zinc-50"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {kendaraanAddStep === "kendaraan" && (
        <TambahKendaraanModal
          pelangganId={kendaraanAddPelangganId}
          onClose={() => setKendaraanAddStep(null)}
          onSaved={(k) => {
            setKendaraanList((prev) => [k, ...prev]);
            setKendaraanId(k.id);
            setKendaraanPickerOpen(false);
            setKendaraanAddStep(null);
          }}
        />
      )}
    </div>
  );
}
