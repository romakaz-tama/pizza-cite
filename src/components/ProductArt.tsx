import Image from "next/image";

/**
 * Real photo when the product has one; otherwise a deterministic illustration,
 * so the menu looks finished before the photo shoot.
 */
export function ProductArt({
  slug,
  category,
  accent,
  imageUrl,
  name,
  size = 220,
  className,
}: {
  slug: string;
  category: string;
  accent: string;
  imageUrl: string | null;
  name: string;
  size?: number;
  className?: string;
}) {
  if (imageUrl) {
    return <Image src={imageUrl} alt={name} width={size} height={size} className={className} />;
  }
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} role="img" aria-label={name}>
      {category === "pizza" ? <Pizza seed={slug} accent={accent} /> : <Simple category={category} accent={accent} />}
    </svg>
  );
}

/** Trig results differ in the last digit between Node and browsers; round to keep SSR and hydration identical. */
const r1 = (n: number) => Math.round(n * 10) / 10;

function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function Pizza({ seed, accent }: { seed: string; accent: string }) {
  const r = rng(seed);
  const toppings = Array.from({ length: 16 }, () => {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 62;
    return { x: r1(100 + Math.cos(a) * d), y: r1(100 + Math.sin(a) * d), s: r1(6 + r() * 6) };
  });
  const herbs = Array.from({ length: 10 }, () => {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * 66;
    return { x: r1(100 + Math.cos(a) * d), y: r1(100 + Math.sin(a) * d), rot: r1(r() * 180) };
  });
  return (
    <g>
      <circle cx="100" cy="104" r="92" fill="#000" opacity="0.08" />
      <circle cx="100" cy="100" r="92" fill="#e9a55b" />
      <circle cx="100" cy="100" r="84" fill="#f3c27a" />
      <circle cx="100" cy="100" r="78" fill="#d9472b" opacity="0.85" />
      <circle cx="100" cy="100" r="76" fill="#fde9b4" opacity="0.92" />
      {toppings.map((t, i) => (
        <circle key={i} cx={t.x} cy={t.y} r={t.s} fill={accent} stroke="#00000022" strokeWidth="1.5" />
      ))}
      {herbs.map((h, i) => (
        <rect key={i} x={h.x} y={h.y} width="7" height="3" rx="1.5" fill="#3f7d20" transform={`rotate(${h.rot} ${h.x} ${h.y})`} />
      ))}
    </g>
  );
}

function Simple({ category, accent }: { category: string; accent: string }) {
  switch (category) {
    case "drinks":
      return (
        <g>
          <ellipse cx="100" cy="182" rx="40" ry="6" fill="#000" opacity="0.08" />
          <path d="M70 40 h60 l-8 138 a8 8 0 0 1 -8 6 h-28 a8 8 0 0 1 -8 -6 z" fill={accent} stroke="#00000022" strokeWidth="2" />
          <path d="M70 40 h60 l-2 24 h-56 z" fill="#ffffff" opacity="0.5" />
          <rect x="108" y="14" width="6" height="50" rx="3" fill="#f2600c" transform="rotate(12 111 40)" />
        </g>
      );
    case "desserts":
      return (
        <g>
          <ellipse cx="100" cy="160" rx="70" ry="14" fill="#000" opacity="0.08" />
          <path d="M40 140 L160 140 L150 80 L50 80 Z" fill={accent} stroke="#00000022" strokeWidth="2" />
          <path d="M50 80 L150 80 L100 52 Z" fill="#ffffff" opacity="0.85" />
          <circle cx="100" cy="50" r="10" fill="#dc2626" />
        </g>
      );
    case "sauces":
      return (
        <g>
          <ellipse cx="100" cy="150" rx="50" ry="10" fill="#000" opacity="0.08" />
          <path d="M55 90 h90 l-10 55 h-70 z" fill="#ffffff" stroke="#00000022" strokeWidth="2" />
          <ellipse cx="100" cy="90" rx="45" ry="12" fill={accent} stroke="#00000022" strokeWidth="2" />
        </g>
      );
    default:
      return (
        <g>
          <ellipse cx="100" cy="160" rx="80" ry="14" fill="#000" opacity="0.08" />
          <path d="M25 100 a75 50 0 0 0 150 0 z" fill="#fff" stroke="#00000022" strokeWidth="2" />
          {[50, 72, 94, 116, 138].map((x, i) => (
            <rect key={x} x={x} y={70 - (i % 2) * 10} width="18" height="44" rx="8" fill={accent} stroke="#00000022" strokeWidth="1.5" transform={`rotate(${(i - 2) * 12} ${x + 9} 100)`} />
          ))}
        </g>
      );
  }
}
