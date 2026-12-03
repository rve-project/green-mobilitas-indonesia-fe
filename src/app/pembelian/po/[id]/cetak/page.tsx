"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Printer } from "lucide-react";
import { api } from "@/lib/api";
import { CompanyProfile, Kendaraan, PurchaseOrder } from "@/lib/types";
import { formatDateFull, formatRupiah, hitungTotalSetelahDiskon, labelDiskon } from "@/lib/format";
import { Breadcrumb } from "@/components/ui/Breadcrumb";

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex gap-2">
      <span className="w-28 shrink-0 text-zinc-500">{label}</span>
      <span className={`flex-1 ${bold ? "font-semibold text-zinc-900" : "text-zinc-700"}`}>: {value}</span>
    </div>
  );
}

/** Stacked label-over-value, used instead of Row() in the two narrow side-by-side boxes
 * (KEPADA / DETAIL OBJEK) -- Row's side-by-side colon layout wraps awkwardly once the column
 * narrows that much, especially with longer labels like "UP/Jabatan". */
function MiniField({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="mt-1 first:mt-0">
      <p className="text-[9px] uppercase tracking-wide text-zinc-400">{label}</p>
      <p className={bold ? "font-semibold text-zinc-900" : "text-zinc-700"}>{value}</p>
    </div>
  );
}

