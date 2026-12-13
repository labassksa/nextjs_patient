/* Women's health pre-consultation questionnaire.
   Structure follows Dr. Sara AlShehri's clinic proposal (Dec 2026):
   - Three clinical tracks chosen at booking (doctor can change later).
   - Two layers: core (mandatory, 5–7 min) and supplementary (optional, staged).
   - Shared questions asked once; track questions appended; conditional details
     only appear after a "yes". MRS replaces the generic symptom list on the
     menopause track. Sensitive questions are optional and explained.
   Question `en` is what the doctor sees in the summary; answers stay in Arabic. */

export type Track = "menopause" | "hormonal" | "pcos";

export const TRACKS: { key: Track; title: string; sub: string; en: string }[] = [
  { key: "menopause", title: "انقطاع الطمث وما حوله", sub: "هبّات ساخنة، اضطراب النوم، تغيّر المزاج، جفاف، أو انقطاع الدورة", en: "Perimenopause & menopause" },
  { key: "pcos", title: "تكيّس المبايض", sub: "اضطراب الدورة، زيادة الشعر أو حب الشباب، صعوبة الحمل، أو تغيّر الوزن", en: "PCOS" },
  { key: "hormonal", title: "صحة المرأة والاضطرابات الهرمونية", sub: "اضطراب الدورة، غزارة النزيف، الغدة الدرقية، قصور المبيض المبكر، الاستعداد للحمل", en: "Women's health & general hormonal disorders" },
];

export type AnswerValue = string | string[] | Record<string, number>;
export type Answers = Record<string, AnswerValue | undefined>;

export type QuestionType = "text" | "longtext" | "num" | "single" | "multi" | "scale" | "mrs" | "top3";

export interface Question {
  id: string;
  type: QuestionType;
  text: string;
  en: string;
  note?: string;
  unit?: string;
  placeholder?: string;
  options?: string[];
  /** options that clear every other choice when picked (e.g. "لا يوجد") */
  exclusive?: string[];
  /** maximum number of choices for multi */
  max?: number;
  /** scale bounds */
  min?: number;
  maxVal?: number;
  minLabel?: string;
  maxLabel?: string;
  optional?: boolean;
  sensitive?: boolean;
  showIf?: (a: Answers) => boolean;
  /** for top3: which question ids provide the candidate symptoms */
  from?: string[];
}

export type Layer = "core" | "track" | "extra";

export interface Section {
  id: string;
  layer: Layer;
  label: string;
  title: string;
  sub?: string;
  tracks?: Track[];
  questions: Question[];
}

export const NONE = "لا يوجد";
export const NA = "لا ينطبق";
export const YES_NO = ["نعم", "لا"];
const yes = (a: Answers, id: string) => a[id] === "نعم";
const has = (a: Answers, id: string, v: string) => Array.isArray(a[id]) && (a[id] as string[]).includes(v);

/* ── MRS (Menopause Rating Scale): 11 items, 0–4 each, total 0–44 ──
   Wording below is explanatory only; the team adopts the validated Arabic
   version and its terms of use before launch (proposal §4). */
export const MRS_SCALE = [
  { v: 0, label: "لا يوجد" },
  { v: 1, label: "خفيف" },
  { v: 2, label: "متوسط" },
  { v: 3, label: "شديد" },
  { v: 4, label: "شديد جداً" },
];

export const MRS_ITEMS: { id: string; text: string; en: string; domain: "somatic" | "psych" | "uro" }[] = [
  { id: "hot", text: "الهبّات الساخنة والتعرّق", en: "Hot flushes, sweating", domain: "somatic" },
  { id: "heart", text: "الخفقان أو عدم انتظام ضربات القلب", en: "Heart discomfort", domain: "somatic" },
  { id: "sleep", text: "اضطراب النوم", en: "Sleep problems", domain: "somatic" },
  { id: "joint", text: "آلام المفاصل والعضلات", en: "Joint and muscular discomfort", domain: "somatic" },
  { id: "mood", text: "المزاج المكتئب", en: "Depressive mood", domain: "psych" },
  { id: "irrit", text: "سرعة الانفعال", en: "Irritability", domain: "psych" },
  { id: "anx", text: "القلق", en: "Anxiety", domain: "psych" },
  { id: "exh", text: "الإرهاق الجسدي والذهني", en: "Physical and mental exhaustion", domain: "psych" },
  { id: "sex", text: "المشكلات الجنسية", en: "Sexual problems", domain: "uro" },
  { id: "bladder", text: "مشكلات المثانة", en: "Bladder problems", domain: "uro" },
  { id: "dry", text: "جفاف المهبل", en: "Dryness of vagina", domain: "uro" },
];

