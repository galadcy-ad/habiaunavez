import { describe, expect, it } from "vitest";
import { calculateOrderTotals, formatUsd, PRICING } from "@/lib/funnel-data";

describe("Había una vez — cálculo de precios en USD", () => {
  it("calcula el precio regular sin descuento de Navidad", () => {
    const totals = calculateOrderTotals(false, [], []);
    expect(totals.baseUsd).toBe(29.9);
    expect(totals.discountUsd).toBe(0);
    expect(totals.totalUsd).toBe(29.9);
  });

  it("aplica el descuento de Navidad de $15.00 USD para dejar el libro en $14.90 USD", () => {
    const totals = calculateOrderTotals(true, [], []);
    expect(totals.discountUsd).toBe(PRICING.christmasDiscountUsd);
    expect(totals.totalUsd).toBe(14.9);
  });

  it("suma extras del paso 11 y ofertas especiales del checkout al total en USD", () => {
    const totals = calculateOrderTotals(true, ["colorir", "express"], ["envio-whatsapp"]);
    // 14.90 + 4.90 + 2.90 + 3.90 = 26.60
    expect(totals.step11Usd).toBe(7.8);
    expect(totals.bumpsUsd).toBe(3.9);
    expect(totals.totalUsd).toBe(26.6);
    expect(formatUsd(totals.totalUsd)).toBe("$26.60 USD");
  });
});