export default function CetakPurchaseOrderPage() {
  const { id } = useParams<{ id: string }>();

  const [po, setPo] = useState<PurchaseOrder | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  const [kendaraanList, setKendaraanList] = useState<Kendaraan[]>([]);

  useEffect(() => {
    api
      .getPurchaseOrder(id)
      .then(setPo)
      .catch(() => setNotFound(true));
    api.getCompanyProfile().then(setProfile);
    api.kendaraan().then(setKendaraanList);
  }, [id]);

  if (notFound) {
    return <div className="p-8 text-sm text-zinc-400">Data tidak ditemukan.</div>;
  }
  if (!po || !profile) {
    return <div className="p-8 text-sm text-zinc-400">Memuat dokumen…</div>;
  }

  const kendaraan = kendaraanList.find((k) => k.id === po.kendaraanId);

  return (
    <div className="min-h-screen bg-zinc-100 print:bg-white">
      <style>{`@page { size: A4; margin: 12mm; }`}</style>

      <div className="mx-auto flex max-w-3xl items-center justify-between py-4 print:hidden">
        <Breadcrumb items={[{ label: "Purchase Order / SPK", href: "/pembelian/po" }, { label: `Cetak ${po.kode}` }]} />
        <button
          type="button"
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-green-700"
        >
          <Printer className="h-4 w-4" />
          Cetak
        </button>
      </div>

      <div className="relative mx-auto w-[210mm] bg-white p-[12mm] text-[13px] shadow-lg print:w-auto print:shadow-none">
        <div className="relative flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-gmi-green.png" alt="Logo" className="h-16 w-16 object-contain" />
            <div>
              <p className="text-lg font-bold leading-none text-zinc-900">{profile.namaPerusahaan}</p>
              <p className="mt-1 text-[11px] text-zinc-500">{profile.alamat}</p>
              <p className="mt-0.5 text-[11px] text-zinc-500">
                {profile.telepon}
                {profile.telepon && profile.email ? " · " : ""}
                {profile.email}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold text-zinc-900">PURCHASE ORDER / SPK</p>
            <p className="text-[11px] italic text-zinc-500">Pemesanan Barang / Surat Perintah Kerja Tindakan Jasa</p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-[2fr_3fr] gap-3">
          <div className="rounded-lg border border-zinc-300 p-2.5 text-xs">
            <Row label="No. Dokumen" value={po.kode} bold />
            <Row label="Tanggal Terbit" value={formatDateFull(po.tanggalTerbit)} />
            <Row label="Target Selesai" value={po.targetSelesai ? formatDateFull(po.targetSelesai) : "-"} />
            <Row label="Ref. Penawaran" value={po.refPenawaran || "-"} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-zinc-300 p-2.5 text-xs">
              <p className="mb-1.5 font-bold text-zinc-900">KEPADA (VENDOR/SUPPLIER/PELAKSANA)</p>
              <MiniField label="Nama Mitra" value={po.namaMitra} bold />
              <MiniField label="Alamat" value={po.alamatMitra || "-"} />
              <MiniField label="Kontak/WA" value={po.kontakMitra || "-"} />
              <MiniField label="UP/Jabatan" value={po.upJabatan || "-"} />
            </div>
            <div className="rounded-lg border border-zinc-300 p-2.5 text-xs">
              <p className="mb-1.5 font-bold text-zinc-900">DETAIL OBJEK/UNIT KERJA</p>
              <MiniField label="No. Polisi" value={kendaraan?.platNomor || "-"} />
              <MiniField label="Tipe/Model" value={kendaraan ? `${kendaraan.merk} ${kendaraan.model}` : "-"} />
              <MiniField label="Warna" value={kendaraan?.warna || "-"} />
              <MiniField label="Lokasi Kerja" value={po.lokasiKerja || "-"} />
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm font-bold text-zinc-900">RINCIAN PEMESANAN BARANG / TINDAKAN JASA</p>
        <table className="mt-1.5 w-full border-collapse text-xs">
          <thead>
            <tr className="bg-green-600 text-left text-white">
              <th className="w-8 px-2 py-1.5 font-semibold">No</th>
              <th className="px-2 py-1.5 font-semibold">Deskripsi Barang / Jenis Tindakan / Jasa</th>
              <th className="px-2 py-1.5 text-right font-semibold">Qty</th>
              <th className="px-2 py-1.5 font-semibold">Satuan</th>
              <th className="px-2 py-1.5 text-right font-semibold">Harga Satuan</th>
              <th className="px-2 py-1.5 font-semibold">Diskon</th>
              <th className="px-2 py-1.5 text-right font-semibold">Total Harga</th>
            </tr>
          </thead>
          <tbody>
            {po.items.map((item, i) => {
              const totalHarga = hitungTotalSetelahDiskon(item.qty * item.hargaSatuan, item.diskonTipe, item.diskonPersen, item.diskonRp ?? 0);
              return (
                <tr key={i} className="border-b border-zinc-200">
                  <td className="px-2 py-1.5">{i + 1}</td>
                  <td className="px-2 py-1.5">{item.deskripsi}</td>
                  <td className="px-2 py-1.5 text-right">{item.qty}</td>
                  <td className="px-2 py-1.5">{item.satuan}</td>
                  <td className="px-2 py-1.5 text-right">{formatRupiah(item.hargaSatuan)}</td>
                  <td className="px-2 py-1.5">{labelDiskon(item) || "-"}</td>
                  <td className="px-2 py-1.5 text-right">{formatRupiah(totalHarga)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-3 grid grid-cols-[3fr_2fr] gap-3">
          <div className="rounded-lg border border-zinc-300 p-2.5 text-xs">
            <p className="mb-1 font-semibold text-zinc-900">Catatan Khusus / Instruksi Tambahan:</p>
            <p className="whitespace-pre-line text-zinc-600">{po.catatan || "-"}</p>
          </div>
          <table className="w-full text-xs">
            <tbody>
              <tr className="border-b border-zinc-200">
                <td className="py-1 font-medium">Subtotal</td>
                <td className="py-1 text-right">{formatRupiah(po.subtotal)}</td>
              </tr>
              <tr className="border-b border-zinc-200">
                <td className="py-1 font-medium">Pajak / PPN ({po.pajakPersen}%)</td>
                <td className="py-1 text-right">{formatRupiah(po.pajak)}</td>
              </tr>
              <tr>
                <td className="py-1 text-sm font-bold">GRAND TOTAL</td>
                <td className="py-1 text-right text-sm font-bold">{formatRupiah(po.total)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-4 rounded-lg border border-zinc-300 p-3 text-[11px] leading-snug text-zinc-700">
          <p className="mb-1 font-semibold">SYARAT, KETENTUAN & PETUNJUK PENAGIHAN</p>
          <ol className="list-inside list-decimal space-y-0.5">
            <li>Pelaksana/Vendor wajib menyediakan barang atau menyelesaikan tindakan jasa sesuai spesifikasi, kuantitas, dan tenggat waktu yang disepakati.</li>
            <li>
              Setiap pekerjaan tambahan atau perubahan spesifikasi di luar daftar di atas wajib mendapat persetujuan tertulis dari{" "}
              {profile.namaPerusahaan}.
            </li>
            <li>Penagihan wajib melampirkan Invoice asli, Salinan PO/SPK ini, serta Surat Jalan / Berita Acara Serah Terima (BAST) yang telah ditandatangani.</li>
            <li>
              Kirimkan dokumen penagihan atau konfirmasi melalui WhatsApp {profile.telepon || "-"} atau email {profile.email || "-"}.
            </li>
          </ol>
        </div>

        <div className="mt-10 flex justify-between text-center text-xs">
          <div className="w-48">
            <p className="font-semibold">Dipesan / Diperintahkan Oleh,</p>
            <p>{profile.namaPerusahaan}</p>
            <p className="mb-16" />
            <p className="truncate border-t border-zinc-400 pt-1 text-zinc-500">Purchasing / Operasional</p>
          </div>
          <div className="w-48">
            <p className="font-semibold">Diketahui / Disetujui Oleh,</p>
            <p>{profile.namaPerusahaan}</p>
            <p className="mb-16" />
            <p className="truncate border-t border-zinc-400 pt-1 text-zinc-500">Manajer / Direktur</p>
          </div>
          <div className="w-48">
            <p className="font-semibold">Diterima / Disanggupi Oleh,</p>
            <p>Vendor / Pelaksana Kerja</p>
            <p className="mb-16" />
            <p className="truncate border-t border-zinc-400 pt-1 text-zinc-500">Nama Jelas, Tanda Tangan & Stempel</p>
          </div>
        </div>
      </div>
    </div>
  );
}