export const MRS_DOMAIN_LABEL = { somatic: "الجسدي", psych: "النفسي", uro: "البولي والتناسلي" } as const;

export const MRS_EXTRA_ITEMS = [
  "ضبابية التفكير والنسيان",
  "تغيّر الوزن أو توزيع الدهون",
  "الصداع",
  "الحكّة أو الحرقة المهبلية",
  "الألم أثناء العلاقة",
  "تكرار التهابات المسالك البولية",
  "الإلحاح أو سلس البول",
];

export const CONDITIONS = [
  "ارتفاع الضغط", "ارتفاع الدهون", "السكري أو ما قبل السكري", "الصداع النصفي", "الغدة الدرقية", "أمراض القلب",
  "جلطات وريدية أو رئوية أو دماغية", "الكبد والمرارة", "هشاشة العظام أو الكسور", "القلق أو الاكتئاب", "أمراض المناعة",
  "الأورام", "بطانة الرحم المهاجرة", "الأورام الليفية", "أخرى", NONE,
];

export const FAMILY_CONDITIONS = [
  "سرطان الثدي", "سرطان المبيض", "سرطان الرحم", "سرطان القولون", "سرطان البنكرياس", "سرطان البروستاتا",
  "أمراض القلب المبكرة", "الجلطات", "هشاشة العظام أو كسر الورك", "انقطاع الطمث المبكر", "السكري",
];

