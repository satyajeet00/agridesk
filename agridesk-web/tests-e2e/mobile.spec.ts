import { test, expect, devices } from "@playwright/test";
import { apiCall, apiSignup, loginViaStorage, uniqueEmail } from "./helpers";

// Most shop owners use a phone: every screen must fit 393px with the money visible.
test.use({ ...devices["Pixel 5"] });

test("every screen fits a phone and keeps amounts visible", async ({ page }) => {
  const dealer = await apiSignup({ email: uniqueEmail("mobile") });
  const farmer = await apiCall(dealer.token, "POST", "/api/farmers", {
    name: "Rameshwar Singh Chauhan", phone: "9555500001", village: "Purani Bazar",
  });
  const product = await apiCall(dealer.token, "POST", "/api/products", {
    name: "Urea 45kg Neem Coated", category: "fertilizer", unit: "bag", hsnCode: "31021000", gstRate: 5,
  });
  await apiCall(dealer.token, "POST", "/api/stock", {
    productId: product.body.id, batchNo: "UREA-LONG-BATCH-2026", quantity: 100, costPrice: 250, sellingPrice: 300,
  });
  await apiCall(dealer.token, "POST", "/api/bills", {
    farmerId: farmer.body.id, items: [{ productId: product.body.id, quantity: 4, unitPrice: 300 }], method: "credit",
  });

  await loginViaStorage(page, dealer);
  const pages = ["/dashboard", "/dashboard/farmers", "/dashboard/ledger", "/dashboard/billing",
    "/dashboard/inventory", "/dashboard/settings", `/dashboard/farmers/view?id=${farmer.body.id}`];

  for (const path of pages) {
    await page.goto(path);
    await expect(page.locator("main h1").first()).toBeVisible();
    const sizes = await page.evaluate(() => {
      const doc = document.documentElement;
      const tables = [...document.querySelectorAll("table")].map((t) => {
        const box = t.parentElement!;
        return { scroll: box.scrollWidth, client: box.clientWidth };
      });
      return { page: doc.scrollWidth - doc.clientWidth, tables };
    });
    expect(sizes.page, `${path} scrolls sideways`).toBeLessThanOrEqual(1);
    for (const t of sizes.tables) expect(t.scroll - t.client, `${path} table is cut off`).toBeLessThanOrEqual(1);
  }

  await page.goto("/dashboard/farmers");
  await expect(page.getByText("₹1,260").locator("visible=true").first()).toBeInViewport();
});
