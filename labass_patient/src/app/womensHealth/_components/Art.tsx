import Image from "next/image";
import s from "../womensHealth.module.css";

/* Illustrations for the women's health landing page. No photos: product-style
   mockups and soft botanical shapes in the Labass green + rose palette. */

const days = [
  { d: "٧", w: "الاثنين" },
  { d: "٨", w: "الثلاثاء", on: true },
  { d: "٩", w: "الأربعاء" },
  { d: "١٠", w: "الخميس" },
];

/** Hero: appointment card + MRS progress + WhatsApp confirmation, over organic shapes. */
export function HeroArt() {
  return (
    <div className={s.art} aria-hidden="true">
      <svg className={s.artBg} viewBox="0 0 440 520" fill="none">
        <defs>
          <linearGradient id="wh-g1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#FBE4EC" />
            <stop offset="1" stopColor="#EAF3DE" />
          </linearGradient>
          <linearGradient id="wh-g2" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#E0527F" stopOpacity="0.9" />
            <stop offset="1" stopColor="#B23A63" />
          </linearGradient>
        </defs>
        <path d="M40 90C40 30 120 0 220 10s200 60 190 170-70 210-150 250S30 410 20 300 40 150 40 90z" fill="url(#wh-g1)" />
        <circle cx="372" cy="92" r="46" fill="#7ED957" opacity="0.55" />
        <circle cx="70" cy="440" r="30" fill="#E0527F" opacity="0.25" />
        <path d="M300 430c30-40 70-50 110-40-20 40-60 60-110 40z" fill="#7ED957" opacity="0.7" />
        <path d="M330 455c20-28 50-36 80-30-15 30-45 44-80 30z" fill="#27500A" opacity="0.5" />
        <path d="M90 150c-10-35 10-60 40-70 5 35-10 60-40 70z" fill="url(#wh-g2)" opacity="0.8" />
        <path d="M110 170c-28-20-32-50-20-78 25 18 32 48 20 78z" fill="#E0527F" opacity="0.45" />
      </svg>

      <div className={`${s.mock} ${s.mockCal}`}>
        <div className={s.mockHead}><b>موعدك مع د. سارة</b><span>الاستشارة الأولى · ٣٠ دقيقة</span></div>
        <div className={s.mockDays}>
          {days.map((x) => (
            <span key={x.d} className={`${s.mockDay} ${x.on ? s.mockDayOn : ""}`}><small>{x.w}</small>{x.d}</span>
          ))}
        </div>
        <div className={s.mockSlots}>
          {["10:00", "10:30", "11:00", "16:30"].map((t, i) => <span key={t} className={`${s.mockSlot} ${i === 1 ? s.mockSlotOn : ""}`} dir="ltr">{t}</span>)}
        </div>
      </div>

      <div className={`${s.mock} ${s.mockMrs}`}>
        <div className={s.mockHead}><b>درجة الأعراض MRS</b><span>من ٤٤</span></div>
        {[
          { l: "قبل العلاج", v: 28 },
          { l: "بعد ٦ أسابيع", v: 16 },
          { l: "بعد ٣ أشهر", v: 8 },
        ].map((r) => (
          <div key={r.l} className={s.mockBar}>
            <span>{r.l}</span>
            <i><b style={{ width: `${Math.round((r.v / 44) * 100)}%` }} /></i>
            <em>{r.v.toLocaleString("ar-SA")}</em>
          </div>
        ))}
      </div>

      <div className={`${s.mock} ${s.mockWa}`}>
        <span className={s.mockWaIco}>✓</span>
        <div>
          <b>تم تأكيد موعدك</b>
          <span>الثلاثاء ٨ ديسمبر · 10:30 ص · تذكير قبل الموعد بيوم</span>
        </div>
      </div>
    </div>
  );
}

/** Focus card illustration: PCOS (cycle rings) or menopause (sun / moon rhythm). */
export function FocusArt({ kind }: { kind: "pcos" | "menopause" }) {
  if (kind === "pcos") {
    return (
      <svg className={s.focusSvg} viewBox="0 0 600 420" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="wh-p1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF4F8" /><stop offset="1" stopColor="#FBE4EC" /></linearGradient>
        </defs>
        <rect width="600" height="420" fill="url(#wh-p1)" />
        <circle cx="300" cy="210" r="150" stroke="#E0527F" strokeWidth="2" strokeDasharray="6 10" opacity="0.6" />
        <circle cx="300" cy="210" r="104" stroke="#B23A63" strokeWidth="2" opacity="0.5" />
        <circle cx="300" cy="210" r="58" fill="#ffffff" stroke="#E0527F" strokeWidth="2" />
        <circle cx="300" cy="210" r="22" fill="#E0527F" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
          const r = 104, x = 300 + r * Math.cos((a * Math.PI) / 180), y = 210 + r * Math.sin((a * Math.PI) / 180);
          return <circle key={a} cx={x} cy={y} r={a % 90 === 0 ? 9 : 6} fill={a % 90 === 0 ? "#173404" : "#7ED957"} />;
        })}
        <path d="M118 330c40-30 90-40 150-30" stroke="#7ED957" strokeWidth="6" strokeLinecap="round" />
        <path d="M400 110c30-30 70-45 120-40" stroke="#27500A" strokeWidth="6" strokeLinecap="round" opacity="0.6" />
        <g fontFamily="Tajawal, system-ui" fontWeight="700" fill="#173404" fontSize="16" textAnchor="middle">
          <text x="300" y="80">الدورة</text>
          <text x="470" y="215">الخصوبة</text>
          <text x="130" y="215">الهرمونات</text>
          <text x="300" y="375">الصحة الأيضية</text>
        </g>
      </svg>
    );
  }
  return (
    <svg className={s.focusSvg} viewBox="0 0 600 420" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="wh-m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F7F5EE" /><stop offset="1" stopColor="#EAF3DE" /></linearGradient>
        <linearGradient id="wh-m2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E0527F" /><stop offset="1" stopColor="#F2A2BC" /></linearGradient>
      </defs>
      <rect width="600" height="420" fill="url(#wh-m1)" />
      <circle cx="190" cy="170" r="92" fill="url(#wh-m2)" opacity="0.9" />
      <circle cx="150" cy="150" r="70" fill="#F7F5EE" />
      <path d="M40 300c60-70 120-70 180 0s120 70 180 0 120-70 180 0" stroke="#173404" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
      <path d="M40 340c60-70 120-70 180 0s120 70 180 0 120-70 180 0" stroke="#7ED957" strokeWidth="4" strokeLinecap="round" />
      <path d="M40 380c60-70 120-70 180 0s120 70 180 0 120-70 180 0" stroke="#E0527F" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
      <g fontFamily="Tajawal, system-ui" fontWeight="700" fill="#173404" fontSize="16" direction="rtl" textAnchor="start">
        <text x="548" y="70">النوم</text>
        <text x="548" y="110">المزاج</text>
        <text x="548" y="150">الهبّات الساخنة</text>
        <text x="548" y="190">صحة العظام</text>
      </g>
      {[70, 110, 150, 190].map((y, i) => <circle key={y} cx={566} cy={y - 6} r={5} fill={i % 2 ? "#E0527F" : "#7ED957"} />)}
    </svg>
  );
}

