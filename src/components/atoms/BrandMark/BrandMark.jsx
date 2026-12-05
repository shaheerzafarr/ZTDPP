/**
 * ZTDPP mark: a sealed block. The hexagon reads as both a ledger block and a
 * wax seal; the inset tick is the attestation. Pure SVG, inherits no colour.
 */
export default function BrandMark({ size = 28, className, inverted = false }) {
  const tile = inverted ? "#ffffff" : "hsl(222 32% 11%)";
  const glyph = inverted ? "hsl(222 32% 11%)" : "#ffffff";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="28" height="28" rx="6" fill={tile} />
      <path
        d="M14 5.5 21.4 9.75v8.5L14 22.5l-7.4-4.25v-8.5L14 5.5Z"
        fill="none"
        stroke={glyph}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="m10.9 14.1 2.2 2.2 4.1-4.4"
        fill="none"
        stroke={glyph}
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
