import { describe, it, expect } from "vitest";
import { z } from "zod";

// Mirrors the validation used in src/routes/tx.ts. Kept here as a plain
// unit test so the schemas are exercised without needing a live RPC/network
// connection (which CI doesn't have).
const stellarAddress = z.string().length(56).startsWith("G");
const positiveAmount = z.string().regex(/^\d+$/);

describe("stellarAddress schema", () => {
  it("accepts a well-formed testnet-style public key", () => {
    const validLooking = "G" + "A".repeat(55);
    expect(stellarAddress.safeParse(validLooking).success).toBe(true);
  });

  it("rejects an address that doesn't start with G", () => {
    expect(stellarAddress.safeParse("A" + "A".repeat(55)).success).toBe(false);
  });

  it("rejects an address of the wrong length", () => {
    expect(stellarAddress.safeParse("GABC").success).toBe(false);
  });
});

describe("positiveAmount schema", () => {
  it("accepts a numeric string", () => {
    expect(positiveAmount.safeParse("10000000").success).toBe(true);
  });

  it("rejects a negative number", () => {
    expect(positiveAmount.safeParse("-5").success).toBe(false);
  });

  it("rejects a non-numeric string", () => {
    expect(positiveAmount.safeParse("abc").success).toBe(false);
  });
});