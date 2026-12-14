import s from "../womensHealth.module.css";

/* Visuals for the women's health landing page: a soft abstract glow only (no photos, no mockups). */

/** Abstract glow behind the typographic hero (no photos). Colors follow the design via CSS vars. */
export function HeroGlow() {
  return (
    <svg className={s.heroGlow} viewBox="0 0 1200 600" fill="none" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <defs>
        <radialGradient id="wh-glow-a" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="var(--glowA)" stopOpacity="0.55" /><stop offset="1" stopColor="var(--glowA)" stopOpacity="0" /></radialGradient>
        <radialGradient id="wh-glow-b" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="var(--glowB)" stopOpacity="0.5" /><stop offset="1" stopColor="var(--glowB)" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="820" cy="180" r="340" fill="url(#wh-glow-a)" />
      <circle cx="360" cy="420" r="300" fill="url(#wh-glow-b)" />
    </svg>
  );
}
