"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import s from "./womensHealth.module.css";
import AppointmentPicker, { formatSlot } from "./_components/AppointmentPicker";
import { GUIDE, MRS_EXPLAINER, REPORT_AND_GUIDE, PROGRAM_CONTENTS, WRITTEN_REVIEW_RULES } from "./_data/education";
import { PROGRAM_MONTHS, PROGRAM_PRICE, PROGRAM_CONSULTATIONS, PROGRAM_MONTHLY_EQUIV, SINGLE_PRICE, SINGLE_MINUTES, UPGRADE_WINDOW_DAYS, UPGRADE_REMAINDER, ar, arPrice } from "./_data/pricing";

const BOOK = "/womensHealth/subscribe";

const focus = [
  {
    key: "pcos",
    title: "تكيّس المبايض",
    en: "PCOS",
    img: "/images/womensHealth/pcos.jpg",
    text: "واحدة من كل عشر نساء. اضطراب الدورة، زيادة الشعر أو حب الشباب، تغيّر الوزن، وصعوبة الحمل. خطة حسب أولوياتك: الدورة، البشرة والشعر، الصحة الأيضية، أو الخصوبة.",
    chips: ["تنظيم الدورة", "الشعر والبشرة", "الوزن والسكر", "الاستعداد للحمل"],
    track: "pcos",
  },
  {
    key: "menopause",
    title: "انقطاع الطمث وما حوله",
    en: "Perimenopause & Menopause",
    img: "/images/womensHealth/menopause.jpg",
    text: "هبّات ساخنة، اضطراب النوم، تغيّر المزاج، جفاف، أو آلام مفاصل. نقيس أعراضك بمقياس MRS قبل العلاج وبعده، ونختار معك الخيار الهرموني أو غير الهرموني الأنسب.",
    chips: ["قياس الأعراض MRS", "علاج هرموني آمن", "خيارات غير هرمونية", "صحة العظام"],
    track: "menopause",
  },
];

const others = [
  { ar: "اضطرابات الدورة وغزارة النزيف", en: "Menstrual disorders" },
  { ar: "قصور المبيض المبكر", en: "Premature ovarian insufficiency" },
  { ar: "أعراض ما قبل الدورة", en: "PMS / PMDD" },
  { ar: "اضطرابات الغدة الدرقية", en: "Thyroid disorders" },
  { ar: "إفراز الحليب وارتفاع البرولاكتين", en: "Hyperprolactinemia" },
  { ar: "الاستعداد للحمل والخصوبة", en: "Preconception & fertility" },
  { ar: "هشاشة العظام وصحّة العظام", en: "Bone health" },
  { ar: "زيادة الشعر وحب الشباب الهرموني", en: "Hyperandrogenism" },
];

const steps = [
  { t: "احجزي واختاري مسارك", d: "تكيّس المبايض، انقطاع الطمث، أو صحة المرأة والهرمونات." },
  { t: "تقييم ٥–٧ دقائق", d: "أسئلة قصيرة تُحفظ تلقائياً، والتفاصيل تظهر فقط عند الحاجة." },
  { t: "اختاري موعدك", d: "من التقويم، ويصلك تأكيد واتساب لك وللطبيبة." },
  { t: "استشارتك الأولى", d: "٣٠ دقيقة مع د. سارة، وملخّصك الطبي أمامها قبل الموعد." },
  { t: "تقريرك ودليلك", d: "تقرير حالتك في صفحة واحدة ودليل تثقيفي حسب حالتك." },
  { t: "متابعة كل شهر", d: "إعادة قياس الأعراض ورسم بياني لتقدّمك، ومحادثة مباشرة بين المواعيد." },
];

