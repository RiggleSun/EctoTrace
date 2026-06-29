import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const caseDataFiles: Record<number, string> = {
  1: "hotelRoom.json",
  2: "laundryYard.json",
  3: "hangedTree.json"
};

export default defineConfig({
  plugins: [
    react(),
    {
      name: "ectotrace-dev-layout-writer",
      apply: "serve",
      configureServer(server) {
        server.middlewares.use("/__ectotrace/save-case-layout", async (req, res) => {
          if (req.method !== "POST") {
            res.statusCode = 405;
            res.end("Method Not Allowed");
            return;
          }

          try {
            const body = await readRequestBody(req);
            const payload = JSON.parse(body) as {
              caseNumber?: number;
              positions?: Record<string, { x: number; y: number }>;
            };
            const fileName = payload.caseNumber ? caseDataFiles[payload.caseNumber] : undefined;
            if (!fileName || !payload.positions) {
              sendJson(res, 400, { ok: false, error: "Invalid case layout payload." });
              return;
            }

            const filePath = path.resolve(server.config.root, "src", "data", fileName);
            const scene = JSON.parse(await readFile(filePath, "utf8")) as {
              investigationPoints?: Array<{ id: string; position?: { x: number; y: number } }>;
            };
            if (!Array.isArray(scene.investigationPoints)) {
              sendJson(res, 422, { ok: false, error: "Scene file has no investigation points." });
              return;
            }

            let updatedCount = 0;
            scene.investigationPoints = scene.investigationPoints.map((point) => {
              const nextPosition = payload.positions?.[point.id];
              if (!nextPosition) return point;
              updatedCount += 1;
              return { ...point, position: nextPosition };
            });

            await writeFile(filePath, `${JSON.stringify(scene, null, 2)}\n`, "utf8");
            sendJson(res, 200, { ok: true, fileName, updatedCount });
          } catch (error) {
            sendJson(res, 500, { ok: false, error: error instanceof Error ? error.message : "Unknown write error." });
          }
        });
      }
    }
  ]
});

function readRequestBody(req: NodeJS.ReadableStream) {
  return new Promise<string>((resolve, reject) => {
    let body = "";
    req.setEncoding("utf8");
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => resolve(body));
    req.on("error", reject);
  });
}

function sendJson(res: { statusCode: number; setHeader: (name: string, value: string) => void; end: (body: string) => void }, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}
