import { useMemo } from 'react';

interface QrMatrixSvgProps {
  value: string;
  className?: string;
  ariaLabel?: string;
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function QrMatrixSvg({ value, className = 'w-20 h-20 text-navy-blue', ariaLabel = 'Player Identity Verification QR' }: QrMatrixSvgProps) {
  const cells = useMemo(() => {
    const size = 15;
    const seed = hashSeed(value || 'MMCC');
    let state = seed;
    const nextBit = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return (state >>> 31) === 1;
    };

    const rects: Array<{ x: number; y: number }> = [];
    const inFinder = (x: number, y: number) => {
      const topLeft = x <= 4 && y <= 4;
      const topRight = x >= size - 5 && y <= 4;
      const bottomLeft = x <= 4 && y >= size - 5;
      return topLeft || topRight || bottomLeft;
    };

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (inFinder(x, y)) continue;
        if (nextBit()) {
          rects.push({ x, y });
        }
      }
    }
    return rects;
  }, [value]);

  const moduleSize = 5.4;
  const offset = 9.5;

  return (
    <svg className={className} viewBox="0 0 100 100" aria-label={ariaLabel} role="img">
      <rect width="100" height="100" fill="#FFFFFF" />
      {/* Top-Left Finder */}
      <rect x="8" y="8" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="4" />
      <rect x="14" y="14" width="12" height="12" fill="currentColor" />
      {/* Top-Right Finder */}
      <rect x="68" y="8" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="4" />
      <rect x="74" y="14" width="12" height="12" fill="currentColor" />
      {/* Bottom-Left Finder */}
      <rect x="8" y="68" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="4" />
      <rect x="14" y="74" width="12" height="12" fill="currentColor" />

      {cells.map((cell) => (
        <rect
          key={`${cell.x}-${cell.y}`}
          x={offset + cell.x * moduleSize}
          y={offset + cell.y * moduleSize}
          width={moduleSize - 0.5}
          height={moduleSize - 0.5}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}
