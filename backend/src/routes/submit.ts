import { Router } from "express";
import { z } from "zod";
import { TransactionBuilder } from "@stellar/stellar-sdk";
import { server, networkPassphrase } from "../soroban.js";

export const submitRouter = Router();

const submitSchema = z.object({
  signedXdr: z.string().min(1),
});

/**
 * POST /api/submit
 * Accepts an already-signed transaction (XDR) from the frontend/wallet and
 * submits it to the network, then polls for the result. The backend still
 * never handles a private key here — only the signed envelope.
 */
submitRouter.post("/", async (req, res) => {
  const parsed = submitSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  try {
    const tx = TransactionBuilder.fromXDR(parsed.data.signedXdr, networkPassphrase);
    const sendResult = await server.sendTransaction(tx);

    if (sendResult.status === "ERROR") {
      return res.status(502).json({ error: "Transaction submission failed", details: sendResult });
    }

    // Poll briefly for confirmation so the frontend gets a definitive result.
    let attempts = 0;
    let getResult = await server.getTransaction(sendResult.hash);
    while (getResult.status === "NOT_FOUND" && attempts < 10) {
      await new Promise((r) => setTimeout(r, 1000));
      getResult = await server.getTransaction(sendResult.hash);
      attempts += 1;
    }

    res.json({ hash: sendResult.hash, status: getResult.status });
  } catch (err) {
    res.status(502).json({ error: (err as Error).message });
  }
});
