"use client";

import { ImageIcon, SearchIcon, PencilIcon, Undo2Icon } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { EmptyState } from "@/components/page-frame";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { groupMenu, hasUnpriced, itemCount, orderTotal, rp, type OrderDTO, type SessionDTO } from "@/lib/domain";
import { FilterChip } from "./filter-chip";
import { MenuRow } from "./menu-row";

const normalize = (v: string) => v.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

export function MenuTab({
  s,
  qty,
  mine,
  editing,
  onStep,
  onEditMine,
  onCancelEdit,
}: {
  s: SessionDTO;
  qty: Record<string, number>;
  mine: OrderDTO | null;
  editing: OrderDTO | null;
  onStep: (id: string, d: 1 | -1) => void;
  onEditMine: (o: OrderDTO) => void;
  onCancelEdit: () => void;
}) {
  const [query, setQuery] = useState("");
  const [kategori, setKategori] = useState<string | null>(null);
  const tools = useRef<HTMLDivElement>(null);
  const board = useRef<HTMLDivElement>(null);

  const categories = useMemo(() => [...new Set(s.menu.map((m) => m.kategori).filter(Boolean))], [s.menu]);
  const q = normalize(query);
  const filtered = s.menu.filter((m) => (!kategori || m.kategori === kategori) && (!q || normalize(`${m.nama} ${m.kategori}`).includes(q)));

  // After filtering a list that is already scrolled, show the results from the top, right under the pinned bar.
  const toResults = () =>
    requestAnimationFrame(() => {
      if (!tools.current || !board.current) return;
      const gap = board.current.getBoundingClientRect().top - tools.current.getBoundingClientRect().bottom;
      if (gap < 0) scrollBy(0, gap);
    });

  return (
    <>
      {editing ? (
        <Notice
          action={
            <Button variant="outline" onClick={onCancelEdit}>
              <Undo2Icon aria-hidden />
              Batal ubah
            </Button>
          }
        >
          Kamu sedang mengubah titipan <strong>{editing.nama}</strong>.
        </Notice>
      ) : (
        mine && (
          <Notice
            action={
              <Button variant="outline" onClick={() => onEditMine(mine)}>
                <PencilIcon aria-hidden />
                Ubah titipanku
              </Button>
            }
          >
            Titipan atas nama <strong>{mine.nama}</strong> sudah masuk:{" "}
            <strong>
              {itemCount(mine)} Item
              {!hasUnpriced(mine) && (
                <>
                  , <span className="tabular">{rp(orderTotal(s, mine))}</span>
                </>
              )}
            </strong>
            . Mau menitipkan untuk orang lain? Pilih menu di bawah.
          </Notice>
        )
      )}

      {s.menuFotoUrl && (
        <Dialog>
          <DialogTrigger render={<Button variant="outline" className="mb-2.5" />}>
            <ImageIcon aria-hidden />
            Lihat foto menu asli
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Foto menu {s.tempat || s.nama}</DialogTitle>
            </DialogHeader>
            <DialogBody>
              {/* eslint-disable-next-line @next/next/no-img-element -- served from our MinIO proxy route */}
              <img src={s.menuFotoUrl} alt={`Foto menu ${s.tempat || s.nama}`} className="w-full rounded-lg" />
            </DialogBody>
          </DialogContent>
        </Dialog>
      )}

      <div ref={tools} className="sticky-tools -mx-1 px-1 py-2">
        <Label htmlFor="menu-search" className="sr-only">
          Cari menu
        </Label>
        <div className="relative">
          <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2" />
          <Input
            id="menu-search"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              toResults();
            }}
            placeholder={`Cari di ${s.menu.length} menu…`}
            autoComplete="off"
            enterKeyHint="search"
            className="pl-12"
          />
        </div>
        {categories.length > 1 && (
          <div role="group" aria-label="Pilih jenis menu" className="-mx-1 mt-1 flex gap-1.5 overflow-x-auto overscroll-x-contain p-1 [scrollbar-width:none]">
            {[null, ...categories].map((k) => (
              <FilterChip
                key={k ?? "_all"}
                pressed={kategori === k}
                onClick={() => {
                  setKategori(k);
                  toResults();
                }}
              >
                {k ?? "Semua"}
              </FilterChip>
            ))}
          </div>
        )}
      </div>

      <div ref={board} className="pt-2.5">
        {!filtered.length ? (
          <EmptyState
            title="Tidak ketemu"
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setKategori(null);
                }}
              >
                Tampilkan semua menu
              </Button>
            }
          >
            Tidak ada menu yang cocok dengan “{query}”. Coba kata yang lebih pendek.
          </EmptyState>
        ) : (
          <div className="surface px-[1.1rem] pt-1.5 pb-4 sm:px-6">
            {groupMenu(filtered).map((g) => (
              <section key={g.kategori || "_"} aria-label={g.kategori || "Menu"}>
                {g.kategori && <h2 className="pt-[1.1rem] pb-1.5 text-base text-brand">{g.kategori}</h2>}
                <ul className={g.kategori ? undefined : "*:first:border-t-0"}>
                  {g.items.map((m) => (
                    <MenuRow key={m.id} m={m} n={qty[m.id] ?? 0} onStep={(d) => onStep(m.id, d)} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function Notice({ children, action }: { children: React.ReactNode; action: React.ReactNode }) {
  return (
    <div className="surface mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-[1.1rem] py-4">
      <p className="flex-[1_1_15rem]">{children}</p>
      {action}
    </div>
  );
}
