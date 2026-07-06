import { Router } from "express";
import { RwaContract } from "../soroban.js";

export const assetRouter = Router();

/** GET /api/asset - name, appraised value, total supply, implied price/share */
assetRouter.get("/", async (_req, res) => {
  try {
    const [info, totalSupply, valuePerShare] = await Promise.all([
      RwaContract.assetInfo(),
      RwaContract.totalSupply(),
      RwaContract.valuePerShare(),
    ]);
    res.json({ ...info, totalSupply, valuePerShare });
  } catch (err) {
    res.status(502).json({ error: (err as Error).message });
  }
});

/** GET /api/asset/balance/:address */
assetRouter.get("/balance/:address", async (req, res) => {
  try {
    const balance = await RwaContract.balanceOf(req.params.address);
    res.json({ address: req.params.address, balance });
  } catch (err) {
    res.status(502).json({ error: (err as Error).message });
  }
});

/** GET /api/asset/allowed/:address */
assetRouter.get("/allowed/:address", async (req, res) => {
  try {
    const allowed = await RwaContract.isAllowed(req.params.address);
    res.json({ address: req.params.address, allowed });
  } catch (err) {
    res.status(502).json({ error: (err as Error).message });
  }
});
