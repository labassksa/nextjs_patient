"use client";

import Link from "next/link";
import h from "../catalog.module.css";
import type { Copy } from "../_data/copy";
import type { Article } from "../_data/articles";

/* Design 2 — الكتالوج. Benchmarked on leading men's telehealth storefronts:
   a scrolling trust strip, cream paper, a bold outcome headline, a row of condition tiles,
   treatment cards with usage label, benefit, ingredient and "from" pricing, numbered steps,
   thin-rule FAQ and a dark closing card. Labass branding only; copy comes from the selected variant. */

const SUB = "/sexualHealth/subscribe";

type Prices = Record<"monthly" | "quarterly" | "annual" | "youth", number | null>;
type Props = {
  c: Copy;
  prices: Prices;
  features: { monthly: string[]; quarterly: string[]; annual: string[]; youth: string[] };
  articles: Article[];
  onOpenArticle: (i: number) => void;
};

const ar = (n: number) => Math.round(n).toLocaleString("ar-SA", { useGrouping: false });

const TRUST = ["خطط علاج بوصفة طبية", "أطباء مرخّصون من وزارة الصحة", "١٠٠٪ عن بُعد", "توصيل سرّي خلال ٤٨ ساعة داخل الرياض", "أدوية مسجّلة لدى هيئة الغذاء والدواء", "إلغاء في أي وقت"];

const TILES = [
  { t: "ضعف الانتصاب", href: "#treats", tone: h.tBlue },
  { t: "سرعة القذف", href: "#treats", tone: h.tGreen },
  { t: "الالتهابات في المنطقة الحساسة", href: "#treats", tone: h.tSand },
  { t: "الباقات والأسعار", href: "#plans", tone: h.tInk },
];

/* Treatment cards. Prices are the subscription's monthly equivalent (from GET /bundles); the doctor decides the medicine. */
const TREATS = [
  { tag: "Rx", tag2: "الأكثر طلباً", use: "قبل العلاقة", benefit: "انتصاب أسرع", name: "Sildenafil", ing: "نفس المادة الفعّالة في Viagra®", color: h.pillBlue, article: 1 },
  { tag: "Rx", tag2: "يدوم أطول", use: "يومي أو قبل العلاقة", benefit: "جاهز حتى ٣٦ ساعة", name: "Tadalafil", ing: "نفس المادة الفعّالة في Cialis®", color: h.pillCoral, article: 1 },
  { tag: "Rx", tag2: "خطة شخصية", use: "يومي", benefit: "تحكّم أطول", name: "علاج سرعة القذف", ing: "دواء وإرشاد سلوكي بإشراف الطبيب", color: h.pillGreen, article: 3 },
  { tag: "Rx", tag2: "تشخيص دقيق", use: "حسب الحالة", benefit: "علاج موجّه", name: "علاج الالتهابات", ing: "فطرية أو بكتيرية، يحدّدها الطبيب", color: h.pillSand, article: 0 },
];

const STAT_NUMS = ["٤٠", "٨٦", "٢٨", "٦٦"];

