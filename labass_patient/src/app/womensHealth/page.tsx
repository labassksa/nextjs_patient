"use client";

import { useState } from "react";
import Link from "next/link";
import s from "./womensHealth.module.css";

const SUBSCRIBE_HREF = "/womensHealth/subscribe";

const icons: Record<string, JSX.Element> = {
  flash: <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1-3.6 2.2-4.8.3 1.6 1.1 2.6 2.3 3C11 8.5 11 6 12 3z" />,
  sweat: (
    <>
      <path d="M12 3.5s-5.5 6.2-5.5 10a5.5 5.5 0 0 0 11 0c0-3.8-5.5-10-5.5-10z" />
      <path d="M9.5 14a2.5 2.5 0 0 0 2.5 2.5" />
    </>
  ),
  sleep: (
    <>
      <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" />
      <path d="M15 4h3l-3 3.5h3" />
    </>
  ),
  dry: (
    <>
      <path d="M12 4s-5 5.6-5 9.2a5 5 0 0 0 7.6 4.3" />
      <path d="M15.8 14.8c.1-.5.2-1 .2-1.6C16 11 14.5 8.4 13.2 6.6" />
      <path d="M4 4l16 16" />
    </>
  ),
  intim: (
    <>
      <path d="M12 19.5s-7.5-4.4-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.6-7.5 10-7.5 10z" />
      <path d="M12 7v4l-1.5 2" />
    </>
  ),
  joint: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M10 9.5 6 3.5M14 14.5l4 6" />
      <path d="M4.5 12h1.5M18 12h1.5M12 4.5V6M12 18v1.5" />
    </>
  ),
};

const symptoms = [
  { icon: "flash", title: "هبّات ساخنة", text: "حرارة مفاجئة في الوجه والصدر." },
  { icon: "sweat", title: "تعرّق", text: "خصوصاً بالليل." },
  { icon: "sleep", title: "اضطرابات النوم", text: "أرق واستيقاظ متكرّر." },
  { icon: "dry", title: "جفاف مهبلي", text: "حكّة وانزعاج يومي." },
  { icon: "intim", title: "آلام أثناء العلاقة", text: "نتيجة الجفاف ورقّة الأنسجة." },
  { icon: "joint", title: "آلام المفاصل", text: "تيبّس وألم متكرّر." },
];

const conditions = [
  { ar: "ما قبل انقطاع الطمث وسنّ انقطاع الطمث", en: "Perimenopause & Menopause", focus: true },
  { ar: "اضطرابات الدورة وتكيّس المبايض", en: "Menstrual Disorders & PCOS" },
  { ar: "قصور المبيض المبكر", en: "Premature Ovarian Insufficiency" },
  { ar: "هشاشة العظام وصحّة العظام", en: "Osteoporosis & Bone Health" },
  { ar: "الهرمونات المرتبطة بالخصوبة", en: "Reproductive Hormonal Disorders" },
  { ar: "اضطرابات الغدة الدرقية", en: "Thyroid Disorders" },
];

const steps = [
  { title: "أجيبي على التقييم", text: "أسئلة عن صحّتك وأعراضك وتاريخك الطبّي، تقرأها الطبيبة قبل الاستشارة." },
  { title: "اختاري باقتك", text: "شهر أو ٣ شهور، حسب المتابعة اللي تحتاجينها." },
  { title: "استشارتك الأولى", text: "مع د. سارة بالمحادثة أو المكالمة. تشرحين وضعك وتطلعين بخطّة واضحة." },
  { title: "متابعة كل شهر", text: "استشارات منتظمة لمراجعة الأعراض وتعديل الخطّة." },
];

