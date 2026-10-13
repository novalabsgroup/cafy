// Unit tests for cart pricing and money handling.
//   npm run test:pricing
import { test } from "node:test";
import assert from "node:assert/strict";
import { priceCart, lineKey } from "../src/lib/cart/pricing.ts";
import { formatMoney, parseMoneyInput, minorToInput } from "../src/lib/money.ts";

const P = (id, price, sale = null, available = true) => ({
  id,
  name: `p-${id}`,
  image_path: null,
  price_minor: price,
  sale_price_minor: sale,
  is_available: available,
});
const db = (...products) => new Map(products.map((p) => [p.id, p]));

test("totals use integer minor units and server prices only", () => {
  const cart = priceCart(
    [
      { productId: "a", quantity: 3, note: "", seenUnitPriceMinor: 1 }, // client lies about price
      { productId: "b", quantity: 2, note: "" },
    ],
    db(P("a", 14000), P("b", 16500, 14500)),
  );
  assert.equal(cart.totalMinor, 3 * 14000 + 2 * 14500);
  assert.equal(cart.subtotalMinor, 3 * 14000 + 2 * 16500);
  assert.equal(cart.discountMinor, 2 * 2000);
  assert.equal(cart.itemCount, 5);
  assert.equal(cart.issues[0].kind, "price_changed");
  assert.equal(cart.issues[0].toMinor, 14000);
});

test("no floating point drift: 0.10 × 3 = 0.30", () => {
  const cart = priceCart([{ productId: "x", quantity: 3, note: "" }], db(P("x", 10)));
  assert.equal(cart.totalMinor, 30);
  assert.equal(formatMoney(cart.totalMinor, "USD"), "0.30 $");
});

test("same product + same note merges; different notes stay separate", () => {
  const cart = priceCart(
    [
      { productId: "a", quantity: 1, note: "بدون سكر" },
      { productId: "a", quantity: 2, note: "  بدون   سكر " },
      { productId: "a", quantity: 1, note: "سكر زيادة" },
    ],
    db(P("a", 14000)),
  );
  assert.equal(cart.lines.length, 2);
  assert.equal(cart.lines.find((l) => l.note === "بدون سكر").quantity, 3);
  assert.equal(lineKey("a", " بدون  سكر"), lineKey("a", "بدون سكر"));
});

test("unavailable and removed products are reported and excluded", () => {
  const cart = priceCart(
    [
      { productId: "a", quantity: 1, note: "" },
      { productId: "gone", quantity: 1, note: "" },
      { productId: "off", quantity: 4, note: "" },
    ],
    db(P("a", 5000), P("off", 9000, null, false)),
  );
  assert.deepEqual(cart.issues.map((i) => i.kind).sort(), ["removed", "unavailable"]);
  assert.equal(cart.lines.length, 1);
  assert.equal(cart.totalMinor, 5000);
});

test("unchanged prices raise no issues", () => {
  const cart = priceCart([{ productId: "b", quantity: 1, note: "", seenUnitPriceMinor: 14500 }], db(P("b", 16500, 14500)));
  assert.equal(cart.issues.length, 0);
});

test("quantity is capped when merging", () => {
  const cart = priceCart(
    [
      { productId: "a", quantity: 40, note: "" },
      { productId: "a", quantity: 40, note: "" },
    ],
    db(P("a", 100)),
    50,
  );
  assert.equal(cart.lines[0].quantity, 50);
});

test("money input parsing", () => {
  assert.equal(parseMoneyInput("140", "TRY"), 14000);
  assert.equal(parseMoneyInput("140.5", "TRY"), 14050);
  assert.equal(parseMoneyInput("١٤٠٫٥٠", "TRY"), 14050);
  assert.equal(parseMoneyInput("1.250", "KWD"), 1250);
  assert.equal(parseMoneyInput("140.555", "TRY"), null);
  assert.equal(parseMoneyInput("-5", "TRY"), null);
  assert.equal(parseMoneyInput("abc", "TRY"), null);
  assert.equal(minorToInput(14050, "TRY"), "140.50");
  assert.equal(minorToInput(14000, "TRY"), "140");
  assert.equal(formatMoney(14000, "TRY"), "140 ₺");
  assert.equal(formatMoney(1234567, "TRY"), "12,345.67 ₺");
});
