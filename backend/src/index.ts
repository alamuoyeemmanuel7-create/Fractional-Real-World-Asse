import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { assetRouter } from "./routes/asset.js";
import { txRouter } from "./routes/tx.js";
import { submitRouter } from "./routes/submit.js";

const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json());

app.get("/health", (_req, res) => res.json({ ok: true, network: config.network }));

app.use("/api/asset", assetRouter);
app.use("/api/tx", txRouter);
app.use("/api/submit", submitRouter);

app.use((_req, res) => res.status(404).json({ error: "Not found" }));

app.listen(config.port, () => {
  console.log(`RWA backend listening on http://localhost:${config.port} (${config.network})`);
});
