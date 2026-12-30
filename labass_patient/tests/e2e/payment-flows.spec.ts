import { test, expect, type Page } from "@playwright/test";

/* Every way into /payment and /cardDetails, with the backend and MyFatoorah faked.
   Asserts the exact request body sent and where the app goes next. */

type Call = { method: string; path: string; body: any };

async function mockApi(page: Page) {
  const calls: Call[] = [];
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.hostname === "api.mock.local") {
      const path = url.pathname.replace("/api_labass", "");
      let body: any = null;
      try { body = req.postDataJSON(); } catch { body = req.postData(); }
      calls.push({ method: req.method(), path, body });
      const json = (data: unknown) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(data) });
      if (path === "/initiate-session") return json({ IsSuccess: true, Data: { SessionId: "S1", CountryCode: "SAU" } });
      if (path === "/execute-payment") return json({ IsSuccess: true, Data: { PaymentURL: "about:blank" }, consultation: 501 });
      if (path === "/lab-orders/7/execute-payment") return json({ IsSuccess: true, Data: { PaymentURL: "about:blank" } });
      if (path === "/lab-orders/7") return json({ success: true, data: { id: 7, patientAmount: "245", patientPayment: "due", status: "awaiting_payment", items: [] } });
      if (path === "/execute-subscription-payment") return json({ Data: { PaymentURL: "about:blank" } });
      if (path === "/use-promo") return json({ discountedPrice: 225 });
      return json({ success: true, data: [] });
    }
    // Never let the app reach real services.
    if (url.hostname.endsWith("labass.sa") || url.hostname.includes("myfatoorah") || url.hostname.includes("apple")) return route.abort();
    return route.continue();
  });
  return calls;
}

async function seedStorage(page: Page, items: Record<string, string>) {
  await page.goto("/login");
  await page.evaluate((kv) => { localStorage.clear(); for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, v); }, { labass_token: "t", ...items });
}

const post = (calls: Call[], path: string) => calls.filter((c) => c.method === "POST" && c.path === path);

async function payByCard(page: Page, startUrl: string, opts: { wipeSharedKey?: boolean } = {}) {
  await page.goto(startUrl);
  await page.getByRole("button", { name: "البطاقة الاتمانية" }).click();
  if (opts.wipeSharedKey) await page.evaluate(() => localStorage.removeItem("consultationType")); // e.g. another /payment tab
  await page.getByRole("button", { name: "الدفع بالبطاقة" }).click();
  await page.waitForURL(/\/cardDetails\?/);
  await page.waitForFunction(() => document.readyState === "complete");
  await page.waitForTimeout(500);
  await page.evaluate(() => window.postMessage({ sender: "CardView", type: 1, data: { IsSuccess: true, Data: { SessionId: "S2" } } }, "*"));
}

async function finish3ds(page: Page) {
  await page.waitForTimeout(500);
  await page.evaluate(() => window.postMessage({ sender: "MF-3DSecure", url: "https://labass.sa/cardDetails/success" }, "*"));
}

test("quick consultation (no type): no consultationType sent, no survey posted", async ({ page }) => {
  const calls = await mockApi(page);
  await seedStorage(page, {});
  await payByCard(page, "/payment");
  await expect.poll(() => post(calls, "/execute-payment").length).toBe(1);
  expect(page.url()).not.toContain("consultationType");
  expect(post(calls, "/execute-payment")[0].body.consultationType).toBeUndefined();
  await finish3ds(page);
  await page.waitForURL(/\/cardDetails\/success/);
  await page.getByRole("button", { name: "أكمل معلوماتك" }).click();
  await page.waitForURL(/\/patientSelection\?consultationId=501/);
  expect(calls.some((c) => c.path.includes("survey"))).toBe(false);
});