const faq = [
  { q: "كيف تتم الاستشارة؟", a: "عبر تطبيق أو موقع لاباس بالمحادثة أو المكالمة مع د. سارة الشهري. ما تحتاجين تزورين عيادة، وتختارين موعدك من التقويم." },
  { q: "ما الفرق بين الاستشارة الواحدة والبرنامج؟", a: `الاستشارة الواحدة (${arPrice(SINGLE_PRICE)} ريال) زيارة ${ar(SINGLE_MINUTES)} دقيقة مع تقرير ودليل. البرنامج (${arPrice(PROGRAM_PRICE)} ريال لـ${ar(PROGRAM_MONTHS)} أشهر) يشمل استشارة كل شهر، ومحادثة مباشرة مع الطبيبة بين المواعيد، وقياس الأعراض، ومراجعة التحاليل كتابياً.` },
  { q: "بدأت باستشارة واحدة، هل أقدر أرقّي للبرنامج؟", a: `نعم. إذا اشتركتِ خلال ${ar(UPGRADE_WINDOW_DAYS)} يوماً من الاستشارة تُخصم الـ${arPrice(SINGLE_PRICE)} ريال كاملة، وتدفعين ${arPrice(UPGRADE_REMAINDER)} ريال فقط.` },
  { q: "هل يناسبني البرنامج إذا عندي تكيّس مبايض؟", a: "نعم، تكيّس المبايض مسار أساسي في البرنامج: تقييم التشخيص والصحة الأيضية، خطة حسب أهم ٣ أولويات لك، ومتابعة الاستجابة كل شهر." },
  { q: "هل لازم آخذ علاج هرموني؟", a: "لا. الاستشارة أولاً، والطبيبة تقرّر معك إذا كان العلاج الهرموني مناسباً أو إذا فيه خيارات أخرى أنسب لتاريخك الصحي." },
  { q: "هل بياناتي سرّية؟", a: "نعم. إجاباتك تُحفظ في ملفك الطبي بصلاحيات وصول محددة، ولا يطّلع عليها غير فريقك الطبي. الأسئلة الحسّاسة اختيارية." },
  { q: "هل الأسعار تشمل التحاليل والأدوية؟", a: "لا. الأسعار لا تشمل التحاليل ولا الأدوية. الوصفة الإلكترونية وتوصيل الدواء عبر خدمات لاباس الحالية." },
];

