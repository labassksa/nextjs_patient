import test from "node:test";
import assert from "node:assert/strict";
import { bundleConsultationType, isScheduledBundle, nextStepAfterBundleConsultation } from "../src/utils/bundleConsultation.ts";

test("every patient package maps to the consultation type the backend allows", () => {
  assert.equal(bundleConsultationType("womensHealth"), "womensHealth");
  assert.equal(bundleConsultationType("sexualHealth"), "sexualHealth");
  assert.equal(bundleConsultationType("gpConsultations"), "quick");
  assert.equal(bundleConsultationType("obesityProgram"), "obesity");
  assert.equal(bundleConsultationType("somethingNew"), "quick");
});

test("women's health books a slot; first visit full length, later visits follow-up", () => {
  assert.equal(isScheduledBundle("womensHealth"), true);
  assert.equal(nextStepAfterBundleConsultation("womensHealth", 81500, 0), "/mySubscriptions/book?bundleType=womensHealth&consultationId=81500&followUp=0");
  assert.equal(nextStepAfterBundleConsultation("womensHealth", 81500, 2), "/mySubscriptions/book?bundleType=womensHealth&consultationId=81500&followUp=1");
});

test("other packages keep going straight to patient details", () => {
  assert.equal(isScheduledBundle("sexualHealth"), false);
  assert.equal(nextStepAfterBundleConsultation("gpConsultations", 7, 0), "/completeInfo?consultationId=7");
  assert.equal(nextStepAfterBundleConsultation("sexualHealth", 7, 3), "/completeInfo?consultationId=7");
});
