export type DiskonTipe = "persen" | "rupiah";

export type StatusPelanggan = "aktif" | "nonaktif";

export interface Pelanggan {
  id: string;
  kode: string;
  nama: string;
  tipe?: string;
  telepon: string;
  email: string;
  npwp?: string;
  nik?: string;
  tanggalLahir?: string;
  kota: string;
  syaratPembayaran?: string;
  alamat: string;
  alamatPengiriman?: string;
  alamatPenagihan?: string;
  namaPIC?: string;
  kontakPIC?: string;
  plafonKredit?: number;
  saldoKredit?: number;
  status: StatusPelanggan;
  createdAt: string;
}

export interface PelangganStats {
  total: number;
  aktif: number;
  nonaktif: number;
}

export type StatusSupplier = "aktif" | "nonaktif";

export const SYARAT_PEMBAYARAN_OPTIONS = ["Cash", "NET 7", "NET 14", "NET 30", "NET 60"] as const;

export interface Supplier {
  id: string;
  kode: string;
  nama: string;
  tipe: string;
  telepon: string;
  email: string;
  npwp?: string;
  nik?: string;
  kota: string;
  syaratPembayaran?: string;
  alamat: string;
  alamatPengiriman?: string;
  alamatPenagihan?: string;
  namaPIC?: string;
  kontakPIC?: string;
  saldoKredit?: number;
  status: StatusSupplier;
  createdAt: string;
}

export interface SupplierStats {
  total: number;
  aktif: number;
  nonaktif: number;
}

export interface Kendaraan {
  id: string;
  pelangganId: string;
  tipe: string;
  platNomor: string;
  merk: string;
  model: string;
  tahun: number;
  warna?: string;
  createdAt: string;
}

export interface Mekanik {
  id: string;
  nama: string;
  spesialisasi?: string;
  createdAt: string;
}

export const SATUAN_OPTIONS = ["PCS", "SET", "BOX", "DUS", "METER", "KG", "UNIT", "JASA"] as const;
export type Satuan = (typeof SATUAN_OPTIONS)[number];

export interface BarangUnit {
  satuan: Satuan;
  hargaBeli: number;
  hargaJual: number;
  conversionFactor: number;
  komisi?: number;
  barcode?: string;
  isDefault: boolean;
}

export interface BarangStokLokasi {
  satuan: Satuan;
  lokasi: string;
  rak?: string;
  jumlah: number;
  stokMinimum?: number;
  stokMaksimum?: number;
}

export interface Barang {
  id: string;
  kode: string;
  nama: string;
  kategori: string;
  jenis?: string;
  grup?: string;
  deskripsi?: string;
  brand?: string;
  model?: string;
  supplierId?: string;
  satuan: Satuan;
  units: BarangUnit[];
  hargaBeli: number;
  hargaJual: number;
  stok: number;
  stokLokasi: BarangStokLokasi[];
  tampilBooking: boolean;
  aktif: boolean;
  createdAt: string;
}

export interface Jasa {
  id: string;
  kode: string;
  nama: string;
  kategori: string;
  jenis: string;
  model?: string;
  deskripsi?: string;
  harga: number;
  komisi: number;
  tampilBooking: boolean;
  aktif?: boolean;
  createdAt: string;
}

export type PaketItemTipe = "barang" | "jasa";

export interface PaketItem {
  tipe: PaketItemTipe;
  itemId: string;
  satuan?: string;
  qty: number;
  diskonTipe?: DiskonTipe;
  diskonPersen: number;
  diskonRp?: number;
}

export interface Paket {
  id: string;
  kode: string;
  nama: string;
  deskripsi?: string;
  items: PaketItem[];
  aktif: boolean;
  tampilBooking: boolean;
  createdAt: string;
}

export type StatusServis = "antrian" | "dikerjakan" | "menunggu_sparepart" | "selesai" | "dibatalkan";

export interface ItemServis {
  nama: string;
  qty: number;
  hargaSatuan: number;
}

