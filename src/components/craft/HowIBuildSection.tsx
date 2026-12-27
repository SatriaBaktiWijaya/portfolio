import { Fragment, useMemo, useRef, type ReactNode } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { CheckCircle2, RefreshCw, Sparkles, Target } from 'lucide-react';
import { useLang } from '@/context/LangContext';
import { BlurText } from '@/components/reactbits/BlurText';

type HighlightIconKey = 'target' | 'sparkles' | 'check' | 'refresh';

type CopySegment =
  | { kind: 'text'; text: string }
  | {
      kind: 'highlight';
      text: string;
      icon: HighlightIconKey;
      spinOnHover?: boolean;
      /** Punctuation glued immediately after the pill with zero trailing whitespace */
      punctuation?: string;
    };

const EN_SEGMENTS: readonly CopySegment[] = [
  { kind: 'text', text: 'Every build starts by' },
  {
    kind: 'highlight',
    text: 'clarifying the real problem first',
    icon: 'target',
  },
  {
    kind: 'text',
    text: 'before writing a single line of code. Once the goal is sharp, I design the solution and',
  },
  {
    kind: 'highlight',
    text: 'fire it up with AI-assisted workflows',
    icon: 'sparkles',
    punctuation: ',',
  },
  { kind: 'text', text: 'making sure every shipped detail actually' },
  {
    kind: 'highlight',
    text: "solves the user's or client's problem",
    icon: 'check',
    punctuation: '.',
  },
  { kind: 'text', text: 'Above all,' },
  {
    kind: 'highlight',
    text: 'continuous iteration',
    icon: 'refresh',
    spinOnHover: true,
  },
  {
    kind: 'text',
    text: 'is the core of how I build — refining until every interaction feels effortless.',
  },
];

const ID_SEGMENTS: readonly CopySegment[] = [
  { kind: 'text', text: 'Setiap proyek selalu saya mulai dengan' },
  {
    kind: 'highlight',
    text: 'memperjelas masalahnya dulu',
    icon: 'target',
  },
  {
    kind: 'text',
    text: 'sebelum menulis baris kode pertama. Baru setelah arahnya jernih, solusinya saya bangun dan',
  },
  {
    kind: 'highlight',
    text: 'diakselerasi lewat AI-assisted workflow',
    icon: 'sparkles',
  },
  { kind: 'text', text: 'sambil memastikan hasilnya benar-benar' },
  {
    kind: 'highlight',
    text: 'menjawab kebutuhan klien & pengguna',
    icon: 'check',
    punctuation: '.',
  },
  { kind: 'text', text: 'Bagi saya,' },
  {
    kind: 'highlight',
    text: 'iterasi terus-menerus',
    icon: 'refresh',
    spinOnHover: true,
  },
  {
    kind: 'text',
    text: 'adalah inti dari development sampai produknya terasa benar-benar matang.',
  },
];

function renderHighlightIcon(key: HighlightIconKey): ReactNode {
  const cls = 'h-[17px] w-[17px] sm:h-5 sm:w-5';
  switch (key) {
    case 'target':
      return <Target className={cls} />;
    case 'sparkles':
      return <Sparkles className={cls} />;
    case 'check':
      return <CheckCircle2 className={cls} />;
    case 'refresh':
      return <RefreshCw className={cls} />;
  }
}

const GHOST_OPACITY = 0.18;
const WORD_WINDOW_SPAN = 0.095;

function getWordRange(index: number, totalWords: number): [number, number] {
  if (totalWords <= 1) return [0, 1];
  const maxStart = 1 - WORD_WINDOW_SPAN;
  const start = (index / (totalWords - 1)) * maxStart;
  return [start, Math.min(1, start + WORD_WINDOW_SPAN)];
}

interface ScrollWordProps {
  children: ReactNode;
  progress: MotionValue<number>;
  range: [number, number];
  reducedMotion: boolean;
  className?: string;
}

function ScrollWord({
  children,
  progress,
  range,
  reducedMotion,
  className = '',
}: ScrollWordProps) {
  const opacity = useTransform(progress, range, [GHOST_OPACITY, 1]);

  if (reducedMotion) {
    return <span className={className}>{children}</span>;
  }

  return (
    <motion.span style={{ opacity }} className={className}>
      {children}
    </motion.span>
  );
}

interface ScrollHighlightPhraseProps {
  words: readonly string[];
  startIndex: number;
  totalWords: number;
  icon: HighlightIconKey;
  spinOnHover?: boolean;
  punctuation?: string;
  progress: MotionValue<number>;
  reducedMotion: boolean;
}

/**
 * Editorial inline Azure highlight phrase synchronized with scroll progress.
 * Uses true inline flow with `box-decoration-break: clone` so multi-word phrases wrap cleanly
 * on 375px–390px viewports with zero horizontal overflow, while sweeping the Azure wash
 * smoothly left-to-right as scroll progress crosses each phrase.
 */