test("obesity: type sent and obesity survey posted after card success", async ({ page }) => {
  const calls = await mockApi(page);
  await seedStorage(page, { obesitySurveyData: JSON.stringify({ a: 1 }) });
  await payByCard(page, "/payment?consultationType=obesity");
  await expect.poll(() => post(calls, "/execute-payment").length).toBe(1);
  expect(post(calls, "/execute-payment")[0].body.consultationType).toBe("obesity");
  await finish3ds(page);
  await page.waitForURL(/\/cardDetails\/success/);
  await page.getByRole("button", { name: "أكمل معلوماتك" }).click();
  await page.waitForURL(/\/patientSelection\?consultationId=501/);
  expect(post(calls, "/consultations/501/obesity-survey")).toHaveLength(1);
});

test("women's health: type + appointment sent, intake posted after card success", async ({ page }) => {
  const calls = await mockApi(page);
  await seedStorage(page, { womensHealthAppointmentId: "4", womensHealthSurveyData: JSON.stringify({ survey: [{ question: "q", answer: "a" }] }) });
  await payByCard(page, "/payment?consultationType=womensHealth&price=450");
  await expect.poll(() => post(calls, "/execute-payment").length).toBe(1);
  const body = post(calls, "/execute-payment")[0].body;
  expect(body.consultationType).toBe("womensHealth");
  expect(body.appointmentId).toBe(4);
  expect(body.InvoiceValue).toBe("450.00");
  await finish3ds(page);
  await page.waitForURL(/\/cardDetails\/success/);
  await page.getByRole("button", { name: "أكمل معلوماتك" }).click();
  await page.waitForURL(/\/patientSelection\?consultationId=501/);
  expect(post(calls, "/consultations/501/womens-health-survey")).toHaveLength(1);
});

test("women's health with the shared storage key wiped: still sent as womensHealth (the reported bug)", async ({ page }) => {
  const calls = await mockApi(page);
  await seedStorage(page, { womensHealthAppointmentId: "4" });
  await payByCard(page, "/payment?consultationType=womensHealth&price=450", { wipeSharedKey: true });
  await expect.poll(() => post(calls, "/execute-payment").length).toBe(1);
  expect(post(calls, "/execute-payment")[0].body.consultationType).toBe("womensHealth");
});

test("lab order: pays the order, not a consultation, and returns to /labOrders", async ({ page }) => {
  const calls = await mockApi(page);
  await seedStorage(page, {});
  await payByCard(page, "/payment?labOrderId=7");
  await expect.poll(() => post(calls, "/lab-orders/7/execute-payment").length).toBe(1);
  expect(post(calls, "/execute-payment")).toHaveLength(0);
  await finish3ds(page);
  await page.waitForURL(/\/labOrders\?paid=7/);
});

test("subscription bundle on the card page: subscription endpoint only", async ({ page }) => {
  const calls = await mockApi(page);
  await seedStorage(page, {});
  await page.goto("/cardDetails?sessionId=S1&countryCode=SAU&discountedPrice=100&bundleId=3&subscriberType=patient&isRecurring=false");
  await page.waitForTimeout(800);
  await page.evaluate(() => window.postMessage({ sender: "CardView", type: 1, data: { IsSuccess: true, Data: { SessionId: "S2" } } }, "*"));
  await expect.poll(() => post(calls, "/execute-subscription-payment").length).toBe(1);
  expect(post(calls, "/execute-payment")).toHaveLength(0);
});

test("promo code input sends the page's consultation type", async ({ page }) => {
  const calls = await mockApi(page);
  await seedStorage(page, {});
  await page.goto("/payment?consultationType=womensHealth&price=450");
  await page.evaluate(() => localStorage.removeItem("consultationType"));
  await page.getByPlaceholder("أدخل الرمز الترويجي").fill("ABCDEFG");
  await page.locator("button").filter({ hasText: "استخدام" }).first().click();
  await expect.poll(() => post(calls, "/use-promo").length).toBe(1);
  expect(post(calls, "/use-promo")[0].body.consultationType).toBe("womensHealth");
});
