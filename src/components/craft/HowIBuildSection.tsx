import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { CheckCircle2, RefreshCw, Sparkles, Target } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { BlurText } from '@/components/reactbits/BlurText';

interface HighlightSpanProps {
  children: ReactNode;
  icon: ReactNode;
  delay: number;
  spinOnHover?: boolean;
}

/**
 * Editorial inline highlight phrase with staggered Azure marker sweep on viewport entry
 * and a tactile micro-interaction icon bounce on hover.
 */
function AnimatedHighlight({
  children,
  icon,
  delay,
  spinOnHover = false,
}: HighlightSpanProps) {
  const reducedMotion = useReducedMotion();

  return (
    <span className="group/hl relative inline-flex items-baseline gap-1.5 px-1.5 py-0.5 rounded-lg font-medium text-[var(--ink)] cursor-default align-baseline transition-transform duration-200 hover:-translate-y-0.5">
      {/* Animated Azure highlighter wash sweeping left -> right */}
      <motion.span
        aria-hidden="true"
        initial={reducedMotion ? { scaleX: 1 } : { scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true, amount: 0.45 }}
        transition={{
          duration: 0.55,
          delay,
          ease: [0.22, 1, 0.36, 1],
        }}
        style={{ transformOrigin: 'left center' }}
        className="pointer-events-none absolute inset-0 -z-10 rounded-lg bg-[#e2f4ff] border border-[#bce6ff]/80 transition-colors duration-200 group-hover/hl:bg-[#cdeaff] group-hover/hl:border-[#57c1ff]"
      />
      <span
        aria-hidden="true"
        className={`inline-flex shrink-0 self-center text-[#0077d4] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          spinOnHover
            ? 'group-hover/hl:rotate-180 group-hover/hl:scale-110'
            : 'group-hover/hl:-translate-y-0.5 group-hover/hl:scale-110 group-hover/hl:-rotate-6'
        }`}
      >
        {icon}
      </span>
      <span className="relative">{children}</span>
    </span>
  );
}

export function HowIBuildSection() {
  const { lang, pick } = useLang();

  return (
    <section
      id="craft"
      data-biome="sea"
      className="relative scroll-mt-24 w-full bg-[var(--bg-page)] pt-1 sm:pt-3 lg:pt-4 pb-16 sm:pb-20 lg:pb-24"
    >
      <div className="relative z-10 mx-auto max-w-[920px] px-5 sm:px-8">
        <h2 className="font-display italic font-medium text-5xl sm:text-6xl leading-[1.02] tracking-tight text-[var(--ink)]">
          <BlurText text={pick({ en: 'How I Build', id: 'Cara Saya Membangun' })} />
        </h2>

        <p className="mt-6 sm:mt-8 text-[20px] sm:text-[25px] lg:text-[28px] leading-[1.62] tracking-[-0.014em] text-[var(--ink-muted)] font-normal text-pretty">
          {lang === 'id' ? (
            <>
              Setiap proyek selalu saya mulai dengan{' '}
              <AnimatedHighlight
                delay={0.08}
                icon={<Target className="h-[18px] w-[18px] sm:h-5 sm:w-5" />}
              >
                memperjelas masalahnya dulu
              </AnimatedHighlight>{' '}
              sebelum menulis baris kode pertama. Baru setelah arahnya jernih, solusinya saya
              bangun dan{' '}
              <AnimatedHighlight
                delay={0.22}
                icon={<Sparkles className="h-[18px] w-[18px] sm:h-5 sm:w-5" />}
              >
                diakselerasi lewat AI-assisted workflow
              </AnimatedHighlight>{' '}
              sambil memastikan hasilnya benar-benar{' '}
              <AnimatedHighlight
                delay={0.36}
                icon={<CheckCircle2 className="h-[18px] w-[18px] sm:h-5 sm:w-5" />}
              >
                menjawab kebutuhan klien &amp; pengguna
              </AnimatedHighlight>
              . Bagi saya,{' '}
              <AnimatedHighlight
                delay={0.5}
                spinOnHover
                icon={<RefreshCw className="h-[18px] w-[18px] sm:h-5 sm:w-5" />}
              >
                iterasi terus-menerus
              </AnimatedHighlight>{' '}
              adalah inti dari development sampai produknya terasa benar-benar matang.
            </>
          ) : (
            <>
              Every build starts by{' '}
              <AnimatedHighlight
                delay={0.08}
                icon={<Target className="h-[18px] w-[18px] sm:h-5 sm:w-5" />}
              >
                clarifying the real problem first
              </AnimatedHighlight>{' '}
              before writing a single line of code. Once the goal is sharp, I design the solution
              and{' '}
              <AnimatedHighlight
                delay={0.22}
                icon={<Sparkles className="h-[18px] w-[18px] sm:h-5 sm:w-5" />}
              >
                fire it up with AI-assisted workflows
              </AnimatedHighlight>
              , making sure every shipped detail actually{' '}
              <AnimatedHighlight
                delay={0.36}
                icon={<CheckCircle2 className="h-[18px] w-[18px] sm:h-5 sm:w-5" />}
              >
                solves the user&apos;s or client&apos;s problem
              </AnimatedHighlight>
              . Above all,{' '}
              <AnimatedHighlight
                delay={0.5}
                spinOnHover
                icon={<RefreshCw className="h-[18px] w-[18px] sm:h-5 sm:w-5" />}
              >
                continuous iteration
              </AnimatedHighlight>{' '}
              is the core of how I build — refining until every interaction feels effortless.
            </>
          )}
        </p>
      </div>
    </section>
  );
}
