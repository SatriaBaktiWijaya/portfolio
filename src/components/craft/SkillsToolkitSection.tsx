import { useState } from 'react';
import { motion } from 'motion/react';
import { useLang } from '@/context/LangContext';
import { PROFILE, type ToolkitItem } from '@/data/profile';
import { TechIcon } from '@/components/craft/TechIcon';
import { SpotlightCard } from '@/components/reactbits/SpotlightCard';
import { BlurText } from '@/components/reactbits/BlurText';
import { FadeContent } from '@/components/reactbits/FadeContent';

function ToolTile({
  item,
  showTag,
}: {
  item: ToolkitItem;
  showTag: boolean;
}) {
  const { pick } = useLang();
  const isAntigravity = item.name.toLowerCase().includes('antigravity');

  return (
    <div
      className={`group/tile relative min-w-0 flex items-center gap-2 sm:gap-2.5 rounded-2xl border bg-white px-2.5 sm:px-3 py-2.5 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isAntigravity
          ? 'border-[#bce6ff] shadow-[0_2px_10px_rgba(0,153,255,0.08)] hover:-translate-y-1.5 hover:border-[#0099ff] hover:shadow-[0_14px_26px_rgba(0,153,255,0.16)]'
          : 'border-[var(--line-faded)] shadow-[0_1px_2px_rgba(11,13,16,0.03)] hover:-translate-y-0.5 hover:border-[#57c1ff] hover:shadow-[0_8px_18px_rgba(0,153,255,0.09)]'
      }`}
    >
      {/* Crisp Icon Squircle */}
      <span
        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border transition-transform duration-200 group-hover/tile:scale-105 ${
          isAntigravity
            ? 'border-[#bce6ff] bg-[#f0f9ff]'
            : 'border-[var(--line-faded)] bg-[#f6f8fb] group-hover/tile:bg-[#f0f9ff] group-hover/tile:border-[#bce6ff]'
        }`}
      >
        <TechIcon name={item.name} className="h-[18px] w-[18px] shrink-0" />
      </span>

      {/* Label (+ ultra-short 2-word tag only in single-category focus view) */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate text-[13px] font-medium text-[var(--ink)] leading-tight">
            {item.name}
          </span>
          {isAntigravity && (
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0099ff]"
            />
          )}
        </div>
        {showTag && (
          <p className="mt-0.5 truncate text-[11px] text-[var(--ink-faint)] leading-tight">
            {pick(item.tag)}
          </p>
        )}
      </div>
    </div>
  );
}

export function SkillsToolkitSection() {
  const { pick } = useLang();
  const [activeFilter, setActiveFilter] = useState<string>('all');

  const groups = PROFILE.about.toolkit;
  const isSingleFocus = activeFilter !== 'all';
  const visibleGroups = isSingleFocus
    ? groups.filter((g) => g.id === activeFilter)
    : groups;

  return (
    <section
      id="skills-toolkit"
      className="mt-14 sm:mt-20 scroll-mt-24"
      aria-labelledby="skills-toolkit-heading"
    >
      {/* Header + Interactive Category Filter Pills */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5 sm:mb-6">
        <h2
          id="skills-toolkit-heading"
          className="font-display italic font-medium text-4xl sm:text-5xl leading-[1.05] tracking-tight text-[var(--ink)]"
        >
          <BlurText text={pick({ en: 'Skills & Toolkit', id: 'Keahlian & Teknologi' })} />
        </h2>

        <div
          role="tablist"
          aria-label={pick({ en: 'Filter skills by category', id: 'Filter keahlian' })}
          className="flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-full border border-[var(--line-faded)] bg-[#f6f8fb] p-1 self-start md:self-auto"
        >
          {[
            { id: 'all', label: pick({ en: 'All', id: 'Semua' }) },
            ...groups.map((g) => ({ id: g.id, label: pick(g.shortLabel) })),
          ].map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFilter(tab.id)}
                className={`relative shrink-0 whitespace-nowrap rounded-full px-2.5 sm:px-3 min-h-[34px] sm:min-h-[32px] py-1.5 text-xs font-medium touch-manipulation select-none transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="skills-tab-pill"
                    transition={{ type: 'spring', duration: 0.36, bounce: 0.16 }}
                    className="absolute inset-0 rounded-full bg-[#0b0d10] shadow-xs"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Symmetrical 2x2 Studio Bento Grid (or Full-Width Focus View when filtered) */}
      <div
        className={`grid grid-cols-1 gap-4 sm:gap-5 ${
          isSingleFocus ? '' : 'md:grid-cols-2'
        }`}
      >
        {visibleGroups.map((group, gIdx) => (
          <FadeContent key={group.id} delay={(gIdx % 2) * 0.08} y={20} className="h-full">
            <SpotlightCard className="h-full rounded-[24px] border border-[var(--line-faded)] bg-[#f6f8fb] p-4 sm:p-6 transition-colors hover:border-[var(--line-strong)]">
            <div>
              {/* Compact Category Bar */}
              <div className="flex items-center justify-between gap-2 mb-3.5 sm:mb-4">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex h-5 shrink-0 items-center justify-center rounded-md bg-[#e8f6ff] border border-[#bce6ff] px-1.5 text-[10px] font-semibold text-[#0077d4] tabular-nums">
                    {group.index}
                  </span>
                  <h3 className="truncate text-sm font-semibold tracking-tight text-[var(--ink)]">
                    {pick(group.group)}
                  </h3>
                </div>
                <span className="text-[11px] font-medium text-[var(--ink-faint)] tabular-nums shrink-0">
                  {String(group.items.length).padStart(2, '0')}
                </span>
              </div>

              {/* Tactile Elevated Tool Tiles */}
              <div
                className={`grid gap-2 sm:gap-2.5 ${
                  isSingleFocus
                    ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3'
                }`}
              >
                {group.items.map((item) => (
                  <ToolTile
                    key={item.name}
                    item={item}
                    showTag={isSingleFocus}
                  />
                ))}
              </div>
            </div>
            </SpotlightCard>
          </FadeContent>
        ))}
      </div>
    </section>
  );
}
