import { ArrowUpRight } from 'lucide-react';

export interface LaunchArrowProps {
  className?: string;
}

/**
 * ArrowUpRight icon that launches diagonally up-right on parent `.launch-arrow-group` hover/focus
 * while a fresh arrow rises cleanly into place from the bottom-left.
 */
export function LaunchArrow({ className = 'h-4 w-4' }: LaunchArrowProps) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden ${className}`}
    >
      <ArrowUpRight className="launch-arrow-primary absolute inset-0 h-full w-full" />
      <ArrowUpRight className="launch-arrow-secondary absolute inset-0 h-full w-full" />
    </span>
  );
}
