"use client";

import { useEffect, useRef, useState } from "react";
import s from "../womensHealth.module.css";

/* Plan choice + pre-consultation assessment. Preview only: answers stay in local
   state (nothing is sent) until the womensHealth bundle exists on the backend. */

type Question =
  | { q: string; note?: string; type: "num"; unit: string }
  | { q: string; type: "phone" }
  | { q: string; note?: string; type: "single" | "multi"; options: string[] };

const YES_NO = ["نعم", "لا"];
const NONE = "لا شيء";

const PLAN_MONTHLY = "الباقة الشهرية · ٣ استشارات · ١١٠٠ ريال";
const PLAN_QUARTERLY = "باقة ٣ شهور · ٩ استشارات · ٢٩٩٩ ريال";

const STEPS: { label: string; title: string; sub?: string; questions: Question[] }[] = [
  {
    label: "الباقة",
    title: "اختاري باقة الاستشارات",
    sub: "كل الاستشارات مع د. سارة الشهري.",
    questions: [{ q: "أي باقة تناسبك؟", type: "single", options: [PLAN_QUARTERLY, PLAN_MONTHLY] }],
  },
  {
    label: "معلوماتك",
    title: "لنبدأ بمعلوماتك الأساسية",
    sub: "تساعد الطبيبة تفهم المرحلة اللي تمرّين فيها.",
    questions: [
      { q: "كم عمرك؟", type: "num", unit: "سنة" },
      { q: "ما وزنك الحالي؟", type: "num", unit: "كجم" },
      { q: "ما طولك؟", type: "num", unit: "سم" },
      { q: "ما مدينتك؟", type: "single", options: ["الرياض", "جدة", "الدمام", "أخرى"] },
    ],
  },
  {
    label: "أعراضك",
    title: "وش الأعراض اللي تمرّين فيها؟",
    sub: "اختاري كل اللي ينطبق عليك.",
    questions: [
      { q: "أي من هذه الأعراض عندك؟", note: "يمكن اختيار أكثر من واحد", type: "multi", options: ["هبّات ساخنة", "تعرّق", "اضطرابات النوم", "جفاف مهبلي", "آلام أثناء العلاقة", "آلام المفاصل"] },
      { q: "من متى بدأت الأعراض؟", type: "single", options: ["أقل من ٦ شهور", "٦–١٢ شهر", "١–٣ سنوات", "أكثر من ٣ سنوات"] },
      { q: "كيف تأثّر الأعراض على يومك؟", type: "single", options: ["خفيف", "متوسط", "شديد"] },
      { q: "متى آخر دورة شهرية؟", type: "single", options: ["ما زالت منتظمة", "غير منتظمة", "توقّفت من أقل من سنة", "توقّفت من أكثر من سنة"] },
    ],
  },
  {
    label: "النوم والحياة",
    title: "كيف تنامين وتعيشين يومك؟",
    questions: [
      { q: "كم ساعة تنامين يومياً؟", type: "single", options: ["أقل من ٥", "٥–٧", "٧–٩", "أكثر من ٩"] },
      { q: "هل تعانين من مشاكل في النوم؟", type: "single", options: YES_NO },
      { q: "هل تدخّنين؟", type: "single", options: ["نعم", "سابقاً", "لا"] },
      { q: "كيف تقيّمين مستوى التوتّر لديك؟", type: "single", options: ["منخفض", "متوسط", "عالي"] },
    ],
  },
  {
    label: "التاريخ الطبّي",
    title: "ما تحتاج طبيبتك تعرفه مسبقاً",
    sub: "إجاباتك سرّية ولا يطّلع عليها غير فريقك الطبّي.",
    questions: [
      { q: "هل تم تشخيصك بأي من التالي؟", note: "يمكن اختيار أكثر من واحد", type: "multi", options: ["سكّري", "ضغط", "كولسترول", "الغدة الدرقية", NONE] },
      { q: "هل سبق إصابتك بأي من التالي؟", note: "مهم لسلامة العلاج الهرموني", type: "multi", options: ["سرطان الثدي أو الرحم", "جلطة دموية", "أمراض الكبد", "نزيف مهبلي غير مفسّر", NONE] },
      { q: "هل أجريتِ عملية استئصال للرحم؟", type: "single", options: YES_NO },
      { q: "هل يوجد تاريخ عائلي لسرطان الثدي أو هشاشة العظام؟", type: "single", options: YES_NO },
      { q: "هل تتناولين أدوية أو مكمّلات حالياً؟", type: "single", options: YES_NO },
    ],
  },
  {
    label: "رقم الجوّال",
    title: "رقم جوّالك للتواصل",
    sub: "نرسل لك رمز تحقّق، ثم تنتقلين للدفع وتُفتح استشارتك الأولى.",
    questions: [{ q: "رقم الجوّال", type: "phone" }],
  },
];

