"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { readMenuAction, saveSession, type SessionInput } from "@/app/actions";
import { FilePick, type Uploaded } from "@/components/file-pick";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Row = { rowId: string; id: string | null; nama: string; harga: string; kategori: string };

export type SessionFormInitial = {
  id: string;
  nama: string;
  tempat: string;
  deskripsi: string;
  batasPesan: string | null;
  menuFoto: Uploaded | null;
  qris: Uploaded | null;
  rekening: { bank: string; nomor: string; atasNama: string } | null;
  biayaLain: number;
  menu: { id: string; nama: string; harga: number | null; kategori: string }[];
};

let rowSeq = 0;
const newRow = (r: Partial<Row> = {}): Row => ({ rowId: `r${++rowSeq}`, id: null, nama: "", harga: "", kategori: "", ...r });
const digits = (v: string) => v.replace(/[^\d]/g, "");
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export function SessionForm({ initial, aiReady }: { initial: SessionFormInitial | null; aiReady: boolean }) {
  const [f, setF] = useState({
    nama: initial?.nama ?? "",
    tempat: initial?.tempat ?? "",
    deskripsi: initial?.deskripsi ?? "",
    batasPesan: toLocalInput(initial?.batasPesan ?? null),
    bank: initial?.rekening?.bank ?? "",
    nomor: initial?.rekening?.nomor ?? "",
    atasNama: initial?.rekening?.atasNama ?? "",
    biayaLain: initial?.biayaLain ? String(initial.biayaLain) : "",
  });
  const [menuText, setMenuText] = useState("");
  const [menuFoto, setMenuFoto] = useState<Uploaded | null>(initial?.menuFoto ?? null);
  const [qris, setQris] = useState<Uploaded | null>(initial?.qris ?? null);
  const [rows, setRows] = useState<Row[]>(
    initial?.menu.map((m) => newRow({ id: m.id, nama: m.nama, harga: m.harga ? String(m.harga) : "", kategori: m.kategori })) ?? [],
  );
  const [uploading, setUploading] = useState(0);
  const [reading, startReading] = useTransition();
  const [saving, startSaving] = useTransition();
  const [readNote, setReadNote] = useState<{ tone: "info" | "warn"; text: string } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const errorBox = useRef<HTMLDivElement>(null);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const busy = (b: boolean) => setUploading((n) => n + (b ? 1 : -1));
  const updateRow = (rowId: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)));

  function readMenu() {
    if (!menuText.trim() && !menuFoto) {
      setReadNote({ tone: "warn", text: "Kirim foto menu atau tempel teks menu dulu." });
      return;
    }
    if (rows.length && !confirm(`Ganti ${rows.length} item di daftar sekarang dengan hasil bacaan baru?`)) return;
    startReading(async () => {
      setReadNote(null);
      const res = await readMenuAction({ text: menuText, menuFotoKey: menuFoto?.key ?? null });
      if (!res.ok) {
        setReadNote({ tone: "warn", text: res.error });
        return;
      }
      const { items, source, note } = res.data;
      if (items.length) setRows(items.map((i) => newRow({ nama: i.nama, harga: i.harga ? String(i.harga) : "", kategori: i.kategori })));
      const unpriced = items.filter((i) => !i.harga).length;
      const summary = items.length
        ? `${items.length} item terbaca${source === "ai" ? " oleh AI" : ""}${unpriced ? `, ${unpriced} tanpa harga` : ""}. Periksa nama, harga, dan kategori di bawah.`
        : "Tidak ada item yang terbaca.";
      setReadNote({ tone: note || !items.length ? "warn" : "info", text: [note, summary].filter(Boolean).join(" ") });
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: string[] = [];
    if (uploading) errs.push("Tunggu file selesai diunggah.");
    if (!f.nama.trim()) errs.push("Nama sesi wajib diisi.");
    if (!rows.length) errs.push("Daftar menu masih kosong. Baca menu atau tambah item manual.");
    rows.forEach((r, i) => {
      if (!r.nama.trim()) errs.push(`Item ${i + 1}: nama kosong.`);
      if (r.harga && !(Number(digits(r.harga)) > 0)) errs.push(`Item ${i + 1}: harga harus angka lebih dari 0, atau kosongkan.`);
    });
    const rekFilled = [f.bank, f.nomor, f.atasNama].filter((v) => v.trim()).length;
    if (rekFilled > 0 && rekFilled < 3) errs.push("Rekening belum lengkap: isi bank, nomor, dan atas nama, atau kosongkan ketiganya.");
    if (!qris && rekFilled < 3) errs.push("Isi tujuan pembayaran: unggah QRIS atau lengkapi rekening.");
    if (f.batasPesan && !initial && new Date(f.batasPesan).getTime() < Date.now()) errs.push("Batas pesan sudah lewat. Pilih waktu yang akan datang atau kosongkan.");
    setErrors(errs);
    if (errs.length) {
      requestAnimationFrame(() => errorBox.current?.focus());
      return;
    }

    const input: SessionInput = {
      id: initial?.id ?? null,
      nama: f.nama,
      tempat: f.tempat,
      deskripsi: f.deskripsi,
      batasPesan: f.batasPesan ? new Date(f.batasPesan).toISOString() : null,
      menuFotoKey: menuFoto?.key ?? null,
      qrisKey: qris?.key ?? null,
      rekening: { bank: f.bank, nomor: f.nomor, atasNama: f.atasNama },
      biayaLain: Number(digits(f.biayaLain)) || 0,
      menu: rows.map((r) => ({ id: r.id, nama: r.nama, harga: r.harga ? Number(digits(r.harga)) : null, kategori: r.kategori })),
    };
    startSaving(async () => {
      const res = await saveSession(input);
      if (res && !res.ok) {
        setErrors([res.error]);
        requestAnimationFrame(() => errorBox.current?.focus());
      }
    });
  }

  const backHref = initial ? `/sesi/${initial.id}` : "/";

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5">
      {errors.length > 0 && (
        <Alert variant="destructive" ref={errorBox} tabIndex={-1} className="outline-none">
          <AlertTitle>Periksa lagi</AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-5">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Info sesi</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4">
          <Field id="nama" label="Nama sesi" required>
            <Input id="nama" value={f.nama} onChange={set("nama")} placeholder="Contoh: Makan siang Jumat" autoComplete="off" />
          </Field>
          <Field id="tempat" label="Tempat / warung">
            <Input id="tempat" value={f.tempat} onChange={set("tempat")} autoComplete="off" />
          </Field>
          <Field id="deskripsi" label="Deskripsi">
            <Textarea id="deskripsi" value={f.deskripsi} onChange={set("deskripsi")} rows={2} />
          </Field>
          <Field id="batas" label="Batas pesan" hint="Opsional. Setelah lewat, titipan baru ditolak walau sesi belum ditutup.">
            <Input id="batas" type="datetime-local" value={f.batasPesan} onChange={set("batasPesan")} className="[color-scheme:dark]" />
          </Field>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Menu</CardTitle>
          <CardDescription>
            Kirim foto atau tempel teks menu, lalu {aiReady ? "AI membacanya menjadi daftar" : "baca menjadi daftar"}. Hasilnya bisa kamu ubah sebelum sesi dibuka.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4">
          {!aiReady && (
            <Alert>
              <AlertTitle>AI belum tersambung</AlertTitle>
              <AlertDescription>
                OPENAI_API_KEY di file .env.local masih kosong. Foto tetap tersimpan untuk dilihat penitip, dan teks menu dibaca dengan pembaca sederhana.
              </AlertDescription>
            </Alert>
          )}
          <FilePick kind="menu" label="Foto menu" accept="image/*" value={menuFoto} onChange={setMenuFoto} onBusyChange={busy} />
          <Field id="menuText" label="Teks menu" hint="Satu item per baris. Harga boleh dikosongkan, misalnya bila tertera di kemasan.">
            <Textarea
              id="menuText"
              value={menuText}
              onChange={(e) => setMenuText(e.target.value)}
              rows={5}
              placeholder={"Contoh:\nMakanan:\nNasi goreng 15.000\nMie ayam 12k\nMinuman:\nEs teh 5\nJus alpukat"}
            />
          </Field>
          <div>
            <Button type="button" variant="secondary" onClick={readMenu} disabled={reading || uploading > 0}>
              {reading ? "Membaca menu..." : aiReady ? "Baca menu dengan AI" : "Baca menu dari teks"}
            </Button>
            <p aria-live="polite" className={cn("mt-2 text-sm", readNote?.tone === "warn" ? "text-warn-foreground" : "text-muted-foreground")}>
              {reading ? "AI sedang membaca foto dan teks, biasanya 5 sampai 20 detik." : readNote?.text}
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold">
              Daftar menu <span className="text-muted-foreground">({rows.length} item)</span>
            </h3>
            {!rows.length ? (
              <p className="mt-1 text-sm text-muted-foreground">Belum ada item. Baca menu di atas, atau tambah item manual.</p>
            ) : (
              <ul className="mt-2 grid grid-cols-1 gap-2">
                {rows.map((r, i) => (
                  <li key={r.rowId} className="grid grid-cols-[minmax(0,1fr)_7rem_2.75rem] gap-2 border-b border-border pb-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_8rem_2.75rem]">
                    <Input aria-label={`Nama item ${i + 1}`} placeholder="Nama item" value={r.nama} onChange={(e) => updateRow(r.rowId, { nama: e.target.value })} className="col-span-3 sm:col-span-1" />
                    <Input aria-label={`Kategori item ${i + 1}`} placeholder="Kategori" value={r.kategori} onChange={(e) => updateRow(r.rowId, { kategori: e.target.value })} />
                    <Input aria-label={`Harga item ${i + 1}, opsional`} placeholder="Harga" inputMode="numeric" value={r.harga} onChange={(e) => updateRow(r.rowId, { harga: digits(e.target.value) })} className="tabular" />
                    <Button type="button" variant="ghost" size="icon" aria-label={`Hapus item ${i + 1}${r.nama ? `: ${r.nama}` : ""}`} onClick={() => setRows((rs) => rs.filter((x) => x.rowId !== r.rowId))}>
                      ×
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <Button type="button" variant="ghost" className="mt-2" onClick={() => setRows((rs) => [...rs, newRow({ kategori: rs.at(-1)?.kategori ?? "" })])}>
              + Tambah item manual
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Pembayaran</CardTitle>
          <CardDescription>Isi minimal salah satu: QRIS atau rekening lengkap.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4">
          <FilePick kind="qris" label="Foto QRIS" accept="image/*" value={qris} onChange={setQris} onBusyChange={busy} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field id="bank" label="Bank / e-wallet">
              <Input id="bank" value={f.bank} onChange={set("bank")} placeholder="Contoh: BCA" autoComplete="off" />
            </Field>
            <Field id="nomor" label="Nomor rekening">
              <Input id="nomor" value={f.nomor} onChange={set("nomor")} inputMode="numeric" autoComplete="off" />
            </Field>
          </div>
          <Field id="atasNama" label="Atas nama">
            <Input id="atasNama" value={f.atasNama} onChange={set("atasNama")} autoComplete="off" />
          </Field>
          <Field id="biaya" label="Ongkir / biaya lain (Rp)" hint="Dibagi rata ke semua penitip, dibulatkan ke atas.">
            <Input id="biaya" value={f.biayaLain} onChange={(e) => setF((p) => ({ ...p, biayaLain: digits(e.target.value) }))} inputMode="numeric" placeholder="0" className="tabular" />
          </Field>
        </CardContent>
      </Card>

      <div className="glass glass-bar fixed inset-x-0 bottom-0 z-40 border-x-0 border-b-0">
        <div className="mx-auto flex max-w-3xl items-center justify-end gap-2 px-4 py-3">
          <Link href={backHref} className={buttonVariants({ variant: "ghost" })}>
            Batal
          </Link>
          <Button type="submit" size="lg" className="rounded-full" disabled={saving || uploading > 0}>
            {saving ? "Menyimpan..." : initial ? "Simpan perubahan" : "Buka sesi"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Field({ id, label, hint, required, children }: { id: string; label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-2">
      <Label htmlFor={id}>
        {label}
        {required && <span className="font-normal text-muted-foreground">(wajib)</span>}
      </Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
