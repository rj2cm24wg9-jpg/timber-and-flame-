import Image from "next/image";

/**
 * Product image. Uses the real photo when one is set in /admin/products;
 * otherwise draws a simple illustration so we never fake a product photo.
 */
export function ProductVisual({
  image,
  visual,
  name,
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  preload = false,
}: {
  image: string | null;
  visual: string;
  name: string;
  sizes?: string;
  preload?: boolean;
}) {
  if (image) {
    return <Image src={image} alt={name} fill sizes={sizes} preload={preload} className="object-cover" />;
  }
  return (
    <div className="bg-paint-200 absolute inset-0 grid place-items-center" role="img" aria-label={`Drawing of ${name.toLowerCase()}`}>
      {visual === "salt" ? <Salt /> : <Logs />}
    </div>
  );
}

/** The bright blue sacks on the stand's shelf. */
function Salt() {
  return (
    <svg viewBox="0 0 220 170" className="h-3/4 w-auto" aria-hidden>
      <path d="M30 150c-10-34-8-78 6-104 12-9 26-6 38-9 14-3 27-2 41 1 12 2 22-1 31 8 14 28 17 72 6 104-38 9-86 8-122 0z" fill="#1a6d9e" />
      <path d="M36 46c12-9 26-6 38-9 14-3 27-2 41 1 12 2 22-1 31 8-34 10-76 10-110 0z" fill="#2f8cc2" />
      <path
        d="M58 62c-6 24-8 52-4 78M98 58c3 28 2 56-3 86M134 60c6 24 7 50 3 78"
        fill="none"
        stroke="#12557c"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M150 152c6-12 14-10 20-18 7 5 9 9 16 10 5 3 7 6 12 9-15 4-34 4-48-1z" fill="#fff" />
    </svg>
  );
}

function Logs() {
  return (
    <svg viewBox="0 0 200 140" className="h-3/5 w-auto" aria-hidden>
      {[
        [70, 95],
        [130, 95],
        [100, 44],
      ].map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="30" fill="#5c4033" />
          <circle cx={cx} cy={cy} r="25" fill="#ecc98f" />
          <circle cx={cx} cy={cy} r="16" fill="none" stroke="#c2955a" strokeWidth="2.5" />
          <circle cx={cx} cy={cy} r="7" fill="none" stroke="#c2955a" strokeWidth="2.5" />
        </g>
      ))}
    </svg>
  );
}
