import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface SatriaKnightMarkProps {
  size?: number;
  className?: string;
  lookForward?: boolean;
}

/** 3/4-left resting pose (Option 2A — M + 19 cubic Bezier segments + Z) */
export const KNIGHT_HELMET_PATH =
  'M166 138 C140 120 128 96 144 82 C196 42 308 38 380 94 C438 140 456 238 428 332 C422 352 404 358 394 344 C384 330 390 296 382 262 C376 298 374 342 358 368 C346 388 324 398 302 404 C282 410 264 432 246 446 C230 458 208 448 210 426 C212 400 222 366 230 338 C236 318 254 306 250 288 C246 270 218 262 192 268 C180 270 176 294 166 294 C156 294 154 274 142 276 C128 278 128 298 134 318 C140 342 152 374 154 398 C156 418 132 426 116 408 C92 380 86 312 96 250 C106 192 134 156 166 138 Z';

/** Symmetrical front-facing pose ("noleh ke depan" — exact 1-to-1 M + 19 C + Z parity) */
export const KNIGHT_HELMET_FRONT_PATH =
  'M214 136 C204 94 218 56 256 50 C294 56 308 94 298 136 C338 148 374 176 392 216 C402 238 408 262 408 286 C408 308 406 328 402 348 C396 374 386 398 368 416 C354 430 338 440 322 446 C308 452 296 452 288 442 C280 432 280 412 284 388 C288 364 294 344 302 324 C310 304 328 296 324 278 C320 260 292 256 270 264 C264 268 264 296 256 296 C248 296 248 268 242 264 C220 256 192 260 188 278 C184 296 202 304 210 324 C220 350 236 414 224 442 C212 464 152 436 122 384 C94 334 98 172 214 136 Z';

const HEAD_TURN_SPRING = {
  type: 'spring' as const,
  duration: 0.34,
  bounce: 0.14,
};

/**
 * Satria's personal emblem (Option 2A): Blocked-out 2.5D three-quarter-left
 * friendly rounded Corinthian knight helmet silhouette. Smoothly turns forward
 * to face the viewer on fine-pointer hover, with reduced-motion respect.
 */
export function SatriaKnightMark({
  size = 24,
  className = '',
  lookForward,
}: SatriaKnightMarkProps) {
  const shouldReduceMotion = useReducedMotion();
  const [selfHovered, setSelfHovered] = useState(false);

  const isControlled = lookForward !== undefined;
  const active = !shouldReduceMotion && (isControlled ? lookForward : selfHovered);

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      onPointerEnter={
        isControlled
          ? undefined
          : (e) => {
              if (e.pointerType === 'mouse') setSelfHovered(true);
            }
      }
      onPointerLeave={isControlled ? undefined : () => setSelfHovered(false)}
      animate={{ transform: active ? 'scale(1.06)' : 'scale(1)' }}
      transition={HEAD_TURN_SPRING}
    >
      <motion.path
        fillRule="evenodd"
        fill="currentColor"
        initial={false}
        animate={{ d: active ? KNIGHT_HELMET_FRONT_PATH : KNIGHT_HELMET_PATH }}
        transition={HEAD_TURN_SPRING}
      />
    </motion.svg>
  );
}
