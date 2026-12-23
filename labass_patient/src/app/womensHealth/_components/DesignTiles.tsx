"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import t from "../tiles.module.css";
import { PROGRAM_PRICE, PROGRAM_MONTHLY_EQUIV, SINGLE_PRICE, SINGLE_MINUTES, FOLLOWUP_MINUTES, UPGRADE_WINDOW_DAYS, UPGRADE_REMAINDER, ar, arPrice } from "../_data/pricing";
import { BOOK, LICENCE, focus, ICONS, steps, faq, DOCTOR, LAB_MARKERS, type Track } from "../_data/content";
import { GUIDE } from "../_data/education";

/* Design 2 — البلاطات. Benchmarked on leading women's telehealth landing pages:
   a rotating outcome headline, a grid of symptom tiles (verb in ink, noun in colour),
   one dark full-bleed program block laid out as a bento, thin-rule FAQ, and a dark closing card.
   Labass branding only; the same facts and links as design 1. */

const ROTATE = ["الهبّات الساخنة", "الدورة غير المنتظمة", "تكيّس المبايض", "أعراض انقطاع الطمث", "النزيف الغزير", "تساقط الشعر"];

const TRUST = ["مرخّص من وزارة الصحة", "استشارية صحة المرأة", "١٠٠٪ عن بُعد", "محادثة غير محدودة مع الطبيبة", "تنسيق التحاليل مع المختبرات", "بياناتك لا يطّلع عليها غير طبيبتك"];

type Tone = "rose" | "green" | "teal" | "amber";
const BIG: { verb: string; noun: string; tone: Tone; track: Track; art: "sun" | "ring" | "wave" | "seed" }[] = [
  { verb: "خفّفي", noun: "الهبّات الساخنة", tone: "rose", track: "menopause", art: "sun" },
  { verb: "نظّمي", noun: "دورتك", tone: "green", track: "pcos", art: "ring" },
  { verb: "وازني", noun: "هرموناتك", tone: "teal", track: "hormonal", art: "wave" },
  { verb: "استعدّي", noun: "للحمل", tone: "amber", track: "pcos", art: "seed" },
];
const SMALL: { verb: string; noun: string; tone: Tone; track: Track }[] = [
  { verb: "نامي", noun: "بلا تعرّق ليلي", tone: "rose", track: "menopause" },
  { verb: "أوقفي", noun: "تساقط الشعر", tone: "teal", track: "hormonal" },
  { verb: "تحكّمي", noun: "بالوزن", tone: "green", track: "pcos" },
];
const TONE: Record<Tone, string> = { rose: t.toneRose, green: t.toneGreen, teal: t.toneTeal, amber: t.toneAmber };

function Art({ kind }: { kind: "sun" | "ring" | "wave" | "seed" }) {
  switch (kind) {
    case "sun":
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="64" r="26" fill="currentColor" opacity="0.9" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((d) => (
            <line key={d} x1="60" y1="18" x2="60" y2="30" stroke="currentColor" strokeWidth="5" strokeLinecap="round" transform={`rotate(${d} 60 64)`} opacity="0.55" />
          ))}
        </svg>
      );
    case "ring":
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="62" r="32" fill="none" stroke="currentColor" strokeWidth="9" opacity="0.28" />
          <path d="M60 30a32 32 0 0 1 32 32" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
          <circle cx="92" cy="62" r="7" fill="currentColor" />
        </svg>
      );
    case "wave":
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <path d="M14 70c12-26 24-26 36 0s24 26 36 0 14-22 20 0" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" opacity="0.9" />
          <path d="M14 88c12-26 24-26 36 0s24 26 36 0 14-22 20 0" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" opacity="0.3" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <path d="M60 24c22 10 30 34 24 58-24 6-48-6-56-30 10-14 20-24 32-28z" fill="currentColor" opacity="0.85" />
          <path d="M34 90c10-16 22-30 42-44" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
        </svg>
      );
  }
}

