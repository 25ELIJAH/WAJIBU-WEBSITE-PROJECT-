/** Shared styles for the video behind the About, Services, Impact and Insights page headers (see HeroVideo). */
export const INNER_HERO = `
.ihv { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: 0; opacity: .6; pointer-events: none; }
.ihv-shade { position: absolute; inset: 0; z-index: 0; pointer-events: none;
  background: linear-gradient(to bottom, rgba(2,13,8,.55) 0%, rgba(2,13,8,.32) 50%, rgba(2,13,8,.1) 84%, var(--ihv-fade, #F8F5F0) 100%); }
`;
