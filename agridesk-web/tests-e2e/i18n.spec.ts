import { test, expect } from "@playwright/test";
import { apiSignup, loginViaStorage, uniqueEmail } from "./helpers";

test.describe("Languages: Hindi, Marathi, English", () => {
  test("switch on the login page, log in, switch again from the sidebar; choice survives reload", async ({ page }) => {
    const dealer = await apiSignup({ email: uniqueEmail("i18n") });
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "वापस स्वागत है" })).toBeVisible(); // Hindi by default

    await page.getByRole("button", { name: "मराठी" }).click();
    await expect(page.getByRole("heading", { name: "पुन्हा स्वागत आहे" })).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "mr");

    await page.getByRole("button", { name: "English" }).click();
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();

    await page.getByLabel("Mobile number").fill(dealer.phone);
    await page.getByLabel("Password", { exact: true }).fill("secret123");
    await page.getByRole("button", { name: "Log in" }).click();

    // The device choice (English) wins over the shop default (Hindi).
    await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Farmers", exact: true }).locator("visible=true")).toBeVisible();

    await page.locator("aside").getByRole("button", { name: "मराठी" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "डॅशबोर्ड" })).toBeVisible();
    await page.getByRole("link", { name: "शेतकरी", exact: true }).locator("visible=true").click();
    await expect(page.getByRole("heading", { name: "शेतकरी / Farmers" })).toBeVisible();
    await expect(page.getByText("अजून एकही शेतकरी नाही")).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { name: "शेतकरी / Farmers" })).toBeVisible();
  });

  test("a new phone opens in the shop's default language (Marathi)", async ({ page }) => {
    const dealer = await apiSignup({ email: uniqueEmail("i18n-mr"), language: "mr" });
    await loginViaStorage(page, dealer);
    await expect(page.getByRole("heading", { level: 1, name: "डॅशबोर्ड" })).toBeVisible();
    await page.goto("/dashboard/inventory");
    await expect(page.getByText("अजून एकही प्रोडक्ट नाही")).toBeVisible();
  });

  test("server errors are shown in the chosen language", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "English" }).click();
    await page.getByLabel("Mobile number").fill("9000000001");
    await page.getByLabel("Password", { exact: true }).fill("wrongpass1");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByText("Wrong mobile number or password")).toBeVisible();
  });
});