export default function DesignTiles() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((x) => (x + 1) % ROTATE.length), 2600);
    return () => clearInterval(id);
  }, []);

  return (
    <div dir="rtl" className={t.page}>
      {/* trust strip */}
      <div className={t.trust} aria-label="لماذا لاباس">
        <div className={t.trustTrack}>
          {[...TRUST, ...TRUST].map((x, k) => <span key={k} className={t.trustItem}>{x}</span>)}
        </div>
      </div>

      <div className={t.wrap}>
        <nav className={t.nav}>
          <Link href="/" className={t.brand}><span className={t.mark} /><span className={t.bname}>لاباس</span></Link>
          <div className={t.navLinks}>
            <a href="#program" className={t.navLink}>البرنامج</a>
            <a href="#plans" className={t.navLink}>الأسعار</a>
            <Link href="/womensHealth/guide" className={t.navLink}>الدليل</Link>
            <Link href={BOOK} className={t.navCta}>احجزي موعدك</Link>
          </div>
        </nav>
      </div>

      {/* ─── HERO: rotating outcome + symptom tiles ─── */}
      <header className={`${t.wrap} ${t.hero}`}>
        <h1 className={t.h1}>
          <span className={t.rotLine}>
            {/* every word is laid out in the same grid cell so the line keeps the tallest word's height and never shifts */}
            {ROTATE.map((w, k) => (
              <span key={w} className={`${t.rotWord} ${k === i ? t.rotOn : ""}`} aria-hidden={k !== i}>{w}</span>
            ))}
          </span>
          <span className={t.h1Fixed}>لها علاج يناسبك</span>
        </h1>
        <p className={t.heroSub}>رعاية مخصّصة تبدأ من هنا، مع {DOCTOR.name}، {DOCTOR.role}.</p>

        <div className={t.tiles}>
          {BIG.map((x) => (
            <Link key={x.noun} href={`${BOOK}?plan=program&track=${x.track}`} className={`${t.tile} ${t.tileBig} ${TONE[x.tone]}`}>
              <span className={t.tileLbl}>{x.verb} <em>{x.noun}</em></span>
              <span className={t.tileArrow} aria-hidden="true">‹</span>
              <span className={t.tileArt}><Art kind={x.art} /></span>
            </Link>
          ))}
          {SMALL.map((x) => (
            <Link key={x.noun} href={`${BOOK}?plan=program&track=${x.track}`} className={`${t.tile} ${t.tileSmall} ${TONE[x.tone]}`}>
              <span className={t.tileLbl}>{x.verb} <em>{x.noun}</em></span>
              <span className={t.tileArrow} aria-hidden="true">‹</span>
            </Link>
          ))}
          <a href="#feel" className={`${t.tile} ${t.tileSmall} ${t.tileAll}`}>
            <span className={t.tileLbl}>كل الأعراض</span>
            <span className={t.tileArrow} aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
            </span>
          </a>
        </div>
      </header>

      {/* ─── PROGRAM: dark bento ─── */}
      <section id="program" className={t.dark}>
        <div className={t.darkInner}>
          <span className={t.eyeLight}>برنامج الستة أشهر</span>
          <h2 className={t.darkH2}>ستة أشهر مع طبيبتك،<br /><em>بخطة على مقاسك</em></h2>
          <p className={t.darkSub}>استشارة أولى، متابعات منتظمة، محادثة مباشرة، وتنسيق التحاليل. كل ما تحتاجينه حتى تستقر أعراضك.</p>
          <div className={t.ctas}>
            <Link href={`${BOOK}?plan=program`} className={t.btnLight}>ابدئي البرنامج</Link>
            <a href="#plans" className={t.btnGhostLight}>الأسعار</a>
          </div>

          <div className={t.bento}>
            <div className={`${t.cell} ${t.cellWide}`}>
              <b className={t.cellTtl}>الاستشارة الأولى</b>
              <p className={t.cellTxt}>جلسة {ar(SINGLE_MINUTES)} دقيقة لمراجعة تاريخك وأعراضك وأهدافك، وتقييم يسبقها.</p>
            </div>
            <div className={`${t.cell} ${t.cellWide}`}>
              <b className={t.cellTtl}>متابعات طبية منتظمة</b>
              <p className={t.cellTxt}>جلسات متابعة عن بُعد مدتها {ar(FOLLOWUP_MINUTES)} دقيقة خلال الستة أشهر، حسب ما تحدده الطبيبة لمتابعة التقدّم وتعديل الخطة.</p>
            </div>

            <div className={`${t.cell} ${t.cellNum}`}>
              <span className={t.numLbl}>يعادل شهرياً</span>
              <span className={t.num}>{arPrice(PROGRAM_MONTHLY_EQUIV)}</span>
              <span className={t.numCur}>ريال</span>
              <p className={t.cellTxt}>برنامج الستة أشهر {arPrice(PROGRAM_PRICE)} ريال، يُدفع مرة واحدة.</p>
              <Link href={`${BOOK}?plan=program`} className={t.btnLightSm}>ابدئي البرنامج</Link>
            </div>
            <div className={`${t.cell} ${t.cellMarkers}`}>
              <b className={t.cellTtl}>تنسيق التحاليل</b>
              <p className={t.cellTxt}>ننسّق مع المختبرات لإجراء الفحوصات، ونراجع النتائج معك بخطوات واضحة.</p>
              <div className={t.markers} aria-label="أمثلة على التحاليل">
                {LAB_MARKERS.map((m) => <span key={m} className={t.marker}>{m}</span>)}
              </div>
              <span className={t.markersNote}>أمثلة فقط. الطبيبة تحدد التحاليل المناسبة لحالتك. الأسعار لا تشمل التحاليل.</span>
            </div>

            <div className={`${t.cell} ${t.cellHalf}`}>
              <b className={t.cellTtl}>تواصل مستمر</b>
              <p className={t.cellTxt}>محادثة آمنة غير محدودة مع طبيبتك بين الزيارات.</p>
            </div>
            <div className={`${t.cell} ${t.cellHalf}`}>
              <b className={t.cellTtl}>إدارة الوصفات</b>
              <p className={t.cellTxt}>متابعة وصفاتك، بما فيها العلاج الهرموني وأدوية الوزن عند الحاجة.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── WHAT DO YOU FEEL: three clusters on blush ─── */}
      <section id="feel" className={t.blush}>
        <div className={t.wrap}>
          <h2 className={t.h2}>ما الذي <em>تشعرين</em> به؟</h2>
          <p className={t.sub}>اختاري الأقرب لأعراضك، ويُحدَّد مسارك في الحجز. غير متأكدة؟ احجزي والطبيبة تحدّده معك.</p>
          <div className={t.clusters}>
            {focus.map((f) => (
              <Link key={f.key} href={`${BOOK}?plan=program&track=${f.key}`} className={t.cluster}>
                <span className={t.clusterIcon} aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">{ICONS[f.icon]}</svg>
                </span>
                <h3 className={t.clusterTtl}>{f.title}</h3>
                <p className={t.clusterTxt}>{f.text}</p>
                <span className={t.chips}>{f.chips.map((c) => <span key={c} className={t.chip}>{c}</span>)}</span>
                <span className={t.clusterCta}>ابدئي هذا المسار</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─── PLANS ─── */}
      <section id="plans" className={t.wrap}>
        <div className={t.plansHead}>
          <h2 className={t.h2}>اختاري <em>ما يناسبك</em></h2>
          <p className={t.sub}>سعر واحد واضح. الأسعار لا تشمل التحاليل ولا الأدوية.</p>
        </div>
        <div className={t.plans}>
          <div className={`${t.plan} ${t.planDark}`}>
            <span className={t.planTag}>الأكثر طلباً</span>
            <h3 className={t.planName}>برنامج ستة أشهر</h3>
            <div className={t.planPrice}><b>{arPrice(PROGRAM_PRICE)}</b><span>ريال</span></div>
            <p className={t.planNote}>يعادل {arPrice(PROGRAM_MONTHLY_EQUIV)} ريال شهرياً</p>
            <ul className={t.planList}>
              <li>استشارة أولى ومتابعات منتظمة خلال ستة أشهر</li>
              <li>محادثة غير محدودة مع د. سارة بين الزيارات</li>
              <li>إدارة الوصفات وتنسيق التحاليل</li>
            </ul>
            <Link href={`${BOOK}?plan=program`} className={t.btnLime}>ابدئي البرنامج</Link>
          </div>
          <div className={t.plan}>
            <h3 className={t.planName}>استشارة واحدة</h3>
            <div className={t.planPrice}><b>{arPrice(SINGLE_PRICE)}</b><span>ريال</span></div>
            <p className={t.planNote}>{ar(SINGLE_MINUTES)} دقيقة مع الطبيبة</p>
            <ul className={t.planList}>
              <li>تقييم قبل الموعد</li>
              <li>تقرير حالتك ودليلك</li>
              <li>تُخصم كاملة من البرنامج خلال {ar(UPGRADE_WINDOW_DAYS)} يوماً، فتدفعين {arPrice(UPGRADE_REMAINDER)} ريال فقط</li>
            </ul>
            <Link href={`${BOOK}?plan=single`} className={t.btnDark}>احجزي استشارة</Link>
          </div>
        </div>
      </section>

      {/* ─── CARE, PERSONALISED: light bento ─── */}
      <section className={t.wrap}>
        <h2 className={`${t.h2} ${t.center}`}>رعاية موثوقة،<br /><em>مخصّصة لك</em></h2>
        <div className={t.care}>
          <div className={`${t.careCard} ${t.careTall}`}>
            <h3 className={t.careTtl}>رعاية تناسب <em>جدولك</em></h3>
            <p className={t.careTxt}>لا زيارة عيادة. تختارين اليوم والوقت من التقويم، والمتابعة والمحادثة من جوّالك.</p>
            <Link href={BOOK} className={t.btnDarkSm}>احجزي موعدك</Link>
            <div className={t.careSteps}>
              {steps.map((st, k) => (
                <div key={st.t} className={t.careStep}><span className={t.careStepNum}>{ar(k + 1)}</span><b>{st.t}</b><span>{st.d}</span></div>
              ))}
            </div>
          </div>
          <div className={t.careCard}>
            <h3 className={t.careTtl}>بإشراف <em>استشارية</em></h3>
            <p className={t.careTxt}>{DOCTOR.name}، {DOCTOR.role}. الزمالة الكندية في الغدد الصماء التناسلية وصحة المرأة.</p>
            <a href="#doctor" className={t.btnDarkSm}>تعرّفي على الطبيبة</a>
          </div>
          <div className={t.careCard}>
            <h3 className={t.careTtl}>خطة مبنية على <em>الدليل</em></h3>
            <p className={t.careTxt}>هرمونية أو غير هرمونية حسب تاريخك الصحي، وتُقاس الاستجابة في كل متابعة.</p>
            <Link href="/womensHealth/guide" className={t.btnDarkSm}>الدليل التثقيفي</Link>
          </div>
          <div className={`${t.careCard} ${t.careWide}`}>
            <h3 className={t.careTtl}>تقييم <em>قبل الموعد</em></h3>
            <p className={t.careTxt}>خمس دقائق من جوّالك، تصل الطبيبة قبل الاستشارة فتبدأ الجلسة من حيث يجب، لا من الصفر.</p>
            <Link href={BOOK} className={t.btnDarkSm}>ابدئي التقييم</Link>
          </div>
        </div>
      </section>

      {/* ─── DOCTOR ─── */}
      <section id="doctor" className={t.wrap}>
        <div className={t.doctor}>
          <div className={t.docSide}>
            <span className={t.docAvatar}>س</span>
            <h2 className={t.docName}>{DOCTOR.name}</h2>
            <p className={t.docRole}>{DOCTOR.role}</p>
            <Link href={BOOK} className={t.btnLightSm}>احجزي موعدك</Link>
          </div>
          <div className={t.docBody}>
            <b className={t.docSub}>المؤهلات</b>
            <ul className={t.docList}>{DOCTOR.creds.map((c) => <li key={c}>{c}</li>)}</ul>
            <b className={t.docSub}>مجالات التخصص والاهتمام</b>
            <ul className={`${t.docList} ${t.docTwo}`}>{DOCTOR.areas.map((a) => <li key={a}>{a}</li>)}</ul>
            <p className={t.docTxt}>{DOCTOR.text}</p>
          </div>
        </div>
      </section>

      {/* ─── LEARN ─── */}
      <section className={t.learn}>
        <div className={t.wrap}>
          <h2 className={`${t.h2} ${t.center}`}>ما تحتاجين <em>معرفته</em></h2>
        </div>
        <div className={t.learnRow}>
          {GUIDE.map((g, k) => (
            <Link key={g.key} href="/womensHealth/guide" className={`${t.learnCard} ${t[`learn${k % 4}` as keyof typeof t]}`}>
              <span className={t.learnEn}>{g.en}</span>
              <span className={t.learnTtl}>{g.title}</span>
              <span className={t.learnMore}>اقرئي الدليل</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ─── FAQ ─── */}
      <section className={`${t.wrap} ${t.faq}`}>
        <h2 className={t.h2}>أسئلة <em>سريعة</em></h2>
        {faq.map((f) => (
          <details key={f.q} className={t.faqItem}>
            <summary className={t.faqQ}>{f.q}<span className={t.faqPlus} aria-hidden="true">+</span></summary>
            <p className={t.faqA}>{f.a}</p>
          </details>
        ))}
      </section>

      {/* ─── CLOSING CARD ─── */}
      <section className={t.wrap}>
        <div className={t.close}>
          <h2 className={t.closeTtl}>موعدك مع د. سارة<br /><em>على بعد دقائق</em></h2>
          <p className={t.closeTxt}>احجزي اليوم والوقت، أجيبي على التقييم، وابدئي.</p>
          <Link href={BOOK} className={t.btnLime}>احجزي موعدك</Link>
        </div>
      </section>

      <footer className={t.footer}>
        <span className={t.footLic}>{LICENCE}</span>
        <div className={t.footLinks}><span>الشروط والأحكام</span><span>سياسة الخصوصية</span><span>تواصل معنا</span></div>
        <span className={t.footCopy}>لاباس © ٢٠٢٦</span>
      </footer>
    </div>
  );
}
