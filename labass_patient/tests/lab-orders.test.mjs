import test from "node:test";
import assert from "node:assert/strict";
import {
  statusLabelAr, groupItemsByPanel, serviceItems, validateResultFiles, formatSar, fileSizeText, RESULT_MAX_BYTES, formatLabDate, statusPillClass,
} from "../src/utils/labOrders.ts";

test("status labels differ for lab and patient on sent_to_lab", () => {
  assert.equal(statusLabelAr("sent_to_lab", "lab"), "جديد – بانتظار النتائج");
  assert.equal(statusLabelAr("sent_to_lab", "patient"), "أُرسل إلى المختبر");
  assert.equal(statusLabelAr("results_ready", "lab"), "النتائج جاهزة");
  assert.equal(statusLabelAr("weird", "patient"), "weird");
});

test("items group by package first, singles last, services excluded", () => {
  const p = { id: 3, nameAr: "باقة اضطرابات الدورة الشهرية" };
  const items = [
    { testName: "TSH", panel: p },
    { testName: "SHBG", panel: null },
    { testName: "LH", panel: p },
    { testName: "Home sample collection", code: "HOME_COLLECTION", isService: true, panel: null },
  ];
  const groups = groupItemsByPanel(items);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].panel.nameAr, "باقة اضطرابات الدورة الشهرية");
  assert.deepEqual(groups[0].items.map((i) => i.testName), ["TSH", "LH"]);
  assert.equal(groups[1].panel, null);
  assert.deepEqual(groups[1].items.map((i) => i.testName), ["SHBG"]);
  assert.deepEqual(serviceItems(items).map((i) => i.testName), ["Home sample collection"]);
});

test("items without panel info form one singles group", () => {
  const groups = groupItemsByPanel([{ testName: "CBC" }, { testName: "TSH" }]);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].panel, null);
});

test("upload validation", () => {
  const pdf = { name: "r.pdf", type: "application/pdf", size: 1000 };
  assert.deepEqual(validateResultFiles([pdf]), { ok: true, error: null });
  assert.equal(validateResultFiles([]).error, "اختر ملف النتائج");
  assert.equal(validateResultFiles(Array(6).fill(pdf)).error, "يمكن رفع ٥ ملفات كحد أقصى في المرة الواحدة");
  assert.match(validateResultFiles([{ name: "x.gif", type: "image/gif", size: 10 }]).error, /x\.gif/);
  assert.match(validateResultFiles([{ name: "big.pdf", type: "application/pdf", size: RESULT_MAX_BYTES + 1 }]).error, /big\.pdf/);
  assert.equal(validateResultFiles([{ name: "edge.pdf", type: "application/pdf", size: RESULT_MAX_BYTES }]).ok, true);
  assert.equal(validateResultFiles([{ name: "empty.pdf", type: "application/pdf", size: 0 }]).ok, false);
});

test("money and size text", () => {
  assert.equal(formatSar(39), "39 ريال");
  assert.equal(formatSar("10.50"), "10.5 ريال");
  assert.equal(formatSar(null), "—");
  assert.equal(fileSizeText(512), "512 ب");
  assert.equal(fileSizeText(20480), "20 ك.ب");
  assert.equal(fileSizeText(1572864), "1.5 م.ب");
});

test("formatLabDate handles ISO dates and null; statusPillClass colors", () => {
  assert.ok(formatLabDate("2026-12-30T10:00:00Z").length > 0);
  assert.equal(formatLabDate(null), "—");
  assert.match(statusPillClass("sent_to_lab"), /amber/);
  assert.match(statusPillClass("completed"), /green/);
});
