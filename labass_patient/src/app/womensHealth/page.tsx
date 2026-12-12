"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import s from "./womensHealth.module.css";
import { HeroVisual, FocusArt } from "./_components/Art";
import { PROGRAM_PRICE, PROGRAM_CONSULTATIONS, PROGRAM_MONTHLY_EQUIV, SINGLE_PRICE, SINGLE_MINUTES, UPGRADE_WINDOW_DAYS, UPGRADE_REMAINDER, ar, arPrice } from "./_data/pricing";

const BOOK = "/womensHealth/subscribe";

/* Five visual directions for review on staging: ?design=1..5 (remembered per browser). */
const DESIGNS = [
  { n: 1, name: "وردي ناعم" },
  { n: 2, name: "حديقة لاباس" },
  { n: 3, name: "تحريري داكن" },
  { n: 4, name: "هادئ، على نمط The Elm" },
  { n: 5, name: "رسوم توضيحية" },
];

/* Dr. Sara's brief (Dec 10): booking first, then "choose what suits you", and as little text as possible. */

const focus = [
  { key: "pcos" as const, title: "تكيّس المبايض", text: "الدورة، البشرة والشعر، الوزن، والخصوبة.", en: "PCOS" },
  { key: "menopause" as const, title: "انقطاع الطمث", text: "الهبّات، النوم، المزاج، والعلاج الهرموني.", en: "Menopause" },
];

/* What the six-month program includes (Dr. Sara, Dec 12), modelled on the reference program page. */
const includes = [
  { t: "الاستشارة الأولى", d: `جلسة ${ar(SINGLE_MINUTES)} دقيقة لمراجعة تاريخك وأعراضك وأهدافك، وتقييم يسبقها.` },
  { t: "متابعات طبية منتظمة", d: `زيارات متابعة عن بُعد مدتها ${ar(SINGLE_MINUTES)} دقيقة خلال الستة أشهر، حسب ما تحدده الطبيبة لمتابعة التقدّم وتعديل الخطة.` },
  { t: "تواصل مستمر", d: "محادثة آمنة غير محدودة مع طبيبتك بين الزيارات." },
  { t: "إدارة الوصفات", d: "متابعة وصفاتك، بما فيها العلاج الهرموني وأدوية الوزن عند الحاجة." },
  { t: "تنسيق التحاليل", d: "ننسّق مع المختبرات لإجراء الفحوصات، ونراجع النتائج معك بخطوات واضحة." },
];

const steps = [
  { t: "احجزي موعدك", d: "اختاري اليوم والوقت من التقويم." },
  { t: "أجيبي على التقييم", d: "خمس دقائق، تصل الطبيبة قبل الموعد." },
  { t: "استشارتك مع د. سارة", d: "ثم متابعة كل شهر ومحادثة مباشرة." },
];

const faq = [
  { q: "كيف تتم الاستشارة؟", a: "عن بُعد عبر لاباس، بالمحادثة أو المكالمة، في الموعد الذي تختارينه." },
  { q: "ما الفرق بين الاستشارة الواحدة والبرنامج؟", a: `الاستشارة الواحدة زيارة ${ar(SINGLE_MINUTES)} دقيقة. البرنامج ستة أشهر: استشارة كل شهر ومحادثة مباشرة مع الطبيبة بين المواعيد.` },
  { q: "بدأت باستشارة واحدة، هل أقدر أرقّي للبرنامج؟", a: `نعم. خلال ${ar(UPGRADE_WINDOW_DAYS)} يوماً تُخصم قيمتها كاملة، وتدفعين ${arPrice(UPGRADE_REMAINDER)} ريال فقط.` },
  { q: "هل بياناتي سرّية؟", a: "نعم. لا يطّلع عليها غير طبيبتك." },
];

export default function WomensHealth() {
  const [design, setDesign] = useState(1);
  useEffect(() => {
    try {
      const q = Number(new URLSearchParams(window.location.search).get("design"));
      const saved = Number(localStorage.getItem("whDesign"));
      setDesign(q >= 1 && q <= 5 ? q : saved >= 1 && saved <= 5 ? saved : 1);
    } catch { /* ignore */ }
  }, []);
  const pickDesign = (n: number) => {
    setDesign(n);
    try {
      localStorage.setItem("whDesign", String(n));
      const u = new URL(window.location.href); u.searchParams.set("design", String(n)); window.history.replaceState({}, "", u.toString());
    } catch { /* ignore */ }
  };

  return (
    <div dir="rtl" className={s.page} data-design={design}>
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

      {/* ─── HERO: huge title, one line, one image, booking first ─── */}
      <section className={s.hero}>
        <div className={`${s.wrap} ${s.heroGrid}`}>
          <div className={s.heroTxt}>
            <span className={s.eyebrow}><span className={s.eyebrowDot} />د. سارة الشهري، استشارية صحة المرأة</span>
            <h1 className={s.heroH1}>
              صحة المرأة <span className={s.roseWord}>بين يديك</span>
            </h1>
            <p className={s.lead}>تكيّس المبايض، انقطاع الطمث، والهرمونات. استشارة عن بُعد في الموعد الذي يناسبك.</p>
            <div className={s.heroCtas}>
              <Link href={BOOK} className={s.heroBtn}>احجزي موعدك</Link>
              <a href="#plans" className={s.heroBtn2}>اختاري ما يناسبك</a>
            </div>
          </div>
          <div className={s.heroArt}>
            <HeroVisual design={design} />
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
          <h2 className={s.sh}>ما نعالجه</h2>
          <div className={s.focusGrid}>
            {focus.map((f) => (
              <Link key={f.key} href={`${BOOK}?plan=program&track=${f.key}`} className={s.focusCard}>
                <div className={s.focusImg}>
                  <FocusArt kind={f.key} />
                  <span className={s.focusTag}>{f.en}</span>
                </div>
                <div className={s.focusBody}>
                  <h3 className={s.focusTtl}>{f.title}</h3>
                  <p className={s.focusTxt}>{f.text}</p>
                  <span className={s.focusCta}>ابدئي هذا المسار ←</span>
                </div>
              </Link>
            ))}
          </div>
          <p className={s.ss} style={{ marginTop: 16 }}>وأيضاً اضطرابات الدورة، قصور المبيض المبكر، الغدة الدرقية، والاستعداد للحمل.</p>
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
            <p className={s.docRole}>استشارية الغدد الصمّاء التناسلية وصحة المرأة</p>
            <p className={s.docText}>كل استشاراتك معها مباشرة. تقرأ تقييمك قبل الموعد، وتتابع أرقامك في كل زيارة.</p>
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

      <div className={s.switcher} role="group" aria-label="نسخة التصميم">
        <span className={s.switcherLbl}>التصميم</span>
        {DESIGNS.map((d) => (
          <button key={d.n} type="button" className={`${s.switchBtn} ${design === d.n ? s.switchOn : ""}`} aria-pressed={design === d.n} onClick={() => pickDesign(d.n)} title={d.name}>{ar(d.n)}</button>
        ))}
        <span className={s.switcherName}>{DESIGNS.find((d) => d.n === design)?.name}</span>
      </div>

      <footer className={s.footer}>
        <span>لاباس</span>
        <span>الشروط والأحكام</span>
        <span>سياسة الخصوصية</span>
        <span>تواصل معنا</span>
      </footer>
    </div>
  );
}