export const SECTIONS: Section[] = [
  /* ───────────── CORE ───────────── */
  {
    id: "basic", layer: "core", label: "البيانات الأساسية", title: "لنبدأ بمعلوماتك الأساسية",
    sub: "تساعد الطبيبة تفهم المرحلة اللي تمرّين فيها قبل الموعد.",
    questions: [
      { id: "name", type: "text", text: "ما اسمك؟", en: "Name", placeholder: "الاسم الكامل" },
      { id: "age", type: "num", min: 12, maxVal: 90, text: "كم عمرك؟", en: "Age", unit: "سنة" },
      { id: "city", type: "single", text: "أين تسكنين؟", en: "Region / city", options: ["الرياض", "جدة", "مكة المكرمة", "المدينة المنورة", "المنطقة الشرقية", "القصيم", "عسير", "أخرى"] },
      { id: "height", type: "num", min: 120, maxVal: 220, text: "ما طولك؟", en: "Height (cm)", unit: "سم" },
      { id: "weight", type: "num", min: 30, maxVal: 250, text: "ما وزنك الحالي؟", en: "Weight (kg)", unit: "كجم" },
      { id: "marital", type: "single", text: "الحالة الاجتماعية", en: "Marital status", optional: true, options: ["متزوجة", "غير متزوجة", "أفضّل عدم الإجابة"] },
      { id: "goal", type: "longtext", text: "ما سبب الحجز، وما الذي تتمنّين الوصول له من الزيارة؟", en: "Reason for booking and goal of visit", placeholder: "مثال: أعراض تزعجني من سنة، أبغى أفهم إذا هذا انقطاع طمث وإذا العلاج يناسبني" },
    ],
  },
  {
    id: "history", layer: "core", label: "التاريخ الصحي", title: "تاريخك الصحي",
    sub: "اختاري كل ما ينطبق. التفاصيل تظهر فقط عند الحاجة.",
    questions: [
      { id: "conditions", type: "multi", text: "هل تم تشخيصك بأي من التالي؟", en: "Medical history", note: "يمكن اختيار أكثر من واحد", options: CONDITIONS, exclusive: [NONE] },
      { id: "cond_other", type: "text", text: "اذكري الحالة الأخرى", en: "Other condition", showIf: (a) => has(a, "conditions", "أخرى") },
      { id: "migraine_aura", type: "single", text: "هل يسبق الصداع النصفي اضطراب في الرؤية أو ومضات ضوء (أورا)؟", en: "Migraine with aura", options: [...YES_NO, "غير متأكدة"], showIf: (a) => has(a, "conditions", "الصداع النصفي") },
      { id: "tumor_type", type: "text", text: "ما نوع الورم؟", en: "Tumor type", showIf: (a) => has(a, "conditions", "الأورام") },
      { id: "tumor_age", type: "num", min: 0, maxVal: 90, text: "كم كان عمرك عند التشخيص؟", en: "Age at tumor diagnosis", unit: "سنة", showIf: (a) => has(a, "conditions", "الأورام") },
      { id: "tumor_tx", type: "text", text: "ما العلاج الذي تلقّيتِه؟", en: "Tumor treatment", placeholder: "جراحة، إشعاع، هرموني، كيماوي…", showIf: (a) => has(a, "conditions", "الأورام") },
    ],
  },
  {
    id: "surgery", layer: "core", label: "الجراحة والحساسية", title: "العمليات والحساسية",
    questions: [
      { id: "surgery", type: "single", text: "هل أجريتِ أي عملية جراحية؟", en: "Previous surgery", options: YES_NO },
      { id: "surgery_details", type: "longtext", text: "ما نوع العملية ومتى؟", en: "Surgery details", showIf: (a) => yes(a, "surgery") },
      { id: "hyst", type: "single", text: "هل تم استئصال الرحم أو المبيضين؟", en: "Hysterectomy / oophorectomy", options: ["لا", "استئصال الرحم", "استئصال المبيضين", "كلاهما"] },
      { id: "bariatric", type: "single", text: "هل أجريتِ جراحة سمنة (تكميم أو تحويل مسار)؟", en: "Bariatric surgery", options: YES_NO },
      { id: "allergy", type: "single", text: "هل عندك حساسية من أدوية أو أطعمة؟", en: "Allergies", options: YES_NO },
      { id: "allergy_details", type: "text", text: "ما هي، وكيف كان التفاعل؟", en: "Allergy details", showIf: (a) => yes(a, "allergy") },
    ],
  },
  {
    id: "cycle", layer: "core", label: "الدورة والإنجاب", title: "الدورة والتاريخ الإنجابي",
    questions: [
      { id: "menarche", type: "num", min: 8, maxVal: 20, text: "في أي عمر بدأت دورتك؟", en: "Age at menarche", unit: "سنة" },
      { id: "lmp", type: "single", text: "متى كانت آخر دورة؟", en: "Last menstrual period", options: ["خلال الشهر الماضي", "من ١–٣ أشهر", "من ٣–١٢ شهر", "من أكثر من سنة"] },
      { id: "regular", type: "single", text: "كيف تصفين دورتك؟", en: "Cycle pattern", options: ["منتظمة", "غير منتظمة", "منقطعة"] },
      { id: "stop_age", type: "num", min: 25, maxVal: 65, text: "في أي عمر انقطعت الدورة؟", en: "Age at menopause", unit: "سنة", showIf: (a) => a.regular === "منقطعة" || a.lmp === "من أكثر من سنة" },
      { id: "flow", type: "single", text: "كيف غزارة الدورة؟", en: "Menstrual flow", options: ["خفيفة", "متوسطة", "غزيرة", NA] },
      { id: "pmb", type: "single", text: "هل حدث نزيف بعد انقطاع الدورة لمدة ١٢ شهراً؟", en: "Postmenopausal bleeding", note: "مهم جداً للطبيبة", options: YES_NO, showIf: (a) => a.lmp === "من أكثر من سنة" || a.regular === "منقطعة" },
      { id: "preg", type: "num", min: 0, maxVal: 20, text: "عدد مرات الحمل", en: "Pregnancies", unit: "مرة" },
      { id: "births", type: "num", min: 0, maxVal: 20, text: "عدد الولادات", en: "Births", unit: "ولادة" },
      { id: "misc", type: "num", min: 0, maxVal: 20, text: "عدد حالات الإجهاض", en: "Miscarriages", unit: "مرة" },
      { id: "preg_cx", type: "multi", text: "هل حدث خلال الحمل؟", en: "Pregnancy complications", options: ["سكري الحمل", "ضغط الحمل", NONE], exclusive: [NONE] },
      { id: "contra", type: "single", text: "هل تستخدمين وسيلة لمنع الحمل؟", en: "Contraception", options: ["لا", "حبوب", "لولب", "حقن أو غرسة", "أخرى"] },
      { id: "preg_now", type: "single", text: "هل هناك احتمال أن تكوني حاملاً الآن؟", en: "Possible current pregnancy", options: ["نعم", "لا", NA] },
    ],
  },
  {
    id: "meds", layer: "core", label: "الأدوية", title: "الأدوية والمكمّلات",
    questions: [
      { id: "meds", type: "single", text: "هل تتناولين أدوية حالياً؟", en: "Current medications", options: YES_NO },
      { id: "meds_list", type: "longtext", text: "اذكري الأدوية والجرعات", en: "Medication list", placeholder: "اسم الدواء والجرعة وعدد مرات الاستخدام", showIf: (a) => yes(a, "meds") },
      { id: "supp", type: "text", text: "هل تستخدمين مكمّلات أو أعشاب؟", en: "Supplements / herbs", optional: true, placeholder: "فيتامين د، أوميغا، أعشاب…" },
      { id: "hrt", type: "single", text: "هل استخدمتِ علاجاً هرمونياً؟", en: "Hormone therapy", options: ["لم أستخدم", "سابقاً", "حالياً"] },
      { id: "hrt_details", type: "longtext", text: "الاسم والجرعة والمدة، وكيف كانت الاستجابة والآثار الجانبية؟", en: "Hormone therapy details", showIf: (a) => a.hrt === "سابقاً" || a.hrt === "حالياً" },
    ],
  },
  {
    id: "family", layer: "core", label: "التاريخ العائلي", title: "التاريخ العائلي والجيني",
    sub: "سؤال فرز واحد، والتفاصيل تظهر فقط إذا كانت الإجابة نعم.",
    questions: [
      { id: "fam", type: "single", text: "هل يوجد في عائلتك من الدرجة الأولى أو الثانية تاريخ لأي من: السرطان، أمراض القلب المبكرة، الجلطات، هشاشة العظام، انقطاع الطمث المبكر، أو السكري؟", en: "Family history screen", options: YES_NO },
      { id: "fam_list", type: "multi", text: "ما الحالات؟", en: "Family history conditions", options: FAMILY_CONDITIONS, showIf: (a) => yes(a, "fam") },
      { id: "fam_details", type: "longtext", text: "لكل حالة: صلة القرابة وعمر التشخيص", en: "Family history details (relation, age at diagnosis)", placeholder: "مثال: أمي، سرطان الثدي، ٥٢ سنة", showIf: (a) => yes(a, "fam") },
      { id: "genetic", type: "single", text: "هل أجريتِ فحوصات جينية (مثل BRCA)؟", en: "Genetic testing", options: ["لا", "نعم", "لا أعرف"], showIf: (a) => yes(a, "fam") },
    ],
  },

  /* ───────────── TRACK: MENOPAUSE ───────────── */
  {
    id: "mrs", layer: "track", tracks: ["menopause"], label: "الأعراض", title: "مقياس أعراض انقطاع الطمث",
    sub: "قيّمي كل عرض من ٠ (لا يوجد) إلى ٤ (شديد جداً). تشوفين درجتك في التقرير وتقدّمك في كل متابعة.",
    questions: [
      { id: "mrs", type: "mrs", text: "كيف تشعرين بهذه الأعراض حالياً؟", en: "MRS items" },
      { id: "mrs_extra", type: "multi", text: "هل عندك أعراض إضافية؟", en: "Additional symptoms", options: [...MRS_EXTRA_ITEMS, NONE], exclusive: [NONE] },
      { id: "top3", type: "top3", text: "اختاري أكثر ٣ أعراض إزعاجاً لك", en: "Top 3 most bothersome symptoms", from: ["mrs", "mrs_extra"], max: 3 },
      { id: "onset", type: "single", text: "من متى بدأت الأعراض؟", en: "Symptom onset", options: ["أقل من ٦ أشهر", "٦–١٢ شهر", "١–٣ سنوات", "أكثر من ٣ سنوات"] },
    ],
  },

  /* ───────────── TRACK: HORMONAL / WOMEN'S HEALTH ───────────── */
  {
    id: "horm", layer: "track", tracks: ["hormonal"], label: "الأعراض", title: "ما الذي تودّين مناقشته؟",
    questions: [
      { id: "h_reason", type: "multi", text: "سبب الحجز", en: "Reason for booking (hormonal track)", note: "يمكن اختيار أكثر من واحد", options: ["اضطراب أو انقطاع الدورة", "غزارة النزيف", "أعراض ما قبل الدورة", "زيادة الشعر أو حب الشباب أو تساقط الشعر", "إفراز الحليب", "تغيّر الوزن", "أعراض الغدة الدرقية", "قصور المبيض المبكر", "الاستعداد للحمل", "أخرى"] },
      { id: "h_len", type: "num", min: 10, maxVal: 120, text: "كم يوماً بين كل دورة والتي بعدها؟", en: "Cycle length (days)", unit: "يوم", optional: true },
      { id: "h_dur", type: "num", min: 1, maxVal: 20, text: "كم يوماً تستمر الدورة؟", en: "Period duration (days)", unit: "يوم", optional: true },
      { id: "h_count", type: "num", min: 0, maxVal: 24, text: "كم دورة جاءتك في آخر ١٢ شهراً؟", en: "Cycles in last 12 months", unit: "دورة" },
      { id: "h_imb", type: "single", text: "هل يحدث نزيف بين الدورات أو بعد العلاقة؟", en: "Intermenstrual / postcoital bleeding", options: YES_NO },
      { id: "h_pain", type: "scale", text: "شدّة الألم مع الدورة", en: "Period pain (0–10)", min: 0, maxVal: 10, minLabel: "لا ألم", maxLabel: "أشدّ ألم" },
      { id: "h_pms", type: "single", text: "متى تبدأ أعراض ما قبل الدورة ومتى تختفي؟", en: "PMS timing", options: ["أسبوع قبل الدورة وتختفي مع بدايتها", "أيام قليلة قبل الدورة", "تستمر طوال الشهر"], showIf: (a) => has(a, "h_reason", "أعراض ما قبل الدورة") },
      { id: "h_amen", type: "multi", text: "هل صاحب انقطاع الدورة أي مما يلي؟", en: "Factors with amenorrhea", options: ["تغيّر في الوزن", "تغيّر في التغذية", "رياضة مكثّفة", "ضغط نفسي", "رضاعة", "صداع أو تغيّر في الرؤية", "إفرازات من الثدي", NONE], exclusive: [NONE], showIf: (a) => has(a, "h_reason", "اضطراب أو انقطاع الدورة") },
      { id: "h_onset", type: "single", text: "من متى بدأت الأعراض؟", en: "Symptom onset", options: ["أقل من ٦ أشهر", "٦–١٢ شهر", "١–٣ سنوات", "أكثر من ٣ سنوات"] },
      { id: "h_sev", type: "single", text: "كيف تأثّر الأعراض على يومك؟", en: "Symptom severity", options: ["خفيف", "متوسط", "شديد"] },
      { id: "h_top3", type: "longtext", text: "ما أكثر ٣ أعراض تزعجك؟", en: "Top 3 bothersome symptoms", placeholder: "اكتبيها بالترتيب" },
      { id: "h_fert", type: "single", text: "هل ترغبين بالحمل؟", en: "Reproductive goal", options: ["الآن", "مستقبلاً", "لا"] },
      { id: "h_try", type: "num", min: 0, maxVal: 240, text: "منذ متى تحاولين الحمل؟", en: "Months trying to conceive", unit: "شهر", showIf: (a) => a.h_fert === "الآن" },
      { id: "h_tx", type: "text", text: "هل جرّبتِ علاجات سابقة للخصوبة؟", en: "Previous fertility treatments", optional: true, showIf: (a) => a.h_fert === "الآن" },
    ],
  },

  /* ───────────── TRACK: PCOS ───────────── */
  {
    id: "pcos1", layer: "track", tracks: ["pcos"], label: "التشخيص والدورة", title: "تكيّس المبايض: التشخيص والدورة",
    questions: [
      { id: "p_dx", type: "single", text: "هل تم تشخيصك بتكيّس المبايض من قبل؟", en: "Prior PCOS diagnosis", options: ["نعم", "لا، أشك فيه فقط"] },
      { id: "p_dx_when", type: "text", text: "متى، وعلى أي أساس (أعراض، أشعة، تحاليل)؟", en: "PCOS diagnosis basis", showIf: (a) => a.p_dx === "نعم" },
      { id: "p_tests", type: "single", text: "هل لديك أشعة أو تحاليل سابقة؟", en: "Prior imaging / labs", options: ["نعم", "لا"] },
      { id: "p_count", type: "num", min: 0, maxVal: 24, text: "كم دورة جاءتك في آخر ١٢ شهراً؟", en: "Cycles in last 12 months", unit: "دورة" },
      { id: "p_gap", type: "single", text: "ما أطول فترة انقطاع للدورة؟", en: "Longest gap between periods", options: ["أقل من ٣ أشهر", "٣–٦ أشهر", "أكثر من ٦ أشهر"] },
      { id: "p_bleed", type: "single", text: "هل يحدث نزيف غير معتاد؟", en: "Abnormal bleeding", options: YES_NO },
      { id: "p_ocp", type: "single", text: "هل تستخدمين موانع حمل أو بروجستيرون حالياً؟", en: "Current OCP / progesterone", options: YES_NO },
    ],
  },
  {
    id: "pcos2", layer: "track", tracks: ["pcos"], label: "الأعراض", title: "أعراض الأندروجين والصحة الأيضية",
    questions: [
      { id: "p_andro", type: "multi", text: "هل عندك أي من هذه الأعراض؟", en: "Androgen symptoms", options: ["زيادة الشعر في الوجه أو الجسم", "حب الشباب", "تساقط الشعر", NONE], exclusive: [NONE] },
      { id: "p_andro_onset", type: "single", text: "متى بدأت؟", en: "Androgen symptom onset", options: ["منذ المراهقة", "في آخر ١–٣ سنوات", "في آخر سنة"], showIf: (a) => Array.isArray(a.p_andro) && (a.p_andro as string[]).length > 0 && !has(a, "p_andro", NONE) },
      { id: "p_andro_speed", type: "single", text: "كيف كانت سرعة ظهورها؟", en: "Androgen symptom progression", note: "التغيّر السريع مهم للطبيبة", options: ["تدريجية على سنوات", "سريعة خلال أشهر"], showIf: (a) => Array.isArray(a.p_andro) && (a.p_andro as string[]).length > 0 && !has(a, "p_andro", NONE) },
      { id: "p_andro_sev", type: "single", text: "ما شدّتها؟", en: "Androgen symptom severity", options: ["خفيفة", "متوسطة", "شديدة"], showIf: (a) => Array.isArray(a.p_andro) && (a.p_andro as string[]).length > 0 && !has(a, "p_andro", NONE) },
      { id: "p_voice", type: "single", text: "هل لاحظتِ تغيّراً في الصوت (خشونة)؟", en: "Voice change", options: YES_NO },
      { id: "p_andro_tx", type: "text", text: "ما العلاجات السابقة لهذه الأعراض؟", en: "Previous androgen symptom treatments", optional: true },
      { id: "p_wt", type: "single", text: "كيف تغيّر وزنك في آخر سنة؟", en: "Weight change (last year)", options: ["ثابت", "زاد", "نقص"] },
      { id: "p_waist", type: "num", min: 40, maxVal: 200, text: "محيط الخصر إن كان معروفاً", en: "Waist circumference (cm)", unit: "سم", optional: true },
      { id: "p_meta", type: "multi", text: "هل تم تشخيصك بأي من التالي؟", en: "Metabolic history", options: ["السكري", "ما قبل السكري", "سكري الحمل", "ارتفاع الضغط", "ارتفاع الدهون", NONE], exclusive: [NONE] },
      { id: "p_fam_dm", type: "single", text: "هل يوجد سكري في العائلة؟", en: "Family history of diabetes", options: YES_NO },
    ],
  },
  {
    id: "pcos3", layer: "track", tracks: ["pcos"], label: "النوم والأهداف", title: "النوم، والصحة النفسية، وأولوياتك",
    sub: "الأسئلة الحسّاسة اختيارية، ونسألها لأنها تؤثر على اختيار العلاج. إجاباتك سرّية.",
    questions: [
      { id: "p_snore", type: "single", text: "هل تعانين من الشخير أو النعاس أثناء النهار؟", en: "Snoring / daytime sleepiness", options: YES_NO, optional: true, sensitive: true },
      { id: "p_mood", type: "single", text: "هل تعانين من قلق أو انخفاض في المزاج؟", en: "Anxiety / low mood", options: ["نعم", "أحياناً", "لا"], optional: true, sensitive: true },
      { id: "p_body", type: "single", text: "هل تشعرين أن علاقتك بالطعام أو صورة جسمك تحتاج دعماً؟", en: "Body image / relationship with food", options: ["نعم", "أحياناً", "لا", "أفضّل عدم الإجابة"], optional: true, sensitive: true },
      { id: "p_goals", type: "multi", text: "ما أهم ٣ أولويات لك من العلاج؟", en: "Top 3 treatment priorities", note: "اختاري ٣ كحد أقصى", options: ["تنظيم الدورة", "الشعر والبشرة", "الصحة الأيضية", "الوزن", "الحمل والخصوبة"], max: 3 },
      { id: "p_tx", type: "multi", text: "ما العلاجات التي جرّبتِها؟", en: "Previous PCOS treatments", options: ["ميتفورمين", "موانع الحمل", "مضادات الأندروجين", "أدوية الوزن", "منشّطات التبويض", "مكمّلات", NONE], exclusive: [NONE] },
      { id: "p_tx_details", type: "longtext", text: "الجرعات، والاستجابة، والآثار الجانبية", en: "PCOS treatment details", optional: true, showIf: (a) => Array.isArray(a.p_tx) && (a.p_tx as string[]).length > 0 && !has(a, "p_tx", NONE) },
    ],
  },

  /* ───────────── CORE: PATIENT QUESTIONS ───────────── */
  {
    id: "questions", layer: "core", label: "أسئلتك", title: "هل عندك أسئلة أو مخاوف؟",
    sub: "حقل مفتوح. الطبيبة تقرأه قبل الموعد.",
    questions: [
      { id: "pt_q", type: "longtext", text: "اكتبي أي سؤال أو مخاوف تودّين مناقشتها", en: "Patient questions / concerns", optional: true },
    ],
  },

  /* ───────────── SUPPLEMENTARY (optional) ───────────── */
  {
    id: "impact", layer: "extra", label: "التأثير على الحياة", title: "كيف تؤثر الأعراض على حياتك؟",
    sub: "جزء تكميلي اختياري. تقدرين تتجاوزينه وتكملينه لاحقاً قبل الموعد.",
    questions: [
      { id: "impact", type: "scale", text: "تأثير الأعراض على العمل والأنشطة اليومية", en: "Impact on work and daily activities (0–10)", min: 0, maxVal: 10, minLabel: "لا تأثير", maxLabel: "تأثير كبير", optional: true },
    ],
  },
  {
    id: "lifestyle", layer: "extra", label: "نمط الحياة", title: "نمط حياتك",
    questions: [
      { id: "smoke", type: "single", text: "هل تدخّنين أو تستخدمين السجائر الإلكترونية؟", en: "Smoking / vaping", options: ["نعم", "سابقاً", "لا"], optional: true },
      { id: "activity", type: "single", text: "كم يوماً في الأسبوع تمارسين نشاطاً بدنياً؟", en: "Physical activity days per week", options: ["٠", "١–٢", "٣–٤", "٥ أو أكثر"], optional: true },
      { id: "resist", type: "single", text: "هل تمارسين تمارين المقاومة؟", en: "Resistance training", options: YES_NO, optional: true },
      { id: "sleep_h", type: "single", text: "كم ساعة تنامين يومياً؟", en: "Sleep hours", options: ["أقل من ٥", "٥–٧", "٧–٩", "أكثر من ٩"], optional: true },
      { id: "diet", type: "single", text: "كيف تصفين نظامك الغذائي؟", en: "Diet", options: ["متوازن غالباً", "وجبات سريعة كثيرة", "أتبع حمية محددة", "غير منتظم"], optional: true },
    ],
  },
  {
    id: "tests", layer: "extra", label: "الفحوصات", title: "الفحوصات والتقارير",
    sub: "لا يلزم عمل تحاليل جديدة قبل الزيارة إلا بطلب الطبيبة. ترفعين صور التقارير في المحادثة بعد الحجز.",
    questions: [
      { id: "tests_done", type: "multi", text: "ما الفحوصات التي أجريتِها خلال السنتين الماضيتين؟", en: "Recent tests", options: ["ماموغرام", "أشعة الثدي أو خزعة", "كثافة العظام (DEXA)", "مسحة عنق الرحم أو HPV", "تحاليل هرمونات", "تحاليل سكر ودهون", NONE], exclusive: [NONE], optional: true },
      { id: "bp", type: "text", text: "آخر قراءة ضغط إن كانت معروفة", en: "Last blood pressure reading", optional: true, placeholder: "مثال: 120/80" },
    ],
  },
];