/** Band background: soft shapes instead of a photo. */
export function BandArt() {
  return (
    <svg className={s.bandSvg} viewBox="0 0 1200 340" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="wh-b1" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#173404" /><stop offset="1" stopColor="#B23A63" /></linearGradient>
      </defs>
      <rect width="1200" height="340" fill="url(#wh-b1)" />
      <circle cx="1040" cy="60" r="160" fill="#E0527F" opacity="0.35" />
      <circle cx="180" cy="320" r="140" fill="#7ED957" opacity="0.25" />
      <path d="M700 340c80-120 220-160 380-120v120z" fill="#ffffff" opacity="0.08" />
      <path d="M0 0c160 40 260 150 300 340H0z" fill="#ffffff" opacity="0.06" />
    </svg>
  );
}


const HERO_PHOTOS: Record<number, { src: string; alt: string }> = {
  1: { src: "/images/womensHealth/hero-1.jpg", alt: "امرأة على خلفية وردية" },
  2: { src: "/images/womensHealth/hero-2.jpg", alt: "امرأة بين الأزهار" },
  3: { src: "/images/womensHealth/hero-3.jpg", alt: "امرأة في ضوء الغروب" },
  4: { src: "/images/womensHealth/hero-4.jpg", alt: "امرأة مبتسمة" },
};

/** One illustration for design 5: moon, rhythm waves and botanical shapes. */
export function HeroIllustration() {
  return (
    <svg className={s.heroIllu} viewBox="0 0 520 560" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="wh-h1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFF1F6" /><stop offset="1" stopColor="#EAF3DE" /></linearGradient>
        <linearGradient id="wh-h2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E0527F" /><stop offset="1" stopColor="#F2A2BC" /></linearGradient>
        <linearGradient id="wh-h3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7ED957" /><stop offset="1" stopColor="#27500A" /></linearGradient>
      </defs>
      <rect x="20" y="20" width="480" height="520" rx="60" fill="url(#wh-h1)" />
      <circle cx="330" cy="190" r="110" fill="url(#wh-h2)" />
      <circle cx="380" cy="160" r="82" fill="#FFF7FA" />
      <path d="M60 360c60-80 130-80 190 0s130 80 190 0" stroke="#173404" strokeWidth="6" strokeLinecap="round" />
      <path d="M60 410c60-80 130-80 190 0s130 80 190 0" stroke="#7ED957" strokeWidth="6" strokeLinecap="round" />
      <path d="M60 460c60-80 130-80 190 0s130 80 190 0" stroke="#E0527F" strokeWidth="6" strokeLinecap="round" opacity="0.7" />
      <path d="M90 300c-20-70 20-120 80-140 10 70-20 120-80 140z" fill="url(#wh-h3)" opacity="0.85" />
      <path d="M120 320c-50-30-60-90-35-140 45 30 60 90 35 140z" fill="#7ED957" opacity="0.55" />
      <circle cx="120" cy="120" r="14" fill="#E0527F" opacity="0.5" />
      <circle cx="450" cy="470" r="22" fill="#7ED957" opacity="0.5" />
      <circle cx="80" cy="500" r="9" fill="#B23A63" opacity="0.5" />
    </svg>
  );
}

/** The hero's single image. Designs 1–4 use a photo in a design-specific frame; design 5 uses the illustration. */
export function HeroVisual({ design }: { design: number }) {
  if (design === 5) return <div className={`${s.heroFrame} ${s.heroFrame5}`}><HeroIllustration /></div>;
  const p = HERO_PHOTOS[design] ?? HERO_PHOTOS[1];
  return (
    <div className={`${s.heroFrame} ${s[`heroFrame${design}` as "heroFrame1"]}`}>
      <Image src={p.src} alt={p.alt} width={600} height={760} className={s.heroPhoto} priority />
    </div>
  );
}
