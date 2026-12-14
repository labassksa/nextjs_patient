"use client";

import Link from "next/link";
import s from "./womensHealth.module.css";
import { HeroGlow } from "./_components/Art";
import { PROGRAM_PRICE, PROGRAM_MONTHLY_EQUIV, SINGLE_PRICE, SINGLE_MINUTES, FOLLOWUP_MINUTES, UPGRADE_WINDOW_DAYS, UPGRADE_REMAINDER, ar, arPrice } from "./_data/pricing";

const BOOK = "/womensHealth/subscribe";

/* Dr. Sara's brief (Dec 10): booking first, then "choose what suits you", and as little text as possible. */

const HOOK = { h1: "هبّات ساخنة؟ دورة غير منتظمة؟", accent: "نوم متقطّع؟", sub: "أعراض لها سبب هرموني، ولها علاج. استشارية صحة المرأة تتابعك عن بُعد، في موعد يناسبك." };

/* Tappable symptoms; each pre-selects the matching track in the booking flow. */
const symptoms: { t: string; track: "menopause" | "pcos" | "hormonal" }[] = [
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
const focus = [
  { key: "menopause" as const, icon: "moon", title: "هبّات، أرق، وتقلّب مزاج", text: "غالباً ما حول انقطاع الطمث. نقيس أعراضك ونختار العلاج المناسب، هرمونياً أو غير هرموني.", chips: ["هبّات ساخنة", "تعرّق ليلي", "جفاف"] },
  { key: "pcos" as const, icon: "cycle", title: "دورة مضطربة، شعر زائد، ووزن", text: "غالباً تكيّس المبايض. خطة حسب أولويتك: الدورة، البشرة والشعر، الوزن، أو الحمل.", chips: ["دورة غير منتظمة", "حب شباب", "صعوبة حمل"] },
  { key: "hormonal" as const, icon: "wave", title: "نزيف غزير، أعراض قبل الدورة، وغدة", text: "اضطرابات هرمونية لها سبب واضح وعلاج. تقييم منظّم ثم خطة.", chips: ["نزيف غزير", "أعراض ما قبل الدورة", "تعب وغدة"] },
];

const ICONS: Record<string, JSX.Element> = {
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />,
  cycle: (<><circle cx="12" cy="12" r="8" /><path d="M12 4v3M12 17v3M4 12h3M17 12h3" /><circle cx="12" cy="12" r="2.5" /></>),
  wave: <path d="M3 14c2.5-4 5-4 7.5 0s5 4 7.5 0 3-4 3 0" />,
};

/* What the six-month program includes (Dr. Sara, Dec 12), modelled on the reference program page. */
const includes = [
  { t: "الاستشارة الأولى", d: `جلسة ${ar(SINGLE_MINUTES)} دقيقة لمراجعة تاريخك وأعراضك وأهدافك، وتقييم يسبقها.` },
  { t: "متابعات طبية منتظمة", d: `جلسات متابعة عن بُعد مدتها ${ar(FOLLOWUP_MINUTES)} دقيقة خلال الستة أشهر، حسب ما تحدده الطبيبة لمتابعة التقدّم وتعديل الخطة.` },
  { t: "تواصل مستمر", d: "محادثة آمنة غير محدودة مع طبيبتك بين الزيارات." },
  { t: "إدارة الوصفات", d: "متابعة وصفاتك، بما فيها العلاج الهرموني وأدوية الوزن عند الحاجة." },
  { t: "تنسيق التحاليل", d: "ننسّق مع المختبرات لإجراء الفحوصات، ونراجع النتائج معك بخطوات واضحة." },
];

const steps = [
  { t: "احجزي موعدك", d: "اختاري اليوم والوقت من التقويم." },
  { t: "أجيبي على التقييم", d: "خمس دقائق، تصل الطبيبة قبل الموعد." },
  { t: "استشارتك مع د. سارة", d: "ثم متابعات حسب خطتك ومحادثة مباشرة." },
];

const faq = [
  { q: "كيف تتم الاستشارة؟", a: "عن بُعد عبر لاباس، بالمحادثة أو المكالمة، في الموعد الذي تختارينه." },
  { q: "ما الفرق بين الاستشارة الواحدة والبرنامج؟", a: `الاستشارة الواحدة زيارة ${ar(SINGLE_MINUTES)} دقيقة. البرنامج ستة أشهر: متابعات حسب خطتك العلاجية ومحادثة مباشرة مع الطبيبة بين المواعيد.` },
  { q: "بدأت باستشارة واحدة، هل أقدر أرقّي للبرنامج؟", a: `نعم. خلال ${ar(UPGRADE_WINDOW_DAYS)} يوماً تُخصم قيمتها كاملة، وتدفعين ${arPrice(UPGRADE_REMAINDER)} ريال فقط.` },
  { q: "هل بياناتي سرّية؟", a: "نعم. لا يطّلع عليها غير طبيبتك." },
];

export default function WomensHealth() {
  return (
    <div dir="rtl" className={s.page}>
      <div className={s.lic}>شركة سعودية مرخّصة من وزارة الصحة &middot; ترخيص رقم 1400055938</div>

      <div className={s.wrap}>
        <nav className={s.nav}>
          <Link href="/" className={s.brand}><div className={s.mark} /><span className={s.bname}>لاباس</span></Link>
          <div className={s.navLinks}>
            <a href="#plans" className={s.navLink}>الباقات</a>
            <Link href="/womensHealth/guide" className={s.navLink}>الدليل التثقيفي</Link>
            <Link href={BOOK} className={s.navCta}>احجزي موعدك</Link>
          </div>
        </nav>
      </div>

      {/* ─── HERO: centered hook, one line, booking first (no photos) ─── */}
      <section className={s.hero}>
        <HeroGlow />
        <div className={`${s.wrap} ${s.heroCenter}`}>
          <span className={s.eyebrow}>د. سارة الشهري، استشارية صحة المرأة</span>
          <h1 className={s.heroH1}>{HOOK.h1} <span className={s.roseWord}>{HOOK.accent}</span></h1>
          <p className={s.lead}>{HOOK.sub}</p>
          <div className={s.heroCtas}>
            <Link href={BOOK} className={s.heroBtn}>احجزي موعدك</Link>
            <a href="#plans" className={s.heroBtn2}>اختاري ما يناسبك</a>
          </div>
          <div className={s.symWrap}>
            <span className={s.symLbl}>أو ابدئي من عرضك</span>
            <div className={s.symChips}>
              {symptoms.map((x) => (
                <Link key={x.t} href={`${BOOK}?plan=program&track=${x.track}`} className={s.symChip}>{x.t}</Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── CHOOSE WHAT SUITS YOU ─── */}
      <section id="plans" className={`${s.blk} ${s.blkRose}`}>
        <div className={s.wrap}>
          <h2 className={s.sh}>اختاري ما يناسبك</h2>
          <div className={s.plans}>
            <div className={`${s.plan} ${s.planFeatured}`}>
              <div className={s.planHead}>
                <h3 className={s.planName}>برنامج ستة أشهر</h3>
                <span className={s.save}>الأكثر طلباً</span>
              </div>
              <div className={s.price}><b className={s.priceNum}>{arPrice(PROGRAM_PRICE)}</b><span className={s.priceCur}>ريال</span></div>
              <p className={s.priceNote}>يعادل {arPrice(PROGRAM_MONTHLY_EQUIV)} ريال شهرياً</p>
              <ul className={s.features}>
                <li>استشارة أولى ومتابعات منتظمة خلال ستة أشهر</li>
                <li>محادثة غير محدودة مع د. سارة بين الزيارات</li>
                <li>إدارة الوصفات وتنسيق التحاليل</li>
              </ul>
              <Link href={`${BOOK}?plan=program`} className={s.planCta}>ابدئي البرنامج</Link>
            </div>
            <div className={s.plan}>
              <div className={s.planHead}><h3 className={s.planName}>استشارة واحدة</h3></div>
              <div className={s.price}><b className={s.priceNum}>{arPrice(SINGLE_PRICE)}</b><span className={s.priceCur}>ريال</span></div>
              <p className={s.priceNote}>{ar(SINGLE_MINUTES)} دقيقة مع الطبيبة</p>
              <ul className={s.features}>
                <li>تقييم قبل الموعد</li>
                <li>تقرير حالتك ودليلك</li>
                <li>تُخصم من البرنامج إذا اشتركتِ خلال {ar(UPGRADE_WINDOW_DAYS)} يوماً</li>
              </ul>
              <Link href={`${BOOK}?plan=single`} className={`${s.planCta} ${s.planCtaGhost}`}>احجزي استشارة</Link>
            </div>
          </div>
          <p className={s.planFine}>الأسعار لا تشمل التحاليل ولا الأدوية.</p>
        </div>
      </section>

      {/* ─── WHAT THE PROGRAM INCLUDES ─── */}
      <section className={`${s.blk} ${s.blkSoft}`}>
        <div className={s.wrap}>
          <h2 className={s.sh}>ماذا يشمل برنامج الستة أشهر</h2>
          <div className={s.incGrid}>
            {includes.map((x, i) => (
              <div key={x.t} className={s.incItem}>
                <span className={s.incNum}>{ar(i + 1)}</span>
                <b className={s.incTtl}>{x.t}</b>
                <p className={s.incTxt}>{x.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── TWO CONDITIONS ─── */}
      <section className={s.blk}>
        <div className={s.wrap}>
          <h2 className={s.sh}>ما الذي تشعرين به؟</h2>
          <div className={s.focusGrid}>
            {focus.map((f) => (
              <Link key={f.key} href={`${BOOK}?plan=program&track=${f.key}`} className={s.focusCard}>
                <span className={s.focusIcon} aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">{ICONS[f.icon]}</svg>
                </span>
                <h3 className={s.focusTtl}>{f.title}</h3>
                <p className={s.focusTxt}>{f.text}</p>
                <div className={s.chips}>{f.chips.map((c) => <span key={c} className={s.chip}>{c}</span>)}</div>
                <span className={s.focusCta}>ابدئي هذا المسار ←</span>
              </Link>
            ))}
          </div>
          <p className={s.ss} style={{ marginTop: 16 }}>غير متأكدة أي مسار؟ احجزي والطبيبة تحدّده معك في الاستشارة.</p>
        </div>
      </section>

      {/* ─── THREE STEPS ─── */}
      <section className={`${s.blk} ${s.blkSoft}`}>
        <div className={s.wrap}>
          <h2 className={s.sh}>كيف تبدئين</h2>
          <div className={s.steps}>
            {steps.map((st, i) => (
              <div key={st.t} className={s.step}>
                <span className={s.stepNum}>{ar(i + 1)}</span>
                <b className={s.stepTtl}>{st.t}</b>
                <p className={s.stepTxt}>{st.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── DOCTOR, short ─── */}
      <section className={s.blk}>
        <div className={`${s.wrap} ${s.docLean}`}>
          <div className={s.docAvatar}>س</div>
          <div>
            <h2 className={s.sh}>د. سارة الشهري</h2>
            <p className={s.docRole}>استشارية الغدد الصماء وصحة المرأة</p>
            <ul className={s.docCreds}>
              <li>الزمالة الكندية في الغدد الصماء التناسلية وصحة المرأة، جامعة تورنتو، كندا.</li>
              <li>زمالة الغدد الصماء والسكري، جامعة الملك سعود.</li>
              <li>باحثة ماجستير في جودة الرعاية الصحية، جامعة كوينز، كندا.</li>
            </ul>
            <b className={s.docSubTtl}>مجالات التخصص والاهتمام</b>
            <ul className={s.docAreas}>
              <li>مرحلة ما قبل انقطاع الطمث وانقطاع الطمث.</li>
              <li>متلازمة تكيس المبايض.</li>
              <li>قصور المبيض المبكر.</li>
              <li>الاضطرابات الهرمونية وصحة المرأة الإنجابية.</li>
              <li>اضطرابات الغدد الصماء أثناء الحمل.</li>
            </ul>
            <p className={s.docText}>رعاية متخصصة ترافقك في مختلف مراحل حياتك، بخطة علاجية شخصية مبنية على أحدث الأدلة العلمية، مع متابعة مستمرة لصحتك واحتياجاتك.</p>
          </div>
        </div>
      </section>

      {/* ─── FAQ, short ─── */}
      <section className={`${s.blk} ${s.blkSoft}`}>
        <div className={`${s.wrap} ${s.faq}`}>
          <h2 className={s.sh}>أسئلة سريعة</h2>
          {faq.map((f) => (
            <details key={f.q} className={s.faqItem}>
              <summary className={s.faqQ}>{f.q}</summary>
              <p className={s.faqA}>{f.a}</p>
            </details>
          ))}
          <p className={s.ss} style={{ marginTop: 18 }}>
            تبغين تفاصيل أكثر؟ <Link href="/womensHealth/guide" className={s.inlineLink}>الدليل التثقيفي</Link>
          </p>
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className={s.cta}>
        <div className={s.wrap}>
          <h3 className={s.ctaTtl}>موعدك مع د. سارة على بعد دقائق.</h3>
          <div className={s.ctaBtns}>
            <Link href={BOOK} className={s.ctaBtn}>احجزي موعدك</Link>
          </div>
        </div>
      </section>

      <footer className={s.footer}>
        <span>لاباس</span>
        <span>الشروط والأحكام</span>
        <span>سياسة الخصوصية</span>
        <span>تواصل معنا</span>
      </footer>
    </div>
  );
}