/* ── helpers ── */

/** Sections for the chosen tracks (one or more). Shared sections always; track sections when any chosen track matches. */
export const sectionsForTracks = (tracks: Track[]) =>
  SECTIONS.filter((s) => !s.tracks || s.tracks.some((t) => tracks.includes(t)));

export const trackTitles = (tracks: Track[]) => TRACKS.filter((t) => tracks.includes(t.key)).map((t) => t.title).join("، ");

export const visibleQuestions = (section: Section, a: Answers) =>
  section.questions.filter((q) => !q.showIf || q.showIf(a));

export const isAnswered = (q: Question, a: Answers): boolean => {
  const v = a[q.id];
  if (v === undefined || v === null) return false;
  if (q.type === "mrs") return typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === MRS_ITEMS.length;
  if (Array.isArray(v)) return v.length > 0;
  return String(v).trim().length > 0;
};

const arNum = (n: number) => n.toLocaleString("ar-SA");

/** Field-level validation. Returns the Arabic error to show under the question, or null. */
export const validateQuestion = (q: Question, a: Answers): string | null => {
  const v = a[q.id];
  const answered = isAnswered(q, a);
  if (!answered) {
    if (q.optional) return null;
    if (q.type === "mrs") {
      const done = v && typeof v === "object" && !Array.isArray(v) ? Object.keys(v).length : 0;
      return done ? `بقي ${arNum(MRS_ITEMS.length - done)} من ${arNum(MRS_ITEMS.length)} بنود بدون تقييم` : "قيّمي كل الأعراض من ٠ إلى ٤";
    }
    if (q.type === "top3") return "اختاري عرضاً واحداً على الأقل";
    if (q.type === "multi") return "اختاري خياراً واحداً على الأقل";
    if (q.type === "single" || q.type === "scale") return "اختاري إجابة";
    return "هذا السؤال مطلوب";
  }
  if (q.type === "num") {
    const n = Number(v);
    if (!Number.isFinite(n)) return "أدخلي رقماً";
    if (q.min !== undefined && n < q.min) return `القيمة أقل من المتوقع، أدخلي رقماً بين ${arNum(q.min)} و${arNum(q.maxVal ?? 9999)}`;
    if (q.maxVal !== undefined && n > q.maxVal) return `القيمة أكبر من المتوقع، أدخلي رقماً بين ${arNum(q.min ?? 0)} و${arNum(q.maxVal)}`;
  }
  if (q.type === "text" && q.id === "name" && String(v).trim().length < 2) return "اكتبي الاسم كاملاً";
  if (q.type === "multi" && q.max && Array.isArray(v) && v.length > q.max) return `اختاري ${arNum(q.max)} كحد أقصى`;
  return null;
};

