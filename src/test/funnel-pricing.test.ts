import { describe, expect, it } from "vitest";
import { calculateOrderTotals, formatUsd, PRICING, STEP11_EXTRAS } from "@/lib/funnel-data";

describe("Había una vez — cálculo de precios en USD", () => {
  it("calcula el precio regular sin descuento de Navidad", () => {
    const totals = calculateOrderTotals(false, [], []);
    expect(totals.baseUsd).toBe(19.99);
    expect(totals.discountUsd).toBe(0);
    expect(totals.totalUsd).toBe(19.99);
  });

  it("aplica el descuento de Navidad para dejar el libro en $5.67 USD", () => {
    const totals = calculateOrderTotals(true, [], []);
    expect(totals.discountUsd).toBe(PRICING.christmasDiscountUsd);
    expect(totals.totalUsd).toBe(PRICING.promoUsd);
    expect(formatUsd(totals.totalUsd)).toBe("$5.67 USD");
  });

  it("suma los extras del paso 11 al total en USD", () => {
    const extra = STEP11_EXTRAS[0];
    const totals = calculateOrderTotals(true, [extra.id], []);
    expect(totals.step11Usd).toBe(extra.priceUsd);
    expect(totals.totalUsd).toBe(Number((PRICING.promoUsd + extra.priceUsd).toFixed(2)));
  });
});