const faqItems = [
  { q: "كيف تتم الاستشارة؟", a: "عن طريق تطبيق أو موقع لاباس، بالمحادثة أو المكالمة مع د. سارة الشهري. ما تحتاجين تزورين عيادة." },
  { q: "هل لازم آخذ علاج هرموني؟", a: "لا. الاستشارة أولاً، والطبيبة تقرّر معك إذا كان العلاج الهرموني مناسباً أو إذا فيه خيارات أخرى أنسب لحالتك." },
  { q: "هل العلاج الهرموني آمن؟", a: "للسيدات الأصحّاء تحت سن ٦٠، أو خلال ١٠ سنوات من انقطاع الطمث، فوائده غالباً أكبر من مخاطره. الطبيبة تراجع تاريخك الصحّي قبل أي وصفة." },
  { q: "دورتي ما زالت تجي، هل البرنامج يناسبني؟", a: "نعم، أعراض مرحلة ما قبل انقطاع الطمث تبدأ وأنتِ ما زلتِ تحيضين." },
  { q: "هل الاستشارة سرّية؟", a: "نعم. بياناتك محميّة ولا يطّلع عليها غير فريقك الطبّي." },
];

export default function WomensHealth() {
  const [selectedPlan, setSelectedPlan] = useState<"monthly" | "quarterly">("quarterly");

  return (
    <div dir="rtl" className={s.page}>
      {/* ─── LICENSE TAG ─── */}
      <div className={s.lic}>شركة سعودية مرخّصة من وزارة الصحة &middot; ترخيص رقم 1400055938</div>

      {/* ─── NAV ─── */}
      <div className={s.wrap}>
        <nav className={s.nav}>
          <Link href="/" className={s.brand}>
            <div className={s.mark} />
            <span className={s.bname}>لاباس</span>
          </Link>
          <Link href={SUBSCRIBE_HREF} className={s.navCta}>اشتركي</Link>
        </nav>
      </div>

      {/* ─── HERO ─── */}
      <section className={s.hero}>
        <div className={`${s.wrap} ${s.heroGrid}`}>
          <div>
            <span className={s.eyebrow}><span className={s.eyebrowDot} />صحة المرأة</span>
            <h1 className={s.heroH1}>
              استشيري طبيبة مختصّة <span className={s.dim}>في الهرمونات وانقطاع الطمث</span>
              <br />
              من بيتك
            </h1>
            <p className={s.lead}>
              هبّات ساخنة، أرق، جفاف أو آلام؟ تابعي حالتك مع د. سارة الشهري عبر استشارات منتظمة، بخطّة تناسبك وبخصوصية تامّة.
            </p>
            <div className={s.badges}>
              <span className={s.badge}><span className={s.badgeDot} />كل الاستشارات مع طبيبة</span>
              <span className={s.badge}><span className={s.badgeDot} />محادثة أو مكالمة</span>
              <span className={s.badge}><span className={s.badgeDot} />خصوصية تامّة</span>
            </div>
            <Link href={SUBSCRIBE_HREF} className={s.heroBtn}>اشتركي الآن ←</Link>
            <p className={s.rxLine}>
              عند الحاجة، تصف الطبيبة العلاج الهرموني (<span className={s.lat}>Estradiol</span>) عن طريق الفم أو الجلد.
            </p>
          </div>
          <div className={s.docCard}>
            <div className={s.docHead}>
              <div className={s.avatar} aria-hidden="true">س</div>
              <div>
                <b className={s.docName}>د. سارة الشهري</b>
                <span className={s.docRole}>الغدد الصمّاء والهرمونات عند المرأة</span>
              </div>
            </div>
            <div className={s.row}><span className={s.rowLbl}>الاستشارة</span><b className={s.rowVal}>محادثة أو مكالمة</b></div>
            <div className={s.row}><span className={s.rowLbl}>عدد الاستشارات</span><b className={s.rowVal}>٣ شهرياً</b></div>
            <div className={s.row}><span className={s.rowLbl}>قبل أول استشارة</span><b className={s.rowVal}>تقييم طبّي قصير</b></div>
            <div className={s.row}><span className={s.rowLbl}>الخصوصية</span><b className={s.ok}>سرّية تامّة</b></div>
          </div>
        </div>
      </section>

      {/* ─── STATS STRIP ─── */}
      <div className={s.stats}>
        <div className={s.stat}><b className={s.statNum}>٣</b><span className={s.statLbl}>استشارات شهرياً مع الطبيبة</span></div>
        <div className={s.stat}><b className={s.statNum}>طبيبة</b><span className={s.statLbl}>مختصّة في هرمونات المرأة</span></div>
        <div className={s.stat}><b className={s.statNum}>من بيتك</b><span className={s.statLbl}>بدون زيارة عيادة</span></div>
      </div>

      {/* ─── DOCTOR ─── */}
      <section className={s.blk}>
        <div className={`${s.wrap} ${s.doc}`}>
          <div>
            <h2 className={s.sh}>طبيبتك: د. سارة الشهري</h2>
            <p className={s.docText}>
              كل استشاراتك في البرنامج تكون مع د. سارة مباشرة. تسمع منك، تراجع تقييمك وتاريخك الصحّي، وتبني معك خطّة تناسب مرحلتك.
            </p>
            <p className={s.docText}>وتتابع معك كل شهر: كيف صار نومك؟ هل خفّت الأعراض؟ وهل الخطّة تحتاج تعديل؟</p>
          </div>
          <ul className={s.conds}>
            {conditions.map((c) => (
              <li key={c.en} className={s.cond}>
                {c.ar}
                <small className={s.condEn}>{c.en}</small>
                {c.focus && <span className={s.condTag}>محور هذا البرنامج</span>}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ─── SYMPTOMS ─── */}
      <section className={`${s.blk} ${s.blkSoft}`}>
        <div className={s.wrap}>
          <h2 className={s.sh}>متى تحتاجين استشارة؟</h2>
          <p className={s.ss}>إذا كان عندك واحد من هذه الأعراض وأثّر على يومك أو نومك أو علاقتك، الطبيبة تقدر تساعدك.</p>
          <div className={s.sym}>
            {symptoms.map((x) => (
              <div key={x.title} className={s.symItem}>
                <svg className={s.symIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {icons[x.icon]}
                </svg>
                <span>
                  <b className={s.symTtl}>{x.title}</b>
                  <p className={s.symTxt}>{x.text}</p>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ─── */}
      <section className={s.blk}>
        <div className={s.wrap}>
          <h2 className={s.sh}>كيف تبدأ استشاراتك</h2>
          <p className={s.ss}>نفس رحلة برامج لاباس اللي تعرفينها.</p>
          <div className={s.steps}>
            {steps.map((st, i) => (
              <div key={st.title} className={s.step}>
                <span className={s.stepNum}>{(i + 1).toLocaleString("ar-SA")}</span>
                <b className={s.stepTtl}>{st.title}</b>
                <p className={s.stepTxt}>{st.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── PLANS ─── */}
      <section className={`${s.blk} ${s.blkTight}`}>
        <div className={s.wrap}>
          <h2 className={s.sh}>اختاري باقة الاستشارات</h2>
          <p className={s.ss}>كل الباقات تشمل التقييم الطبّي والخطّة العلاجية، والفرق في عدد الاستشارات ومدّة المتابعة.</p>
          <div className={s.toggle} role="group" aria-label="مدة الباقة">
            <button
              className={`${s.toggleBtn} ${selectedPlan === "monthly" ? s.toggleOn : ""}`}
              aria-pressed={selectedPlan === "monthly"}
              onClick={() => setSelectedPlan("monthly")}
            >
              شهري
            </button>
            <button
              className={`${s.toggleBtn} ${selectedPlan === "quarterly" ? s.toggleOn : ""}`}
              aria-pressed={selectedPlan === "quarterly"}
              onClick={() => setSelectedPlan("quarterly")}
            >
              ٣ شهور
            </button>
          </div>
          <div className={s.plans}>
            <div className={`${s.plan} ${selectedPlan === "monthly" ? s.planSel : ""}`} onClick={() => setSelectedPlan("monthly")}>
              <div className={s.planHead}><h3 className={s.planName}>الباقة الشهرية</h3></div>
              <div className={s.consults}><b className={s.consultsNum}>٣</b><span className={s.consultsLbl}>استشارات</span></div>
              <div className={s.price}>١١٠٠<small className={s.priceUnit}>ريال / شهر</small></div>
              <ul className={s.features}>
                <li>٣ استشارات مع د. سارة الشهري</li>
                <li>تقييم طبّي قبل أول استشارة</li>
                <li>خطّة علاجية مخصّصة</li>
                <li>وصفة طبّية إلكترونية عند الحاجة</li>
              </ul>
              <Link href={`${SUBSCRIBE_HREF}?plan=monthly`} className={s.planCta} onClick={(e) => e.stopPropagation()}>اشتركي بالباقة الشهرية</Link>
            </div>
            <div className={`${s.plan} ${selectedPlan === "quarterly" ? s.planSel : ""}`} onClick={() => setSelectedPlan("quarterly")}>
              <div className={s.planHead}>
                <h3 className={s.planName}>باقة ٣ شهور</h3>
                <span className={s.save}>الأكثر طلباً &middot; وفّري ٣٠١ ريال</span>
              </div>
              <div className={s.consults}><b className={s.consultsNum}>٩</b><span className={s.consultsLbl}>استشارات</span></div>
              <div className={s.price}>٢٩٩٩<small className={s.priceUnit}>ريال / ٣ شهور</small></div>
              <ul className={s.features}>
                <li>٩ استشارات مع د. سارة الشهري</li>
                <li>تقييم طبّي قبل أول استشارة</li>
                <li>خطّة علاجية تتعدّل حسب استجابتك</li>
                <li>متابعة حتى تستقرّ الأعراض</li>
              </ul>
              <Link href={`${SUBSCRIBE_HREF}?plan=quarterly`} className={s.planCta} onClick={(e) => e.stopPropagation()}>اشتركي بباقة ٣ شهور</Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─── TREATMENT ─── */}
      <section className={`${s.blk} ${s.blkSoft}`}>
        <div className={s.wrap}>
          <h2 className={`${s.sh} ${s.shSmall}`}>العلاج إذا احتجتيه</h2>
          <p className={s.ss}>
            بعد الاستشارة، قد تصف الطبيبة العلاج الهرموني <span className={s.lat}>Estradiol</span> لتخفيف الأعراض. هي تحدّد إذا كان مناسباً لك، وبأي شكل وجرعة.
          </p>
          <div className={s.rx}>
            <div className={s.rxItem}>
              <b className={s.rxTtl}>عن طريق الفم</b>
              <p className={s.rxTxt}>حبّة يومية، تناسب كثيراً من السيدات بدون عوامل خطورة.</p>
            </div>
            <div className={s.rxItem}>
              <b className={s.rxTtl}>عن طريق الجلد</b>
              <p className={s.rxTxt}>لصقة أو جل لا يمرّ على الكبد، ويُفضَّل غالباً مع الضغط أو خطر الجلطات.</p>
            </div>
          </div>
          <p className={s.rxNote}>يُصرف بوصفة طبّية فقط. إذا كان الرحم موجوداً، تضيف الطبيبة البروجسترون لحمايته.</p>
        </div>
      </section>

      {/* ─── FAQ ─── */}
      <section className={s.blk}>
        <div className={`${s.wrap} ${s.faq}`}>
          <h2 className={s.sh}>عندك سؤال؟</h2>
          {faqItems.map((f) => (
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
          <h3 className={s.ctaTtl}>جاهزة تبدئين؟ استشارتك الأولى قريبة.</h3>
          <Link href={SUBSCRIBE_HREF} className={s.ctaBtn}>اشتركي الآن</Link>
        </div>
      </section>

      {/* ─── FOOTER ─── */}
      <footer className={s.footer}>
        <span>لاباس</span>
        <span>الشروط والأحكام</span>
        <span>سياسة الخصوصية</span>
        <span>تواصل معنا</span>
      </footer>
    </div>
  );
}
