import { test, expect } from "@playwright/test";
import { apiSignup, loginViaUi, uniqueEmail, uniquePhone } from "./helpers";

test.describe("Auth UI", () => {
  test("signup with just a mobile number (no email) creates the dealer, then that number logs in", async ({ page }) => {
    const phone = uniquePhone();

    await page.goto("/signup");
    await expect(page.getByRole("heading", { name: /नया अकाउंट बनाएं/ })).toBeVisible();

    await page.getByPlaceholder("श्री कृषि सेवा केंद्र").fill("UI Test Krishi");
    await page.getByPlaceholder("राजेश कुमार").fill("UI Tester");
    await page.getByPlaceholder("98765 43210").fill(phone);
    await page.getByPlaceholder("कम से कम 8 अक्षर").fill("secret123");

    await page.getByRole("button", { name: /अकाउंट बनाएं/ }).click();

    await page.waitForURL("**/dashboard");
    await expect(page.getByRole("heading", { name: /डैशबोर्ड/ })).toBeVisible();

    await page.evaluate(() => localStorage.removeItem("agridesk.session"));
    await loginViaUi(page, `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`);
    await expect(page.getByRole("heading", { name: /डैशबोर्ड/ })).toBeVisible();
  });

  test("signup with a mobile number that is already registered shows it on the field", async ({ page }) => {
    const phone = uniquePhone();
    await apiSignup({ email: uniqueEmail("dup"), phone });

    await page.goto("/signup");
    await page.getByPlaceholder("श्री कृषि सेवा केंद्र").fill("Other Shop");
    await page.getByPlaceholder("राजेश कुमार").fill("Other");
    await page.getByPlaceholder("98765 43210").fill(phone);
    await page.getByPlaceholder("कम से कम 8 अक्षर").fill("secret123");
    await page.getByRole("button", { name: /अकाउंट बनाएं/ }).click();

    await expect(page.getByText("यह मोबाइल नंबर पहले से रजिस्टर्ड है")).toBeVisible();
    await expect(page).toHaveURL(/.*\/signup/);
  });

  test("login with valid credentials lands on dashboard", async ({ page }) => {
    const dealer = await apiSignup({ email: uniqueEmail("login") });

    await loginViaUi(page, dealer.phone);
    await expect(page.getByRole("heading", { name: /डैशबोर्ड/ })).toBeVisible();
  });

  test("login with wrong password shows toast and stays on login", async ({ page }) => {
    const dealer = await apiSignup({ email: uniqueEmail("badpw") });

    await page.goto("/login");
    await page.getByLabel(/मोबाइल नंबर/).fill(dealer.phone);
    await page.getByPlaceholder("अपना पासवर्ड डालें").fill("wrong-password");
    await page.getByRole("button", { name: /लॉग इन करें/ }).click();

    await expect(page.getByText("मोबाइल नंबर या पासवर्ड गलत है")).toBeVisible();
    await expect(page).toHaveURL(/.*\/login/);
  });

  test("older accounts can still log in with their email", async ({ page }) => {
    const email = uniqueEmail("oldemail");
    await apiSignup({ email });
    await loginViaUi(page, email);
    await expect(page.getByRole("heading", { name: /डैशबोर्ड/ })).toBeVisible();
  });

  test("dashboard without session redirects to /login", async ({ page }) => {
    await page.goto("/dashboard");
    await page.waitForURL("**/login");
    await expect(page.getByRole("heading", { name: /वापस स्वागत है/ })).toBeVisible();
  });

  test("logout from sidebar clears session and redirects to login", async ({ page }) => {
    const dealer = await apiSignup({ email: uniqueEmail("logout") });
    await page.goto("/login");
    await page.evaluate((s) => {
      localStorage.setItem("agridesk.session", JSON.stringify(s));
    }, dealer);
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: /डैशबोर्ड/ })).toBeVisible();

    // Click the desktop sidebar Log out button
    await page.getByRole("button", { name: /लॉग आउट/ }).click();
    await page.waitForURL("**/login");
    const stored = await page.evaluate(() => localStorage.getItem("agridesk.session"));
    expect(stored).toBeNull();
  });
});
