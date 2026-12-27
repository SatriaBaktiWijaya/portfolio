import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type TargetAndTransition,
} from 'motion/react';
import { Check, Copy, FileText, Mail, X } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { PROFILE } from '@/data/profile';
import { LaunchArrow } from '@/components/craft/LaunchArrow';

interface ContactModalContextValue {
  openContact: () => void;
  closeContact: () => void;
}

const ContactModalContext = createContext<ContactModalContextValue | null>(null);

type BackdropTarget = TargetAndTransition & {
  WebkitBackdropFilter?: string;
};

const EASE_OUT_UI: [number, number, number, number] = [0.23, 1, 0.32, 1];
const CARD_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 32,
  mass: 0.85,
};

export function useContactModal() {
  const ctx = useContext(ContactModalContext);
  if (!ctx) {
    throw new Error('useContactModal must be used inside ContactModalProvider');
  }
  return ctx;
}

function LinkedInGlyph({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  );
}

function GitHubGlyph({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.49-1.11-1.49-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.36-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.31.1-2.72 0 0 .84-.28 2.75 1.05A9.35 9.35 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.46.1 2.72.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.6.69.49A10.22 10.22 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z" />
    </svg>
  );
}

function WhatsAppGlyph({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.78 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.38-.14-.2-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1-2.41.26-.29.57-.36.76-.36h.55c.18 0 .41-.07.64.49.24.58.82 2 .89 2.15.07.14.12.31.02.5-.1.2-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.59.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.28 2.3 1.42.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.38-.24.64-.14.26.1 1.67.79 1.96.93.29.14.48.22.55.34.07.12.07.69-.17 1.37Z" />
    </svg>
  );
}

