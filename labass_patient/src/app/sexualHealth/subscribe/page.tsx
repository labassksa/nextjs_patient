"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { loginPatient } from "@/app/login/_controllers/sendOTP.Controller";
import { verifyOTPandLogin } from "@/app/otp/_controllers/verifyOTPandLogin";
import s from "./subscribe.module.css";
import AppointmentPicker, { formatSlot, SLOT_MINUTES } from "@/components/booking/AppointmentPicker";
import { forgetAppointmentHold, rememberAppointmentHold } from "@/utils/appointmentHold";

const TOTAL_PROGRESS_STEPS = 9;

/* Scheduled first consultation (same appointments API as the women's health flow). The
   booking profile key resolves the sexual health doctor on the backend. */
const DOCTOR_KEY = "sexualHealth";
const CONSULTATION_TYPE = "sexualHealth";
const APPOINTMENT_STORAGE = "sexualHealthAppointment";

const PREF_LABEL: Record<string, string> = {
  asneeded: "عند الحاجة — سريع المفعول",
  daily: "مفعول طويل — حتى ٣٦ ساعة",
};

const stepLabels = [
  "اختر الباقة",
  "عنك",
  "الأعراض",
  "الصحة العامة",
  "الأدوية",
  "نمط الحياة",
  "الموعد",
  "الجوّال",
  "التحقّق",
];

interface BundleOption { id: number; price: number; intervalDays: number; }

/* ── Sub-components (defined outside to avoid remount on every render) ── */

const QuestionBlock = ({
  num,
  text,
  note,
  qKey,
  qRefs,
  children,
}: {
  num: string;
  text: string;
  note?: string;
  qKey?: string;
  qRefs?: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  children: React.ReactNode;
}) => (
  <div className={s.qBlock} ref={qKey && qRefs ? (el) => { qRefs.current[qKey] = el; } : undefined}>
    <div className={s.qLbl}>
      <div className={s.qNum}>{num}</div>
      <div className={s.qTxt}>
        {text}
        {note && (
          <>
            {" "}
            <span className={s.qNote}>({note})</span>
          </>
        )}
      </div>
    </div>
    {children}
  </div>
);

const SingleSelect = ({
  qKey,
  options,
  className,
  value,
  onPick,
}: {
  qKey: string;
  options: { label: string; value: string }[];
  className?: string;
  value?: string;
  onPick: (key: string, val: string) => void;
}) => (
  <div className={className || s.qOpts}>
    {options.map((o) => (
      <div
        key={o.value}
        className={`${s.qOpt} ${value === o.value ? s.qOptSelected : ""}`}
        onClick={() => onPick(qKey, o.value)}
      >
        {o.label}
      </div>
    ))}
  </div>
);

const YesNo = ({
  qKey,
  labels,
  value,
  onPick,
}: {
  qKey: string;
  labels?: { yes: string; no: string };
  value?: string;
  onPick: (key: string, val: string) => void;
}) => {
  const yesLabel = labels?.yes || "نعم";
  const noLabel = labels?.no || "لا";
  return (
    <div className={s.qYesno}>
      {[
        { label: yesLabel, value: "yes" },
        { label: noLabel, value: "no" },
      ].map((o) => (
        <div
          key={o.value}
          className={`${s.qOpt} ${value === o.value ? s.qOptSelected : ""}`}
          onClick={() => onPick(qKey, o.value)}
        >
          {o.label}
        </div>
      ))}
    </div>
  );
};

const TextInput = ({
  qKey,
  unit,
  isNumeric = false,
  placeholder,
  value,
  onChangeValue,
}: {
  qKey: string;
  unit?: string;
  isNumeric?: boolean;
  placeholder?: string;
  value: string;
  onChangeValue: (key: string, val: string) => void;
}) => (
  <div className={s.qInpWrap}>
    <input
      className={`${s.qInp} ${value.length > 0 ? s.qInpFilled : ""}`}
      type="text"
      inputMode={isNumeric ? "numeric" : "text"}
      pattern={isNumeric ? "[0-9]*" : undefined}
      placeholder={placeholder}
      value={value}
      onChange={(e) => {
        const v = e.target.value;
        if (isNumeric && v && !/^\d+$/.test(v)) return;
        onChangeValue(qKey, v);
      }}
    />
    {unit && <div className={s.qInpUnit}>{unit}</div>}
  </div>
);

const MultiSelectInput = ({
  qKey,
  options,
  selected,
  onToggle,
}: {
  qKey: string;
  options: { label: string; value: string }[];
  selected: string[];
  onToggle: (key: string, val: string) => void;
}) => (
  <div className={s.qCbGrid}>
    {options.map((o) => {
      const isSelected = selected.includes(o.value);
      return (
        <div
          key={o.value}
          className={`${s.qCb} ${isSelected ? s.qCbSelected : ""}`}
          onClick={() => onToggle(qKey, o.value)}
        >
          <div className={s.qCbBox}>{isSelected ? "✓" : ""}</div>
          {o.label}
        </div>
      );
    })}
  </div>
);