export interface Servis {
  id: string;
  kendaraanId: string;
  mekanikId?: string;
  keluhan: string;
  status: StatusServis;
  items: ItemServis[];
  estimasiSelesai?: string;
  createdAt: string;
  updatedAt: string;
}

export type StatusInvoice = "selesai" | "draft" | "dibatalkan";
export type StatusPembayaran = "lunas" | "belum_dibayar" | "dibayar_setengah";
// "belum_selesai" and "menunggu_sparepart" are legacy values kept only so old stored invoices
// still read back as a valid status -- new writes always use one of the seven granular values
// below ("menunggu_sparepart" was split into inden_part/pending_part/part_susulan; see
// src/lib/statusPekerjaan.ts for how legacy values are normalized/displayed).
export type StatusPekerjaan =
  | "antrian"
  | "dikerjakan"
  | "inden_part"
  | "pending_part"
  | "part_susulan"
  | "selesai"
  | "diterima_customer"
  | "menunggu_sparepart"
  | "belum_selesai";

export interface InvoiceItem {
  tipe: PaketItemTipe;
  itemId: string;
  nama: string;
  kode?: string;
  satuan?: string;
  qty: number;
  hargaSatuan: number;
  diskonTipe?: DiskonTipe;
  diskonPersen: number;
  diskonRp?: number;
  lokasi?: string;
}

export interface Invoice {
  id: string;
  kode: string;
  pelangganId: string;
  kendaraanIds?: string[];
  kilometer?: number;
  tanggal: string;
  jatuhTempo?: string;
  syaratPembayaran?: string;
  metodePembayaran?: string;
  catatan?: string;
  keluhan?: string;
  items: InvoiceItem[];
  potonganPersen?: number;
  potonganRp?: number;
  subtotal?: number;
  dpp?: number;
  bebasPpn?: boolean;
  pajakPersen?: number;
  pajak?: number;
  total: number;
  dibayar: number;
  returTotal?: number;
  status: StatusInvoice;
  statusPekerjaan?: StatusPekerjaan;
  statusPembayaran: StatusPembayaran;
  createdAt: string;
}

export interface Pembayaran {
  id: string;
  invoiceId: string;
  tanggal: string;
  jumlah: number;
  metode?: string;
  catatan?: string;
  createdAt: string;
}

export interface ReturItem {
  itemId: string;
  nama: string;
  qty: number;
  hargaSatuan: number;
}

export type StatusRetur = "draft" | "ongoing" | "selesai";

export interface Retur {
  id: string;
  kode: string;
  invoiceId: string;
  tanggal: string;
  alasan?: string;
  items: ReturItem[];
  subtotal: number;
  potonganPersen?: number;
  potonganRp?: number;
  pajakPersen?: number;
  pajak?: number;
  total: number;
  status: StatusRetur;
  createdAt: string;
}

export type StatusPemasukan = "selesai" | "dibatalkan";

export interface PemasukanLain {
  id: string;
  kategori: string;
  deskripsi?: string;
  tanggal: string;
  jumlah: number;
  status: StatusPemasukan;
  createdAt: string;
}

export type StatusPembelian = "selesai" | "draft" | "dibatalkan";

export interface PembelianItem {
  itemId: string;
  nama: string;
  kode?: string;
  satuan?: string;
  qty: number;
  hargaSatuan: number;
  diskonTipe?: DiskonTipe;
  diskonPersen: number;
  diskonRp?: number;
  lokasi?: string;
}

export interface Pembelian {
  id: string;
  kode: string;
  supplierId: string;
  tanggal: string;
  jatuhTempo?: string;
  syaratPembayaran?: string;
  noInvoiceSupplier?: string;
  catatan?: string;
  metodePembayaran?: string;
  catatanPembayaran?: string;
  items: PembelianItem[];
  potonganPersen?: number;
  potonganRp?: number;
  subtotal?: number;
  dpp?: number;
  bebasPpn?: boolean;
  pajakPersen?: number;
  pajak?: number;
  biayaPengiriman?: number;
  biayaLainnya?: number;
  total: number;
  dibayar: number;
  returTotal?: number;
  status: StatusPembelian;
  statusPembayaran: StatusPembayaran;
  createdAt: string;
}

