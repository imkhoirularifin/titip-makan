import "server-only";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { env } from "@/lib/env";

export type ReadMenuItem = { nama: string; harga: number | null; kategori: string };
export type ReadMenuResult = { items: ReadMenuItem[]; source: "ai" | "aturan"; note?: string };

const MenuSchema = z.object({
  items: z.array(
    z.object({
      nama: z.string().describe("Nama menu seperti tertulis, tanpa harga"),
      harga: z.number().int().nullable().describe("Harga satuan dalam rupiah penuh, contoh 15000. Null jika tidak tertulis."),
      kategori: z.string().describe("Kategori menu, contoh Makanan, Minuman, Camilan, Tambahan. Tidak boleh kosong."),
    }),
  ),
});

const INSTRUCTIONS = `Kamu membaca menu warung atau restoran di Indonesia dan mengubahnya menjadi daftar item.
Aturan:
- Satu item per menu yang bisa dipesan. Jangan menggabungkan atau mengarang item.
- Harga dalam rupiah penuh: "5", "15", "15k", "15rb", "15.000" berarti 5000, 15000, 15000, 15000, 15000. Angka di bawah 1000 hampir selalu ribuan.
- Jika satu menu punya beberapa varian harga (contoh porsi kecil/besar), buat item terpisah dengan nama varian.
- Jika harga tidak terlihat atau tidak tertulis, isi harga dengan null. Jangan menebak harga.
- Setiap item wajib punya kategori:
  - Jika menu punya judul bagian, pakai judul itu dengan huruf kapital di awal kata saja (contoh "MINUMAN DINGIN" menjadi "Minuman Dingin").
  - Jika tidak ada judul bagian, tentukan sendiri dari jenis menunya. Pakai kategori umum ini: Makanan (hidangan utama, nasi/mie/lauk porsi), Minuman (semua minuman, termasuk es, kopi, jus, air mineral), Camilan (gorengan, kue, snack), Tambahan (nasi putih, telur, kerupuk, sambal, topping, lauk ekstra).
  - Pakai sesedikit mungkin kategori dan tulis nama kategori yang sama persis untuk item sejenis.
- Abaikan teks yang bukan menu (alamat, jam buka, nomor telepon, promo umum).`;

/*
 * Fallback used when OPENAI_API_KEY is empty or the API call fails.
 * A line ending in ":" or written in all caps is a category; every other line is an item,
 * priced only when it ends in a number.
 */
export function parseMenuText(text: string): ReadMenuItem[] {
  const items: ReadMenuItem[] = [];
  let kategori = "";
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^[\s\-*•]*(\d+[.)]\s+)?/, "").trim();
    if (!line) continue;
    const isCategory = /:$/.test(line) || (/[A-Z]/.test(line) && line === line.toUpperCase() && !/\d/.test(line));
    if (isCategory) {
      kategori = titleCase(line.replace(/:+$/, ""));
      continue;
    }
    const m = line.match(/^(.*?)[\s:=.\-–]*(?:rp\.?\s*)?(\d{1,3}(?:[.,]\d{3})+|\d+)\s*(k|rb|ribu)?\s*$/i);
    const nama = m && m[1].trim() ? m[1].trim() : line;
    let harga: number | null = null;
    if (m && m[1].trim()) {
      harga = parseInt(m[2].replace(/[.,]/g, ""), 10);
      if (m[3] || harga < 1000) harga *= 1000;
    }
    items.push({ nama, harga, kategori: kategori || guessKategori(nama) });
  }
  return items;
}

const titleCase = (v: string) =>
  v
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/(^|\s)\S/g, (c) => c.toUpperCase());

// Rough keyword guess for menus without section headings, so every item still lands in a category filter.
const DRINK = /\b(es|ice|teh|tea|kopi|coffee|jus|juice|susu|milk|air|mineral|sirup|soda|jeruk|wedang|boba|latte|cappuccino|cokelat|coklat|minum)\b/i;
const EXTRA_WORD = /\b(tambahan|extra|ekstra|topping)\b/i;
const EXTRA_START = /^(nasi putih|kerupuk|krupuk|telur|telor|sambal|tempe|tahu)\b/i;
const SNACK = /\b(gorengan|pisang|kentang|risol|lumpia|cireng|bakwan|kue|roti|snack|camilan|cemilan)\b/i;
export function guessKategori(nama: string) {
  if (DRINK.test(nama)) return "Minuman";
  // Short side items ("Telur ceplok", "Kerupuk") are extras; longer dishes that start with them ("Tahu tempe penyet") are meals.
  if (EXTRA_WORD.test(nama) || (EXTRA_START.test(nama) && nama.trim().split(/\s+/).length <= 2)) return "Tambahan";
  if (SNACK.test(nama)) return "Camilan";
  return "Makanan";
}

// Menus write "5" for Rp5.000; no dish costs under Rp1.000, so the model sometimes keeps the short form.
function normalizeHarga(harga: number | null) {
  if (!harga || harga <= 0) return null;
  return harga < 1000 ? harga * 1000 : harga;
}

export async function readMenu({ text, image }: { text: string; image?: { buffer: Buffer; contentType: string } }): Promise<ReadMenuResult> {
  if (!env.OPENAI_API_KEY) {
    if (!text.trim()) {
      return { items: [], source: "aturan", note: "OPENAI_API_KEY belum diisi, jadi foto belum bisa dibaca. Tempel teks menunya atau isi manual." };
    }
    return { items: parseMenuText(text), source: "aturan", note: "OPENAI_API_KEY belum diisi. Menu dibaca dengan pembaca teks sederhana." };
  }

  const content: OpenAI.Responses.ResponseInputContent[] = [];
  if (text.trim()) content.push({ type: "input_text", text: `Teks menu dari admin:\n${text}` });
  if (image) {
    content.push({
      type: "input_image",
      detail: "high",
      image_url: `data:${image.contentType};base64,${image.buffer.toString("base64")}`,
    });
  }

  try {
    const client = new OpenAI({ apiKey: env.OPENAI_API_KEY });
    const res = await client.responses.parse({
      model: env.OPENAI_MODEL,
      instructions: INSTRUCTIONS,
      input: [{ role: "user", content }],
      text: { format: zodTextFormat(MenuSchema, "menu") },
    });
    const items = (res.output_parsed?.items ?? [])
      .map((i) => ({ nama: i.nama.trim(), harga: normalizeHarga(i.harga), kategori: i.kategori.trim() ? titleCase(i.kategori) : guessKategori(i.nama) }))
      .filter((i) => i.nama);
    return { items, source: "ai" };
  } catch (err) {
    console.error("readMenu: OpenAI call failed", err);
    const reason = err instanceof OpenAI.APIError ? `${err.status ?? ""} ${err.message}`.trim() : "koneksi gagal";
    if (text.trim()) {
      return { items: parseMenuText(text), source: "aturan", note: `AI gagal membaca (${reason}). Teks dibaca dengan pembaca sederhana.` };
    }
    return { items: [], source: "aturan", note: `AI gagal membaca foto (${reason}). Coba lagi, atau tempel teks menunya.` };
  }
}