export default function SexualHealthSubscribePage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({ qCity: "riyadh" });
  const [slot, setSlot] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [otpTimer, setOtpTimer] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const qRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const router = useRouter();

  const [bundles, setBundles] = useState<BundleOption[]>([]);
  const [selectedBundleId, setSelectedBundleId] = useState<number | null>(null);
  const selectedBundle = bundles.find((b) => b.id === selectedBundleId) ?? null;
  const bundleId = selectedBundleId;
  const price = selectedBundle?.price ?? 0;

  const getPlanLabel = (b: BundleOption | null): string => {
    if (!b) return "—";
    const sameInterval = bundles.filter((x) => x.intervalDays === b.intervalDays);
    if (b.intervalDays === 30) return "شهري";
    if (b.intervalDays === 365) return "سنوي";
    if (sameInterval.length > 1) {
      const minPrice = Math.min(...sameInterval.map((x) => x.price));
      return b.price === minPrice ? "كل ٣ أشهر" : "٣ أشهر · شباب";
    }
    return "كل ٣ أشهر";
  };
  const planLabel = getPlanLabel(selectedBundle);

  const getBadge = (b: BundleOption): { text: string; type: "pop" | "save" } | null => {
    const sameInterval = bundles.filter((x) => x.intervalDays === b.intervalDays);
    if (b.intervalDays === 365) return { text: "وفّر ٣٠٪", type: "save" };
    if (b.intervalDays === 90) {
      if (sameInterval.length > 1) {
        const minPrice = Math.min(...sameInterval.map((x) => x.price));
        return b.price === minPrice
          ? { text: "الأكثر طلباً", type: "pop" }
          : { text: "لأقل من ٤٠ سنة", type: "save" };
      }
      return { text: "الأكثر طلباً", type: "pop" };
    }
    return null;
  };

  const getPeriodText = (intervalDays: number): string => {
    if (intervalDays === 30) return "/ شهر";
    if (intervalDays === 90) return "/ ٩٠ يوم";
    if (intervalDays === 365) return "/ سنة";
    return `/ ${intervalDays} يوم`;
  };
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);

  /* OTP timer */
  useEffect(() => {
    if (otpTimer > 0) {
      timerRef.current = setTimeout(() => setOtpTimer(otpTimer - 1), 1000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [otpTimer]);

  useEffect(() => {
    const stored = localStorage.getItem("labass_token");
    if (stored) setToken(stored);
    forgetAppointmentHold("sexualHealth");
    try {
      const saved = localStorage.getItem(APPOINTMENT_STORAGE);
      if (saved && new Date(saved).getTime() > Date.now()) setSlot(saved);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    try {
      if (slot) localStorage.setItem(APPOINTMENT_STORAGE, slot); else localStorage.removeItem(APPOINTMENT_STORAGE);
    } catch { /* ignore */ }
  }, [slot]);

  useEffect(() => {
    axios.get(`${process.env.NEXT_PUBLIC_API_URL}/bundles`)
      .then(({ data }) => {
        const list: any[] = Array.isArray(data) ? data : (data.data ?? []);
        const filtered = list
          .filter((b: any) => b.type === "sexualHealth" && b.whoSubscribes === "individual" && b.isActive !== false)
          .slice(0, 4)
          .map((b: any) => ({ id: b.id, price: Number(b.price), intervalDays: b.intervalDays }));
        setBundles(filtered);
        const defaultBundle = filtered.find((b) => b.intervalDays === 90) ?? filtered[0];
        if (defaultBundle) setSelectedBundleId(defaultBundle.id);
      })
      .catch(() => {});
  }, []);

  const startOtpTimer = () => {
    setOtpTimer(30);
    setOtp(["", "", "", ""]);
    setTimeout(() => otpRefs.current[0]?.focus(), 200);
  };

  /* helpers */
  const scrollToNext = (currentKey: string) => {
    const num = parseInt(currentKey.replace("q", ""));
    const nextKey = `q${num + 1}`;
    // Only scroll if the next question exists on screen (same step)
    setTimeout(() => {
      const el = qRefs.current[nextKey];
      if (el && el.offsetParent !== null) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 300);
  };

  const pickOne = (key: string, val: string) => {
    setAnswers((prev) => ({ ...prev, [key]: val }));
    scrollToNext(key);
  };

  const toggleCb = (key: string, val: string) => {
    setAnswers((prev) => {
      const list = Array.isArray(prev[key]) ? [...(prev[key] as string[])] : [];

      // "none" logic
      if (val === "none") {
        // selecting "none" deselects everything else
        return { ...prev, [key]: ["none"] };
      }

      // selecting any other option removes "none"
      const filtered = list.filter((v) => v !== "none");

      if (filtered.includes(val)) {
        return { ...prev, [key]: filtered.filter((v) => v !== val) };
      }
      return { ...prev, [key]: [...filtered, val] };
    });
  };

  const setInput = (key: string, val: string) => {
    setAnswers((prev) => ({ ...prev, [key]: val }));
  };

  /* validation */
  const isStepValid = useCallback(() => {
    switch (currentStep) {
      case 1:
        return !!selectedBundleId;
      case 2: {
        const name = (answers.q1 as string) || "";
        const age = (answers.q2 as string) || "";
        const height = (answers.q3 as string) || "";
        const weight = (answers.q4 as string) || "";
        const city = (answers.qCity as string) || "";
        return (
          name.trim().length >= 2 &&
          age.length > 0 && parseInt(age) > 0 &&
          height.length > 0 && parseInt(height) > 0 &&
          weight.length > 0 && parseInt(weight) > 0 &&
          city.length > 0
        );
      }
      case 3:
        return ["q5", "q6", "q7", "q8", "q9", "q10", "q11"].every(
          (k) => answers[k]
        );
      case 4: {
        const q12 = answers.q12;
        return !!(
          Array.isArray(q12) &&
          q12.length > 0 &&
          answers.q13 &&
          answers.q14 &&
          answers.q15 &&
          answers.q16 &&
          answers.q17
        );
      }
      case 5: {
        const q18 = answers.q18;
        return !!(
          Array.isArray(q18) &&
          q18.length > 0 &&
          answers.q19 &&
          answers.q20 &&
          answers.q21
        );
      }
      case 6:
        return ["q22", "q23", "q24", "q25", "q26"].every((k) => answers[k]);
      case 7:
        return !!slot;
      case 8: {
        if (token) return true;
        const clean = phone.replace(/\s/g, "");
        return /^5\d{8}$/.test(clean);
      }
      case 9:
        return otp.every((d) => d !== "");
      default:
        return true;
    }
  }, [currentStep, answers, phone, otp, token, selectedBundleId, slot]);

  const buildSurveyAnswers = () => {
    const map: Record<string, string> = {
      q1:    "What is the patient's full name?",
      q2:    "What is the patient's age? (years)",
      q3:    "What is the patient's height? (cm)",
      q4:    "What is the patient's weight? (kg)",
      qCity: "What is the patient's city?",
      q5:    "How confident are you in your ability to achieve and maintain an erection? (IIEF-5 Q1)",
      q6:    "When aroused, how often was your erection firm enough for penetration? (IIEF-5 Q2)",
      q7:    "During intercourse, how often were you able to maintain your erection after penetration? (IIEF-5 Q3)",
      q8:    "How difficult was it to maintain your erection until completion of intercourse? (IIEF-5 Q4)",
      q9:    "When you attempted intercourse, how often was it satisfactory for you? (IIEF-5 Q5)",
      q10:   "When did the problem first start?",
      q11:   "Do you notice spontaneous erections in the morning or during sleep?",
      q12:   "Have you been diagnosed with any of the following conditions?",
      q13:   "Have you had a heart attack or stroke in the past six months?",
      q14:   "Do you experience chest pain during exertion or intercourse?",
      q15:   "Is there a family history of early cardiac death?",
      q16:   "Have you had surgery on the genitourinary system or prostate?",
      q17:   "Do you have retinitis pigmentosa?",
      q18:   "Are you currently taking any of the following medications?",
      q19:   "Have you tried Viagra or Cialis before?",
      q20:   "Have you experienced side effects with previous ED medication?",
      q21:   "Do you have any known drug allergies?",
      q22:   "Do you smoke?",
      q23:   "How many times per week do you exercise?",
      q24:   "How would you rate your current stress level?",
      q25:   "Do you experience anxiety before or during intercourse?",
      q26:   "Which treatment preference suits you better?",
    };
    const out: { question: string; answer: string | string[] }[] = [
      { question: "Program", answer: `الصحة الجنسية · ${planLabel}` },
      { question: "Track", answer: "الصحة الجنسية للرجل" },
    ];
    if (slot) out.push({ question: "Preferred first appointment (Asia/Riyadh)", answer: formatSlot(slot) });
    return out.concat(
      Object.entries(map)
        .filter(([key]) => {
          const v = answers[key];
          return v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0);
        })
        .map(([key, question]) => ({ question, answer: answers[key] as string | string[] }))
    );
  };

  /** Hold the chosen slot on the backend (PENDING until paid, confirmed by the payment
      webhook). Returns false when the slot was taken meanwhile: the patient goes back to
      the calendar. When booking is unavailable the payment still proceeds and the chosen
      time travels to the doctor in the survey answers. */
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
      if (id) rememberAppointmentHold("sexualHealth", id);
      return true;
    } catch (err: any) {
      const code = err?.response?.data?.code;
      const status = err?.response?.status;
      if (status === 409 || code === "SLOT" || code === "EXISTS") {
        setSlot(null);
        setApiError(err?.response?.data?.message || "هذا الوقت لم يعد متاحاً، اختر وقتاً آخر");
        setCurrentStep(7);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return false;
      }
      console.warn("[sexualHealth] appointment hold skipped:", status, code);
      return true;
    }
  };

  const goToPayment = async () => {
    setLoading(true);
    const held = await holdAppointment();
    setLoading(false);
    if (!held) return;
    localStorage.setItem("vitamin_survey_answers", JSON.stringify(buildSurveyAnswers()));
    router.push(`/subscription/payment?bundleId=${bundleId}&discountedPrice=${price}&subscriberType=patient&isRecurring=false`);
  };

  /* navigation */
  const goNext = async () => {
    setApiError(null);
    if (currentStep === 8) {
      if (token) {
        await goToPayment();
        return;
      }
      setLoading(true);
      const cleanPhone = phone.replace(/\s/g, "");
      const result = await loginPatient(cleanPhone, "+966");
      setLoading(false);
      if (result.success) {
        startOtpTimer();
        setCurrentStep(9);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setApiError(result.message || "فشل إرسال رمز التحقق");
      }
      return;
    }
    if (currentStep === 9) {
      setLoading(true);
      const fullPhone = "+966" + phone.replace(/\s/g, "");
      const result = await verifyOTPandLogin("patient", fullPhone, otp.join(""));
      setLoading(false);
      if (result && result.success) {
        setToken(localStorage.getItem("labass_token"));
        setCurrentStep(10);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setApiError((result && result.message) || "حدث خطأ ، حاول مرة أخرى");
      }
      return;
    }
    if (currentStep === 10) {
      await goToPayment();
      return;
    }
    if (currentStep < 11) {
      setCurrentStep(currentStep + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const goBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  /* OTP handlers */
  const handleOtp = (idx: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const next = [...otp];
    next[idx] = val.slice(-1);
    setOtp(next);
    if (val && idx < 3) otpRefs.current[idx + 1]?.focus();
  };

  const handleOtpKey = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === "Backspace" && !otp[idx] && idx > 0) {
      const next = [...otp];
      next[idx - 1] = "";
      setOtp(next);
      otpRefs.current[idx - 1]?.focus();
    }
  };

  /* progress */
  const progPct =
    currentStep <= TOTAL_PROGRESS_STEPS
      ? ((currentStep - 1) / (TOTAL_PROGRESS_STEPS - 1)) * 100
      : 100;

  /* button label */
  const btnLabel = () => {
    if (currentStep === 10) return loading ? "جاري تثبيت الموعد..." : "الانتقال للدفع";
    if (currentStep <= 6) return "متابعة";
    if (currentStep === 7) return "تأكيد الموعد";
    if (currentStep === 8) return loading ? "جاري الإرسال..." : token ? "الانتقال للدفع" : "إرسال رمز التحقّق";
    if (currentStep === 9) return loading ? "جاري التحقّق..." : "تأكيد وإكمال الاشتراك";
    return "";
  };

  /* first name from q1 */
  const firstName = () => {
    const name = (answers.q1 as string) || "";
    return name.split(" ")[0] || "مرحباً";
  };

  /* ── RENDER ── */
  return (
    <div dir="rtl" className={s.app}>
      {/* NAV */}
      <div className={s.nav}>
        <Link href="/sexualHealth" className={s.brand}>
          <div className={s.mark} />
          <div className={s.bname}>لاباس</div>
        </Link>
      </div>

      {/* PROGRESS BAR */}
      {currentStep <= TOTAL_PROGRESS_STEPS && (
        <div className={s.progWrap}>
          <div className={s.progSteps}>
            <div className={s.progLine} />
            <div className={s.progFill} style={{ width: `${progPct}%` }} />
            {stepLabels.map((label, i) => {
              const stepNum = i + 1;
              let cls = s.progStep;
              if (stepNum < currentStep) cls += ` ${s.progStepDone}`;
              else if (stepNum === currentStep) cls += ` ${s.progStepActive}`;
              return (
                <div key={stepNum} className={cls}>
                  <div className={s.progDot}>
                    {stepNum < currentStep ? "✓" : (stepNum).toLocaleString("ar-SA")}
                  </div>
                  <div className={s.progLabel}>{label}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ STEP 1: اختر الباقة ═══ */}
      {currentStep === 1 && (
        <div className={s.svPage}>
          <div className={s.svEyebrow}>
            <div className={s.svEyeDot} />
            اختر باقتك
          </div>
          <h2 className={s.svTtl}>ابدأ رحلة صحّتك الجنسية</h2>
          <p className={s.svSub}>
            اختر الباقة التي تناسبك — يمكنك التغيير لاحقاً.
          </p>

          <div className={s.plans}>
            {bundles.map((bundle) => {
              const badge = getBadge(bundle);
              const isSelected = selectedBundleId === bundle.id;
              return (
                <div
                  key={bundle.id}
                  className={`${s.plan} ${isSelected ? s.planSelected : ""}`}
                  onClick={() => setSelectedBundleId(bundle.id)}
                >
                  {badge?.type === "pop" && <div className={s.planPop}>{badge.text}</div>}
                  {badge?.type === "save" && <div className={s.planSaveBadge}>{badge.text}</div>}
                  <input type="radio" className={s.planRadio} checked={isSelected} readOnly />
                  <div className={s.planName}>{getPlanLabel(bundle)}</div>
                  <div className={s.planPrice}>
                    <span className={s.planNum}>{bundle.price}</span>
                    <span className={s.planCur}>ريال</span>
                    <span className={s.planPeriod}> {getPeriodText(bundle.intervalDays)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ═══ STEP 2: عنك ═══ */}
      {currentStep === 2 && (
        <div className={s.svPage}>
          <div className={s.svEyebrow}>
            <div className={s.svEyeDot} />
            القسم ١ من ٥ · عنك
          </div>
          <h2 className={s.svTtl}>لنتعرّف عليك</h2>
          <p className={s.svSub}>
            بيانات أساسية يحتاجها طبيبك لتقييم أهليّتك الطبّية. لن تُشارَك مع
            أي جهة خارجية.
          </p>

          <QuestionBlock num="١" text="ما اسمك الكامل؟" qKey="q1" qRefs={qRefs}>
            <TextInput qKey="q1" placeholder="محمد عبدالله" value={(answers.q1 as string) || ""} onChangeValue={setInput} />
          </QuestionBlock>
          <QuestionBlock num="٢" text="ما عمرك؟" qKey="q2" qRefs={qRefs}>
            <TextInput qKey="q2" unit="سنة" isNumeric placeholder="35" value={(answers.q2 as string) || ""} onChangeValue={setInput} />
          </QuestionBlock>
          <QuestionBlock num="٣" text="ما طولك؟" qKey="q3" qRefs={qRefs}>
            <TextInput qKey="q3" unit="سم" isNumeric placeholder="175" value={(answers.q3 as string) || ""} onChangeValue={setInput} />
          </QuestionBlock>
          <QuestionBlock num="٤" text="ما وزنك؟" qKey="q4" qRefs={qRefs}>
            <TextInput qKey="q4" unit="كجم" isNumeric placeholder="80" value={(answers.q4 as string) || ""} onChangeValue={setInput} />
          </QuestionBlock>
          <QuestionBlock num="٥" text="ما مدينتك؟" note="الخدمة متوفّرة حالياً في الرياض فقط" qKey="qCity" qRefs={qRefs}>
            <SingleSelect qKey="qCity" value={answers.qCity as string} onPick={pickOne} options={[
              { label: "الرياض", value: "riyadh" },
            ]} />
          </QuestionBlock>
        </div>
      )}

      {/* ═══ STEP 3: الأعراض ═══ */}
      {currentStep === 3 && (
        <div className={s.svPage}>
          <div className={s.svEyebrow}>
            <div className={s.svEyeDot} />
            القسم ٢ من ٥ · الأعراض
          </div>
          <h2 className={s.svTtl}>أخبرنا عن حالتك</h2>
          <p className={s.svSub}>
            خمس أسئلة سريرية معتمدة عالمياً (IIEF-5) لتقييم درجة الحالة.
            الإجابات محميّة وتصل مباشرة لطبيبك.
          </p>

          <QuestionBlock num="٥" text="خلال الأسابيع الستة الماضية، ما مدى ثقتك في قدرتك على الحصول على انتصاب والمحافظة عليه؟" qKey="q5" qRefs={qRefs}>
            <SingleSelect qKey="q5" value={answers.q5 as string} onPick={pickOne} options={[
              { label: "عالية جداً", value: "very-high" },
              { label: "عالية", value: "high" },
              { label: "متوسطة", value: "mid" },
              { label: "منخفضة", value: "low" },
              { label: "منخفضة جداً", value: "very-low" },
            ]} />
          </QuestionBlock>

          <QuestionBlock num="٦" text="عند الإثارة، كم مرة كان الانتصاب قوياً بما يكفي للإيلاج؟" qKey="q6" qRefs={qRefs}>
            <SingleSelect qKey="q6" value={answers.q6 as string} onPick={pickOne} options={[
              { label: "دائماً تقريباً", value: "always" },
              { label: "في أغلب الأحيان", value: "most" },
              { label: "أحياناً", value: "sometimes" },
              { label: "قليلاً", value: "few" },
              { label: "أبداً", value: "never" },
            ]} />
          </QuestionBlock>

          <QuestionBlock num="٧" text="خلال الجماع، كم مرة تمكّنت من الحفاظ على الانتصاب بعد الإيلاج؟" qKey="q7" qRefs={qRefs}>
            <SingleSelect qKey="q7" value={answers.q7 as string} onPick={pickOne} options={[
              { label: "دائماً تقريباً", value: "always" },
              { label: "في أغلب الأحيان", value: "most" },
              { label: "أحياناً", value: "sometimes" },
              { label: "قليلاً", value: "few" },
              { label: "أبداً", value: "never" },
            ]} />
          </QuestionBlock>

          <QuestionBlock num="٨" text="خلال الجماع، ما مدى صعوبة الحفاظ على الانتصاب حتى إكمال الجماع؟" qKey="q8" qRefs={qRefs}>
            <SingleSelect qKey="q8" value={answers.q8 as string} onPick={pickOne} options={[
              { label: "صعب للغاية", value: "extremely" },
              { label: "صعب جداً", value: "very" },
              { label: "صعب", value: "difficult" },
              { label: "صعب قليلاً", value: "little" },
              { label: "ليس صعباً", value: "not" },
            ]} />
          </QuestionBlock>

          <QuestionBlock num="٩" text="عند محاولة الجماع، كم مرة كان الأمر مرضياً لك؟" qKey="q9" qRefs={qRefs}>
            <SingleSelect qKey="q9" value={answers.q9 as string} onPick={pickOne} options={[
              { label: "دائماً تقريباً", value: "always" },
              { label: "في أغلب الأحيان", value: "most" },
              { label: "أحياناً", value: "sometimes" },
              { label: "قليلاً", value: "few" },
              { label: "أبداً", value: "never" },
            ]} />
          </QuestionBlock>

          <QuestionBlock num="١٠" text="متى بدأت تلاحظ المشكلة؟" qKey="q10" qRefs={qRefs}>
            <SingleSelect qKey="q10" value={answers.q10 as string} onPick={pickOne} options={[
              { label: "أقل من ٣ أشهر", value: "<3m" },
              { label: "٣-١٢ شهراً", value: "3-12m" },
              { label: "١-٣ سنوات", value: "1-3y" },
              { label: "أكثر من ٣ سنوات", value: "3y+" },
            ]} />
          </QuestionBlock>

          <QuestionBlock num="١١" text="هل تلاحظ انتصاباً تلقائياً في الصباح أو أثناء النوم؟" qKey="q11" qRefs={qRefs}>
            <YesNo qKey="q11" value={answers.q11 as string} onPick={pickOne} labels={{ yes: "نعم، أحياناً", no: "نادراً أو لا" }} />
          </QuestionBlock>
        </div>
      )}

      {/* ═══ STEP 4: الصحة العامة ═══ */}
      {currentStep === 4 && (
        <div className={s.svPage}>
          <div className={s.svEyebrow}>
            <div className={s.svEyeDot} />
            القسم ٣ من ٥ · الصحة العامة
          </div>
          <h2 className={s.svTtl}>ملفّك الصحّي</h2>
          <p className={s.svSub}>
            حالات صحّية قد تؤثّر على الدواء أو الجرعة. كن صريحاً — السرّية
            مضمونة.
          </p>

          <QuestionBlock num="١٢" text="هل شُخّصت بأي من التالي؟" note="يمكن اختيار أكثر من واحد" qKey="q12" qRefs={qRefs}>
            <MultiSelectInput qKey="q12" selected={Array.isArray(answers.q12) ? answers.q12 as string[] : []} onToggle={toggleCb} options={[
              { label: "أمراض القلب", value: "heart" },
              { label: "ارتفاع ضغط الدم", value: "bp-high" },
              { label: "انخفاض ضغط الدم", value: "bp-low" },
              { label: "سكّري", value: "diabetes" },
              { label: "كولسترول مرتفع", value: "chol" },
              { label: "أمراض كبد", value: "liver" },
              { label: "أمراض كلى", value: "kidney" },
              { label: "لا شيء ممّا سبق", value: "none" },
            ]} />
          </QuestionBlock>

          <QuestionBlock num="١٣" text="هل أُصبت بنوبة قلبية أو جلطة دماغية خلال الستة أشهر الماضية؟" qKey="q13" qRefs={qRefs}>
            <YesNo qKey="q13" value={answers.q13 as string} onPick={pickOne} />
          </QuestionBlock>

          <QuestionBlock num="١٤" text="هل تشعر بألم في الصدر عند المجهود أو الجماع؟" qKey="q14" qRefs={qRefs}>
            <YesNo qKey="q14" value={answers.q14 as string} onPick={pickOne} />
          </QuestionBlock>

          <QuestionBlock num="١٥" text="هل هناك تاريخ عائلي لوفاة مبكّرة بأمراض القلب؟" qKey="q15" qRefs={qRefs}>
            <YesNo qKey="q15" value={answers.q15 as string} onPick={pickOne} />
          </QuestionBlock>

          <QuestionBlock num="١٦" text="هل خضعت لأي عملية جراحية في الجهاز التناسلي أو البروستاتا؟" qKey="q16" qRefs={qRefs}>
            <YesNo qKey="q16" value={answers.q16 as string} onPick={pickOne} />
          </QuestionBlock>

          <QuestionBlock num="١٧" text="هل لديك مرض في شبكية العين (اعتلال شبكي صباغي)؟" qKey="q17" qRefs={qRefs}>
            <YesNo qKey="q17" value={answers.q17 as string} onPick={pickOne} />
          </QuestionBlock>
        </div>
      )}

      {/* ═══ STEP 5: الأدوية الحالية ═══ */}
      {currentStep === 5 && (
        <div className={s.svPage}>
          <div className={s.svEyebrow}>
            <div className={s.svEyeDot} />
            القسم ٤ من ٥ · الأدوية الحالية
          </div>
          <h2 className={s.svTtl}>ما تتناوله حالياً</h2>
          <p className={s.svSub}>
            التعارض الدوائي هو أخطر ما يواجه مرضى ED. هذه الأسئلة حرجة.
          </p>

          <div className={s.secIntro}>
            <strong>تنبيه مهمّ:</strong> إذا كنت تستخدم أي دواء يحتوي على{" "}
            <em>نترات</em> (مثل Nitroglycerin, Isordil) لعلاج القلب أو ألم
            الصدر، فإن مثبّطات PDE5{" "}
            <strong>ممنوعة عليك تماماً</strong> — قد يحدث هبوط حادّ في ضغط الدم.
          </div>

          <QuestionBlock num="١٨" text="هل تتناول أي من الأدوية التالية؟" qKey="q18" qRefs={qRefs}>
            <MultiSelectInput qKey="q18" selected={Array.isArray(answers.q18) ? answers.q18 as string[] : []} onToggle={toggleCb} options={[
              { label: "نترات (Nitroglycerin، Isordil)", value: "nitrates" },
              { label: "حاصرات ألفا (Tamsulosin)", value: "alpha" },
              { label: "مضادّات الفطريات (Ketoconazole)", value: "antifungal" },
              { label: "مضادّات حيوية", value: "antibiotic" },
              { label: "أدوية ضغط الدم", value: "antihyper" },
              { label: "مضادّات اكتئاب (SSRIs)", value: "antidepressant" },
              { label: "أدوية HIV (Ritonavir)", value: "hiv" },
              { label: "لا شيء من هذه", value: "none" },
            ]} />
          </QuestionBlock>

          <QuestionBlock num="١٩" text="هل جرّبت Viagra أو Cialis من قبل؟" qKey="q19" qRefs={qRefs}>
            <SingleSelect qKey="q19" value={answers.q19 as string} onPick={pickOne} options={[
              { label: "نعم، عمل معي", value: "yes-works" },
              { label: "نعم، جزئياً", value: "yes-partial" },
              { label: "نعم، لم يعمل", value: "yes-no" },
              { label: "لم أجرّب", value: "no" },
            ]} />
          </QuestionBlock>

          <QuestionBlock num="٢٠" text="هل عانيت من آثار جانبية مع أي دواء سابقاً (صداع، احمرار، عسر هضم)؟" qKey="q20" qRefs={qRefs}>
            <YesNo qKey="q20" value={answers.q20 as string} onPick={pickOne} />
          </QuestionBlock>

          <QuestionBlock num="٢١" text="هل لديك حساسية من أي دواء؟" qKey="q21" qRefs={qRefs}>
            <YesNo qKey="q21" value={answers.q21 as string} onPick={pickOne} />
          </QuestionBlock>
        </div>
      )}

      {/* ═══ STEP 6: نمط الحياة والتفضيلات ═══ */}
      {currentStep === 6 && (
        <div className={s.svPage}>
          <div className={s.svEyebrow}>
            <div className={s.svEyeDot} />
            القسم ٥ من ٥ · نمط الحياة والتفضيلات
          </div>
          <h2 className={s.svTtl}>آخر الأسئلة — لتحديد الدواء المناسب</h2>
          <p className={s.svSub}>
            نمط حياتك يحدّد أيّ دواء وأيّ جرعة. كُن دقيقاً.
          </p>

          <QuestionBlock num="٢٢" text="هل تدخّن؟" qKey="q22" qRefs={qRefs}>
            <SingleSelect qKey="q22" value={answers.q22 as string} onPick={pickOne} options={[
              { label: "نعم، يومياً", value: "yes" },
              { label: "أحياناً", value: "occasional" },
              { label: "أقلعت", value: "past" },
              { label: "لم أدخّن أبداً", value: "never" },
            ]} />
          </QuestionBlock>

          <QuestionBlock num="٢٣" text="كم مرة تمارس الرياضة أسبوعياً؟" qKey="q23" qRefs={qRefs}>
            <SingleSelect qKey="q23" value={answers.q23 as string} onPick={pickOne} options={[
              { label: "نادراً", value: "none" },
              { label: "١-٢ مرة", value: "1-2" },
              { label: "٣-٤ مرات", value: "3-4" },
              { label: "٥+ مرات", value: "5+" },
            ]} />
          </QuestionBlock>

          <QuestionBlock num="٢٤" text="كيف تقيّم مستوى التوتّر لديك مؤخراً؟" qKey="q24" qRefs={qRefs}>
            <SingleSelect qKey="q24" value={answers.q24 as string} onPick={pickOne} options={[
              { label: "منخفض", value: "low" },
              { label: "متوسط", value: "mid" },
              { label: "عالٍ", value: "high" },
              { label: "عالٍ جداً", value: "very-high" },
            ]} />
          </QuestionBlock>

          <QuestionBlock num="٢٥" text="هل تشعر بقلق قبل أو أثناء الجماع؟" qKey="q25" qRefs={qRefs}>
            <SingleSelect qKey="q25" value={answers.q25 as string} onPick={pickOne} options={[
              { label: "أبداً", value: "never" },
              { label: "أحياناً", value: "sometimes" },
              { label: "غالباً", value: "often" },
              { label: "دائماً", value: "always" },
            ]} />
          </QuestionBlock>

          <QuestionBlock num="٢٦" text="أيّ الخيارين يناسبك أكثر؟" qKey="q26" qRefs={qRefs}>
            <SingleSelect qKey="q26" value={answers.q26 as string} onPick={pickOne} className={s.qPrefGrid} options={[
              { label: "عند الحاجة · سريع المفعول (٤-٥ ساعات)", value: "asneeded" },
              { label: "مفعول طويل (حتى ٣٦ ساعة) · للعفوية", value: "daily" },
            ]} />
          </QuestionBlock>

          <div className={s.secIntro}>
            <strong>تبقّت ثلاث خطوات:</strong> اختيار موعد استشارتك من التقويم، رقم
            جوّالك، ثم رمز التحقّق لتأكيد هويّتك.
          </div>
        </div>
      )}

      {/* ═══ STEP 7: الموعد ═══ */}
      {currentStep === 7 && (
        <div className={`${s.svPage} ${s.apptPage}`}>
          <div className={s.svEyebrow}>
            <div className={s.svEyeDot} />
            الخطوة ٧ من ٩ · موعد الاستشارة
          </div>
          <h2 className={s.svTtl}>اختر وقت استشارتك</h2>
          <p className={s.svSub}>
            استشارة عن بُعد مدتها ٣٠ دقيقة يراجع فيها الطبيب تقييمك ويحدّد العلاج والجرعة. المواعيد بتوقيت الرياض.
          </p>
          <div className={s.apptGrid}>
            <div className={s.apptMain}>
              <AppointmentPicker doctorKey={DOCTOR_KEY} value={slot} onChange={setSlot} durationMin={SLOT_MINUTES} providerLabel="طبيب الصحة الجنسية" copy="m" />
              <div className={s.waNote}>
                <span className={s.waIco}>✓</span>
                <span>بعد الدفع يُثبَّت الموعد ويصلك تأكيد عبر واتساب، ويستلم الطبيب ملخّص تقييمك. وتذكير قبل الموعد بيوم وقبله بساعة.</span>
              </div>
            </div>
            <aside className={s.apptCard}>
              <div className={s.apptCardTtl}>ملخّص الحجز</div>
              <div className={s.apptLine}><span>الباقة</span><b>{planLabel}</b></div>
              <div className={s.apptLine}><span>الموعد</span>{slot ? <b>{formatSlot(slot)}</b> : <b className={s.apptPending}>لم يُحدَّد الوقت</b>}</div>
              <div className={s.apptLine}><span>المدة</span><b>٣٠ دقيقة · عن بُعد</b></div>
              <div className={`${s.apptLine} ${s.apptTotal}`}><span>الإجمالي</span><b>{price.toLocaleString("ar-SA")} ريال</b></div>
            </aside>
          </div>
        </div>
      )}

      {/* ═══ STEP 8: رقم الجوّال ═══ */}
      {currentStep === 8 && (
        <div className={s.svPage}>
          <div className={s.svEyebrow}>
            <div className={s.svEyeDot} />
            الخطوة ٨ من ٩ · رقم الجوّال
          </div>
          <h2 className={s.svTtl}>رقم جوّالك للتواصل</h2>
          <p className={s.svSub}>
            نستخدم رقمك لتأكيد الهويّة، ولإرسال تأكيد موعدك وتذكيراته عبر واتساب. لن
            نرسل لك إعلانات، ولا نبيع الرقم.
          </p>

          <div className={s.formCenter}>
            <div className={s.fieldLbl}>
              رقم الجوّال{" "}
              <span style={{ color: "#D4537E", fontSize: "11px" }}>*</span>
            </div>
            <div className={s.phoneWrap}>
              <div className={s.phoneCode}>
                <span className={s.phoneFlag} />
                +٩٦٦
              </div>
              <input
                className={`${s.phoneInp} ${phoneError ? s.phoneInpError : ""}`}
                type="tel"
                placeholder="5X XXX XXXX"
                maxLength={10}
                value={phone}
                onChange={(e) => {
                  const val = e.target.value.replace(/[^\d\s]/g, "");
                  setPhone(val);
                  const clean = val.replace(/\s/g, "");
                  if (clean && !/^5/.test(clean)) {
                    setPhoneError("الرقم يجب أن يبدأ بـ 5");
                  } else if (clean && clean.length > 0 && clean.length !== 9) {
                    setPhoneError("الرقم يجب أن يكون ٩ أرقام");
                  } else {
                    setPhoneError("");
                  }
                }}
              />
            </div>
            {phoneError && <div className={s.phoneError}>{phoneError}</div>}

            <div className={s.privacyNote}>
              <div className={s.privacyIc}>🔒</div>
              <p className={s.privacyTxt}>
                <strong>سرّيّتك أولاً.</strong> الدفع يظهر في بيانك البنكي باسم
                &quot;Labass&quot; فقط. رقم جوّالك لا
                يُشارَك مع طرف ثالث.
              </p>
            </div>

            <div className={s.termsText}>
              بالمتابعة أنت توافق على{" "}
              <span className={s.termsLink}>الشروط والأحكام</span> و
              <span className={s.termsLink}>سياسة الخصوصية</span>.
            </div>
          </div>
        </div>
      )}

      {/* ═══ STEP 9: التحقّق ═══ */}
      {currentStep === 9 && (
        <div className={s.svPage}>
          <div className={s.svEyebrow}>
            <div className={s.svEyeDot} />
            الخطوة ٩ من ٩ · التحقّق من الرقم
          </div>
          <h2 className={s.svTtl}>أدخل رمز التحقّق</h2>
          <p className={s.svSub}>
            أرسلنا رمزاً مكوّناً من ٤ أرقام إلى جوّالك{" "}
            <strong>+٩٦٦ {phone}</strong>. أدخله هنا لإكمال اشتراكك.
          </p>

          <div className={s.formCenter}>
            <div className={s.otpRow}>
              {otp.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => { otpRefs.current[i] = el; }}
                  className={`${s.otpDigit} ${d ? s.otpDigitFilled : ""}`}
                  type="tel"
                  maxLength={1}
                  inputMode="numeric"
                  value={d}
                  onChange={(e) => handleOtp(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKey(e, i)}
                />
              ))}
            </div>

            <div className={s.otpResend}>
              لم يصلك الرمز؟{" "}
              {otpTimer > 0 ? (
                <span className={s.otpResendDisabled}>
                  إعادة الإرسال خلال {otpTimer.toLocaleString("ar-SA")}ث
                </span>
              ) : (
                <button
                  className={s.otpResendBtn}
                  onClick={startOtpTimer}
                >
                  إعادة إرسال الرمز
                </button>
              )}
            </div>
          </div>
        </div>
      )}


      {/* ═══ STEP 10: التأكيد ═══ */}
      {currentStep === 10 && (
        <div className={s.svPage}>
          <div className={s.confirmIconWrap}>
            <div className={s.confirmCircle}>
              <div className={s.confirmCheck}>✓</div>
            </div>
          </div>
          <h1 className={s.confirmTtl}>
            تمّ التحقّق بنجاح، {firstName()}
          </h1>
          <p className={s.confirmSub}>
            بياناتك جاهزة وموعدك محجوز مبدئياً. بعد الدفع يُثبَّت الموعد ويصلك تأكيد عبر واتساب.
          </p>

          <div className={s.summary}>
            <p className={s.summaryTtl}>ملخّص اشتراكك</p>
            <div className={s.summaryRow}>
              <span className={s.summaryLbl}>الباقة</span>
              <span className={s.summaryVal}>{planLabel}</span>
            </div>
            {slot && (
              <div className={s.summaryRow}>
                <span className={s.summaryLbl}>موعد الاستشارة</span>
                <span className={s.summaryVal}>{formatSlot(slot)}</span>
              </div>
            )}
            <div className={s.summaryRow}>
              <span className={s.summaryLbl}>رقم الجوّال</span>
              <span className={s.summaryVal}>+٩٦٦ {phone}</span>
            </div>
            <div className={s.summaryRow}>
              <span className={s.summaryLbl}>المدينة</span>
              <span className={s.summaryVal}>الرياض</span>
            </div>
            <div className={s.summaryRow}>
              <span className={s.summaryLbl}>التفضيل</span>
              <span className={s.summaryVal}>
                {PREF_LABEL[(answers.q26 as string)] || "—"}
              </span>
            </div>
            <div className={`${s.summaryRow} ${s.summaryRowTotal}`}>
              <span className={s.summaryLbl}>المبلغ المستحقّ</span>
              <span className={s.summaryValBig}>
                <sub>ريال</sub>
                {price.toLocaleString("ar-SA")}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ACTIONS BAR */}
      {apiError && (
        <div style={{ color: "red", textAlign: "center", padding: "8px 16px", fontSize: 14 }}>
          {apiError}
        </div>
      )}
      <div className={s.actions}>
        <button
          className={`${s.btnBack} ${currentStep === 1 ? s.btnBackHidden : ""}`}
          onClick={goBack}
          disabled={loading}
        >
          السابق
        </button>

        <button
          className={s.btnNext}
          disabled={!isStepValid() || loading}
          onClick={goNext}
        >
          {btnLabel()}
          {!loading && currentStep < 8 && <div className={s.btnNextArr}>←</div>}
        </button>
      </div>
    </div>
  );
}
