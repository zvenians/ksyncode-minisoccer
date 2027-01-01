import { neon } from "@neondatabase/serverless";
import { randomBytes, createHash } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";

const hash = (s: string) => createHash("sha256").update(s).digest("hex");
export default async function play(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Content-Type", "application/json");
  const fail = (code: number, error: string) => {
    res.statusCode = code;
    res.end(JSON.stringify({ error }));
  };
  if (
    req.method !== "POST" ||
    req.headers.origin !== "https://" + req.headers.host ||
    req.headers["content-type"] !== "application/json" ||
    (req.headers["sec-fetch-site"] &&
      req.headers["sec-fetch-site"] !== "same-origin")
  )
    return fail(403, "Buka lagi dari halaman utama.");
  if (
    !req.headers["content-length"] ||
    Number(req.headers["content-length"]) > 2048
  )
    return fail(413, "Data terlalu panjang.");
  try {
    let b = req.body;
    if (!b) {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 2048) return fail(413, "Data terlalu panjang.");
      }
      b = JSON.parse(raw);
    }
    if (
      !b ||
      typeof b !== "object" ||
      JSON.stringify(b).length > 2048 ||
      !Object.entries(b).every(
        ([k, v]) =>
          [
            "act",
            "day",
            "court",
            "hr",
            "duration",
            "players",
            "price",
            "id",
            "code",
            "note",
            "page",
          ].includes(k) && ["string", "number"].includes(typeof v),
      )
    )
      return fail(400, "Periksa isian.");
    const cookie = req.headers.cookie?.match(
      /(?:^|; )__Host-pitch=([a-f0-9]{64})(?:;|$)/,
    )?.[1];
    const token = cookie || randomBytes(32).toString("hex");
    if (!cookie)
      res.setHeader(
        "Set-Cookie",
        "__Host-pitch=" +
          token +
          "; Max-Age=2592000; Path=/; Secure; HttpOnly; SameSite=Lax",
      );
    const ip = String(
      req.headers["x-vercel-forwarded-for"] ||
        req.headers["x-forwarded-for"] ||
        req.socket.remoteAddress,
    );
    const sql = neon(process.env.PITCH_URL!, {
      fetchOptions: { signal: AbortSignal.timeout(8500) },
    });
    const [row] =
      await sql`select public.matchday(${hash(token)},${hash(ip + process.env.PITCH_URL)},${JSON.stringify(b)}::jsonb) as result`;
    res.end(JSON.stringify(row.result));
  } catch (e) {
    if (
      e instanceof SyntaxError ||
      String((e as { code?: string }).code).startsWith("22")
    )
      return fail(400, "Isian atau kode tidak valid.");
    fail(503, "Koneksi terputus. Cek Pesanan sebelum mencoba lagi.");
  }
}
