import { useEffect, useRef, useState, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/anton/latin-400.css";
import "@fontsource-variable/plus-jakarta-sans";
import "./style.css";
import {
  type Data,
  type Game,
  date,
  clock,
  label,
  range,
  money,
  field,
  format,
  desc,
  calendar,
  costs,
  save,
} from "./game";
import { Rotation } from "./Rotation";
const Pitch = lazy(() => import("./Pitch"));
const pane = {
  help: "Panduan main",
  orders: "Pesanan saya",
  book: "Rincian main",
  desk: "Pengelola",
  cancel: "Batalkan pesanan?",
  receipt: "Bukti pesanan",
};
type Panel = keyof typeof pane;
const brand = (
  <a href="#atas" className="logo">
    <img width="41" height="34" alt="" src="/k.svg" />
    ksyncode
  </a>
);
const ticket = (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    aria-hidden="true"
  >
    <path d="M2 5h20v4a3 3 0 0 0 0 6v4H2v-4a3 3 0 0 0 0-6zM15 5v3m0 2v4m0 2v3" />
  </svg>
);
const arrow = (
  <svg
    width="23"
    height="23"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    aria-hidden="true"
  >
    <path d="M4 4l15 15M6 19h13V6" />
  </svg>
);
function App() {
  const [day, setDay] = useState(date()),
    [court, setCourt] = useState(1),
    [duration, setDuration] = useState(1),
    [players, setPlayers] = useState(14),
    [hr, setHr] = useState(0);
  const [data, setData] = useState<Data>(),
    [error, warn] = useState(""),
    [busy, wait] = useState(false),
    [panel, setPanel] = useState<Panel>("orders");
  const [move, reschedule] = useState(""),
    [selected, pick] = useState<Game>(),
    [budget, limit] = useState(0),
    [sort, order] = useState(false),
    [query, search] = useState(""),
    [page, logPage] = useState(0);
  const modal = useRef<HTMLDialogElement>(null),
    pending = useRef(false);
  function open(key: Panel) {
    warn("");
    setPanel(key);
    modal.current!.showModal();
    modal.current!.scrollTop = 0;
  }
  function close() {
    modal.current!.close();
    warn("");
  }
  function choose(c: number) {
    setCourt(c);
    setPlayers(12 + c * 2);
  }
  async function request(
    act = "list",
    params: Record<string, unknown> = {},
    d = day,
    index = 0,
  ) {
    if (pending.current) return;
    pending.current = true;
    wait(true);
    warn("");
    try {
      const res = await fetch("/api/play", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ act, day: d, page: index, ...params }),
        signal: AbortSignal.timeout(13000),
      });
      const json = await res.json();
      if (json.error) {
        warn(json.error);
        return;
      }
      if (!json.fields) throw Error();
      setData(json);
      setDay(d);
      logPage(index);
      if (["move", "book", "cancel"].includes(act)) {
        reschedule("");
        open("orders");
      }
      if (act === "block") open("desk");
      if (act === "logout") close();
    } catch {
      warn(
        "Jadwal belum bisa dimuat. Cek koneksi lalu buka lagi Pesanan saya.",
      );
    } finally {
      pending.current = false;
      wait(false);
    }
  }
  useEffect(() => {
    void request();
  }, []);
  useEffect(() => {
    document.title =
      panel === "receipt" && modal.current?.open
        ? "Bukti pesanan | ksyncode"
        : "ksyncode | Minisoccer Balikpapan";
  }, [panel]);
  const base = data?.fields[court - 1].base || 0,
    price = (h: number) => costs(base, day, h, duration);
  const slots = range(18 - duration)
    .map((i) => 6 + i)
    .filter(
      (h) =>
        new Date(
          day + "T" + String(h).padStart(2, "0") + ":00:00+08:00",
        ).getTime() > Date.now() &&
        (!budget || price(h) <= budget * players),
    );
  if (sort) slots.sort((a, b) => price(a) - price(b));
  const taken = (h: number) =>
    data?.slots.some(([c, i]) => c === court && i >= h && i < h + duration);
  const other = 3 - court;
  const alternative =
    data &&
    !data.slots.some(([c, i]) => c === other && i >= hr && i < hr + duration)
      ? costs(data.fields[other - 1].base, day, hr, duration)
      : 0;
  const game = { hr, day, players, court, price: price(hr), duration };
  const split = (sum: number, n: number) => money(sum / n);
  const rows = (data?.desk || []).filter((g) =>
    (g.id.slice(0, 8) + " " + field(g.court) + " " + g.status)
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const dates = (
    <input
      aria-label="Tanggal main"
      type="date"
      value={day}
      disabled={busy}
      min={date()}
      max={date(30)}
      onChange={(e) => {
        if (e.target.value) void request("list", {}, e.target.value);
      }}
    />
  );
  const notice = error && (
    <p role="alert">
      {error}{" "}
      <button
        disabled={busy}
        onClick={() => {
          close();
          void request();
        }}
      >
        Muat ulang
      </button>
    </p>
  );
  function entry(g: Game) {
    const live =
      g.status === "Dipesan" &&
      new Date(
        g.day + "T" + String(g.hr).padStart(2, "0") + ":00:00+08:00",
      ).getTime() > Date.now();
    return (
      <article key={g.id}>
        <small>
          {g.status} / {g.id.slice(0, 8)}
        </small>
        <h3>{desc(g)}</h3>
        <p>
          {money(g.price)} · {g.players} pemain · {split(g.price, g.players)}{" "}
          per orang
        </p>
        <div className="row">
          {live && (
            <>
              <a
                className="btn"
                target="_blank"
                rel="noreferrer"
                href={
                  "https://wa.me/?text=" +
                  encodeURIComponent(
                    "Jadwal demo ksyncode · " +
                      desc(g) +
                      " · " +
                      g.players +
                      " pemain. Patungan " +
                      split(g.price, g.players) +
                      " per orang. " +
                      location.origin,
                  )
                }
              >
                Ajak tim
              </a>
              <button onClick={() => calendar(g)}>Kalender</button>
              <button
                disabled={busy}
                onClick={() => {
                  reschedule(g.id);
                  setCourt(g.court);
                  setDuration(g.duration);
                  setPlayers(g.players);
                  close();
                  location.hash = "jadwal";
                  document.querySelector("#jadwal")?.scrollIntoView();
                }}
              >
                Pindah jam
              </button>
              {data?.admin && g.day === date() && (
                <button
                  disabled={busy}
                  onClick={() => request("arrive", { id: g.id })}
                >
                  Catat hadir
                </button>
              )}
            </>
          )}
          <button
            onClick={() => {
              pick(g);
              open("receipt");
            }}
          >
            Bukti
          </button>
          {(live || g.status === "Ditutup") && (
            <button
              disabled={busy}
              onClick={() => {
                pick(g);
                open("cancel");
              }}
            >
              {live ? "Batalkan" : "Buka lagi"}
            </button>
          )}
        </div>
      </article>
    );
  }
  return (
    <>
      <header id="atas">
        {brand}
        <nav>
          <a href="#jadwal">Jadwal</a>
          <a href="#taktik">Lapangan 3D</a>
          <button onClick={() => open("help")}>Panduan</button>
        </nav>
        <button
          className="orders"
          onClick={() => {
            open("orders");
            void request();
          }}
        >
          {ticket} Pesanan saya
        </button>
      </header>
      <main>
        <section className="hero">
          <picture>
            <source media="(max-width:650px)" srcSet="/small.webp" />
            <img
              fetchPriority="high"
              src="/main.webp"
              alt="Pemain minisoccer menggiring bola di bawah lampu lapangan"
            />
          </picture>
          <div className="intro">
            <small>
              <svg
                width="16"
                height="18"
                viewBox="0 0 16 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                aria-hidden="true"
              >
                <path d="M8 17Q-5 2 8 1Q21 2 8 17Z" />
                <circle cx="8" cy="7" r="2" />
              </svg>
              BALIKPAPAN &nbsp; / &nbsp; MINI SOCCER
            </small>
            <h1>
              MAIN
              <br />
              BARENG<span>.</span>
            </h1>
            <a href="#jadwal" className="hot btn">
              Cari jam main {arrow}
            </a>
          </div>
          <a className="preview" href="#taktik">
            <svg
              width="58"
              height="43"
              viewBox="0 0 58 43"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              aria-hidden="true"
            >
              <path d="M2 22L36 5l20 13-34 18zM19 13l20 14M9 18l6 4-5 5m38-14-6 4 6 5M2 22v4l20 14 34-18v-4M22 36v4" />
              <ellipse cx="29" cy="20" rx="6" ry="4" />
            </svg>
            Lihat lapangan 3D
          </a>
        </section>
        <section id="jadwal">
          <div className="bar">
            <h2>
              JADWAL MAIN<span>.</span>
            </h2>
            <button className="link" onClick={() => open("help")}>
              Tarif & aturan
            </button>
          </div>
          <div className="bar strip">
            <div className="dates">
              {range(7).map((i) => (
                <button
                  key={i}
                  disabled={busy}
                  aria-pressed={day === date(i)}
                  onClick={() => request("list", {}, date(i))}
                >
                  {i === 0
                    ? "Hari ini"
                    : i === 1
                      ? "Besok"
                      : label(date(i)).split(",")[0]}
                  <b>{label(date(i)).split(", ").pop()}</b>
                </button>
              ))}
            </div>
            {dates}
          </div>
          {move && (
            <p>
              Pindah jam · {move.slice(0, 8)}. Jadwal lama tetap aman sampai
              kamu konfirmasi.{" "}
              <button onClick={() => reschedule("")}>Urungkan</button>
            </p>
          )}
          <div className="controls">
            <label>
              Lapangan
              <select value={court} onChange={(e) => choose(+e.target.value)}>
                {[1, 2].map((c) => (
                  <option key={c} value={c}>
                    0{c} / {format(c)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Durasi
              <select
                value={duration}
                onChange={(e) => setDuration(+e.target.value)}
              >
                {[1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {n} jam
                  </option>
                ))}
              </select>
            </label>
            <label>
              Pemain
              <select
                value={players}
                onChange={(e) => setPlayers(+e.target.value)}
              >
                {range(29).map((i) => (
                  <option key={i} value={i + 2}>
                    {i + 2} orang
                  </option>
                ))}
              </select>
            </label>
            <label>
              Batas per orang
              <select value={budget} onChange={(e) => limit(+e.target.value)}>
                {[0, 25000, 35000, 50000, 75000, 100000].map((n) => (
                  <option key={n} value={n}>
                    {n ? money(n) : "Bebas"}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <p>{data?.fields[court - 1].note}</p>
          <div className="bar">
            <small>{label(day)} · WITA</small>
            <button className="link" onClick={() => order(!sort)}>
              {sort ? "Urutkan per jam" : "Termurah dulu"}
            </button>
          </div>
          {notice}
          {busy ? (
            <p role="status">Mengecek jadwal…</p>
          ) : (
            data && (
              <>
                {!slots.some((h) => !taken(h)) && (
                  <p>
                    Tidak ada jam kosong yang cocok. Coba tanggal atau anggaran
                    lain.
                  </p>
                )}
                <div className="slots">
                  {slots.map((h) => (
                    <button
                      key={h}
                      disabled={taken(h)}
                      onClick={() => {
                        setHr(h);
                        open("book");
                      }}
                    >
                      <strong>{clock(h)}</strong>
                      {taken(h)
                        ? "Terisi"
                        : split(price(h), players) + " / orang"}
                      <b>{money(price(h))}</b>
                    </button>
                  ))}
                </div>
              </>
            )
          )}
          <p>
            Demo pemesanan · Tanpa pembayaran. Tarif dan fasilitas di sini
            adalah contoh.
          </p>
        </section>
        <Suspense fallback={<p>Menyiapkan lapangan…</p>}>
          <Pitch court={court} choose={choose} />
        </Suspense>
      </main>
      <footer>
        {brand}
        <button onClick={() => open("help")}>Panduan & privasi</button>
        <button
          onClick={() => {
            open("desk");
            void request();
          }}
        >
          Pengelola
        </button>
      </footer>
      <dialog
        ref={modal}
        aria-labelledby="panel"
        onClose={() => {
          warn("");
          document.title = "ksyncode | Minisoccer Balikpapan";
        }}
      >
        <div className="bar">
          <h2 id="panel">{pane[panel]}</h2>
          <button aria-label="Tutup" onClick={close}>
            ×
          </button>
        </div>
        {notice}
        {busy && <p role="status">Sebentar…</p>}
        {panel === "help" && (
          <>
            <h3>Berapa harga sewanya?</h3>
            <p>
              Mulai {data ? money(data.fields[0].base) : "sesuai jadwal"} per
              jam di lapangan 01. Tambah Rp150.000 per jam mulai 17.00 WITA dan
              Rp50.000 per jam setiap Sabtu dan Minggu. Keduanya bisa berlaku
              bersamaan.
            </p>
            <h3>Kalau hujan atau tim batal?</h3>
            <p>
              Buka Pesanan saya untuk pindah atau batal paling lambat dua jam
              sebelum main. Pada demo ini, pesanan langsung masuk jadwal
              bersama. Tidak ada tagihan atau lapangan fisik yang dipesan.
            </p>
            <h3>Di mana pesanan disimpan?</h3>
            <p>
              Cookie perangkat berlaku 30 hari. Menghapusnya memutus akses ke
              riwayat. Server menyimpan jadwal, biaya, jumlah pemain dan kode
              acak. Jangan gunakan perangkat bersama. Pengelola dapat melihat
              pesanan. Tautan WhatsApp membuka draf yang bisa kamu edit.
            </p>
            <button onClick={close}>Mengerti</button>
          </>
        )}
        {panel === "book" && (
          <>
            <h3>
              {field(court)} · {format(court)}
            </h3>
            <p>
              {label(day)} · {clock(hr)}–{clock(hr + duration)} WITA
            </p>
            <h3>
              {money(game.price)} / {duration} jam
            </h3>
            <p>
              {players} pemain · {split(game.price, players)} per orang,
              dibulatkan ke atas.
            </p>
            <Rotation {...game} />
            {alternative > 0 && (
              <button onClick={() => setCourt(other)}>
                Ganti ke {field(other)} · {money(alternative)} / {duration} jam
              </button>
            )}
            {players > 2 && (
              <p>
                Kalau satu pemain batal, siapkan{" "}
                {split(game.price, players - 1)} per orang.
              </p>
            )}
            {budget > 0 && (
              <p>
                Perlu minimal {Math.ceil(game.price / budget)} orang supaya
                patungan tetap dalam anggaran.
              </p>
            )}
            <p>
              Demo tanpa pembayaran. Bisa pindah atau batal sampai dua jam
              sebelum main. Akses pesanan lewat perangkat ini selama 30 hari.
            </p>
            <div className="row">
              <button
                disabled={busy}
                className="hot"
                onClick={() =>
                  request(
                    move ? "move" : "book",
                    move ? { ...game, id: move } : game,
                  )
                }
              >
                {move ? "Konfirmasi pindah" : "Pesan slot demo"}
              </button>
              {data?.admin && !move && (
                <button disabled={busy} onClick={() => request("block", game)}>
                  Tutup untuk perawatan
                </button>
              )}
            </div>
          </>
        )}
        {panel === "orders" && (
          <>
            {!busy && data && !data.mine.length && (
              <p>Belum ada pesanan di perangkat ini.</p>
            )}
            {data?.mine.map(entry)}
          </>
        )}
        {panel === "cancel" && selected && (
          <>
            <p>{desc(selected)}. Jam ini akan tersedia lagi.</p>
            <button
              disabled={busy}
              onClick={() => request("cancel", { id: selected.id })}
            >
              Ya, buka kembali slot
            </button>
          </>
        )}
        {panel === "receipt" && selected && (
          <>
            <h3>ksyncode / {selected.id.slice(0, 8)}</h3>
            <p>{desc(selected)}</p>
            <p>
              {selected.players} pemain · {selected.status}
            </p>
            <h3>{money(selected.price)}</h3>
            <p>Demo · Tidak ada pembayaran</p>
            <button onClick={() => window.print()}>Cetak / simpan PDF</button>
          </>
        )}
        {panel === "desk" &&
          (data?.admin ? (
            <>
              <div className="row">
                {dates}
                <button disabled={busy} onClick={() => request("logout")}>
                  Keluar
                </button>
              </div>
              <p>
                Untuk menutup jam perawatan, pilih jam kosong di Jadwal main.
              </p>
              <label>
                Cari kode, status atau lapangan
                <input
                  type="search"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <p>
                {rows.length} catatan · Nilai simulasi{" "}
                {money(
                  rows.reduce(
                    (x, g) => x + (g.status === "Batal" ? 0 : g.price),
                    0,
                  ),
                )}
              </p>
              <button
                disabled={!rows.length}
                onClick={() =>
                  save(
                    day + ".csv",
                    [
                      "kode,hari,lapangan,jam,durasi,status,tarif",
                      ...rows.map((g) =>
                        [
                          g.id.slice(0, 8),
                          day,
                          g.court,
                          g.hr,
                          g.duration,
                          g.status,
                          g.price,
                        ].join(","),
                      ),
                    ].join("\n"),
                  )
                }
              >
                Ekspor CSV
              </button>
              {rows.map(entry)}
              <h3>Tarif dan fasilitas</h3>
              {data.fields.map((v, i) => (
                <form
                  key={i}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const fd = new FormData(e.currentTarget);
                    void request("edit", {
                      hr: +fd.get("hr")!,
                      note: fd.get("note"),
                      court: i + 1,
                    });
                  }}
                >
                  <label>
                    {field(i + 1)} · Rupiah per jam
                    <input
                      name="hr"
                      type="number"
                      required
                      min="100000"
                      max="2000000"
                      defaultValue={v.base}
                    />
                  </label>
                  <label>
                    Fasilitas
                    <input
                      name="note"
                      minLength={3}
                      maxLength={180}
                      required
                      defaultValue={v.note}
                    />
                  </label>
                  <button disabled={busy}>Simpan</button>
                </form>
              ))}
              <h3>Aktivitas</h3>
              {data.log?.map((l) => (
                <p key={l.id}>
                  {new Date(l.at_time).toLocaleString("id-ID", {
                    timeZone: "Asia/Makassar",
                  })}{" "}
                  ·{" "}
                  {
                    {
                      book: "Pesan",
                      block: "Tutup",
                      move: "Pindah",
                      cancel: "Batal",
                      edit: "Ubah lapangan",
                      arrive: "Hadir",
                      login: "Masuk",
                      logout: "Keluar",
                    }[l.action]
                  }{" "}
                  {l.game?.slice(0, 8)}
                </p>
              ))}
              <div className="row">
                {[-1, 1].map((i) => (
                  <button
                    key={i}
                    disabled={busy || (i < 0 ? !page : data.log?.length !== 10)}
                    onClick={() => request("list", {}, day, page + i)}
                  >
                    {i < 0 ? "Lebih baru" : "Lebih lama"}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void request("login", {
                  code: new FormData(e.currentTarget).get("code"),
                });
              }}
            >
              <label>
                Kode akses sekali pakai
                <input
                  type="password"
                  name="code"
                  required
                  autoComplete="off"
                  maxLength={36}
                />
              </label>
              <button disabled={busy}>Masuk</button>
            </form>
          ))}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