function ScrollHighlightPhrase({
  words,
  startIndex,
  totalWords,
  icon,
  spinOnHover = false,
  punctuation,
  progress,
  reducedMotion,
}: ScrollHighlightPhraseProps) {
  const lastIndex = startIndex + words.length - 1;
  const [phraseStart] = getWordRange(startIndex, totalWords);
  const [, phraseEnd] = getWordRange(lastIndex, totalWords);
  const sweepEnd = Math.min(1, phraseEnd);

  const sweepSize = useTransform(progress, (v) => {
    const span = Math.max(0.001, sweepEnd - phraseStart);
    const t = Math.min(1, Math.max(0, (v - phraseStart) / span));
    // Gentle ease-out cubic feel along the scroll sweep
    const eased = 1 - (1 - t) ** 2.2;
    return `${(eased * 100).toFixed(1)}% 100%`;
  });

  const borderColor = useTransform(progress, (v) => {
    const span = Math.max(0.001, sweepEnd - phraseStart);
    const t = Math.min(1, Math.max(0, (v - phraseStart) / span));
    return `rgba(188, 230, 255, ${(t * 0.88).toFixed(3)})`;
  });

  const iconRange = getWordRange(startIndex, totalWords);
  const iconOpacity = useTransform(progress, iconRange, [0.22, 1]);
  const iconScale = useTransform(progress, iconRange, [0.92, 1]);

  const lastWordRange = getWordRange(lastIndex, totalWords);
  const [firstWord, ...restWords] = words;

  return (
    <>
      <motion.span
        style={
          reducedMotion
            ? {
                backgroundSize: '100% 100%',
                borderColor: 'rgba(188, 230, 255, 0.88)',
              }
            : {
                backgroundSize: sweepSize,
                borderColor,
              }
        }
        className={`how-hl group/hl relative inline rounded-[7px] border pl-[0.24em] py-[0.05em] font-medium text-[var(--ink)] cursor-default ${
          punctuation ? 'pr-[0.16em]' : 'pr-[0.22em]'
        }`}
      >
        {/* Keep icon + first word together so the icon never orphans at a line break */}
        <span className="inline-flex items-baseline whitespace-nowrap">
          <motion.span
            aria-hidden="true"
            style={reducedMotion ? undefined : { opacity: iconOpacity, scale: iconScale }}
            className={`how-hl-icon inline-flex shrink-0 self-center mr-[0.26em] text-[#0077d4] ${
              spinOnHover ? 'how-hl-icon-spin' : 'how-hl-icon-tilt'
            }`}
          >
            {renderHighlightIcon(icon)}
          </motion.span>
          <ScrollWord
            progress={progress}
            range={getWordRange(startIndex, totalWords)}
            reducedMotion={reducedMotion}
          >
            {firstWord}
          </ScrollWord>
        </span>
        {restWords.map((word, idx) => {
          const wordIndex = startIndex + 1 + idx;
          return (
            <Fragment key={`${startIndex}-${idx}`}>
              {' '}
              <ScrollWord
                progress={progress}
                range={getWordRange(wordIndex, totalWords)}
                reducedMotion={reducedMotion}
              >
                {word}
              </ScrollWord>
            </Fragment>
          );
        })}
      </motion.span>
      {punctuation && (
        <ScrollWord
          progress={progress}
          range={lastWordRange}
          reducedMotion={reducedMotion}
          className="inline text-[var(--ink)]"
        >
          {punctuation}
        </ScrollWord>
      )}
    </>
  );
}

interface IndexedSegment {
  segment: CopySegment;
  words: string[];
  startIndex: number;
}

export function HowIBuildSection() {
  const { lang, pick } = useLang();
  const reducedMotion = Boolean(useReducedMotion());
  const paragraphRef = useRef<HTMLParagraphElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: paragraphRef,
    offset: ['start 0.86', 'end 0.44'],
  });

  const { indexedSegments, totalWords } = useMemo(() => {
    const source = lang === 'id' ? ID_SEGMENTS : EN_SEGMENTS;
    let cursor = 0;
    const mapped: IndexedSegment[] = source.map((segment) => {
      const words = segment.text.trim().split(/\s+/);
      const startIndex = cursor;
      cursor += words.length;
      return { segment, words, startIndex };
    });
    return { indexedSegments: mapped, totalWords: cursor };
  }, [lang]);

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

        <p
          ref={paragraphRef}
          className="mt-6 sm:mt-8 text-[19px] sm:text-[25px] lg:text-[28px] leading-[1.72] sm:leading-[1.64] tracking-[-0.014em] text-[var(--ink)] font-normal text-pretty"
        >
          {indexedSegments.map(({ segment, words, startIndex }, segIdx) => {
            const addLeadingSpace = segIdx > 0;
            if (segment.kind === 'highlight') {
              return (
                <Fragment key={`${lang}-hl-${segIdx}`}>
                  {addLeadingSpace ? ' ' : null}
                  <ScrollHighlightPhrase
                    words={words}
                    startIndex={startIndex}
                    totalWords={totalWords}
                    icon={segment.icon}
                    spinOnHover={segment.spinOnHover}
                    punctuation={segment.punctuation}
                    progress={scrollYProgress}
                    reducedMotion={reducedMotion}
                  />
                </Fragment>
              );
            }

            return (
              <Fragment key={`${lang}-txt-${segIdx}`}>
                {addLeadingSpace ? ' ' : null}
                {words.map((word, wIdx) => {
                  const globalIdx = startIndex + wIdx;
                  return (
                    <Fragment key={`${lang}-w-${globalIdx}`}>
                      {wIdx > 0 ? ' ' : null}
                      <ScrollWord
                        progress={scrollYProgress}
                        range={getWordRange(globalIdx, totalWords)}
                        reducedMotion={reducedMotion}
                      >
                        {word}
                      </ScrollWord>
                    </Fragment>
                  );
                })}
              </Fragment>
            );
          })}
        </p>
      </div>
    </section>
  );
}