export function ContactModalProvider({ children }: { children: ReactNode }) {
  const { pick } = useLang();
  const shouldReduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const copyTimerRef = useRef<number | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);

  const openContact = useCallback(() => setOpen(true), []);
  const closeContact = useCallback(() => setOpen(false), []);

  // Scroll lock, Lenis pause/resume events, Escape close & accessible focus handoff
  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.dispatchEvent(new Event('app:modal-open'));

    const rafId = window.requestAnimationFrame(() => {
      cardRef.current?.focus({ preventScroll: true });
    });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      window.dispatchEvent(new Event('app:modal-close'));
      previousFocusRef.current?.focus({ preventScroll: true });
      previousFocusRef.current = null;
    };
  }, [open]);

  // Cleanup copy reset timer on unmount
  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = () => {
    void navigator.clipboard?.writeText(PROFILE.email).then(() => {
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1800);
    });
  };

  const staggerItem = (step: number) =>
    shouldReduceMotion
      ? {
          initial: false as const,
          animate: { opacity: 1 },
          transition: { duration: 0.14, ease: 'easeOut' as const },
        }
      : {
          initial: { opacity: 0, y: 10 },
          animate: { opacity: 1, y: 0 },
          transition: {
            duration: 0.24,
            delay: 0.03 + step * 0.035,
            ease: EASE_OUT_UI,
          },
        };

  const backdropInitial: BackdropTarget = shouldReduceMotion
    ? { opacity: 0 }
    : {
        opacity: 0,
        backdropFilter: 'blur(0px)',
        WebkitBackdropFilter: 'blur(0px)',
      };

  const backdropAnimate: BackdropTarget = shouldReduceMotion
    ? { opacity: 1 }
    : {
        opacity: 1,
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      };

  const backdropExit: BackdropTarget = shouldReduceMotion
    ? { opacity: 0, transition: { duration: 0.14, ease: 'easeOut' } }
    : {
        opacity: 0,
        backdropFilter: 'blur(0px)',
        WebkitBackdropFilter: 'blur(0px)',
        transition: { duration: 0.22, ease: EASE_OUT_UI },
      };

  return (
    <ContactModalContext.Provider value={{ openContact, closeContact }}>
      {children}

      <AnimatePresence>
        {open && (
          <div
            key="contact-modal-root"
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-modal-title"
            onClick={closeContact}
            className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto overscroll-contain p-3.5 sm:p-5"
          >
            {/* Lush Frosted Glass Backdrop Blur (blurs underlying page & navbar out of focus) */}
            <motion.div
              aria-hidden="true"
              initial={backdropInitial}
              animate={backdropAnimate}
              exit={backdropExit}
              transition={
                shouldReduceMotion
                  ? { duration: 0.16, ease: 'easeOut' }
                  : { duration: 0.28, ease: EASE_OUT_UI }
              }
              style={{
                background:
                  'radial-gradient(ellipse 80% 72% at 50% 45%, rgba(240, 248, 255, 0.25) 0%, rgba(11, 13, 16, 0.28) 100%)',
                ...(shouldReduceMotion
                  ? {
                      backdropFilter: 'blur(14px)',
                      WebkitBackdropFilter: 'blur(14px)',
                    }
                  : {}),
              }}
              className="fixed inset-0"
            />

            {/* Spring-Animated Modal Card */}
            <motion.div
              ref={cardRef}
              tabIndex={-1}
              onClick={(e) => e.stopPropagation()}
              initial={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.92, y: 20, filter: 'blur(8px)' }
              }
              animate={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }
              }
              exit={
                shouldReduceMotion
                  ? { opacity: 0, transition: { duration: 0.14, ease: 'easeOut' } }
                  : {
                      opacity: 0,
                      scale: 0.95,
                      y: 12,
                      filter: 'blur(4px)',
                      transition: { duration: 0.2, ease: EASE_OUT_UI },
                    }
              }
              transition={
                shouldReduceMotion
                  ? { duration: 0.16, ease: 'easeOut' }
                  : CARD_SPRING
              }
              className="relative z-10 my-auto flex w-full max-w-[440px] max-h-[calc(100dvh-1.75rem)] flex-col overflow-hidden rounded-[26px] border border-white/75 bg-white/95 shadow-[0_28px_80px_rgba(11,13,16,0.22),0_0_0_1px_rgba(11,13,16,0.07)] outline-none"
            >
              {/* Subtle 4-color Azure pixel horizon accent strip */}
              <div className="h-4 w-full shrink-0 overflow-hidden" aria-hidden="true">
                <svg
                  viewBox="0 0 160 8"
                  preserveAspectRatio="none"
                  shapeRendering="crispEdges"
                  className="block h-full w-full"
                >
                  <rect width="160" height="8" fill="#bce6ff" />
                  <rect width="160" height="4" fill="#57c1ff" />
                  <rect width="160" height="2" fill="#0099ff" />
                  <rect x="20" y="3" width="22" height="3" fill="#ffffff" />
                  <rect x="88" y="4" width="28" height="3" fill="#ffffff" />
                  <rect x="134" y="2" width="14" height="2" fill="#ffffff" />
                </svg>
              </div>

              <div className="overflow-y-auto overscroll-contain p-5 sm:p-6">
                {/* Header */}
                <motion.div
                  {...staggerItem(0)}
                  className="flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#0077d4]">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                      {pick({ en: 'Purwokerto · UTC+7', id: 'Purwokerto · WIB' })}
                    </span>
                    <h2
                      id="contact-modal-title"
                      className="mt-1 font-display italic font-medium text-[2.15rem] sm:text-4xl leading-none text-[var(--ink)]"
                    >
                      {pick(PROFILE.nav.cta)}
                    </h2>
                  </div>

                  <motion.button
                    type="button"
                    onClick={closeContact}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
                    aria-label={pick({ en: 'Close contact dialog', id: 'Tutup jendela kontak' })}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--line-faded)] bg-[#f6f8fb] text-[var(--ink-muted)] hover:border-[var(--line-strong)] hover:bg-white hover:text-[var(--ink)] touch-manipulation select-none transition-[border-color,background-color,color] duration-150"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </motion.button>
                </motion.div>

                {/* Primary Email Box (1-click copy with animated checkmark swap + optional mailto) */}
                <motion.div
                  {...staggerItem(1)}
                  className="mt-5 rounded-2xl border border-[var(--line-faded)] bg-[#f6f8fb] p-3.5"
                >
                  <p className="text-[11px] font-medium text-[var(--ink-faint)]">Email</p>
                  <p className="mt-0.5 truncate text-sm font-semibold text-[var(--ink)]">
                    {PROFILE.email}
                  </p>

                  <div className="mt-3 flex flex-wrap sm:flex-nowrap items-center gap-2">
                    <motion.button
                      type="button"
                      onClick={handleCopyEmail}
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
                      className={`inline-flex flex-1 min-h-[42px] sm:min-h-[40px] items-center justify-center rounded-xl px-3.5 text-xs font-medium text-white touch-manipulation select-none transition-[background-color,box-shadow] duration-200 ${
                        copied
                          ? 'bg-[#0b0d10] ring-1 ring-emerald-400/50'
                          : 'bg-[#0b0d10] hover:bg-neutral-800'
                      }`}
                    >
                      <AnimatePresence mode="wait" initial={false}>
                        {copied ? (
                          <motion.span
                            key="copied"
                            initial={
                              shouldReduceMotion
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.78, filter: 'blur(2px)' }
                            }
                            animate={
                              shouldReduceMotion
                                ? { opacity: 1 }
                                : { opacity: 1, scale: 1, filter: 'blur(0px)' }
                            }
                            exit={
                              shouldReduceMotion
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.78, filter: 'blur(2px)' }
                            }
                            transition={{ duration: 0.16, ease: EASE_OUT_UI }}
                            className="inline-flex items-center gap-2"
                          >
                            <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                            <span>{pick({ en: 'Copied!', id: 'Tersalin!' })}</span>
                          </motion.span>
                        ) : (
                          <motion.span
                            key="copy"
                            initial={
                              shouldReduceMotion
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.78, filter: 'blur(2px)' }
                            }
                            animate={
                              shouldReduceMotion
                                ? { opacity: 1 }
                                : { opacity: 1, scale: 1, filter: 'blur(0px)' }
                            }
                            exit={
                              shouldReduceMotion
                                ? { opacity: 0 }
                                : { opacity: 0, scale: 0.78, filter: 'blur(2px)' }
                            }
                            transition={{ duration: 0.16, ease: EASE_OUT_UI }}
                            className="inline-flex items-center gap-2"
                          >
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{pick({ en: 'Copy email', id: 'Salin email' })}</span>
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </motion.button>

                    <motion.a
                      href={`mailto:${PROFILE.email}`}
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
                      className="inline-flex min-h-[42px] sm:min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[var(--line-faded)] bg-white px-3.5 text-xs font-medium text-[var(--ink)] hover:border-[var(--line-strong)] hover:-translate-y-[1px] hover:shadow-[0_6px_14px_rgba(11,13,16,0.06)] touch-manipulation select-none transition-[border-color,transform,box-shadow] duration-150"
                    >
                      <Mail className="h-3.5 w-3.5 text-[var(--ink-muted)]" aria-hidden="true" />
                      <span>{pick({ en: 'Mail app', id: 'Buka email' })}</span>
                    </motion.a>
                  </div>
                </motion.div>

                {/* Direct Social & Resume Links */}
                <div className="mt-3 grid grid-cols-1 gap-2">
                  <motion.a
                    {...staggerItem(2)}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
                    href={PROFILE.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="launch-arrow-group flex items-center justify-between rounded-2xl border border-[var(--line-faded)] bg-[#f6f8fb] px-3.5 py-3 hover:border-emerald-400/70 hover:bg-white hover:-translate-y-[1.5px] hover:shadow-[0_10px_24px_rgba(11,13,16,0.06)] touch-manipulation select-none transition-[border-color,background-color,transform,box-shadow] duration-200"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                        <WhatsAppGlyph className="h-[18px] w-[18px]" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-[var(--ink)] leading-tight">
                          WhatsApp
                        </span>
                        <span className="block truncate text-xs text-[var(--ink-faint)] tabular-nums">
                          {PROFILE.whatsappDisplay}
                        </span>
                      </span>
                    </span>
                    <LaunchArrow className="h-4 w-4 text-[var(--ink-muted)] shrink-0" />
                  </motion.a>

                  <motion.a
                    {...staggerItem(3)}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
                    href={PROFILE.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    className="launch-arrow-group flex items-center justify-between rounded-2xl border border-[var(--line-faded)] bg-[#f6f8fb] px-3.5 py-3 hover:border-[#57c1ff] hover:bg-white hover:-translate-y-[1.5px] hover:shadow-[0_10px_24px_rgba(0,153,255,0.08)] touch-manipulation select-none transition-[border-color,background-color,transform,box-shadow] duration-200"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#e8f6ff] text-[#0a66c2]">
                        <LinkedInGlyph className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-[var(--ink)] leading-tight">
                          LinkedIn
                        </span>
                        <span className="block truncate text-xs text-[var(--ink-faint)]">
                          Satria Bakti Wijaya
                        </span>
                      </span>
                    </span>
                    <LaunchArrow className="h-4 w-4 text-[var(--ink-muted)] shrink-0" />
                  </motion.a>

                  <motion.a
                    {...staggerItem(4)}
                    whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
                    href={PROFILE.github}
                    target="_blank"
                    rel="noreferrer"
                    className="launch-arrow-group flex items-center justify-between rounded-2xl border border-[var(--line-faded)] bg-[#f6f8fb] px-3.5 py-3 hover:border-[#57c1ff] hover:bg-white hover:-translate-y-[1.5px] hover:shadow-[0_10px_24px_rgba(0,153,255,0.08)] touch-manipulation select-none transition-[border-color,background-color,transform,box-shadow] duration-200"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white border border-[var(--line-faded)] text-[#0b0d10]">
                        <GitHubGlyph className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-[var(--ink)] leading-tight">
                          GitHub
                        </span>
                        <span className="block truncate text-xs text-[var(--ink-faint)]">
                          @SatriaBaktiWijaya
                        </span>
                      </span>
                    </span>
                    <LaunchArrow className="h-4 w-4 text-[var(--ink-muted)] shrink-0" />
                  </motion.a>

                  {PROFILE.cvUrl && (
                    <motion.a
                      {...staggerItem(5)}
                      whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
                      href={PROFILE.cvUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="launch-arrow-group flex items-center justify-between rounded-2xl border border-[var(--line-faded)] bg-[#f6f8fb] px-3.5 py-3 hover:border-[#57c1ff] hover:bg-white hover:-translate-y-[1.5px] hover:shadow-[0_10px_24px_rgba(0,153,255,0.08)] touch-manipulation select-none transition-[border-color,background-color,transform,box-shadow] duration-200"
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white border border-[var(--line-faded)] text-[#0077d4]">
                          <FileText className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-[var(--ink)] leading-tight">
                            {pick({ en: 'Resume / CV', id: 'Unduh CV' })}
                          </span>
                          <span className="block truncate text-xs text-[var(--ink-faint)]">
                            PDF
                          </span>
                        </span>
                      </span>
                      <LaunchArrow className="h-4 w-4 text-[var(--ink-muted)] shrink-0" />
                    </motion.a>
                  )}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </ContactModalContext.Provider>
  );
}