export default function DesignCatalog({ c, prices, features, articles, onOpenArticle }: Props) {
  const monthlyEq = [prices.monthly, prices.quarterly !== null ? prices.quarterly / 3 : null, prices.annual !== null ? prices.annual / 12 : null, prices.youth !== null ? prices.youth / 3 : null].filter((x): x is number => x !== null);
  const from = monthlyEq.length ? Math.min(...monthlyEq) : null;
  const fromTxt = from !== null ? `من ${ar(from)} ريال / شهر` : "ضمن الاشتراك";

  const plans: { key: keyof Prices; name: string; per: string; note: string; badge?: string; feats: string[]; cta: string }[] = [
    { key: "quarterly", name: "كل ٣ أشهر", per: "ريال / كل ٣ أشهر", note: "~١١٩ ريال شهرياً · توفّر ٩٠ ريال", badge: c.plans.popBadge, feats: features.quarterly, cta: c.plans.ctas.quarterly },
    { key: "monthly", name: "شهري", per: "ريال / شهرياً", note: "يُجدّد كل شهر · ألغِ متى شئت", feats: features.monthly, cta: c.plans.ctas.monthly },
    { key: "annual", name: "سنوي", per: "ريال / سنوياً", note: "~١٠٤ ريال شهرياً · توفّر ٥٣٨ ريال", badge: "وفّر ٣٠٪", feats: features.annual, cta: c.plans.ctas.annual },
    { key: "youth", name: "٣ أشهر · شباب", per: "ريال / كل ٣ أشهر", note: "~١٥٠ ريال شهرياً · لأقل من ٤٠ سنة", badge: "لأقل من ٤٠", feats: features.youth, cta: c.plans.ctas.youth },
  ];

  return (
    <div dir="rtl" className={h.page}>
      {/* trust strip */}
      <div className={h.trust} aria-label="لماذا لاباس">
        <div className={h.trustTrack}>{[...TRUST, ...TRUST].map((x, k) => <span key={k} className={h.trustItem}>{x}</span>)}</div>
      </div>

      <div className={h.wrap}>
        <nav className={h.nav}>
          <Link href="/" className={h.brand}><span className={h.mark} /><span className={h.bname}>لاباس</span></Link>
          <div className={h.navLinks}>
            <a href="#treats" className={h.navLink}>العلاجات</a>
            <a href="#plans" className={h.navLink}>الباقات</a>
            <a href="#how" className={h.navLink}>كيف يعمل</a>
            <a href="#learn" className={h.navLink}>المدوّنة</a>
          </div>
          <div className={h.navRight}>
            <Link href="/login" className={h.navGhost}>تسجيل الدخول</Link>
            <Link href={SUB} className={h.navCta}>{c.nav.cta}</Link>
          </div>
        </nav>
      </div>

      {/* ─── HERO ─── */}
      <header className={`${h.wrap} ${h.hero}`}>
        <span className={h.eyebrow}>{c.hero.eyebrow}</span>
        <h1 className={h.h1}>{c.hero.h1}<br /><em>{c.hero.h1Dim}</em></h1>
        <p className={h.lead}>{c.hero.lead}</p>
        <div className={h.ctas}>
          <Link href={SUB} className={h.btnInk}>{c.hero.cta}</Link>
          <a href="#treats" className={h.btnGhost}>هل يناسبني؟</a>
        </div>
        <div className={h.tiles}>
          {TILES.map((x) => (
            <a key={x.t} href={x.href} className={`${h.tile} ${x.tone}`}>
              <span className={h.tileLbl}>{x.t}</span>
              <span className={h.tileArrow} aria-hidden="true">‹</span>
            </a>
          ))}
        </div>
        <div className={h.heroTrust}>
          <span className={h.avatars}><i>م</i><i>ع</i><i>ف</i><i>+</i></span>
          <span><b>{c.hero.trustStrong}</b> {c.hero.trust}</span>
        </div>
      </header>

      {/* ─── TREATMENTS (catalog) ─── */}
      <section id="treats" className={h.cat}>
        <div className={h.wrap}>
          <div className={h.catHead}>
            <div>
              <h2 className={h.h2}>{c.treats.title}</h2>
              <p className={h.sub}>{c.treats.sub}</p>
            </div>
            <div className={h.ctas}>
              <Link href={SUB} className={h.btnInk}>ابدأ</Link>
              <a href="#faq" className={h.btnGhost}>هل يناسبني؟</a>
            </div>
          </div>
        </div>
        <div className={h.cards}>
          {TREATS.map((x) => (
            <article key={x.name} className={h.card}>
              <div className={h.cardTags}><span className={h.tagRx}>{x.tag}</span><span className={h.tag}>{x.tag2}</span></div>
              <div className={`${h.pill} ${x.color}`} aria-hidden="true"><span /></div>
              <span className={h.cardUse}>{x.use}</span>
              <h3 className={h.cardBenefit}>{x.benefit}</h3>
              <span className={h.cardName}>{x.name}</span>
              <span className={h.cardIng}>{x.ing}</span>
              <span className={h.cardPrice}>{fromTxt}<sup>†</sup></span>
              <div className={h.cardCtas}>
                <Link href={SUB} className={h.btnInkSm}>ابدأ</Link>
                <button type="button" className={h.linkBtn} onClick={() => onOpenArticle(x.article)}>اعرف أكثر</button>
              </div>
            </article>
          ))}
        </div>
        <p className={`${h.wrap} ${h.fine}`}>† السعر هو المعادل الشهري لأوفر باقة. الدواء يُصرف بوصفة بعد تقييم الطبيب، وهو من يحدّد العلاج والجرعة. الاستشارة والوصفة والتوصيل داخل الاشتراك.</p>
      </section>

      {/* ─── STATS ─── */}
      <section className={h.stats}>
        <div className={h.wrap}>
          <h2 className={h.statsTtl}>{c.stats.title}</h2>
          <div className={h.statsGrid}>
            {c.stats.items.map((txt, k) => (
              <div key={k} className={h.stat}><span className={h.statNum}>{STAT_NUMS[k]}<sup>٪</sup></span><span className={h.statTxt}>{txt}</span></div>
            ))}
          </div>
          <span className={h.statsSrc}>المصدر: Arab J Urology، J Sex Medicine، Cureus</span>
        </div>
      </section>

      {/* ─── HOW ─── */}
      <section id="how" className={`${h.wrap} ${h.how}`}>
        <h2 className={h.h2}>{c.how.title}</h2>
        <p className={h.sub}>{c.how.sub}</p>
        <ol className={h.steps}>
          {c.how.steps.map((st, k) => (
            <li key={k} className={h.step}><span className={h.stepNum}>{["١", "٢", "٣", "٤"][k]}</span><b className={h.stepTtl}>{st.title}</b><p className={h.stepTxt}>{st.desc}</p></li>
          ))}
        </ol>
      </section>

      {/* ─── PLANS ─── */}
      <section id="plans" className={h.plansSec}>
        <div className={h.wrap}>
          <h2 className={h.h2}>{c.plans.title}</h2>
          <p className={h.sub}>{c.plans.sub}</p>
        </div>
        <div className={h.plans}>
          {plans.map((p) => (
            <article key={p.key} className={`${h.plan} ${p.key === "quarterly" ? h.planPop : ""}`}>
              {p.badge && <span className={h.planBadge}>{p.badge}</span>}
              <span className={h.planName}>{p.name}</span>
              <span className={h.planPrice}><b>{prices[p.key] !== null ? prices[p.key]!.toLocaleString("ar-SA") : "—"}</b><span>{p.per}</span></span>
              <span className={h.planNote}>{p.note}</span>
              <ul className={h.planFeats}>{p.feats.map((f) => <li key={f}>{f}</li>)}</ul>
              <Link href={SUB} className={p.key === "quarterly" ? h.btnInk : h.btnOutline}>{p.cta}</Link>
            </article>
          ))}
        </div>
      </section>

      {/* ─── WHY ─── */}
      <section className={`${h.wrap} ${h.why}`}>
        <h2 className={h.h2}>{c.pillars.title}</h2>
        <p className={h.sub}>{c.pillars.sub}</p>
        <div className={h.pillars}>
          {c.pillars.items.map((p, k) => (
            <div key={k} className={h.pillar}><span className={h.pillarNum}>{["١", "٢", "٣", "٤", "٥"][k]}</span><b className={h.pillarTtl}>{p.title}</b><p className={h.pillarTxt}>{p.desc}</p></div>
          ))}
        </div>
      </section>

      {/* ─── TESTIMONIALS ─── */}
      <section className={h.testSec}>
        <div className={h.wrap}>
          <h2 className={h.h2}>{c.testimonials.title}</h2>
          <p className={h.sub}>{c.testimonials.sub}</p>
        </div>
        <div className={h.tests}>
          {[
            { q: "كنت أتردّد من زيارة العيادة لسنوات. مع لاباس، أكملت كل شيء من جوّالي خلال مساء واحد. الدواء وصل بعد يومين في علبة عاديّة، ما فيها أي شيء يلفت الانتباه.", n: "م. العنزي", m: "٤٢ سنة · الرياض" },
            { q: "الطبيب غيّر وصفتي من Sildenafil إلى Tadalafil بعد شهر، لأن الأول ما كان يناسب جدولي. التبديل تمّ عبر المحادثة خلال ساعتين، بدون رسوم جديدة.", n: "ف. الحارثي", m: "٣٨ سنة · الرياض" },
            { q: "التقييم الطبّي كان دقيقاً. الطبيب نبّهني إلى تعارض بين دواء الضغط الذي أستخدمه و Sildenafil. حوّلوني لـ Tadalafil وشرح لي الفرق بصبر.", n: "س. القحطاني", m: "٥١ سنة · الرياض" },
          ].map((x) => (
            <blockquote key={x.n} className={h.test}>
              <p className={h.testQ}>{x.q}</p>
              <footer className={h.testF}><b>{x.n}</b><span>{x.m}</span><span className={h.verified}>موثّق</span></footer>
            </blockquote>
          ))}
        </div>
      </section>

      {/* ─── LEARN ─── */}
      <section id="learn" className={h.learn}>
        <div className={h.wrap}>
          <h2 className={h.h2}>{c.blog.title}</h2>
          <p className={h.sub}>{c.blog.sub}</p>
        </div>
        <div className={h.learnRow}>
          {articles.map((a, k) => (
            <button key={a.slug} type="button" className={`${h.learnCard} ${[h.l0, h.l1, h.l2, h.l3][k % 4]}`} onClick={() => onOpenArticle(k)}>
              <span className={h.learnCat}>{a.cat}</span>
              <span className={h.learnTtl}>{a.title}</span>
              <span className={h.learnMeta}>{a.readTime} · {a.refsCount} مراجع</span>
            </button>
          ))}
        </div>
      </section>

      {/* ─── FAQ ─── */}
      <section id="faq" className={`${h.wrap} ${h.faq}`}>
        <h2 className={h.h2}>{c.faq.title}</h2>
        <div className={h.faqList}>
          {c.faq.items.map((f) => (
            <details key={f.q} className={h.faqItem}>
              <summary className={h.faqQ}>{f.q}<span className={h.faqPlus} aria-hidden="true">+</span></summary>
              <p className={h.faqA}>{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ─── CLOSING CARD ─── */}
      <section className={h.wrap}>
        <div className={h.close}>
          <span className={h.closeEye}>{c.cta.eyebrow}</span>
          <h2 className={h.closeTtl}>{c.cta.title}</h2>
          <p className={h.closeTxt}>{c.cta.sub}</p>
          <Link href={SUB} className={h.btnLime}>{c.cta.btn}</Link>
          <span className={h.closeFoot}>{c.cta.foot}</span>
        </div>
      </section>

      <footer className={h.footer}>
        <span className={h.footLic}>شركة سعودية مرخّصة من وزارة الصحة · ترخيص رقم 1400055938</span>
        <div className={h.footLinks}><span>الشروط والأحكام</span><span>سياسة الخصوصية</span><span>تواصل معنا</span></div>
        <span className={h.footCopy}>لاباس © ٢٠٢٦ · متوافق مع PDPL</span>
      </footer>
    </div>
  );
}