// Running question number at the start of each step
const OFFSETS = STEPS.reduce<number[]>((acc, st, i) => [...acc, acc[i] + st.questions.length], [0]);
const ar = (n: number) => n.toLocaleString("ar-SA");

export default function SurveyPreview() {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const boxRef = useRef<HTMLDivElement>(null);

  // Plan pre-selected from the landing page (?plan=monthly|quarterly), quarterly by default
  useEffect(() => {
    const plan = new URLSearchParams(window.location.search).get("plan");
    setAnswers((p) => ({ ...p, "0-0": plan === "monthly" ? PLAN_MONTHLY : PLAN_QUARTERLY }));
  }, []);

  const scrollToBox = () => boxRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  const setOne = (key: string, val: string) => setAnswers((p) => ({ ...p, [key]: val }));

  // "لا شيء" is exclusive: picking it clears the rest, picking anything else clears it
  const toggle = (key: string, val: string) =>
    setAnswers((p) => {
      const list = Array.isArray(p[key]) ? (p[key] as string[]) : [];
      if (val === NONE) return { ...p, [key]: list.includes(NONE) ? [] : [NONE] };
      const rest = list.filter((v) => v !== NONE);
      return { ...p, [key]: rest.includes(val) ? rest.filter((v) => v !== val) : [...rest, val] };
    });

  const restart = () => {
    setDone(false);
    setStep(0);
    setAnswers((p) => ({ "0-0": p["0-0"] }));
  };

  if (done) {
    return (
      <div className={s.sv} ref={boxRef}>
        <div className={s.prog}><i style={{ width: "100%" }} /></div>
        <div className={s.svDone}>
          <b>اكتمل التقييم</b>
          <p>بعد التحقّق من رقمك والدفع، تُفتح استشارتك الأولى مع د. سارة وإجاباتك أمامها.</p>
        </div>
        <div className={s.svNav}>
          <button className={s.btnBack} onClick={restart}>ابدئي من جديد</button>
        </div>
      </div>
    );
  }

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <div className={s.sv} ref={boxRef}>
      <div className={s.prog}><i style={{ width: `${Math.round((step / STEPS.length) * 100)}%` }} /></div>
      <div className={s.svSteps}>
        {STEPS.map((st, i) => (
          <span key={st.label} className={i === step ? s.svStepOn : i < step ? s.svStepDone : undefined}>
            {st.label}
          </span>
        ))}
      </div>
      <h3 className={s.svTtl}>{current.title}</h3>
      {current.sub && <p className={s.svSub}>{current.sub}</p>}

      {current.questions.map((q, qi) => {
        const key = `${step}-${qi}`;
        const val = answers[key];
        return (
          <div key={key} className={s.q}>
            <div className={s.qLbl}>
              <div className={s.qNum}>{ar(OFFSETS[step] + qi + 1)}</div>
              <div className={s.qTxt}>
                {q.q}
                {"note" in q && q.note && <span className={s.qNote}> ({q.note})</span>}
              </div>
            </div>

            {q.type === "num" && (
              <div className={s.inp}>
                <input
                  id={`sv-${key}`}
                  inputMode="numeric"
                  aria-label={q.q}
                  value={(val as string) || ""}
                  onChange={(e) => setOne(key, e.target.value.replace(/\D/g, ""))}
                />
                <span>{q.unit}</span>
              </div>
            )}

            {q.type === "phone" && (
              <div className={`${s.inp} ${s.inpPhone}`}>
                <span>+966</span>
                <input
                  id={`sv-${key}`}
                  inputMode="tel"
                  placeholder="5X XXX XXXX"
                  aria-label="رقم الجوّال"
                  maxLength={10}
                  value={(val as string) || ""}
                  onChange={(e) => setOne(key, e.target.value.replace(/[^\d ]/g, ""))}
                />
              </div>
            )}

            {q.type === "single" && (
              <div className={s.opts}>
                {q.options.map((o) => (
                  <button key={o} className={s.opt} aria-pressed={val === o} onClick={() => setOne(key, o)}>
                    {o}
                  </button>
                ))}
              </div>
            )}

            {q.type === "multi" && (
              <div className={s.cbs}>
                {q.options.map((o) => {
                  const on = Array.isArray(val) && val.includes(o);
                  return (
                    <button key={o} className={s.cb} aria-pressed={on} onClick={() => toggle(key, o)}>
                      <i>{on ? "✓" : ""}</i>
                      {o}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      <div className={s.svNav}>
        <button
          className={s.btnNext}
          onClick={() => {
            if (isLast) setDone(true);
            else setStep(step + 1);
            scrollToBox();
          }}
        >
          {isLast ? "إرسال رمز التحقّق" : "التالي"}
        </button>
        {step > 0 && (
          <button className={s.btnBack} onClick={() => setStep(step - 1)}>
            رجوع
          </button>
        )}
      </div>
    </div>
  );
}
