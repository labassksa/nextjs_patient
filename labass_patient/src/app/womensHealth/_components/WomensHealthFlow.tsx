"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import axios from "axios";
import { loginPatient } from "@/app/login/_controllers/sendOTP.Controller";
import { verifyOTPandLogin } from "@/app/otp/_controllers/verifyOTPandLogin";
import s from "../flow.module.css";
import AppointmentPicker, { formatSlot, SLOT_MINUTES, DOCTOR_KEY } from "./AppointmentPicker";
import {
  Answers, AnswerValue, Question, Section, Track, TRACKS, MRS_ITEMS, MRS_SCALE, MRS_DOMAIN_LABEL, NONE,
  sectionsForTracks, trackTitles, visibleQuestions, isAnswered, sectionComplete, sectionErrors, scoreMrs, top3Candidates, clinicalAlerts,
  buildSurveyAnswers, STORAGE_KEY,
} from "../_data/survey";
import {
  BUNDLE_TYPE, CONSULTATION_TYPE, PROGRAM_MONTHS, PROGRAM_PRICE, PROGRAM_CONSULTATIONS, PROGRAM_INTERVAL_DAYS,
  PROGRAM_MONTHLY_EQUIV, SINGLE_PRICE, SINGLE_MINUTES, FOLLOWUP_MINUTES, UPGRADE_WINDOW_DAYS, UPGRADE_REMAINDER, PlanKey, ar, arPrice,
} from "../_data/pricing";

/* ───────────────────────── step model ───────────────────────── */

type Step =
  | { kind: "plan" }
  | { kind: "track" }
  | { kind: "section"; section: Section }
  | { kind: "review" }
  | { kind: "appointment" }
  | { kind: "phone" }
  | { kind: "otp" }
  | { kind: "pay" };

interface Bundle { id: number; price: number; intervalDays: number }

interface Saved { plan: PlanKey; tracks: Track[]; answers: Answers; stepIndex: number; slot: string | null; savedAt: number }

const num = (n: number) => n.toLocaleString("ar-SA");

/* ───────────────────────── question renderer ───────────────────────── */

function QuestionView({ q, index, value, answers, set, error }: { q: Question; index: number; value: AnswerValue | undefined; answers: Answers; set: (id: string, v: AnswerValue | undefined) => void; error?: string | null }) {
  const bad = error ? s.qBad : "";
  const toggle = (opt: string) => {
    const list = Array.isArray(value) ? (value as string[]) : [];
    const exclusive = q.exclusive ?? [];
    if (exclusive.includes(opt)) return set(q.id, list.includes(opt) ? [] : [opt]);
    const rest = list.filter((v) => !exclusive.includes(v));
    if (rest.includes(opt)) return set(q.id, rest.filter((v) => v !== opt));
    if (q.max && rest.length >= q.max) return;
    set(q.id, [...rest, opt]);
  };

  return (
    <div className={`${s.q} ${error ? s.qHasErr : ""}`} id={`q-${q.id}`} aria-invalid={!!error}>
      <div className={s.qLbl}>
        <div className={s.qNum}>{num(index)}</div>
        <div className={s.qTxt}>
          {q.text}
          {q.note && <span className={s.qNote}> ({q.note})</span>}
          {q.optional && <span className={s.qOpt}>اختياري</span>}
        </div>
      </div>
      {q.sensitive && <p className={s.qSens}>نسأل هذا السؤال لأنه يؤثر على اختيار العلاج. إجابتك سرّية ولا يطّلع عليها غير طبيبتك.</p>}

      {(q.type === "text") && (
        <div className={`${s.inp} ${s.inpWide} ${bad}`}>
          <input value={(value as string) || ""} placeholder={q.placeholder} aria-label={q.text} onChange={(e) => set(q.id, e.target.value)} />
        </div>
      )}
      {q.type === "num" && (
        <div className={`${s.inp} ${s.inpNum} ${bad}`}>
          <input inputMode="numeric" value={(value as string) || ""} placeholder={q.placeholder} aria-label={q.text} onChange={(e) => set(q.id, e.target.value.replace(/[^\d]/g, "").slice(0, 4))} />
          {q.unit && <span>{q.unit}</span>}
        </div>
      )}
      {q.type === "longtext" && (
        <textarea className={`${s.ta} ${bad}`} value={(value as string) || ""} placeholder={q.placeholder} aria-label={q.text} onChange={(e) => set(q.id, e.target.value)} />
      )}
      {q.type === "single" && (
        <div className={`${s.opts} ${bad}`}>
          {q.options!.map((o) => (
            <button key={o} type="button" className={`${s.opt} ${value === o ? s.optOn : ""}`} aria-pressed={value === o} onClick={() => set(q.id, value === o ? undefined : o)}>{o}</button>
          ))}
        </div>
      )}
      {q.type === "multi" && (
        <div className={`${s.cbs} ${bad}`}>
          {q.options!.map((o) => {
            const list = Array.isArray(value) ? (value as string[]) : [];
            const on = list.includes(o);
            const full = !!q.max && !on && list.filter((v) => !(q.exclusive ?? []).includes(v)).length >= q.max;
            return (
              <button key={o} type="button" className={`${s.cb} ${on ? s.cbOn : ""} ${full ? s.cbDis : ""}`} aria-pressed={on} onClick={() => toggle(o)}>
                <i>{on ? "✓" : ""}</i>{o}
              </button>
            );
          })}
        </div>
      )}
      {q.type === "scale" && (
        <>
          <div className={s.scale}>
            {Array.from({ length: (q.maxVal ?? 10) - (q.min ?? 0) + 1 }, (_, i) => (q.min ?? 0) + i).map((n) => (
              <button key={n} type="button" className={`${s.scaleBtn} ${value === String(n) ? s.scaleOn : ""}`} aria-pressed={value === String(n)} onClick={() => set(q.id, String(n))}>{num(n)}</button>
            ))}
          </div>
          <div className={s.scaleLbls}><span>{q.minLabel}</span><span>{q.maxLabel}</span></div>
        </>
      )}
      {q.type === "mrs" && <MrsView value={value} set={(v) => set(q.id, v)} />}
      {q.type === "top3" && <Top3View answers={answers} value={value} max={q.max ?? 3} set={(v) => set(q.id, v)} />}
      {error && <p className={s.qErr} role="alert">{error}</p>}
    </div>
  );
}