export type StatusPurchaseOrder = "draft" | "terbit" | "dibatalkan";

/** Free-text line -- NOT tied to the Barang/Jasa catalog (unlike PembelianItem) since a PO/SPK
 * can order anything from an external vendor, including services the internal Jasa catalog
 * never models, and never touches stock. */
export interface PurchaseOrderItem {
  deskripsi: string;
  qty: number;
  satuan: string;
  hargaSatuan: number;
  diskonTipe?: DiskonTipe;
  diskonPersen: number;
  diskonRp?: number;
}

/** Purchase Order (pengadaan barang) / Surat Perintah Kerja (jasa ke vendor luar) -- one shared
 * document shape/template for both, printed as "PURCHASE ORDER / SPK". */
export interface PurchaseOrder {
  id: string;
  kode: string;
  tanggalTerbit: string;
  targetSelesai?: string;
  refPenawaran?: string;
  supplierId?: string;
  namaMitra: string;
  alamatMitra?: string;
  kontakMitra?: string;
  upJabatan?: string;
  kendaraanId?: string;
  lokasiKerja?: string;
  items: PurchaseOrderItem[];
  catatan?: string;
  subtotal: number;
  pajakPersen: number;
  pajak: number;
  total: number;
  status: StatusPurchaseOrder;
  createdAt: string;
}

export type StatusPenerimaanBarang = "draft" | "terposting";

export interface PenerimaanBarangItem {
  itemId: string;
  nama: string;
  kode: string;
  satuan: string;
  lokasi: string;
  jumlah: number;
  hargaSatuan?: number;
  catatan?: string;
}

export interface PenerimaanBarang {
  id: string;
  kode: string;
  tanggal: string;
  alasan: string;
  catatan?: string;
  items: PenerimaanBarangItem[];
  status: StatusPenerimaanBarang;
  dibuatOleh?: string;
  postedAt?: string;
  createdAt: string;
}

export type StatusPengeluaranBarang = "draft" | "terposting";

export interface PengeluaranBarangItem {
  itemId: string;
  nama: string;
  kode: string;
  satuan: string;
  lokasi: string;
  jumlah: number;
  hargaSatuan?: number;
  catatan?: string;
}

export interface PengeluaranBarang {
  id: string;
  kode: string;
  tanggal: string;
  alasan: string;
  catatan?: string;
  items: PengeluaranBarangItem[];
  status: StatusPengeluaranBarang;
  dibuatOleh?: string;
  postedAt?: string;
  createdAt: string;
}

export interface StokOpnameItem {
  itemId: string;
  nama: string;
  kode: string;
  satuan: string;
  stokSistem: number;
  stokFisik: number;
  selisih: number;
}

export interface StokOpname {
  id: string;
  kode: string;
  tanggal: string;
  lokasi: string;
  items: StokOpnameItem[];
  totalSelisihItem: number;
  catatan?: string;
  createdAt: string;
}

export interface ReturPembelianItem {
  itemId: string;
  nama: string;
  qty: number;
  hargaSatuan: number;
}

export interface ReturPembelian {
  id: string;
  kode: string;
  pembelianId: string;
  tanggal: string;
  alasan?: string;
  items: ReturPembelianItem[];
  total: number;
  createdAt: string;
}

export interface PembayaranHutang {
  id: string;
  pembelianId: string;
  tanggal: string;
  jumlah: number;
  metode?: string;
  createdAt: string;
}

export type StatusPengeluaran = "selesai" | "dibatalkan";

export interface PengeluaranLain {
  id: string;
  kategori: string;
  deskripsi?: string;
  tanggal: string;
  jumlah: number;
  status: StatusPengeluaran;
  createdAt: string;
}

