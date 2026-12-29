import { useMemo } from 'react';
import qrcode from 'qrcode-generator';

/** A QR code drawn as one SVG path. `text` must be plain ASCII (a URL). */
export default function QrCode({ text, size = 300, label }) {
  const qr = useMemo(() => {
    try {
      const q = qrcode(0, 'L'); // 0 = smallest version that fits
      q.addData(text);
      q.make();
      const n = q.getModuleCount();
      let d = '';
      for (let r = 0; r < n; r += 1) for (let c = 0; c < n; c += 1) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
      return { n, d };
    } catch {
      return null; // too long to fit in one code
    }
  }, [text]);
  if (!qr) return null;
  const quiet = 4; // the blank border scanners need
  return (
    <svg
      className="vf-qr"
      role="img"
      aria-label={label}
      width={size}
      height={size}
      viewBox={`${-quiet} ${-quiet} ${qr.n + quiet * 2} ${qr.n + quiet * 2}`}
      shapeRendering="crispEdges"
    >
      <rect x={-quiet} y={-quiet} width="100%" height="100%" fill="#fff" />
      <path d={qr.d} fill="#000" />
    </svg>
  );
}
