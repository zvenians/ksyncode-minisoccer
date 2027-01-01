import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import { randomUUID } from "node:crypto";
export default defineConfig({
  plugins: [
    {
      name: "local-demo",
      apply: "serve",
      async configureServer(server) {
        const { PGlite } = await import("@electric-sql/pglite");
        const db = new PGlite();
        await db.exec(
          "create role pitch_api;" + readFileSync("db/setup.sql", "utf8"),
        );
        server.middlewares.use("/api/play", async (req, res) => {
          try {
            if (
              req.method !== "POST" ||
              req.headers["content-type"] !== "application/json" ||
              req.headers.origin !== "http://" + req.headers.host
            )
              throw Error();
            const id =
              req.headers.cookie?.match(/pitch=([a-f0-9-]+)/)?.[1] ||
              randomUUID();
            res.setHeader(
              "Set-Cookie",
              "pitch=" + id + "; HttpOnly; SameSite=Strict; Path=/",
            );
            let body = "";
            for await (const part of req) {
              body += part;
              if (body.length > 2048) throw Error();
            }
            const { rows } = await db.query(
              "select public.matchday($1,$1,$2::jsonb) data",
              [id, body],
            );
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(rows[0].data));
          } catch {
            res.statusCode = 400;
            res.end('{"error":"Periksa isian."}');
          }
        });
      },
    },
  ],
});
