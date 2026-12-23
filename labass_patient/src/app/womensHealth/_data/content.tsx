/* Landing-page content shared by every design of /womensHealth.
   Facts (prices, minutes, upgrade window) come from ./pricing so all designs stay in sync. */

import { ar, arPrice, SINGLE_MINUTES, FOLLOWUP_MINUTES, UPGRADE_WINDOW_DAYS, UPGRADE_REMAINDER } from "./pricing";

export const BOOK = "/womensHealth/subscribe";
export const LICENCE = "شركة سعودية مرخّصة من وزارة الصحة · ترخيص رقم 1400055938";

export type Track = "menopause" | "pcos" | "hormonal";

/* Dr. Sara's brief (Dec 10): booking first, then "choose what suits you", and as little text as possible. */
export const HOOK = { h1: "هبّات ساخنة؟ دورة غير منتظمة؟", accent: "نوم متقطّع؟", sub: "أعراض لها سبب هرموني، ولها علاج. استشارية صحة المرأة تتابعك عن بُعد، في موعد يناسبك." };

/* Tappable symptoms; each pre-selects the matching track in the booking flow. */
export const symptoms: { t: string; track: Track }[] = [
  { t: "هبّات ساخنة", track: "menopause" },
  { t: "أرق وتعرّق ليلي", track: "menopause" },
  { t: "تقلّب مزاج", track: "menopause" },
  { t: "جفاف أو ألم أثناء العلاقة", track: "menopause" },
  { t: "دورة غير منتظمة", track: "pcos" },
  { t: "شعر زائد أو حب شباب", track: "pcos" },
  { t: "زيادة وزن صعبة", track: "pcos" },
  { t: "صعوبة حمل", track: "pcos" },
  { t: "نزيف غزير", track: "hormonal" },
  { t: "أعراض ما قبل الدورة", track: "hormonal" },
  { t: "تساقط شعر", track: "hormonal" },
  { t: "تعب وأعراض غدة", track: "hormonal" },
];

/* Symptom clusters instead of diagnosis names. */
export const focus: { key: Track; icon: string; title: string; text: string; chips: string[] }[] = [
  { key: "menopause", icon: "moon", title: "هبّات، أرق، وتقلّب مزاج", text: "غالباً ما حول انقطاع الطمث. نقيس أعراضك ونختار العلاج المناسب، هرمونياً أو غير هرموني.", chips: ["هبّات ساخنة", "تعرّق ليلي", "جفاف"] },
  { key: "pcos", icon: "cycle", title: "دورة مضطربة، شعر زائد، ووزن", text: "غالباً تكيّس المبايض. خطة حسب أولويتك: الدورة، البشرة والشعر، الوزن، أو الحمل.", chips: ["دورة غير منتظمة", "حب شباب", "صعوبة حمل"] },
  { key: "hormonal", icon: "wave", title: "نزيف غزير، أعراض قبل الدورة، وغدة", text: "اضطرابات هرمونية لها سبب واضح وعلاج. تقييم منظّم ثم خطة.", chips: ["نزيف غزير", "أعراض ما قبل الدورة", "تعب وغدة"] },
];

export const ICONS: Record<string, JSX.Element> = {
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  cycle: (<><circle cx="12" cy="12" r="8" /><path d="M12 4v3M12 17v3M4 12h3M17 12h3" /><circle cx="12" cy="12" r="2.5" /></>),
  wave: <path d="M3 14c2.5-4 5-4 7.5 0s5 4 7.5 0 3-4 3 0" />,
};

/* What the six-month program includes (Dr. Sara, Dec 12), modelled on the reference program page. */
export const includes = [
  { t: "الاستشارة الأولى", d: `جلسة ${ar(SINGLE_MINUTES)} دقيقة لمراجعة تاريخك وأعراضك وأهدافك، وتقييم يسبقها.` },
  { t: "متابعات طبية منتظمة", d: `جلسات متابعة عن بُعد مدتها ${ar(FOLLOWUP_MINUTES)} دقيقة خلال الستة أشهر، حسب ما تحدده الطبيبة لمتابعة التقدّم وتعديل الخطة.` },
  { t: "تواصل مستمر", d: "محادثة آمنة غير محدودة مع طبيبتك بين الزيارات." },
  { t: "إدارة الوصفات", d: "متابعة وصفاتك، بما فيها العلاج الهرموني وأدوية الوزن عند الحاجة." },
  { t: "تنسيق التحاليل", d: "ننسّق مع المختبرات لإجراء الفحوصات، ونراجع النتائج معك بخطوات واضحة." },
];

export const steps = [
  { t: "احجزي موعدك", d: "اختاري اليوم والوقت من التقويم." },
  { t: "أجيبي على التقييم", d: "خمس دقائق، تصل الطبيبة قبل الموعد." },
  { t: "استشارتك مع د. سارة", d: "ثم متابعات حسب خطتك ومحادثة مباشرة." },
];

export const faq = [
  { q: "كيف تتم الاستشارة؟", a: "عن بُعد عبر لاباس، بالمحادثة أو المكالمة، في الموعد الذي تختارينه." },
  { q: "ما الفرق بين الاستشارة الواحدة والبرنامج؟", a: `الاستشارة الواحدة زيارة ${ar(SINGLE_MINUTES)} دقيقة. البرنامج ستة أشهر: متابعات حسب خطتك العلاجية ومحادثة مباشرة مع الطبيبة بين المواعيد.` },
  { q: "بدأت باستشارة واحدة، هل أقدر أرقّي للبرنامج؟", a: `نعم. خلال ${ar(UPGRADE_WINDOW_DAYS)} يوماً تُخصم قيمتها كاملة، وتدفعين ${arPrice(UPGRADE_REMAINDER)} ريال فقط.` },
  { q: "هل بياناتي سرّية؟", a: "نعم. لا يطّلع عليها غير طبيبتك." },
];

export const DOCTOR = {
  name: "د. سارة الشهري",
  role: "استشارية الغدد الصماء وصحة المرأة",
  creds: [
    "الزمالة الكندية في الغدد الصماء التناسلية وصحة المرأة، جامعة تورنتو، كندا.",
    "زمالة الغدد الصماء والسكري، جامعة الملك سعود.",
    "باحثة ماجستير في جودة الرعاية الصحية، جامعة كوينز، كندا.",
  ],
  areas: [
    "مرحلة ما قبل انقطاع الطمث وانقطاع الطمث.",
    "متلازمة تكيس المبايض.",
    "قصور المبيض المبكر.",
    "الاضطرابات الهرمونية وصحة المرأة الإنجابية.",
    "اضطرابات الغدد الصماء أثناء الحمل.",
  ],
  text: "رعاية متخصصة ترافقك في مختلف مراحل حياتك، بخطة علاجية شخصية مبنية على أحدث الأدلة العلمية، مع متابعة مستمرة لصحتك واحتياجاتك.",
};

/* Labs the program coordinates with partner laboratories (shown as a marker cloud in design 2). */
export const LAB_MARKERS = [
  "الإستروجين", "البروجستيرون", "FSH", "LH", "الهرمونات", "البرولاكتين", "التستوستيرون", "AMH",
  "TSH", "الغدة الدرقية", "T4", "T3",
  "السكر الصائم", "الإنسولين", "HbA1c", "الأيض",
  "فيتامين د", "الحديد", "الفيريتين", "B12", "التغذية",
  "الكوليسترول", "الدهون الثلاثية", "LDL", "HDL", "القلب",
  "الكورتيزول", "DHEA-S", "التوتر",
];
