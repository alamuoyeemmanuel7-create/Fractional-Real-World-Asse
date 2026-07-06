import { Router } from "express";
import { z } from "zod";
import { RwaContract } from "../soroban.js";

export const txRouter = Router();

const stellarAddress = z.string().length(56).startsWith("G");
const positiveAmount = z.string().regex(/^\d+$/, "amount must be a positive integer string (stroops of 7-decimal shares)");

const transferSchema = z.object({
  from: stellarAddress,
  to: stellarAddress,
  amount: positiveAmount,
});

/**
 * POST /api/tx/transfer
 * Builds an unsigned transaction moving `amount` shares from `from` to `to`.
 * The caller must sign this XDR with their own wallet and submit it
 * (see frontend/src/lib/wallet.ts) — this endpoint never sees a private key.
 */
txRouter.post("/transfer", async (req, res) => {
  const parsed = transferSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  try {
    const { from, to, amount } = parsed.data;
    const xdr = await RwaContract.buildTransfer(from, to, amount);
    res.json({ xdr });
  } catch (err) {
    res.status(502).json({ error: (err as Error).message });
  }
});

const setAllowedSchema = z.object({
  caller: stellarAddress,
  who: stellarAddress,
  allowed: z.boolean(),
});

/** POST /api/tx/set-allowed - admin-only on-chain (contract enforces this) */
txRouter.post("/set-allowed", async (req, res) => {
  const parsed = setAllowedSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  try {
    const { caller, who, allowed } = parsed.data;
    const xdr = await RwaContract.buildSetAllowed(caller, who, allowed);
    res.json({ xdr });
  } catch (err) {
    res.status(502).json({ error: (err as Error).message });
  }
});

const redeemSchema = z.object({
  caller: stellarAddress,
  holder: stellarAddress,
  amount: positiveAmount,
});

/** POST /api/tx/redeem - admin-only on-chain (contract enforces this) */
txRouter.post("/redeem", async (req, res) => {
  const parsed = redeemSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }
  try {
    const { caller, holder, amount } = parsed.data;
    const xdr = await RwaContract.buildRedeem(caller, holder, amount);
    res.json({ xdr });
  } catch (err) {
    res.status(502).json({ error: (err as Error).message });
  }
});
