import { test, expect, Page } from "@playwright/test";

async function loginAs(page: Page, username: string, password: string) {
  await page.goto("/login");
  await page.getByPlaceholder("e.g. admin").fill(username);
  await page.getByPlaceholder("Enter password").fill(password);
  await page.getByRole("button", { name: "Sign In" }).click();
}

test.describe("Inventory IMS — Enterprise E2E Suite", () => {
  test("login page renders all 4 role quick-fill cards", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Admin/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Manager/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Warehouse/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Supplier/i })).toBeVisible();
  });

  test("ADMIN login, collapsible icon-rail sidebar, Ctrl+K search, notifications & settings", async ({
    page,
  }) => {
    await loginAs(page, "admin", "admin123");
    await expect(page).toHaveURL(/\/admin\/dashboard/);

    // Toggle sidebar collapse / expand
    const toggleBtn = page.getByRole("button", { name: "Toggle sidebar" });
    await toggleBtn.click();
    await toggleBtn.click();

    // Open Ctrl+K quick search
    await page.keyboard.press("Control+k");
    await expect(page.getByPlaceholder("Type a module name or SKU/barcode...")).toBeVisible();
    await page.keyboard.press("Escape");

    // Open dynamic Notification Pop-Up Drawer
    await page.getByTitle(/Notifications|Live Alerts/i).click();
    await expect(page.getByText(/Live Alerts & Notifications/i)).toBeVisible();
    await page.keyboard.press("Escape");

    // Switch language EN -> KM -> EN
    const langBtn = page.getByTitle("Switch Language (English / Khmer)");
    await langBtn.click();
    await expect(langBtn).toContainText("ខ្មែរ");
    await langBtn.click();
    await expect(langBtn).toContainText("EN");

    // Navigate to System Settings & verify Alert Channels tab
    await page.goto("/admin/settings");
    await expect(page.getByRole("heading", { name: "System Settings" })).toBeVisible();
    await page.getByRole("button", { name: /Alert Channels/i }).click();
    await expect(page.getByText(/External Alert Channels/i)).toBeVisible();
  });

  test("MANAGER redirects to /manager/dashboard", async ({ page }) => {
    await loginAs(page, "manager1", "manager123");
    await expect(page).toHaveURL(/\/manager\/dashboard/);
  });

  test("WAREHOUSE_STAFF redirects to /warehouse_staff/dashboard", async ({ page }) => {
    await loginAs(page, "warehouse1", "warehouse123");
    await expect(page).toHaveURL(/\/warehouse_staff\/dashboard/);
  });

  test("SUPPLIER redirects to /supplier/portal", async ({ page }) => {
    await loginAs(page, "supplier1", "supplier123");
    await expect(page).toHaveURL(/\/supplier\/portal/);
    await expect(page.getByText(/Supplier Collaboration & 3-Way Match/i)).toBeVisible();
  });
});
