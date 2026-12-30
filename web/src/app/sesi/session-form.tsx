"use client";

import { CheckIcon, PlusIcon, ScanTextIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { readMenuAction, saveSession, type SessionInput } from "@/app/actions";
import { describe, Field, FieldError, MoneyInput, pointTo, Step } from "@/components/field";
import { FilePick, type Uploaded } from "@/components/file-pick";
import { Spinner } from "@/components/spinner";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  // Field id to message; "form" is for problems reported by the server.
  const [errors, setErrors] = useState<Record<string, string>>({});
  // True right after a reading, so the new rows appear one after another.
  const [fresh, setFresh] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  const clear = (...keys: string[]) => setErrors((old) => Object.fromEntries(Object.entries(old).filter(([k]) => !keys.includes(k))));
  const put = (k: keyof typeof f, v: string) => {
    // Bank, number and name are checked together, so typing in one clears the message on all three.
    clear(k, ...(k === "bank" || k === "nomor" || k === "atasNama" ? ["bank", "nomor", "atasNama", "qris"] : []));
    setF((p) => ({ ...p, [k]: v }));
  };
  const bind = (k: keyof typeof f, hint = false) => ({
    id: k,
    name: k,
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => put(k, e.target.value),
    ...describe(k, { hint, error: errors[k] }),
  });
  const busy = (b: boolean) => setUploading((n) => n + (b ? 1 : -1));
  const updateRow = (rowId: string, patch: Partial<Row>) => {
    clear("menu", rowId);
    setRows((rs) => rs.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)));
  };

  function removeRow(r: Row, i: number) {
    clear("menu", r.rowId);
    setRows((rs) => rs.filter((x) => x.rowId !== r.rowId));
    toast(`${r.nama || `Menu ${i + 1}`} dihapus.`, { action: { label: "Urungkan", onClick: () => setRows((rs) => rs.toSpliced(i, 0, r)) } });
  }

  function addRow() {
    clear("menu");
    setFresh(false);
    const row = newRow({ kategori: rows.at(-1)?.kategori ?? "" });
    setRows((rs) => [...rs, row]);
    requestAnimationFrame(() => document.getElementById(`${row.rowId}-nama`)?.focus());
  }

  function showErrors(errs: Record<string, string>) {
    setErrors(errs);
    requestAnimationFrame(() => pointTo(form.current?.querySelector<HTMLElement>("[data-form-error], [aria-invalid=true]")));
  }

  function readMenu() {
    if (!menuText.trim() && !menuFoto) {
      setReadNote({ tone: "warn", text: "Kirim foto menu atau tempel teks menu dulu." });
      return;
    }
    if (rows.length && !confirm(`Ganti ${rows.length} menu di daftar sekarang dengan hasil bacaan baru?`)) return;
    startReading(async () => {
      setReadNote(null);
      const res = await readMenuAction({ text: menuText, menuFotoKey: menuFoto?.key ?? null });
      if (!res.ok) {
        setReadNote({ tone: "warn", text: res.error });
        return;
      }
      const { items, source, note } = res.data;
      if (items.length) {
        setErrors({});
        setFresh(true);
      }
      if (items.length) setRows(items.map((i) => newRow({ nama: i.nama, harga: i.harga ? String(i.harga) : "", kategori: i.kategori })));
      const unpriced = items.filter((i) => !i.harga).length;
      const summary = items.length
        ? `${items.length} menu terbaca${source === "ai" ? " oleh AI" : ""}${unpriced ? `, ${unpriced} tanpa harga` : ""}. Periksa nama, jenis, dan harganya di bawah.`
        : "Tidak ada menu yang terbaca.";
      setReadNote({ tone: note || !items.length ? "warn" : "info", text: [note, summary].filter(Boolean).join(" ") });
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    const errs: Record<string, string> = {};
    if (!f.nama.trim()) errs.nama = "Beri nama sesi supaya teman tahu ini pesanan apa.";
    if (f.batasPesan && !initial && new Date(f.batasPesan).getTime() < Date.now()) errs.batasPesan = "Batas pesan sudah lewat. Pilih waktu yang akan datang atau kosongkan.";
    if (!rows.length) errs.menu = "Daftar menu masih kosong. Baca menu atau tambah satu per satu.";
    rows.forEach((r, i) => {
      if (!r.nama.trim()) {
        errs[r.rowId] = "Nama menu kosong.";
        errs.menu ??= `Menu ${i + 1} belum ada namanya. Isi namanya atau hapus barisnya.`;
      }
    });
    const rek = ["bank", "nomor", "atasNama"] as const;
    const missing = rek.filter((k) => !f[k].trim());
    if (missing.length === 3 && !qris) errs.qris = uploading ? "Tunggu gambar QRIS selesai diunggah." : "Unggah QRIS atau lengkapi rekening di bawah.";
    else if (missing.length > 0 && missing.length < 3) missing.forEach((k) => (errs[k] = "Lengkapi rekening, atau kosongkan ketiganya."));
    if (Object.keys(errs).length) return showErrors(errs);

    const input: SessionInput = {
      id: initial?.id ?? null,
      nama: f.nama,
      tempat: f.tempat,
      deskripsi: f.deskripsi,
      batasPesan: f.batasPesan ? new Date(f.batasPesan).toISOString() : null,
      menuFotoKey: menuFoto?.key ?? null,
      qrisKey: qris?.key ?? null,
      rekening: { bank: f.bank, nomor: f.nomor, atasNama: f.atasNama },
      biayaLain: Number(f.biayaLain) || 0,
      menu: rows.map((r) => ({ id: r.id, nama: r.nama, harga: r.harga ? Number(r.harga) : null, kategori: r.kategori })),
    };
    startSaving(async () => {
      const res = await saveSession(input);
      if (res && !res.ok) showErrors({ form: res.error });
    });
  }

  const backHref = initial ? `/sesi/${initial.id}` : "/";

  return (
    <form ref={form} onSubmit={submit} noValidate className="max-w-[44rem]">
      {errors.form && (
        <Alert variant="destructive" data-form-error tabIndex={-1} className="mb-5">
          <AlertTitle>Sesi belum tersimpan</AlertTitle>
          {errors.form}
        </Alert>
      )}

      <Step no={1} title="Mau pesan di mana?">
        <Field id="nama" label="Nama sesi" error={errors.nama}>
          <Input {...bind("nama")} placeholder="Contoh: Makan siang Jumat…" autoComplete="off" />
        </Field>
        <Field id="tempat" label="Tempat atau warung" optional>
          <Input {...bind("tempat")} autoComplete="off" />
        </Field>
        <Field id="deskripsi" label="Pesan untuk penitip" optional>
          <Textarea {...bind("deskripsi")} rows={2} placeholder="Contoh: sambal dipisah…" />
        </Field>
        <Field id="batasPesan" label="Batas pesan" optional hint="Lewat dari waktu ini, titipan baru tidak diterima." error={errors.batasPesan}>
          <Input {...bind("batasPesan", true)} type="datetime-local" />
        </Field>
      </Step>

      <Step
        no={2}
        title="Isi menunya"
        intro={`Kirim foto atau tempel teks menu, lalu tekan “Baca menu”. ${aiReady ? "AI menyusunnya menjadi daftar, dan hasilnya" : "Hasilnya"} bisa diperbaiki.`}
      >
        {!aiReady && (
          <Alert className="mt-4">
            <AlertTitle>AI belum tersambung</AlertTitle>
            OPENAI_API_KEY di file .env.local masih kosong. Foto tetap tersimpan untuk dilihat penitip, dan teks menu dibaca dengan pembaca sederhana.
          </Alert>
        )}
        <FilePick
          id="menuFoto"
          kind="menu"
          label="Foto menu"
          optional
          hint="Foto papan atau daftar menu. Penitip bisa melihatnya."
          accept="image/*"
          value={menuFoto}
          onChange={setMenuFoto}
          onBusyChange={busy}
        />
        <Field id="menuText" label="Teks menu" hint="Satu menu per baris. Harga boleh dikosongkan, misalnya bila tertera di kemasan.">
          <Textarea
            id="menuText"
            aria-describedby="menuText-hint"
            value={menuText}
            onChange={(e) => setMenuText(e.target.value)}
            rows={6}
            placeholder={"Makanan:\nNasi goreng 15.000\nMie ayam 12k\nMinuman:\nEs teh 5\nJus alpukat…"}
          />
        </Field>
        <Button type="button" variant="secondary" className="mt-3" onClick={readMenu} disabled={reading || uploading > 0} focusableWhenDisabled>
          {reading ? <Spinner /> : <ScanTextIcon aria-hidden />}
          {reading ? "Membaca menu…" : "Baca menu"}
        </Button>
        <p aria-live="polite" className={cn("mt-2", readNote?.tone === "warn" ? "font-semibold text-destructive" : "text-muted-foreground")}>
          {reading ? (aiReady ? "AI sedang membaca foto dan teks, biasanya 5 sampai 20 detik." : "Sebentar…") : readNote?.text}
        </p>

        <h3 className="mt-6 text-[1.05rem]">Daftar menu ({rows.length})</h3>
        <FieldError id="menu-error">{errors.menu}</FieldError>
        {!rows.length ? (
          <p className="mt-1 text-muted-foreground">Belum ada menu. Baca menu di atas, atau tambah satu per satu.</p>
        ) : (
          <ul className="mt-2.5">
            {rows.map((r, i) => (
              <li
                key={r.rowId}
                className={cn(
                  "grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_3.2rem] gap-2 border-t border-border py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_3.2rem]",
                  fresh && "animate-enter",
                )}
                style={fresh ? { animationDelay: `${Math.min(i, 12) * 55}ms` } : undefined}
              >
                <Input
                  id={`${r.rowId}-nama`}
                  aria-label={`Nama menu ${i + 1}`}
                  aria-invalid={errors[r.rowId] ? true : undefined}
                  aria-describedby={errors[r.rowId] ? "menu-error" : undefined}
                  placeholder="Nama menu…"
                  autoComplete="off"
                  value={r.nama}
                  onChange={(e) => updateRow(r.rowId, { nama: e.target.value })}
                  className="col-span-3 sm:col-span-1"
                />
                <Input
                  aria-label={`Jenis menu ${i + 1}`}
                  placeholder="Jenis…"
                  autoComplete="off"
                  value={r.kategori}
                  onChange={(e) => updateRow(r.rowId, { kategori: e.target.value })}
                />
                <MoneyInput aria-label={`Harga menu ${i + 1}, boleh kosong`} placeholder="Harga…" value={r.harga} onValueChange={(harga) => updateRow(r.rowId, { harga })} />
                <Button type="button" variant="outline" className="px-0" aria-label={`Hapus ${r.nama || `menu ${i + 1}`}`} onClick={() => removeRow(r, i)}>
                  <Trash2Icon aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <Button data-form-error={errors.menu && !rows.length ? "" : undefined} type="button" variant="outline" className="mt-3.5" onClick={addRow}>
          <PlusIcon aria-hidden />
          Tambah menu
        </Button>
      </Step>

      <Step no={3} title="Ke mana mereka membayar?" intro="Isi salah satu: QRIS atau rekening lengkap.">
        <FilePick
          id="qris"
          kind="qris"
          label="Gambar QRIS"
          hint="Foto atau tangkapan layar QRIS."
          accept="image/*"
          value={qris}
          onChange={(file) => {
            clear("qris");
            setQris(file);
          }}
          onBusyChange={busy}
          error={errors.qris}
        />
        <div className="grid gap-x-4 sm:grid-cols-2">
          <Field id="bank" label="Bank atau e-wallet" error={errors.bank}>
            <Input {...bind("bank")} placeholder="Contoh: BCA…" autoComplete="off" />
          </Field>
          <Field id="nomor" label="Nomor rekening" error={errors.nomor}>
            <Input {...bind("nomor")} inputMode="numeric" spellCheck={false} autoComplete="off" />
          </Field>
        </div>
        <Field id="atasNama" label="Atas nama" error={errors.atasNama}>
          <Input {...bind("atasNama")} autoComplete="off" />
        </Field>
        <Field id="biayaLain" label="Ongkir" optional hint="Dibagi rata ke semua penitip, dibulatkan ke atas.">
          <MoneyInput id="biayaLain" placeholder="Contoh: 12.000…" value={f.biayaLain} onValueChange={(v) => put("biayaLain", v)} {...describe("biayaLain", { hint: true })} />
        </Field>
      </Step>

      <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
        <Link href={backHref} className={buttonVariants({ variant: "ghost" })}>
          Batal
        </Link>
        <Button type="submit" disabled={saving || uploading > 0} focusableWhenDisabled>
          {saving ? <Spinner /> : <CheckIcon aria-hidden />}
          {saving ? "Menyimpan…" : initial ? "Simpan perubahan" : "Buka sesi"}
        </Button>
      </div>
    </form>
  );
}