export const sectionErrors = (section: Section, a: Answers): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const q of visibleQuestions(section, a)) {
    const e = validateQuestion(q, a);
    if (e) out[q.id] = e;
  }
  return out;
};

export const sectionComplete = (section: Section, a: Answers) =>
  Object.keys(sectionErrors(section, a)).length === 0;

export interface MrsScore { total: number; somatic: number; psych: number; uro: number; answered: number }

export const scoreMrs = (v: AnswerValue | undefined): MrsScore | null => {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const s: MrsScore = { total: 0, somatic: 0, psych: 0, uro: 0, answered: 0 };
  for (const it of MRS_ITEMS) {
    const n = (v as Record<string, number>)[it.id];
    if (typeof n !== "number") continue;
    s.answered += 1;
    s.total += n;
    s[it.domain] += n;
  }
  return s;
};

/** Candidate symptoms for the top-3 pick: MRS items scored > 0 plus extra items chosen. */
export const top3Candidates = (a: Answers): string[] => {
  const out: string[] = [];
  const m = a.mrs;
  if (m && typeof m === "object" && !Array.isArray(m)) {
    for (const it of MRS_ITEMS) if (((m as Record<string, number>)[it.id] ?? 0) > 0) out.push(it.text);
  }
  if (Array.isArray(a.mrs_extra)) for (const x of a.mrs_extra as string[]) if (x !== NONE) out.push(x);
  return out;
};

