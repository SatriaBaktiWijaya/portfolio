import { useState } from 'react';
import { useLang } from '@/context/LangContext';
import type { ProjectEntry } from '@/data/projects';
import { Recording } from '@/components/craft/Recording';

interface ProjectPreviewProps {
  project: ProjectEntry;
  interactive?: boolean;
}

function RiceGuardPreview({ interactive = false }: { interactive?: boolean }) {
  const { pick } = useLang();
  const [selectedPair, setSelectedPair] = useState<'west' | 'east'>('west');

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-black/8 bg-white p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono-tech font-medium text-slate-800">
          WebGIS · 38 {pick({ en: 'Provinces', id: 'Provinsi' })}
        </span>
        <div className="flex items-center gap-2 text-xs font-medium">
          <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-800 border border-emerald-200">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
            Surplus
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-0.5 text-amber-800 border border-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-600" aria-hidden="true" />
            Defisit
          </span>
        </div>
      </div>

      {/* Stylized Indonesia archipelago spatial balance schematic */}
      <div className="relative my-3 flex-1 min-h-[120px] rounded-lg bg-[#f4f8fc] border border-slate-200/80 p-3 flex items-center justify-center">
        <svg viewBox="0 0 420 140" className="w-full h-full max-h-[145px]" aria-hidden="true">
          {/* Stylized island silhouettes */}
          <path d="M22 44 L70 76 L62 92 L16 62 Z" fill="#dbeafe" stroke="#93c5fd" strokeWidth="1" />
          <path d="M84 96 L170 100 L172 114 L82 108 Z" fill="#bbf7d0" stroke="#4ade80" strokeWidth="1.2" />
          <path d="M148 34 L208 32 L214 76 L154 78 Z" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1" />
          <path d="M236 32 L274 36 L264 82 L234 74 Z" fill="#bbf7d0" stroke="#4ade80" strokeWidth="1.2" />
          <path d="M180 108 L266 112 L262 124 L178 120 Z" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1" />
          <path d="M318 48 L398 62 L404 98 L330 88 Z" fill="#fef3c7" stroke="#f59e0b" strokeWidth="1.2" />

          {/* Allocation flow arcs */}
          <path
            d="M128 102 Q 95 62 54 66"
            fill="none"
            stroke={selectedPair === 'west' ? '#0099ff' : '#94a3b8'}
            strokeWidth={selectedPair === 'west' ? '2.2' : '1.2'}
            strokeDasharray="4 4"
          />
          <path
            d="M254 58 Q 312 36 356 70"
            fill="none"
            stroke={selectedPair === 'east' ? '#0099ff' : '#94a3b8'}
            strokeWidth={selectedPair === 'east' ? '2.2' : '1.2'}
            strokeDasharray="4 4"
          />

          {/* Nodes */}
          <circle cx="128" cy="102" r="5" fill="#16a34a" />
          <circle cx="54" cy="66" r="4.5" fill="#d97706" />
          <circle cx="254" cy="58" r="5" fill="#16a34a" />
          <circle cx="356" cy="70" r="4.5" fill="#d97706" />
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        {interactive ? (
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setSelectedPair('west');
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedPair === 'west'
                  ? 'bg-[#0b0d10] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Jawa &rarr; Sumatera
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setSelectedPair('east');
              }}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedPair === 'east'
                  ? 'bg-[#0b0d10] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              Sulsel &rarr; Kawasan Timur
            </button>
          </div>
        ) : (
          <span className="font-mono-tech text-xs text-slate-500">
            Leaflet + FastAPI Allocation Core
          </span>
        )}
        <span className="text-xs font-medium text-slate-700">
          {pick({ en: 'Surplus-Deficit Matching', id: 'Pencocokan Surplus-Defisit' })}
        </span>
      </div>
    </div>
  );
}

