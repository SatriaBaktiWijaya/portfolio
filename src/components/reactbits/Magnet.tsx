import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';

interface MagnetProps {
  children: ReactNode;
  className?: string;
  padding?: number;
  magnetStrength?: number;
}

/**
 * React Bits-inspired Magnet wrapper.
 * Gently pulls interactive buttons/pills toward the cursor on fine-pointer
 * devices and snaps back with spring physics on leave.
 */
export function Magnet({
  children,
  className = '',
  magnetStrength = 4.5,
}: MagnetProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reducedMotion || !ref.current) return;
    if (window.matchMedia('(hover: none)').matches) return;
    const rect = ref.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    setActive(true);
    setOffset({
      x: (e.clientX - cx) / magnetStrength,
      y: (e.clientY - cy) / magnetStrength,
    });
  };

  const handleMouseLeave = () => {
    setActive(false);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`inline-block ${className}`}
    >
      <div
        style={{
          transform: `translate3d(${offset.x.toFixed(2)}px, ${offset.y.toFixed(2)}px, 0)`,
          transition: active
            ? 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)'
            : 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        {children}
      </div>
    </div>
  );
}