/** Clinical alerts shown at the top of the doctor's summary (proposal §9). */
export const clinicalAlerts = (a: Answers): string[] => {
  const alerts: string[] = [];
  if (has(a, "conditions", "الأورام")) alerts.push("تاريخ أورام");
  if (has(a, "conditions", "جلطات وريدية أو رئوية أو دماغية")) alerts.push("تاريخ جلطات");
  if (a.pmb === "نعم") alerts.push("نزيف بعد انقطاع الطمث");
  if (a.p_andro_speed === "سريعة خلال أشهر") alerts.push("أعراض أندروجين سريعة التطور");
  if (a.p_voice === "نعم") alerts.push("تغيّر في الصوت");
  if (has(a, "h_amen", "صداع أو تغيّر في الرؤية") || has(a, "h_amen", "إفرازات من الثدي")) alerts.push("انقطاع دورة مع صداع/تغيّر رؤية أو إفراز حليب");
  if (a.preg_now === "نعم") alerts.push("احتمال حمل حالي");
  return alerts;
};

export interface SurveyAnswer { question: string; answer: string }

/** Serialize to the {question, answer}[] shape the backend already stores for programs. */
export const buildSurveyAnswers = (
  a: Answers,
  tracks: Track[],
  extras: { plan: string; appointment?: string | null }
): SurveyAnswer[] => {
  const out: SurveyAnswer[] = [];
  out.push({ question: "Program", answer: extras.plan });
  out.push({ question: "Track", answer: trackTitles(tracks) });
  const alerts = clinicalAlerts(a);
  out.push({ question: "Clinical alerts", answer: alerts.length ? alerts.join("، ") : NONE });
  if (extras.appointment) out.push({ question: "Preferred first appointment (Asia/Riyadh)", answer: extras.appointment });

  for (const s of sectionsForTracks(tracks)) {
    for (const q of visibleQuestions(s, a)) {
      const v = a[q.id];
      if (v === undefined) continue;
      if (q.type === "mrs") {
        const sc = scoreMrs(v);
        if (!sc) continue;
        const items = MRS_ITEMS.map((it) => `${it.text}: ${(v as Record<string, number>)[it.id] ?? "-"}`).join("، ");
        out.push({ question: "MRS items (0–4)", answer: items });
        out.push({ question: "MRS total (0–44)", answer: String(sc.total) });
        out.push({ question: "MRS somatic (0–16)", answer: String(sc.somatic) });
        out.push({ question: "MRS psychological (0–16)", answer: String(sc.psych) });
        out.push({ question: "MRS urogenital (0–12)", answer: String(sc.uro) });
        continue;
      }
      const answer = Array.isArray(v) ? v.join("، ") : String(v);
      if (answer.trim()) out.push({ question: q.en, answer });
    }
  }
  return out;
};

export const STORAGE_KEY = "womensHealthSurvey_v3";
