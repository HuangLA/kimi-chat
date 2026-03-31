import { expect, test } from "@playwright/test";

test("auth pages render", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByText("欢迎回来")).toBeVisible();

  await page.goto("/register");
  await expect(page.getByText("创建账号")).toBeVisible();
});