function MrsView({ value, set }: { value: AnswerValue | undefined; set: (v: Record<string, number>) => void }) {
  const v = (value && typeof value === "object" && !Array.isArray(value) ? value : {}) as Record<string, number>;
  const score = scoreMrs(v);
  const domains: ("somatic" | "psych" | "uro")[] = ["somatic", "psych", "uro"];
  return (
    <div>
      <div className={s.mrsLegend}>{MRS_SCALE.map((x) => <span key={x.v}><b>{num(x.v)}</b> {x.label}</span>)}</div>
      {domains.map((d) => (
        <div key={d}>
          <div className={s.mrsDomain}>{MRS_DOMAIN_LABEL[d]}</div>
          {MRS_ITEMS.filter((it) => it.domain === d).map((it) => (
            <div key={it.id} className={s.mrsRow}>
              <div className={s.mrsItem}>{it.text}</div>
              <div className={s.mrsBtns} role="radiogroup" aria-label={it.text}>
                {MRS_SCALE.map((x) => (
                  <button key={x.v} type="button" role="radio" aria-checked={v[it.id] === x.v} className={`${s.mrsBtn} ${v[it.id] === x.v ? s.mrsBtnOn : ""}`} onClick={() => set({ ...v, [it.id]: x.v })} title={x.label}>
                    {num(x.v)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
      {score && score.answered === MRS_ITEMS.length && (
        <div className={s.mrsScore}>
          <div className={s.mrsChip}>المجموع<b>{num(score.total)}</b>/ {num(44)}</div>
          <div className={s.mrsChip}>الجسدي<b>{num(score.somatic)}</b></div>
          <div className={s.mrsChip}>النفسي<b>{num(score.psych)}</b></div>
          <div className={s.mrsChip}>البولي والتناسلي<b>{num(score.uro)}</b></div>
        </div>
      )}
    </div>
  );
}

function Top3View({ answers, value, max, set }: { answers: Answers; value: AnswerValue | undefined; max: number; set: (v: string[]) => void }) {
  const cands = top3Candidates(answers);
  const list = (Array.isArray(value) ? value : []).filter((x) => cands.includes(x));
  if (!cands.length) return <p className={s.hint}>اختاري درجة أعلى من ٠ لعرض واحد على الأقل، أو أضيفي عرضاً من القائمة أعلاه.</p>;
  return (
    <>
      <div className={s.chips}>
        {cands.map((c) => {
          const rank = list.indexOf(c);
          const on = rank >= 0;
          return (
            <button key={c} type="button" className={`${s.chip} ${on ? s.chipOn : ""}`} aria-pressed={on} onClick={() => {
              if (on) return set(list.filter((x) => x !== c));
              if (list.length >= max) return;
              set([...list, c]);
            }}>
              {on && <span className={s.chipRank}>{num(rank + 1)}</span>}{c}
            </button>
          );
        })}
      </div>
      <p className={s.hint}>اختاري حتى {num(max)} أعراض بترتيب الأهمية.</p>
    </>
  );
}

/* ───────────────────────── main flow ───────────────────────── */

export default function WomensHealthFlow() {
  const router = useRouter();
  const params = useSearchParams();

  const [plan, setPlan] = useState<PlanKey>("program");
  const [tracks, setTracks] = useState<Track[]>([]);
  const [answers, setAnswers] = useState<Answers>({});
  const [slot, setSlot] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [restored, setRestored] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [bundleChecked, setBundleChecked] = useState(false);
  const [token, setToken] = useState<string | null>(null);

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [otpTimer, setOtpTimer] = useState(0);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showMissing, setShowMissing] = useState(false);

  /* restore + query params */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const sv: Saved = JSON.parse(raw);
        if (sv && sv.answers && Date.now() - sv.savedAt < 14 * 86400000) {
          setPlan(sv.plan); setTracks(Array.isArray(sv.tracks) ? sv.tracks : []); setAnswers(sv.answers); setSlot(sv.slot ?? null);
          setStepIndex(Math.max(0, sv.stepIndex || 0));
          setRestored(true);
        }
      }
      setToken(localStorage.getItem("labass_token"));
    } catch { /* storage unavailable */ }
    const p = params.get("plan");
    if (p === "single" || p === "program") setPlan(p);
    const t = params.get("track");
    if (t) {
      const wanted = t.split(",").filter((x): x is Track => x === "pcos" || x === "menopause" || x === "hormonal");
      if (wanted.length) setTracks(wanted);
    }
    const sl = params.get("slot");
    if (sl && !Number.isNaN(new Date(sl).getTime())) setSlot(sl);
    setHydrated(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* live bundle for the program */
  useEffect(() => {
    axios.get(`${process.env.NEXT_PUBLIC_API_URL}/bundles`)
      .then(({ data }) => {
        const list: any[] = Array.isArray(data) ? data : (data?.data ?? []);
        const mine = list.filter((b) => b.type === BUNDLE_TYPE && (b.whoSubscribes ?? "individual") === "individual" && b.isActive !== false);
        const pick = mine.find((b) => Number(b.intervalDays) === PROGRAM_INTERVAL_DAYS) ?? mine[0];
        if (pick) setBundle({ id: pick.id, price: Number(pick.price), intervalDays: Number(pick.intervalDays) });
      })
      .catch(() => {})
      .finally(() => setBundleChecked(true));
  }, []);

  /* steps depend on the chosen tracks */
  const steps: Step[] = useMemo(() => {
    const secs = sectionsForTracks(tracks);
    const ordered = [...secs.filter((x) => x.layer !== "extra"), ...secs.filter((x) => x.layer === "extra")];
    return [
      { kind: "plan" }, { kind: "track" },
      ...ordered.map((section) => ({ kind: "section" as const, section })),
      { kind: "review" }, { kind: "appointment" }, { kind: "phone" }, { kind: "otp" }, { kind: "pay" },
    ];
  }, [tracks]);

  const step = steps[Math.min(stepIndex, steps.length - 1)];

  /* autosave */
  useEffect(() => {
    if (!hydrated) return;
    try {
      const sv: Saved = { plan, tracks, answers, stepIndex, slot, savedAt: Date.now() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sv));
    } catch { /* ignore */ }
  }, [plan, tracks, answers, stepIndex, slot, hydrated]);

  /* OTP resend timer */
  useEffect(() => {
    if (otpTimer <= 0) return;
    const t = setTimeout(() => setOtpTimer((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [otpTimer]);

  const set = useCallback((id: string, v: AnswerValue | undefined) => setAnswers((p) => ({ ...p, [id]: v })), []);

  const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
  const go = (i: number) => { setShowMissing(false); setApiError(null); setStepIndex(Math.max(0, Math.min(i, steps.length - 1))); scrollTop(); };

  /* progress */
  const coreCount = steps.filter((x) => x.kind === "section" && x.section.layer !== "extra").length;
  const extraCount = steps.filter((x) => x.kind === "section" && x.section.layer === "extra").length;
  const pct = Math.round((stepIndex / (steps.length - 1)) * 100);
  const firstExtraIdx = steps.findIndex((x) => x.kind === "section" && x.section.layer === "extra");
  const reviewIdx = steps.findIndex((x) => x.kind === "review");

  const coreMissing = useMemo(() => steps.filter((x): x is { kind: "section"; section: Section } => x.kind === "section" && x.section.layer !== "extra").filter((x) => !sectionComplete(x.section, answers)).map((x) => x.section), [steps, answers]);

  const canContinue = (): boolean => {
    switch (step.kind) {
      case "plan": return true;
      case "track": return tracks.length > 0;
      case "section": return sectionComplete(step.section, answers);
      case "review": return coreMissing.length === 0;
      case "appointment": return !!slot;
      case "phone": return !!token || /^5\d{8}$/.test(phone.replace(/\s/g, "")); // logged in: the phone field is hidden
      case "otp": return otp.every((d) => d !== "");
      case "pay": return plan === "single" || !!bundle;
    }
  };

  /* hand off to the existing payment flows */
  /** Hold the chosen slot on the backend (PENDING until paid, port of Rakha's booking
      hold). Returns false when the slot was taken meanwhile; the patient is sent back to
      the calendar. If the endpoint is not deployed yet the flow continues without a hold. */
  const holdAppointment = async (): Promise<boolean> => {
    if (!slot) return true;
    const t = localStorage.getItem("labass_token");
    if (!t) return true;
    try {
      const { data } = await axios.post(
        `${process.env.NEXT_PUBLIC_API_URL}/appointments`,
        { doctorKey: DOCTOR_KEY, startAt: slot, consultationType: CONSULTATION_TYPE },
        { headers: { Authorization: `Bearer ${t}` } }
      );
      const id = data?.data?.id;
      if (id) localStorage.setItem("womensHealthAppointmentId", String(id));
      return true;
    } catch (err: any) {
      const code = err?.response?.data?.code;
      const status = err?.response?.status;
      if (status === 409 || code === "SLOT" || code === "EXISTS") {
        setSlot(null);
        setApiError(err?.response?.data?.message || "هذا الوقت لم يعد متاحاً، اختاري وقتاً آخر");
        setStepIndex(steps.findIndex((x) => x.kind === "appointment"));
        scrollTop();
        return false;
      }
      if (status === 404 && code === "NO_PROFILE") {
        setApiError(err?.response?.data?.message || "الحجز غير متاح حالياً");
        return false;
      }
      console.warn("[womensHealth] appointment hold skipped:", status, code);
      return true; // endpoint missing or transient: payment still proceeds, slot travels in surveyAnswers
    }
  };

  const goToPayment = async () => {
    setLoading(true);
    const held = await holdAppointment();
    setLoading(false);
    if (!held) return;
    const survey = buildSurveyAnswers(answers, tracks, { plan: plan === "program" ? `برنامج صحة المرأة (${num(PROGRAM_MONTHS)} أشهر)` : "استشارة واحدة", appointment: slot ? formatSlot(slot) : null });
    try {
      if (slot) localStorage.setItem("womensHealthAppointment", slot);
      localStorage.removeItem(STORAGE_KEY);
    } catch { /* ignore */ }
    if (plan === "program" && bundle) {
      localStorage.setItem("vitamin_survey_answers", JSON.stringify(survey));
      router.push(`/subscription/payment?bundleId=${bundle.id}&discountedPrice=${bundle.price}&subscriberType=patient&isRecurring=false`);
      return;
    }
    localStorage.setItem("womensHealthSurveyData", JSON.stringify({ survey, appointment: slot }));
    router.push(`/payment?consultationType=${CONSULTATION_TYPE}&price=${SINGLE_PRICE}`);
  };

  const next = async () => {
    setApiError(null);
    if (!canContinue()) {
      setShowMissing(true);
      if (step.kind === "section") {
        const errs = sectionErrors(step.section, answers);
        const first = visibleQuestions(step.section, answers).find((q) => errs[q.id]);
        setTimeout(() => {
          const el = first ? document.getElementById(`q-${first.id}`) : null;
          el?.scrollIntoView({ behavior: "smooth", block: "center" });
          (el?.querySelector("input, textarea, button") as HTMLElement | null)?.focus?.();
        }, 50);
      }
      return;
    }
    if (step.kind === "phone") {
      if (token) { go(steps.findIndex((x) => x.kind === "pay")); return; }
      setLoading(true);
      const r = await loginPatient(phone.replace(/\s/g, ""), "+966");
      setLoading(false);
      if (r.success) { setOtpTimer(30); go(stepIndex + 1); } else setApiError(r.message || "فشل إرسال رمز التحقق");
      return;
    }
    if (step.kind === "otp") {
      setLoading(true);
      const r = await verifyOTPandLogin("patient", "+966" + phone.replace(/\s/g, ""), otp.join(""));
      setLoading(false);
      if (r && r.success) { setToken(localStorage.getItem("labass_token")); go(stepIndex + 1); } else setApiError((r && r.message) || "رمز غير صحيح، حاولي مرة أخرى");
      return;
    }
    if (step.kind === "pay") { await goToPayment(); return; }
    go(stepIndex + 1);
  };

  const resendOtp = async () => {
    if (otpTimer > 0) return;
    const r = await loginPatient(phone.replace(/\s/g, ""), "+966");
    if (r.success) setOtpTimer(30); else setApiError(r.message || "تعذّر إعادة الإرسال");
  };

  const handleOtp = (i: number, v: string) => {
    if (!/^\d*$/.test(v)) return;
    const n = [...otp]; n[i] = v.slice(-1); setOtp(n);
    if (v && i < 3) otpRefs.current[i + 1]?.focus();
  };
  const handleOtpKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) { const n = [...otp]; n[i - 1] = ""; setOtp(n); otpRefs.current[i - 1]?.focus(); }
  };

  const btnLabel = () => {
    if (step.kind === "phone") return loading ? "جاري الإرسال…" : token ? "متابعة" : "إرسال رمز التحقّق";
    if (step.kind === "otp") return loading ? "جاري التحقّق…" : "تأكيد";
    if (step.kind === "pay") return loading ? "جاري تثبيت الموعد…" : "الانتقال للدفع";
    if (step.kind === "review") return "تأكيد وحجز الموعد";
    if (step.kind === "appointment") return "تأكيد الموعد";
    return "التالي";
  };

  const planTitle = plan === "program" ? `برنامج صحة المرأة (${num(PROGRAM_MONTHS)} أشهر)` : "استشارة واحدة";
  const planPrice = plan === "program" ? (bundle?.price ?? PROGRAM_PRICE) : SINGLE_PRICE;

  if (!hydrated) return <div className={s.app} dir="rtl"><div className={s.page} /></div>;

  return (
    <div className={s.app} dir="rtl">
      <div className={s.nav}>
        <Link href="/womensHealth" className={s.brand}><div className={s.mark} /><div className={s.bname}>لاباس</div></Link>
        <span className={s.navTag}><i />صحة المرأة · د. سارة الشهري</span>
      </div>

      <div className={s.progWrap}>
        <div className={s.progBar}><div className={s.progFill} style={{ width: `${pct}%` }} /></div>
        <div className={s.progMeta}>
          <span>الخطوة <b>{num(stepIndex + 1)}</b> من {num(steps.length)}</span>
          <span className={s.saved}>{restored ? "استرجعنا إجاباتك السابقة · " : ""}يُحفظ تلقائياً</span>
        </div>
        <div className={s.layerPills}>
          {steps.map((x, i) => {
            if (x.kind !== "section") return null;
            const extra = x.section.layer === "extra";
            const cls = `${s.pill} ${extra ? s.pillExtra : ""} ${i === stepIndex ? s.pillOn : i < stepIndex ? s.pillDone : ""}`;
            return <span key={x.section.id} className={cls}>{x.section.label}</span>;
          })}
        </div>
      </div>

      {/* ───── PLAN ───── */}
      {step.kind === "plan" && (
        <div className={s.page}>
          <div className={s.eyebrow}><span className={s.eyeDot} />اختاري طريقة البداية</div>
          <h2 className={s.ttl}>برنامج متكامل، أو استشارة واحدة أولاً</h2>
          <p className={s.sub}>كلاهما مع د. سارة الشهري. إذا بدأتِ باستشارة واحدة ثم قرّرتِ الاشتراك خلال {num(UPGRADE_WINDOW_DAYS)} يوماً، تُخصم قيمتها كاملة من سعر البرنامج.</p>
          <div className={s.plans}>
            <div className={`${s.plan} ${plan === "program" ? s.planOn : ""}`} onClick={() => setPlan("program")} role="radio" aria-checked={plan === "program"}>
              <span className={s.planBadge}>الأكثر طلباً</span>
              <h3 className={s.planName}>برنامج صحة المرأة ({num(PROGRAM_MONTHS)} أشهر)</h3>
              <p className={s.planSub}>متابعات حسب خطتك، ومحادثة مباشرة مع الطبيبة بين المواعيد</p>
              <div className={s.planPrice}><span className={s.planNum}>{arPrice(bundle?.price ?? PROGRAM_PRICE)}</span><span className={s.planCur}>ريال</span></div>
              <div className={s.planPer}>يعادل {arPrice(PROGRAM_MONTHLY_EQUIV)} ريال شهرياً، سعر إطلاق لفترة محدودة</div>
              <ul className={s.planFeat}>
                <li>استشارة أولى (٣٠ دقيقة) ومتابعات (١٥ دقيقة) خلال ستة أشهر حسب ما تحدده الطبيبة</li>
                <li>محادثة آمنة غير محدودة مع د. سارة بين الزيارات</li>
                <li>إدارة الوصفات، بما فيها العلاج الهرموني وأدوية الوزن عند الحاجة</li>
                <li>تنسيق التحاليل ومراجعة النتائج</li>
                <li>تقرير حالتك وقياس تقدّمك</li>
              </ul>
            </div>
            <div className={`${s.plan} ${plan === "single" ? s.planOn : ""}`} onClick={() => setPlan("single")} role="radio" aria-checked={plan === "single"}>
              <h3 className={s.planName}>استشارة واحدة</h3>
              <p className={s.planSub}>{num(SINGLE_MINUTES)} دقيقة مع د. سارة، بدون اشتراك</p>
              <div className={s.planPrice}><span className={s.planNum}>{arPrice(SINGLE_PRICE)}</span><span className={s.planCur}>ريال</span></div>
              <ul className={s.planFeat}>
                <li>تقييم طبّي كامل قبل الموعد</li>
                <li>تقرير حالتك ودليلك التثقيفي</li>
                <li>وصفة إلكترونية عند الحاجة</li>
              </ul>
              <div className={s.planNote}>إذا اشتركتِ بالبرنامج خلال {num(UPGRADE_WINDOW_DAYS)} يوماً، تدفعين الفرق فقط: {arPrice(UPGRADE_REMAINDER)} ريال.</div>
            </div>
          </div>
        </div>
      )}

      {/* ───── TRACK ───── */}
      {step.kind === "track" && (
        <div className={s.page}>
          <div className={s.eyebrow}><span className={s.eyeDot} />المسار السريري</div>
          <h2 className={s.ttl}>ما الأقرب لحالتك؟</h2>
          <p className={s.sub}>اختاري مساراً أو أكثر. الأسئلة التخصصية تُضاف حسب اختيارك، والطبيبة تقدر تعدّله بعد التقييم.</p>
          {showMissing && tracks.length === 0 && <div className={s.warn}>اختاري مساراً واحداً على الأقل للمتابعة.</div>}
          <div className={s.tracks} role="group" aria-label="المسارات">
            {TRACKS.map((t) => {
              const on = tracks.includes(t.key);
              return (
                <button key={t.key} type="button" role="checkbox" aria-checked={on} className={`${s.track} ${on ? s.trackOn : ""}`} onClick={() => setTracks(on ? tracks.filter((x) => x !== t.key) : [...tracks, t.key])}>
                  <span className={`${s.trackIco} ${s.trackCheck}`}>{on ? "✓" : ""}</span>
                  <span><b className={s.trackTtl}>{t.title}</b><span className={s.trackSub}>{t.sub}</span></span>
                </button>
              );
            })}
          </div>
          <p className={s.hint}>{tracks.length ? `اخترتِ: ${trackTitles(tracks)}` : "يمكن اختيار أكثر من مسار، مثل تكيّس المبايض مع الاستعداد للحمل."}</p>
        </div>
      )}

      {/* ───── SURVEY SECTION ───── */}
      {step.kind === "section" && (() => {
        const sec = step.section;
        const qs = visibleQuestions(sec, answers);
        const errs = sectionErrors(sec, answers);
        const extra = sec.layer === "extra";
        const secIdx = steps.filter((x) => x.kind === "section" && x.section.layer === sec.layer).findIndex((x) => x.kind === "section" && x.section.id === sec.id);
        return (
          <div className={s.page}>
            <div className={s.eyebrow}><span className={s.eyeDot} />{extra ? `الجزء التكميلي · ${num(secIdx + 1)} من ${num(extraCount)}` : `الجزء الأساسي · ${num(secIdx + 1)} من ${num(coreCount)}`} · {sec.label}</div>
            <h2 className={s.ttl}>{sec.title}</h2>
            {sec.sub && <p className={s.sub}>{sec.sub}</p>}
            {extra && secIdx === 0 && <div className={`${s.intro} ${s.introRose}`}>الجزء الأساسي اكتمل. هذه الأقسام اختيارية وتساعد الطبيبة أكثر، وتقدرين تتجاوزينها الآن وتكملينها قبل الموعد من نفس الرابط.</div>}
            {showMissing && Object.keys(errs).length > 0 && <div className={s.warn}>{extra ? "صحّحي القيم المميّزة بالأحمر أو اتركيها فارغة." : `بقي ${num(Object.keys(errs).length)} من الأسئلة المطلوبة في هذا القسم.`}</div>}
            {qs.map((q, i) => <QuestionView key={q.id} q={q} index={i + 1} value={answers[q.id]} answers={answers} set={set} error={showMissing ? errs[q.id] ?? null : null} />)}
          </div>
        );
      })()}

      {/* ───── REVIEW ───── */}
      {step.kind === "review" && (
        <div className={s.page}>
          <div className={s.eyebrow}><span className={s.eyeDot} />مراجعة قبل الإرسال</div>
          <h2 className={s.ttl}>راجعي إجاباتك</h2>
          <p className={s.sub}>تقدرين تعدّلين أي قسم. الطبيبة تستلم ملخصاً في صفحة واحدة قبل الموعد، والتنبيهات في أعلاه.</p>
          {clinicalAlerts(answers).length > 0 && (
            <div className={s.alerts}><b>تنبيهات ستظهر للطبيبة:</b> {clinicalAlerts(answers).join("، ")}. هذه التنبيهات لا تغني عن التقييم الطبي، وإذا كانت حالتك عاجلة توجّهي للطوارئ.</div>
          )}
          {coreMissing.length > 0 && <div className={s.warn}>بقيت أقسام أساسية ناقصة: {coreMissing.map((x) => x.label).join("، ")}.</div>}
          <div className={s.rev}>
            <div className={s.revSec}>
              <div className={s.revHead}><b>الباقة والمسار</b><button type="button" className={s.revEdit} onClick={() => go(0)}>تعديل</button></div>
              <div className={s.revRow}><span>الباقة</span><b>{planTitle} بسعر {arPrice(planPrice)} ريال</b></div>
              <div className={s.revRow}><span>المسار</span><b>{trackTitles(tracks)}</b></div>
            </div>
            {steps.map((x, i) => {
              if (x.kind !== "section") return null;
              const qs = visibleQuestions(x.section, answers);
              const done = sectionComplete(x.section, answers);
              return (
                <div key={x.section.id} className={s.revSec}>
                  <div className={s.revHead}>
                    <b>{x.section.label}{x.section.layer === "extra" ? " (تكميلي)" : ""} {!done && x.section.layer !== "extra" && <span className={s.revMissing}>· ناقص</span>}</b>
                    <button type="button" className={s.revEdit} onClick={() => go(i)}>تعديل</button>
                  </div>
                  {qs.map((q) => {
                    const v = answers[q.id];
                    let txt = "";
                    if (q.type === "mrs") { const sc = scoreMrs(v); txt = sc ? `المجموع ${num(sc.total)} من ${num(44)}` : ""; }
                    else if (Array.isArray(v)) txt = v.join("، ");
                    else if (v !== undefined) txt = String(v);
                    return (
                      <div key={q.id} className={s.revRow}>
                        <span>{q.text}</span>
                        {txt ? <b>{txt}</b> : <b className={s.revMissing}>{q.optional ? "—" : "لم تُجب"}</b>}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ───── APPOINTMENT (Rakha "Select time" layout: picker + sticky summary) ───── */}
      {step.kind === "appointment" && (
        <>
          <div className={s.apptWrap}>
            <div className={s.apptMain}>
              <div className={s.eyebrow}><span className={s.eyeDot} />موعد الاستشارة الأولى</div>
              <h2 className={s.apptH1}>اختاري الوقت</h2>
              {showMissing && !slot && <div className={s.warn}>اختاري اليوم ثم الوقت للمتابعة.</div>}
              <AppointmentPicker value={slot} onChange={setSlot} durationMin={SLOT_MINUTES} />
              <div className={s.waNote}>
                <span className={s.waIco}>✓</span>
                <span>بعد الدفع يُثبَّت الموعد ويصلك تأكيد عبر واتساب، وتصل د. سارة نسخة من الموعد وملخّصك الطبي. وتذكير قبل الموعد بيوم وقبله بساعة.</span>
              </div>
            </div>
            <aside className={s.sumCard}>
              <div className={s.sumHead}>
                <div className={s.sumAvatar}>س</div>
                <div>
                  <div className={s.sumName}>د. سارة الشهري</div>
                  <div className={s.sumSub}>استشارية الغدد الصمّاء التناسلية وصحة المرأة · عن بُعد</div>
                </div>
              </div>
              <div className={s.sumLine}>
                <svg className={s.sumIco} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></svg>
                {slot ? <b>{formatSlot(slot)}</b> : <span>لم يُحدَّد الوقت</span>}
              </div>
              <div className={s.sumLine}>
                <svg className={s.sumIco} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg>
                <span>{trackTitles(tracks)}</span>
              </div>
              <div className={s.sumDivider} />
              <div className={s.sumItem}>
                <div>{planTitle}<small>{plan === "program" ? `الأولى ${num(SLOT_MINUTES)} دقيقة، والمتابعات ${num(FOLLOWUP_MINUTES)} دقيقة` : `${num(SLOT_MINUTES)} دقيقة`}</small></div>
                <div>{arPrice(planPrice)} ريال</div>
              </div>
              <div className={s.sumDivider} />
              <div className={s.sumTot}><span>الإجمالي</span><b>{arPrice(planPrice)} ريال</b></div>
              <button type="button" className={s.sumBtn} disabled={!slot} onClick={next}>متابعة</button>
              <button type="button" className={s.btnBack} onClick={() => go(stepIndex - 1)}>رجوع</button>
            </aside>
          </div>
          <div className={s.mobileBar}>
            <div className={s.mobileTot}>{arPrice(planPrice)} ريال<small>{slot ? formatSlot(slot) : "لم يُحدَّد الوقت"}</small></div>
            <button type="button" className={s.sumBtn} disabled={!slot} onClick={next}>متابعة</button>
          </div>
        </>
      )}

      {/* ───── PHONE ───── */}
      {step.kind === "phone" && (
        <div className={s.page}>
          <div className={s.eyebrow}><span className={s.eyeDot} />رقم الجوّال</div>
          <h2 className={s.ttl}>{token ? "جاهزة للدفع" : "رقم جوّالك للتواصل"}</h2>
          <p className={s.sub}>{token ? "أنتِ مسجّلة دخول. راجعي الملخّص ثم انتقلي للدفع." : "نرسل لك رمز تحقّق، ثم تنتقلين للدفع. نفس الرقم يستقبل تأكيد الموعد عبر واتساب."}</p>
          <div className={s.sum}>
            <div className={s.sumRow}><span>الباقة</span><b>{planTitle}</b></div>
            <div className={s.sumRow}><span>المسار</span><b>{trackTitles(tracks)}</b></div>
            {slot && <div className={s.sumRow}><span>الموعد</span><b>{formatSlot(slot)}</b></div>}
            <div className={`${s.sumRow} ${s.sumTotal}`}><span>الإجمالي</span><b>{arPrice(planPrice)} ريال</b></div>
          </div>
          {!token && (
            <div className={s.q}>
              <div className={s.qLbl}><div className={s.qNum}>١</div><div className={s.qTxt}>رقم الجوّال</div></div>
              <div className={`${s.inp} ${s.phone}`}>
                <span>+966</span>
                <input inputMode="tel" placeholder="5X XXX XXXX" maxLength={11} aria-label="رقم الجوّال" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d ]/g, ""))} />
              </div>
              {showMissing && !canContinue() && <p className={s.hint} style={{ color: "#B23A63" }}>أدخلي رقماً يبدأ بـ5 ومكوّناً من ٩ أرقام.</p>}
            </div>
          )}
        </div>
      )}

      {/* ───── OTP ───── */}
      {step.kind === "otp" && (
        <div className={s.page}>
          <div className={s.eyebrow}><span className={s.eyeDot} />التحقّق</div>
          <h2 className={s.ttl}>أدخلي رمز التحقّق</h2>
          <p className={s.sub}>أرسلنا رمزاً من ٤ أرقام إلى +966 {phone}.</p>
          <div className={s.otpRow}>
            {otp.map((d, i) => (
              <input key={i} ref={(el) => { otpRefs.current[i] = el; }} className={`${s.otpDigit} ${d ? s.otpFilled : ""}`} maxLength={1} inputMode="numeric" value={d} aria-label={`الرقم ${i + 1}`} onChange={(e) => handleOtp(i, e.target.value)} onKeyDown={(e) => handleOtpKey(e, i)} />
            ))}
          </div>
          <div className={s.otpResend}>
            لم يصلك الرمز؟{" "}
            <button type="button" className={`${s.otpResendBtn} ${otpTimer > 0 ? s.otpResendDis : ""}`} onClick={resendOtp} disabled={otpTimer > 0}>
              {otpTimer > 0 ? `إعادة الإرسال خلال ${num(otpTimer)} ث` : "إعادة الإرسال"}
            </button>
          </div>
        </div>
      )}

      {/* ───── PAY ───── */}
      {step.kind === "pay" && (
        <div className={s.page}>
          <div className={s.done}>
            <div className={s.doneIco}>✓</div>
            <h2 className={s.ttl}>اكتمل التقييم وتم حجز موعدك مبدئياً</h2>
            <p className={s.sub} style={{ margin: "0 auto 18px" }}>بعد الدفع يُثبَّت الموعد، ويصلك تأكيد عبر واتساب، وتستلم د. سارة ملخّصك قبل الاستشارة.</p>
          </div>
          <div className={s.sum}>
            <div className={s.sumRow}><span>الباقة</span><b>{planTitle}</b></div>
            {slot && <div className={s.sumRow}><span>الموعد</span><b>{formatSlot(slot)}</b></div>}
            <div className={`${s.sumRow} ${s.sumTotal}`}><span>الإجمالي</span><b>{arPrice(planPrice)} ريال</b></div>
          </div>
          {plan === "program" && bundleChecked && !bundle && (
            <div className={s.warn}>
              باقة البرنامج غير مفعّلة على المنصة بعد. تقدرين البدء الآن باستشارة واحدة ({arPrice(SINGLE_PRICE)} ريال) وتُخصم كاملة من البرنامج عند تفعيله.
              {" "}<button type="button" className={s.btnSkip} onClick={() => setPlan("single")}>التحويل لاستشارة واحدة</button>
            </div>
          )}
        </div>
      )}

      {apiError && <div className={s.err}>{apiError}</div>}

      {step.kind !== "appointment" && (
      <div className={s.actions}>
        <button type="button" className={s.btnNext} onClick={next} disabled={loading || (step.kind === "pay" && !canContinue())}>
          {btnLabel()}<span className={s.btnArr}>←</span>
        </button>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {step.kind === "section" && step.section.layer === "extra" && (
            <button type="button" className={s.btnSkip} onClick={() => go(reviewIdx)}>تجاوز الجزء التكميلي</button>
          )}
          {step.kind === "section" && step.section.layer !== "extra" && stepIndex + 1 === firstExtraIdx && sectionComplete(step.section, answers) && (
            <button type="button" className={s.btnSkip} onClick={() => go(reviewIdx)}>تجاوز التكميلي والمراجعة</button>
          )}
          {stepIndex > 0 && step.kind !== "pay" && <button type="button" className={s.btnBack} onClick={() => go(stepIndex - 1)}>رجوع</button>}
        </div>
      </div>
      )}
    </div>
  );
}
