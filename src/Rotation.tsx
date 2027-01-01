import { range, save } from "./game";
export function Rotation({
  court,
  players,
  duration,
}: {
  court: number;
  players: number;
  duration: number;
}) {
  const size = 12 + 2 * court;
  const extra = players - size;
  if (extra <= 0)
    return (
      <p>
        {extra === 0
          ? "Pemain pas untuk dua tim."
          : "Kurang " + -extra + " pemain untuk dua tim penuh."}
      </p>
    );
  const rounds = duration * 6;
  const plan = range(rounds).map((i) => [
    i * 10,
    (i + 1) * 10,
    ...range(extra).map((j) => ((i * extra + j) % players) + 1),
  ]);
  return (
    <details>
      <summary>
        Rotasi {extra} cadangan · rata-rata{" "}
        {Math.round((duration * 60 * size) / players)} menit main
      </summary>
      <p>
        Beri nomor 1 sampai {players} sebelum membagi tim. Setiap 10 menit,
        pemain yang baru istirahat menggantikan pemain berikutnya sesuai nomor.
        Selisih waktu main maksimal 10 menit.
      </p>
      {plan.map(([a, b, ...ids]) => (
        <p key={a}>
          Menit {a}–{b} · Istirahat nomor {ids.join(", ")}
        </p>
      ))}
      <button
        onClick={() =>
          save(
            "rotasi.csv",
            [
              "Mulai,Selesai,Nomor istirahat",
              ...plan.map(([a, b, ...ids]) =>
                [a, b, ids.join(" / ")].join(","),
              ),
            ].join("\n"),
          )
        }
      >
        Unduh rotasi CSV
      </button>
    </details>
  );
}
