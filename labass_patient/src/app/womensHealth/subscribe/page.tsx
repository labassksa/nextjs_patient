import Link from "next/link";
import s from "../womensHealth.module.css";
import SurveyPreview from "../_components/SurveyPreview";

export default function WomensHealthSubscribe() {
  return (
    <div dir="rtl" className={s.page}>
      {/* ─── LICENSE TAG ─── */}
      <div className={s.lic}>شركة سعودية مرخّصة من وزارة الصحة &middot; ترخيص رقم 1400055938</div>

      {/* ─── NAV ─── */}
      <div className={s.wrap}>
        <nav className={s.nav}>
          <Link href="/womensHealth" className={s.brand}>
            <div className={s.mark} />
            <span className={s.bname}>لاباس</span>
          </Link>
          <Link href="/womensHealth" className={s.backLink}>→ صحة المرأة</Link>
        </nav>
      </div>

      {/* ─── SURVEY ─── */}
      <main className={`${s.blkSoft} ${s.subMain}`}>
        <div className={`${s.wrap} ${s.subHead}`}>
          <span className={s.eyebrow}><span className={s.eyebrowDot} />صحة المرأة &middot; د. سارة الشهري</span>
          <h1 className={s.sh} style={{ marginTop: 14 }}>اشتراكك والتقييم الطبّي</h1>
          <p className={s.ss}>اختاري باقتك وأجيبي على أسئلة قصيرة. الطبيبة تقرأ إجاباتك قبل أول استشارة عشان تبدأ معك من حيث تحتاجين.</p>
        </div>
        <div className={s.wrap}>
          <SurveyPreview />
        </div>
      </main>
    </div>
  );
}
