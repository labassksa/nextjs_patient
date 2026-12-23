"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import s from "./womensHealth.module.css";
import { HeroGlow } from "./_components/Art";
import DesignTiles from "./_components/DesignTiles";
import { PROGRAM_PRICE, PROGRAM_MONTHLY_EQUIV, SINGLE_PRICE, SINGLE_MINUTES, UPGRADE_WINDOW_DAYS, ar, arPrice } from "./_data/pricing";
import { BOOK, LICENCE, HOOK, symptoms, focus, ICONS, includes, steps, faq, DOCTOR } from "./_data/content";

/* Two visual directions for review on staging: ?design=1|2 (remembered per browser).
   1 — الكلاسيكي: the approved centered typographic page.
   2 — البلاطات: benchmarked on leading women's telehealth sites; symptom tiles, dark bento program block, thin-rule FAQ. */
const DESIGNS = [
  { n: 1, name: "الكلاسيكي" },
  { n: 2, name: "البلاطات" },
] as const;
type DesignId = (typeof DESIGNS)[number]["n"];

export default function WomensHealth() {
  const [design, setDesign] = useState<DesignId>(1);
  useEffect(() => {
    try {
      const q = Number(new URLSearchParams(window.location.search).get("design"));
      const saved = Number(localStorage.getItem("whDesign"));
      const ok = (n: number): n is DesignId => DESIGNS.some((d) => d.n === n);
      setDesign(ok(q) ? q : ok(saved) ? saved : 1);
    } catch { /* ignore */ }
  }, []);
  const pickDesign = (n: DesignId) => {
    setDesign(n);
    try {
      localStorage.setItem("whDesign", String(n));
      const u = new URL(window.location.href); u.searchParams.set("design", String(n)); window.history.replaceState({}, "", u.toString());
    } catch { /* ignore */ }
  };

  const switcher = (
    <div className={s.switcher} role="group" aria-label="نسخة التصميم">
      <span className={s.switcherLbl}>التصميم</span>
      {DESIGNS.map((d) => (
        <button key={d.n} type="button" className={`${s.switchBtn} ${design === d.n ? s.switchOn : ""}`} aria-pressed={design === d.n} onClick={() => pickDesign(d.n)} title={d.name}>{ar(d.n)}</button>
      ))}
      <span className={s.switcherName}>{DESIGNS.find((d) => d.n === design)?.name}</span>
    </div>
  );

  if (design === 2) return <><DesignTiles />{switcher}</>;

  return (
    <div dir="rtl" className={s.page}>
      <div className={s.lic}>{LICENCE}</div>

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
          <span className={s.eyebrow}>{DOCTOR.name}، استشارية صحة المرأة</span>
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

      {/* ─── THREE CLUSTERS ─── */}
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
            <h2 className={s.sh}>{DOCTOR.name}</h2>
            <p className={s.docRole}>{DOCTOR.role}</p>
            <ul className={s.docCreds}>{DOCTOR.creds.map((c) => <li key={c}>{c}</li>)}</ul>
            <b className={s.docSubTtl}>مجالات التخصص والاهتمام</b>
            <ul className={s.docAreas}>{DOCTOR.areas.map((a) => <li key={a}>{a}</li>)}</ul>
            <p className={s.docText}>{DOCTOR.text}</p>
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

      {switcher}
    </div>
  );
}