function FieldShiftPreview({ interactive = false }: { interactive?: boolean }) {
  const { pick } = useLang();
  const [caution, setCaution] = useState<'balanced' | 'caution'>('caution');

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-black/8 bg-white p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-mono-tech font-medium text-slate-800">
          NASA HLS 30m + ECOSTRESS
        </span>
        <span className="rounded-md bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-900 border border-sky-200">
          El Nino Analog
        </span>
      </div>

      {/* Satellite plot & phenology visual */}
      <div className="my-3 rounded-lg bg-[#f4f8fc] border border-slate-200/80 p-3 flex flex-col gap-2.5">
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>Banyumas Study Plot (Karangrau)</span>
          <span className="font-mono-tech text-slate-800">
            {caution === 'caution' ? 'CVaR Risk Guarded' : 'Growth Weighted'}
          </span>
        </div>
        <svg viewBox="0 0 320 68" className="w-full h-14" aria-hidden="true">
          <line x1="0" y1="58" x2="320" y2="58" stroke="#cbd5e1" strokeWidth="1" />
          {/* Baseline Padi-Padi-Bera curve */}
          <path
            d="M 8 52 Q 55 12, 102 48 Q 145 18, 194 52 L 308 54"
            fill="none"
            stroke="#94a3b8"
            strokeWidth="1.75"
            strokeDasharray="3 3"
          />
          {/* Optimal rotation curve */}
          <path
            d={
              caution === 'caution'
                ? 'M 8 52 Q 55 12, 102 46 Q 145 16, 194 44 Q 248 16, 308 32'
                : 'M 8 52 Q 55 10, 102 44 Q 148 12, 198 42 Q 252 22, 308 38'
            }
            fill="none"
            stroke="#0099ff"
            strokeWidth="2.4"
          />
        </svg>
        <div className="grid grid-cols-3 gap-1.5 text-xs">
          <div className="rounded bg-white px-2 py-1 border border-slate-200/70">
            <span className="block text-slate-500">Season 1</span>
            <span className="font-medium text-slate-900">Padi</span>
          </div>
          <div className="rounded bg-white px-2 py-1 border border-slate-200/70">
            <span className="block text-slate-500">Season 2</span>
            <span className="font-medium text-slate-900">Padi Gadu</span>
          </div>
          <div className="rounded bg-emerald-50 px-2 py-1 border border-emerald-200">
            <span className="block text-emerald-700">Alt A</span>
            <span className="font-medium text-emerald-950">Kacang Hijau</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-xs">
        {interactive ? (
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setCaution('caution');
              }}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                caution === 'caution'
                  ? 'bg-[#0b0d10] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {pick({ en: 'Caution Focus', id: 'Fokus Mitigasi' })}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setCaution('balanced');
              }}
              className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                caution === 'balanced'
                  ? 'bg-[#0b0d10] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {pick({ en: 'Yield Focus', id: 'Fokus Panen' })}
            </button>
          </div>
        ) : (
          <span className="font-mono-tech text-slate-500">DeckGL · MapLibre · CVaR</span>
        )}
        <span className="text-slate-600">{pick({ en: 'Pareto Rotation', id: 'Rotasi Pareto' })}</span>
      </div>
    </div>
  );
}

function NgelaprakPreview() {
  const { pick } = useLang();

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-black/8 bg-white p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono-tech font-medium text-slate-800">
          Workspace &rarr; .docx + .pdf
        </span>
        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
          Native AST / GDI
        </span>
      </div>

      <div className="my-3 grid grid-cols-2 gap-2.5 flex-1">
        {/* Structured Input Folders */}
        <div className="rounded-lg bg-slate-50 border border-slate-200/80 p-2.5 flex flex-col justify-between text-xs">
          <span className="font-mono-tech font-medium text-slate-700">
            {pick({ en: 'Auto-Scaffold', id: 'Tata Direktori' })}
          </span>
          <ul className="space-y-1 font-mono-tech text-slate-600">
            <li>Modul/</li>
            <li>Code/</li>
            <li>Laprak/screenshots/</li>
          </ul>
          <span className="text-xs text-slate-500">NetBeans · Code::Blocks</span>
        </div>

        {/* Compiled Academic Sheet */}
        <div className="rounded-lg bg-white border border-slate-200 shadow-xs p-2.5 flex flex-col justify-between">
          <div className="space-y-1.5">
            <div className="h-2 w-3/4 rounded-xs bg-slate-900" />
            <div className="h-1.5 w-1/2 rounded-xs bg-slate-300" />
          </div>
          <div className="my-2 rounded bg-sky-50 border border-sky-200/80 p-1.5">
            <div className="h-1.5 w-4/5 rounded-xs bg-sky-500/70 mb-1" />
            <div className="h-1.5 w-2/3 rounded-xs bg-sky-300" />
          </div>
          <div className="flex items-center justify-between text-xs font-mono-tech text-slate-700">
            <span>LAPRAK.DOCX</span>
            <span className="text-sky-700">PDF OK</span>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-600">
        <span className="font-mono-tech text-slate-500">Python · python-docx</span>
        <span>{pick({ en: 'Zero manual formatting', id: 'Tanpa format manual' })}</span>
      </div>
    </div>
  );
}

