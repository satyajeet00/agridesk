import { test, expect } from "@playwright/test";
import { apiCall, apiSignup, loginViaStorage, uniqueEmail, uniquePhone } from "./helpers";

test.describe("Settings UI", () => {
  test("update dealer shop details and GSTIN", async ({ page }) => {
    const dealer = await apiSignup({ email: uniqueEmail("set-update") });
    await loginViaStorage(page, dealer);
    await page.goto("/dashboard/settings");

    await expect(page.getByText(/दुकान की जानकारी \/ Shop Details/)).toBeVisible();

    const shopInput = page.locator('input[name="shopName"]');
    await shopInput.fill("Updated Shop Name");

    const gstinInput = page.locator('input[name="gstin"]');
    await gstinInput.fill("22AAAAA0000A1Z5");

    await page.getByRole("button", { name: /^सेव करें$/ }).click();
    await expect(page.getByText("जानकारी अपडेट हो गई")).toBeVisible();

    // Reload to confirm persistence
    await page.reload();
    await expect(page.locator('input[name="shopName"]')).toHaveValue("Updated Shop Name");
    await expect(page.locator('input[name="gstin"]')).toHaveValue("22AAAAA0000A1Z5");
  });

  test("saving English as the shop language switches this phone and persists", async ({ page }) => {
    const dealer = await apiSignup({ email: uniqueEmail("set-lang") });
    await loginViaStorage(page, dealer);
    await page.goto("/dashboard/settings");

    await page.locator('label:has(input[name="language"][value="en"])').click();
    await page.getByRole("button", { name: /^सेव करें$/ }).click();
    await expect(page.getByText("Details updated")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Dashboard$/ })).toBeVisible();

    const saved = await apiCall<{ language: string }>(dealer.token, "GET", "/api/settings/dealer");
    expect(saved.body.language).toBe("en");
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  });

  test("add a staff member, then remove them", async ({ page }) => {
    const dealer = await apiSignup({ email: uniqueEmail("set-staff") });
    await loginViaStorage(page, dealer);
    await page.goto("/dashboard/settings");

    // Owner is always listed
    await expect(page.getByText("UI Tester")).toBeVisible();
    await expect(page.locator("main").getByText("मालिक", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: /^स्टाफ जोड़ें$/ }).first().click();
    const dlg = page.getByRole("dialog");
    await expect(dlg.getByText(/स्टाफ जोड़ें \/ Add Staff/)).toBeVisible();

    const staffEmail = `staff-${Date.now()}@test.com`;
    await dlg.locator('input[name="name"]').fill("Helper Hari");
    const staffPhone = uniquePhone();
    await dlg.locator('input[name="phone"]').fill(staffPhone);
    await dlg.locator('input[name="email"]').fill(staffEmail);
    await dlg.locator('input[name="password"]').fill("secret123");
    await dlg.getByRole("button", { name: /^जोड़ें$/ }).click();

    await expect(page.getByText("स्टाफ जोड़ दिया गया")).toBeVisible();
    await expect(page.getByText("Helper Hari")).toBeVisible();
    await expect(page.getByText(`${staffPhone} · ${staffEmail}`)).toBeVisible();

    // Now remove the staff member
    await page.getByLabel("हटाएं").click();
    await page.getByRole("button", { name: /^हटाएं$/ }).last().click();
    await expect(page.getByText("स्टाफ हटा दिया गया")).toBeVisible();
    await expect(page.getByText("Helper Hari")).toHaveCount(0);
  });

  test("adding staff with duplicate email shows error toast", async ({ page }) => {
    const dealer = await apiSignup({ email: uniqueEmail("set-dup") });
    await loginViaStorage(page, dealer);
    await page.goto("/dashboard/settings");

    const dupEmail = `dup-staff-${Date.now()}@test.com`;
    // First create
    await page.getByRole("button", { name: /^स्टाफ जोड़ें$/ }).first().click();
    let dlg = page.getByRole("dialog");
    await dlg.locator('input[name="name"]').fill("First");
    await dlg.locator('input[name="phone"]').fill(uniquePhone());
    await dlg.locator('input[name="email"]').fill(dupEmail);
    await dlg.locator('input[name="password"]').fill("secret123");
    await dlg.getByRole("button", { name: /^जोड़ें$/ }).click();
    await expect(page.getByText("स्टाफ जोड़ दिया गया")).toBeVisible();

    // Try again with same email
    await page.getByRole("button", { name: /^स्टाफ जोड़ें$/ }).first().click();
    dlg = page.getByRole("dialog");
    await dlg.locator('input[name="name"]').fill("Second");
    await dlg.locator('input[name="phone"]').fill(uniquePhone());
    await dlg.locator('input[name="email"]').fill(dupEmail);
    await dlg.locator('input[name="password"]').fill("secret123");
    await dlg.getByRole("button", { name: /^जोड़ें$/ }).click();

    await expect(page.getByText("ईमेल पहले से इस्तेमाल हो रहा है")).toBeVisible();
  });
});
