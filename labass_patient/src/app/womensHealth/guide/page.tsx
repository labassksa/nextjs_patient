"use client";

import { useState } from "react";
import Link from "next/link";
import s from "../womensHealth.module.css";
import { GUIDE, MRS_EXPLAINER, REPORT_AND_GUIDE, PROGRAM_CONTENTS, WRITTEN_REVIEW_RULES } from "../_data/education";
import { ar } from "../_data/pricing";

const BOOK = "/womensHealth/subscribe";

/* Educational material moved off the landing page (Dr. Sara: keep the main page short). */
export default function WomensHealthGuide() {
  const [guide, setGuide] = useState(GUIDE[0].key);
  const g = GUIDE.find((x) => x.key === guide) ?? GUIDE[0];

  return (
    <div dir="rtl" className={s.page}>
      <div className={s.lic}>شركة سعودية مرخّصة من وزارة الصحة &middot; ترخيص رقم 1400055938</div>
      <div className={s.wrap}>
        <nav className={s.nav}>
          <Link href="/womensHealth" className={s.brand}><div className={s.mark} /><span className={s.bname}>لاباس</span></Link>
          <div className={s.navLinks}>
            <Link href="/womensHealth" className={s.navLink}>صحة المرأة</Link>
            <Link href={BOOK} className={s.navCta}>احجزي موعدك</Link>
          </div>
        </nav>
      </div>

      <section className={`${s.blk} ${s.blkSoft}`}>
        <div className={s.wrap}>
          <h1 className={s.sh}>الدليل التثقيفي</h1>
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

          <h2 className={s.eduH3}>ما يشمله البرنامج حسب حالتك</h2>
          <div className={s.progGrid}>
            {PROGRAM_CONTENTS.map((p) => (
              <div key={p.title} className={s.progCard}>
                <b className={s.progTtl}>{p.title}</b>
                <ul className={s.eduList}>{p.items.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            ))}
          </div>

          <h2 className={s.eduH3}>دليل حسب الحالة</h2>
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

      <section className={s.cta}>
        <div className={s.wrap}>
          <h3 className={s.ctaTtl}>جاهزة؟ احجزي موعدك مع د. سارة.</h3>
          <div className={s.ctaBtns}><Link href={BOOK} className={s.ctaBtn}>احجزي موعدك</Link></div>
        </div>
      </section>
    </div>
  );
}