function EtalasePreview() {
  const { pick } = useLang();

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-black/8 bg-white p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono-tech font-medium text-slate-800">
          Laravel + Livewire
        </span>
        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800 border border-emerald-200">
          {pick({ en: '3 Role Views', id: '3 Peran Aktif' })}
        </span>
      </div>

      <div className="my-3 grid grid-cols-1 gap-2 flex-1">
        <div className="rounded-lg border border-slate-200/80 bg-[#f6faf6] p-2.5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-900">Cabai Merah &amp; Tomat Segar</p>
            <p className="text-xs text-slate-600">Chapter Petani Muda · Panen Minggu Ini</p>
          </div>
          <span className="rounded bg-white px-2 py-0.5 text-xs font-medium text-emerald-800 border border-emerald-200">
            Ready
          </span>
        </div>
        <div className="rounded-lg border border-slate-200/80 bg-slate-50 p-2.5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-900">Permintaan Dapur HoReCa</p>
            <p className="text-xs text-slate-600">Bursa Stok Intra-Supply Koperasi</p>
          </div>
          <span className="rounded bg-white px-2 py-0.5 text-xs font-medium text-slate-700 border border-slate-200">
            Matched
          </span>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-600">
        <span className="font-mono-tech text-slate-500">Petani · HoReCa · Koperasi</span>
        <span>{pick({ en: 'Real-time harvest stock', id: 'Stok panen real-time' })}</span>
      </div>
    </div>
  );
}

function KopiLokaPreview() {
  const { pick } = useLang();

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-black/8 bg-[#fbf7f2] p-4 sm:p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between text-xs">
        <span className="font-mono-tech font-medium text-[#3c2415]">
          Single-Origin Roastery
        </span>
        <span className="rounded-md bg-white px-2 py-0.5 text-xs font-medium text-[#7c3e20] border border-[#e5d5c3]">
          1,450 mdpl
        </span>
      </div>

      <div className="my-3 rounded-lg bg-white border border-[#e8dccb] p-3 flex flex-col gap-2">
        <div className="flex items-baseline justify-between">
          <span className="font-display italic text-2xl text-[#1e120b]">
            Kopi Loka Reserve
          </span>
          <span className="font-mono-tech text-xs text-[#7c3e20]">Anaerobic Natural</span>
        </div>
        {/* Roast profile curve */}
        <svg viewBox="0 0 260 44" className="w-full h-10" aria-hidden="true">
          <path
            d="M 4 38 C 60 36, 110 14, 175 12 C 215 11, 240 16, 256 20"
            fill="none"
            stroke="#c4552b"
            strokeWidth="2.2"
          />
          <circle cx="175" cy="12" r="3.5" fill="#1e120b" />
        </svg>
        <div className="flex flex-wrap gap-1.5 text-xs text-[#5c4033]">
          <span className="rounded bg-[#f7efe6] px-2 py-0.5">Dark Cherry</span>
          <span className="rounded bg-[#f7efe6] px-2 py-0.5">Cacao Nib</span>
          <span className="rounded bg-[#f7efe6] px-2 py-0.5">Medium Roast</span>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-[#6e5143]">
        <span className="font-mono-tech">Origin · Menu · Booking</span>
        <span>{pick({ en: 'Artisanal web craft', id: 'Web roastery artisanal' })}</span>
      </div>
    </div>
  );
}

export function ProjectPreview({ project, interactive = false }: ProjectPreviewProps) {
  if (project.media?.video) {
    return (
      <div className="card-media h-full w-full">
        <Recording
          src={project.media.video}
          poster={project.media.poster}
          playMode="viewport"
          className="h-full w-full rounded-xl"
        />
      </div>
    );
  }

  if (project.media?.poster) {
    return (
      <div className="card-media h-full w-full">
        <img
          src={project.media.poster}
          alt={project.title}
          width={1600}
          height={1000}
          className="h-full w-full rounded-xl object-cover"
        />
      </div>
    );
  }

  return (
    <div className="card-media h-full w-full">
      {project.previewKind === 'riceguard' && <RiceGuardPreview interactive={interactive} />}
      {project.previewKind === 'field-shift' && <FieldShiftPreview interactive={interactive} />}
      {project.previewKind === 'ngelaprak' && <NgelaprakPreview />}
      {project.previewKind === 'etalase-pertanian' && <EtalasePreview />}
      {project.previewKind === 'kopi-loka' && <KopiLokaPreview />}
    </div>
  );
}
