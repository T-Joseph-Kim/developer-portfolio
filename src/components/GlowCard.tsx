import React, { useRef } from 'react';

interface GlowCardProps {
  /** Two brand colors: primary (spotlight + shadow) and secondary (border gradient). */
  colors: [string, string];
  className?: string;
  children: React.ReactNode;
}

/**
 * Card with a brand-colored glow that follows the cursor on hover.
 * Mouse position is written straight to CSS variables, so moving the cursor never re-renders React.
 * Styles live in index.css under `.glow-card`.
 */
function GlowCard({ colors, className = '', children }: GlowCardProps): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>): void => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${event.clientX - rect.left}px`);
    el.style.setProperty('--my', `${event.clientY - rect.top}px`);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      className={`glow-card ${className}`}
      style={{ '--glow-1': colors[0], '--glow-2': colors[1] } as React.CSSProperties}
    >
      <div className="relative z-[1]">{children}</div>
    </div>
  );
}

export default GlowCard;
