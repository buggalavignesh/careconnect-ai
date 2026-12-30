import { useEffect, useMemo, useRef, useState } from 'react';

function toCells(value, locale, format) {
  const nf = new Intl.NumberFormat(locale, format);
  const formatted = nf.format(value);
  const { numberingSystem } = nf.resolvedOptions();
  const digitFormat = new Intl.NumberFormat(locale, { numberingSystem, useGrouping: false });
  const glyphs = Array.from({ length: 10 }, (_, d) => digitFormat.format(d));
  const chars = Array.from(formatted);
  const cells = [];
  let place = 0;
  let symbol = 0;
  for (let i = chars.length - 1; i >= 0; i--) {
    const digit = glyphs.indexOf(chars[i]);
    if (digit >= 0) cells.unshift({ kind: 'digit', key: 'd' + place++, digit });
    else cells.unshift({ kind: 'symbol', key: 's' + symbol++, char: chars[i] });
  }
  return { formatted, glyphs, cells };
}

export default function Odometer({ value = 0, locale = 'en-IN', format = {}, duration = 1000, stagger = 60, className = '' }) {
  const ref = useRef(null);
  const [rolling, setRolling] = useState(false);
  const formatKey = JSON.stringify(format);

  const { formatted, glyphs, cells } = useMemo(
    () => toCells(Number(value) || 0, locale, JSON.parse(formatKey)),
    [value, locale, formatKey]
  );

  useEffect(() => {
    const el = ref.current;
    if (!el || rolling) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRolling(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setRolling(true);
        io.disconnect();
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rolling]);

  let column = 0;

  return (
    <span
      ref={ref}
      className={`atl-odo ${className}`}
      data-rolling={rolling ? '' : undefined}
      style={{ '--atl-odo-duration': `${duration}ms` }}
    >
      <span className="atl-odo__sr" aria-live="polite" aria-atomic="true">
        {formatted}
      </span>
      <span className="atl-odo__visual" aria-hidden="true">
        {cells.map((cell) => {
          if (cell.kind === 'symbol') {
            return (
              <span key={cell.key} className="atl-odo__sym">
                {cell.char}
              </span>
            );
          }
          const delay = column++ * stagger;
          return (
            <span key={cell.key} className="atl-odo__col">
              <span
                className="atl-odo__strip"
                style={{ '--atl-odo-d': rolling ? cell.digit : 0, '--atl-odo-delay': `${delay}ms` }}
              >
                {glyphs.map((glyph) => (
                  <span key={glyph}>{glyph}</span>
                ))}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