export default function WomensHealth() {
  const [slot, setSlot] = useState<string | null>(null);
  const [guide, setGuide] = useState(GUIDE[0].key);
  const g = GUIDE.find((x) => x.key === guide) ?? GUIDE[0];

  return (
    <div dir="rtl" className={s.page}>
      <div className={s.lic}>شركة سعودية مرخّصة من وزارة الصحة &middot; ترخيص رقم 1400055938</div>

      <div className={s.wrap}>
        <nav className={s.nav}>
          <Link href="/" className={s.brand}><div className={s.mark} /><span className={s.bname}>لاباس</span></Link>
          <div className={s.navLinks}>
            <a href="#plans" className={s.navLink}>الأسعار</a>
            <a href="#guide" className={s.navLink}>الدليل التثقيفي</a>
            <Link href={BOOK} className={s.navCta}>احجزي الآن</Link>
          </div>
        </nav>
      </div>

      {/* ─── HERO ─── */}
      <section className={s.hero}>
        <div className={`${s.wrap} ${s.heroGrid}`}>
          <div className={s.heroTxt}>
            <span className={s.eyebrow}><span className={s.eyebrowDot} />صحة المرأة · د. سارة الشهري</span>
            <h1 className={s.heroH1}>
              صحة المرأة <span className={s.roseWord}>بين يديك</span>
              <br />
              من بيتك، مع استشارية مختصّة
            </h1>
            <p className={s.lead}>
              تكيّس المبايض، انقطاع الطمث، اضطرابات الدورة والهرمونات. تقييم منظّم قبل الزيارة، استشارة كل شهر، ومحادثة مباشرة مع د. سارة بين المواعيد.
            </p>
            <div className={s.heroCtas}>
              <Link href={`${BOOK}?plan=program`} className={s.heroBtn}>ابدئي البرنامج · {arPrice(PROGRAM_PRICE)} ريال</Link>
              <Link href={`${BOOK}?plan=single`} className={s.heroBtn2}>استشارة واحدة · {arPrice(SINGLE_PRICE)} ريال</Link>
            </div>
            <div className={s.badges}>
              <span className={s.badge}><span className={s.badgeDot} />كل الاستشارات مع الطبيبة</span>
              <span className={s.badge}><span className={s.badgeDot} />موعد من التقويم وتأكيد واتساب</span>
              <span className={s.badge}><span className={s.badgeDot} />خصوصية تامّة</span>
            </div>
          </div>
          <div className={s.heroArt}>
            <div className={s.heroImgWrap}>
              <Image src="/images/womensHealth/hero.jpg" alt="امرأة مبتسمة في ضوء الشمس" width={560} height={700} className={s.heroImg} priority />
              <div className={`${s.float} ${s.float1}`}><b>تكيّس المبايض</b><span>مسار كامل</span></div>
              <div className={`${s.float} ${s.float2}`}><b>انقطاع الطمث</b><span>قياس MRS</span></div>
              <div className={`${s.float} ${s.float3}`}><i /><b>محادثة مباشرة</b><span>مع د. سارة</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── STATS ─── */}
      <div className={s.stats}>
        <div className={s.stat}><b className={s.statNum}>{ar(PROGRAM_CONSULTATIONS)}</b><span className={s.statLbl}>استشارات في {ar(PROGRAM_MONTHS)} أشهر · واحدة كل شهر</span></div>
        <div className={s.stat}><b className={s.statNum}>مباشر</b><span className={s.statLbl}>تواصل مع الطبيبة عبر المحادثة</span></div>
        <div className={s.stat}><b className={s.statNum}>تقرير</b><span className={s.statLbl}>حالتك ودليلك بعد كل زيارة أولى</span></div>
        <div className={s.stat}><b className={s.statNum}>واتساب</b><span className={s.statLbl}>تأكيد الموعد وتذكير قبله بـ٢٤ ساعة</span></div>
      </div>

      {/* ─── FOCUS: PCOS + MENOPAUSE ─── */}
      <section className={s.blk}>
        <div className={s.wrap}>
          <h2 className={s.sh}>حالتان شائعتان، ومسار كامل لكل منهما</h2>
          <p className={s.ss}>تكيّس المبايض وانقطاع الطمث هما أكثر ما يراجع فيه عيادات الهرمونات. لكل منهما أسئلة تخصصية، ومقياس للأعراض، وخطة علاجية تُقاس بالأرقام.</p>
          <div className={s.focusGrid}>
            {focus.map((f) => (
              <article key={f.key} className={s.focusCard}>
                <div className={s.focusImg}>
                  <Image src={f.img} alt={f.title} width={600} height={520} />
                  <span className={s.focusTag}>{f.en}</span>
                </div>
                <div className={s.focusBody}>
                  <h3 className={s.focusTtl}>{f.title}</h3>
                  <p className={s.focusTxt}>{f.text}</p>
                  <div className={s.chips}>{f.chips.map((c) => <span key={c} className={s.chip}>{c}</span>)}</div>
                  <Link href={`${BOOK}?plan=program&track=${f.track}`} className={s.focusCta}>ابدئي مسار {f.title} ←</Link>
                </div>
              </article>
            ))}
          </div>
          <div className={s.others}>
            <b className={s.othersTtl}>وأيضاً في مسار صحة المرأة والهرمونات:</b>
            <ul className={s.conds}>
              {others.map((c) => <li key={c.en} className={s.cond}>{c.ar}<small className={s.condEn}>{c.en}</small></li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* ─── BAND ─── */}
      <section className={s.band}>
        <Image src="/images/womensHealth/flowers.jpg" alt="" fill sizes="100vw" className={s.bandImg} />
        <div className={s.bandOverlay} />
        <div className={`${s.wrap} ${s.bandIn}`}>
          <h2 className={s.bandTtl}>معلوماتك تكون جاهزة قبل ما تبدأ الزيارة</h2>
          <p className={s.bandTxt}>تعبّين الجزء الأساسي في ٥–٧ دقائق، ويصل الطبيبة ملخّص في صفحة واحدة: درجة المقياس، أهم ٣ أعراض، والتنبيهات السريرية. فيصير وقت الاستشارة للنقاش واتخاذ القرار.</p>
        </div>
      </section>

      {/* ─── HOW ─── */}
      <section className={`${s.blk} ${s.blkSoft}`}>
        <div className={s.wrap}>
          <h2 className={s.sh}>رحلتك في البرنامج</h2>
          <p className={s.ss}>ست خطوات، من الحجز إلى المتابعة الشهرية.</p>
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

      {/* ─── DOCTOR + CHAT ─── */}
      <section className={s.blk}>
        <div className={`${s.wrap} ${s.doc}`}>
          <div className={s.docImgWrap}>
            <div className={s.docCardArt} aria-hidden="true">
              <div className={s.docAvatar}>س</div>
              <b className={s.docCardName}>د. سارة الشهري</b>
              <span className={s.docCardRole}>استشارية الغدد الصمّاء التناسلية وصحة المرأة</span>
              <div className={s.docCardRows}>
                <span><i />استشارة كل شهر</span>
                <span><i />محادثة مباشرة بين المواعيد</span>
                <span><i />تقرير حالتك بعد الزيارة الأولى</span>
              </div>
            </div>
            <div className={s.chatBubble}>
              <div className={s.chatMsg}>د. سارة، الهبّات قلّت كثير بعد تعديل الجرعة، بس النوم لسا متقطّع.</div>
              <div className={`${s.chatMsg} ${s.chatMe}`}>ممتاز. نكمل على نفس الجرعة، وبنراجع النوم في موعد الشهر الجاي. أرسلي لي تحليل الغدة لما يجهز.</div>
            </div>
          </div>
          <div>
            <h2 className={s.sh}>طبيبتك: د. سارة الشهري</h2>
            <p className={s.docRole}>استشارية الغدد الصمّاء التناسلية وصحة المرأة</p>
            <p className={s.docText}>كل استشاراتك مع د. سارة مباشرة. تقرأ ملخّصك قبل الموعد، وتبني معك خطّة تناسب مرحلتك، وتتابع الأرقام في كل زيارة: درجة الأعراض، انتظام الدورة، والهدف العلاجي.</p>
            <p className={s.docText}>وبين المواعيد، في البرنامج، تتواصلين معها مباشرة عبر المحادثة لمراجعة نتائج التحاليل التي طلبتها، بدون انتظار الموعد.</p>
            <ul className={s.docList}>
              <li>ملخّص طبي يصلها قبل الموعد، والتنبيهات في أعلاه</li>
              <li>تقرير حالتك في صفحة واحدة بعد الزيارة الأولى</li>
              <li>رسم بياني لتقدّمك يظهر لكِ وللطبيبة</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ─── PLANS ─── */}
      <section id="plans" className={`${s.blk} ${s.blkRose}`}>
        <div className={s.wrap}>
          <h2 className={s.sh}>اختاري طريقة البداية</h2>
          <p className={s.ss}>سعر إطلاق لفترة محدودة. الأسعار لا تشمل التحاليل ولا الأدوية.</p>
          <div className={s.plans}>
            <div className={`${s.plan} ${s.planFeatured}`}>
              <div className={s.planHead}>
                <h3 className={s.planName}>برنامج صحة المرأة</h3>
                <span className={s.save}>الأكثر طلباً</span>
              </div>
              <div className={s.consults}><b className={s.consultsNum}>{ar(PROGRAM_MONTHS)}</b><span className={s.consultsLbl}>أشهر · استشارة كل شهر</span></div>
              <div className={s.price}>{arPrice(PROGRAM_PRICE)}<small className={s.priceUnit}>ريال · يعادل {arPrice(PROGRAM_MONTHLY_EQUIV)} ريال شهرياً</small></div>
              <ul className={s.features}>
                <li>{ar(PROGRAM_CONSULTATIONS)} استشارات مع د. سارة الشهري</li>
                <li>تواصل مباشر مع الطبيبة عبر المحادثة بين المواعيد</li>
                <li>تقرير حالتك ودليلك التثقيفي</li>
                <li>قياس الأعراض ورسم بياني للتقدّم في كل متابعة</li>
                <li>مراجعة نتائج التحاليل كتابياً خلال ٢–٣ أيام عمل</li>
                <li>وصفة إلكترونية وتوصيل الدواء عبر لاباس</li>
              </ul>
              <Link href={`${BOOK}?plan=program`} className={s.planCta}>ابدئي البرنامج</Link>
              <p className={s.planFine}>صالح لـ{ar(PROGRAM_MONTHS + 1)} أشهر من تاريخ الاشتراك.</p>
            </div>
            <div className={s.plan}>
              <div className={s.planHead}><h3 className={s.planName}>استشارة واحدة</h3></div>
              <div className={s.consults}><b className={s.consultsNum}>{ar(SINGLE_MINUTES)}</b><span className={s.consultsLbl}>دقيقة مع الطبيبة</span></div>
              <div className={s.price}>{arPrice(SINGLE_PRICE)}<small className={s.priceUnit}>ريال · بدون اشتراك</small></div>
              <ul className={s.features}>
                <li>تقييم طبّي كامل قبل الموعد</li>
                <li>تقرير حالتك ودليلك التثقيفي</li>
                <li>خطة علاجية مختصرة</li>
                <li>وصفة إلكترونية عند الحاجة</li>
              </ul>
              <Link href={`${BOOK}?plan=single`} className={`${s.planCta} ${s.planCtaGhost}`}>احجزي استشارة</Link>
              <div className={s.upgrade}>
                <b>تحوّلين للبرنامج لاحقاً؟</b> خلال {ar(UPGRADE_WINDOW_DAYS)} يوماً من الاستشارة تُخصم الـ{arPrice(SINGLE_PRICE)} ريال كاملة، وتدفعين {arPrice(UPGRADE_REMAINDER)} ريال فقط.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── CALENDAR ─── */}
      <section className={s.blk}>
        <div className={`${s.wrap} ${s.calGrid}`}>
          <div>
            <h2 className={s.sh}>اختاري موعدك الآن</h2>
            <p className={s.ss}>اختاري اليوم والوقت المناسبين، وأكملي التقييم القصير. بعد الدفع يصلك تأكيد الموعد عبر واتساب، وتستلم الطبيبة الموعد وملخّصك.</p>
            <ul className={s.calList}>
              <li>مواعيد السبت إلى الخميس، صباحاً ومساءً</li>
              <li>تذكير قبل الموعد بـ{ar(24)} ساعة</li>
              <li>إعادة الجدولة من حسابك</li>
            </ul>
          </div>
          <div className={s.calCard}>
            <AppointmentPicker value={slot} onChange={setSlot} />
            <Link href={slot ? `${BOOK}?plan=program&slot=${encodeURIComponent(slot)}` : BOOK} className={`${s.calCta} ${slot ? "" : s.calCtaDim}`} aria-disabled={!slot}>
              {slot ? `أكملي الحجز · ${formatSlot(slot)}` : "اختاري اليوم والوقت للمتابعة"}
            </Link>
          </div>
        </div>
      </section>

      {/* ─── FROM THE CLINIC PROPOSAL: MRS, REPORT, PROGRAM CONTENTS ─── */}
      <section id="guide" className={`${s.blk} ${s.blkSoft}`}>
        <div className={s.wrap}>
          <h2 className={s.sh}>الدليل التثقيفي</h2>
          <p className={s.ss}>من وثيقة د. سارة الشهري: كيف نقيس أعراضك، ماذا تستلمين بعد الاستشارة، وما يشمله البرنامج حسب حالتك.</p>

          <div className={s.eduGrid}>
            <div className={s.eduCard}>
              <b className={s.eduTtl}>{MRS_EXPLAINER.title}</b>
              <p className={s.eduTxt}>{MRS_EXPLAINER.intro}</p>
              <ul className={s.eduList}>
                {MRS_EXPLAINER.items.map((it) => <li key={it.domain}><b>{it.domain}:</b> {it.list}</li>)}
              </ul>
              <p className={s.eduTxt}>{MRS_EXPLAINER.scoring} <b>التوقيت:</b> {MRS_EXPLAINER.timing}</p>
              <figure className={s.mrsFig} aria-label="مثال على تقدّم درجة المقياس عبر المتابعات">
                <figcaption className={s.mrsCap}>مثال من الوثيقة: درجة MRS من {ar(MRS_EXPLAINER.max)}</figcaption>
                <div className={s.mrsBars} role="img" aria-label={MRS_EXPLAINER.example.map((e) => `${e.label}: ${e.score} من ${MRS_EXPLAINER.max}`).join("، ")}>
                  {MRS_EXPLAINER.example.map((e) => (
                    <div key={e.label} className={s.mrsRow}>
                      <span className={s.mrsLbl}>{e.label}</span>
                      <span className={s.mrsTrack}><span className={s.mrsFill} style={{ width: `${Math.round((e.score / MRS_EXPLAINER.max) * 100)}%` }} /></span>
                      <span className={s.mrsVal}>{ar(e.score)}</span>
                    </div>
                  ))}
                </div>
              </figure>
              <p className={s.eduNote}>{MRS_EXPLAINER.note}</p>
            </div>

            <div className={s.eduCol}>
              <div className={s.eduCard}>
                <b className={s.eduTtl}>{REPORT_AND_GUIDE.title}</b>
                <p className={s.eduTxt}>{REPORT_AND_GUIDE.intro}</p>
                <div className={s.eduTwo}>
                  <div><small className={s.eduSub}>التقرير (صفحة واحدة)</small><ul className={s.eduList}>{REPORT_AND_GUIDE.report.map((x) => <li key={x}>{x}</li>)}</ul></div>
                  <div><small className={s.eduSub}>الدليل التثقيفي</small><ul className={s.eduList}>{REPORT_AND_GUIDE.guide.map((x) => <li key={x}>{x}</li>)}</ul></div>
                </div>
              </div>
              <div className={s.eduCard}>
                <b className={s.eduTtl}>{WRITTEN_REVIEW_RULES.title}</b>
                <ul className={s.eduList}>{WRITTEN_REVIEW_RULES.items.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            </div>
          </div>

          <h3 className={s.eduH3}>ما يشمله البرنامج حسب حالتك</h3>
          <div className={s.progGrid}>
            {PROGRAM_CONTENTS.map((p) => (
              <div key={p.title} className={s.progCard}>
                <b className={s.progTtl}>{p.title}</b>
                <ul className={s.eduList}>{p.items.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            ))}
          </div>

          <h3 className={s.eduH3}>دليل حسب الحالة</h3>
          <p className={s.ss}>معلومات مبنية على الأدلة، ونصائح عملية، ومتى تطلبين مساعدة. الدليل الكامل حسب حالتك يصلك بعد الاستشارة الأولى، ولا يغني عن الخطة الفردية.</p>
          <div className={s.tabs} role="tablist">
            {GUIDE.map((t) => (
              <button key={t.key} role="tab" aria-selected={guide === t.key} className={`${s.tab} ${guide === t.key ? s.tabOn : ""}`} onClick={() => setGuide(t.key)}>{t.title}</button>
            ))}
          </div>
          <div className={s.guide}>
            <p className={s.guideIntro}>{g.intro}</p>
            <div className={s.guideGrid}>
              {g.blocks.map((b) => (
                <div key={b.title} className={s.guideCard}>
                  <b className={s.guideTtl}>{b.title}</b>
                  <ul className={s.guideList}>{b.items.map((it) => <li key={it}>{it}</li>)}</ul>
                </div>
              ))}
              <div className={`${s.guideCard} ${s.guideUrgent}`}>
                <b className={s.guideTtl}>متى تطلبين مساعدة طبية بدون انتظار الموعد</b>
                <ul className={s.guideList}>{g.urgent.map((it) => <li key={it}>{it}</li>)}</ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── FAQ ─── */}
      <section className={s.blk}>
        <div className={`${s.wrap} ${s.faq}`}>
          <h2 className={s.sh}>عندك سؤال؟</h2>
          {faq.map((f) => (
            <details key={f.q} className={s.faqItem}>
              <summary className={s.faqQ}>{f.q}</summary>
              <p className={s.faqA}>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ─── CTA ─── */}
      <section className={s.cta}>
        <div className={s.wrap}>
          <h3 className={s.ctaTtl}>جاهزة تبدئين؟ موعدك مع د. سارة على بعد دقائق.</h3>
          <div className={s.ctaBtns}>
            <Link href={`${BOOK}?plan=program`} className={s.ctaBtn}>ابدئي البرنامج</Link>
            <Link href={`${BOOK}?plan=single`} className={s.ctaBtn2}>استشارة واحدة · {arPrice(SINGLE_PRICE)} ريال</Link>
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