export const LOOKUP_TIPE_OPTIONS = [
  "kategori",
  "brand",
  "unit",
  "jenis",
  "grup",
  "model",
  "tipe-pembayaran",
  "syarat-pembayaran",
  "kategori-pemasukan",
  "kategori-pengeluaran",
  "tipe-pelanggan",
  "tipe-supplier",
  "tipe-kendaraan",
  "brand-kendaraan",
  "model-kendaraan",
  "alasan-retur",
] as const;
export type LookupTipe = (typeof LOOKUP_TIPE_OPTIONS)[number];

export interface Lookup {
  id: string;
  tipe: LookupTipe;
  nama: string;
  deskripsi?: string;
  jatuhTempoHari?: number;
  createdAt: string;
}

export interface PajakSetting {
  aktif: boolean;
  persentase: number;
  pembulatan: number;
}

export interface CompanyProfile {
  namaPerusahaan: string;
  alamat: string;
  telepon: string;
  email: string;
  bankNama: string;
  bankNoRekening: string;
  bankAtasNama: string;
}

export interface Posisi {
  id: string;
  kode: string;
  nama: string;
  deskripsi?: string;
  aktif: boolean;
  dapatDitugaskanServis: boolean;
  createdAt: string;
}

export type TipeLokasi = "toko" | "gudang" | "cabang";
export type StatusLokasi = "aktif" | "nonaktif";

export const TIPE_LOKASI_OPTIONS: { value: TipeLokasi; label: string }[] = [
  { value: "toko", label: "Toko" },
  { value: "gudang", label: "Gudang" },
  { value: "cabang", label: "Cabang" },
];

export interface Lokasi {
  id: string;
  nama: string;
  tipe: TipeLokasi;
  alamat: string;
  kota: string;
  telepon: string;
  status: StatusLokasi;
  createdAt: string;
}

export const SATUAN_GAJI_OPTIONS = [
  { value: "per_bulan", label: "Per Bulan" },
  { value: "per_minggu", label: "Per Minggu" },
  { value: "per_hari", label: "Per Hari" },
  { value: "per_jam", label: "Per Jam" },
] as const;
export type SatuanGaji = (typeof SATUAN_GAJI_OPTIONS)[number]["value"];
export type StatusKaryawan = "aktif" | "nonaktif";

export interface Karyawan {
  id: string;
  kode: string;
  nama: string;
  email?: string;
  telepon?: string;
  nik?: string;
  alamat?: string;
  posisiId?: string;
  tanggalMasuk: string;
  satuanGaji: SatuanGaji;
  gaji: number;
  status: StatusKaryawan;
  createdAt: string;
}

export interface KaryawanStats {
  total: number;
  aktif: number;
  nonaktif: number;
}

export const TIPE_GAJI_FILTER_OPTIONS = [
  { value: "semua", label: "Semua Tipe" },
  { value: "per_minggu", label: "Mingguan" },
  { value: "per_bulan", label: "Bulanan" },
  { value: "per_hari", label: "Harian" },
  { value: "per_jam", label: "Per Jam" },
] as const;
export type TipeGajiFilter = (typeof TIPE_GAJI_FILTER_OPTIONS)[number]["value"];

export interface PeriodeGajiRow {
  karyawanId: string;
  namaKaryawan: string;
  posisiNama?: string;
  satuanGaji: SatuanGaji;
  gajiPokok: number;
  komisi: number;
  potongan: number;
  totalTerima: number;
}

export interface PeriodeGaji {
  id: string;
  nama: string;
  catatan?: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  tipe: TipeGajiFilter;
  rows: PeriodeGajiRow[];
  totalGaji: number;
  totalKomisi: number;
  totalPotongan: number;
  totalKeseluruhan: number;
  createdAt: string;
}

export const USER_ROLE_OPTIONS = ["superadmin", "admin", "staff"] as const;
export type UserRole = (typeof USER_ROLE_OPTIONS)[number];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  superadmin: "Super Admin",
  admin: "Admin",
  staff: "Staff",
};

export interface User {
  id: string;
  nama: string;
  email: string;
  role: UserRole;
  /** Optional per-user menu restriction. Undefined = full access for the role (backward compatible default). */
  allowedModules?: string[];
  aktif: boolean;
  createdAt: string;
}
