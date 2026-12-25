import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../store';
import { usePrefs } from '../prefs';
import { CalcToolId } from '../pages/ToolsPage';
import { ProjectTestContext } from '../types';
import {
  HK_GOV_SPECS,
  GOV_DEPTS,
  GovDeptId,
  GovTestSpecItem,
  BD_ROCK_TABLE_2_1,
} from '../data/hkGovSpecs';
import {
  MobileSonicCalc,
  MobileBleedingCalc,
  MobileKodenCalc,
  MobileFlowConeCalc,
  MobilePointLoadCalc,
} from './MobileSimpleCalcs';
import { MobilePlateLoadCalc, MobileInclinometerCalc } from './MobileHeavyCalcs';
import { JobRefSummaryView } from '../components/tools/JobRefSummaryView';
import {
  Calculator,
  Landmark,
  FolderKanban,
  Droplets,
  Layers,
  Radio,
  Activity,
  Timer,
  Hammer,
  Compass,
  Search,
  Copy,
} from 'lucide-react';

type SpecMetricTone = 'brand' | 'emerald' | 'amber' | 'rose' | 'violet';

const METRIC_TONE_CLASSES: Record<SpecMetricTone, string> = {
  brand: 'border-sky-200 bg-sky-50 text-sky-900',
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  amber: 'border-amber-200 bg-amber-50 text-amber-900',
  rose: 'border-rose-200 bg-rose-50 text-rose-900',
  violet: 'border-violet-200 bg-violet-50 text-violet-900',
};

const STP_TO_CALC_ID: Record<string, CalcToolId> = {
  KD: 'koden',
  SO: 'sonic',
  FC: 'flowcone',
  BL: 'bleeding',
  PO: 'pointload',
  PLT: 'plt',
  VC: 'inclinometer',
};

export const MobileToolsView: React.FC<{
  forcedMode?: 'calc' | 'registry' | 'specs' | null;
  forcedTool?: CalcToolId | null;
  forcedProjectContext?: ProjectTestContext | null;
  onBackToProject?: (jobNo: string) => void;
  onConsumeJump?: () => void;
}> = ({ forcedMode, forcedTool, forcedProjectContext, onBackToProject, onConsumeJump }) => {
  const { setStpPreviewCode, calcRecords, pushToast } = useApp();
  const { lang, tx } = usePrefs();
  const [mode, setMode] = useState<'calc' | 'registry' | 'specs'>('calc');
  const [activeTool, setActiveTool] = useState<CalcToolId>('koden');
  const [activeProjectContext, setActiveProjectContext] = useState<ProjectTestContext | null>(
    forcedProjectContext || null
  );
  const [deptFilter, setDeptFilter] = useState<'ALL' | GovDeptId>('ALL');
  const [specQuery, setSpecQuery] = useState('');

  const filteredSpecs = useMemo(() => {
    const q = specQuery.trim().toLowerCase();
    if (!q) return HK_GOV_SPECS;
    return HK_GOV_SPECS.filter((item) => {
      const deptsText = Object.values(item.depts)
        .map((d) => {
          const mTxt = (d.metrics || [])
            .map((m) => `${m.label} ${m.labelEn || ''} ${m.value} ${m.valueEn || ''}`)
            .join(' ');
          return `${d.clauseZh} ${d.clauseEn} ${d.criteriaZh} ${d.criteriaEn} ${d.keyLimitBadge} ${d.keyLimitBadgeEn || ''} ${d.highlightBadge || ''} ${d.highlightBadgeEn || ''} ${mTxt}`;
        })
        .join(' ');
      const hay =
        `${item.titleZh} ${item.titleEn} ${item.summaryZh} ${item.summaryEn} ${item.testStd} ${item.stpCode || ''} ${deptsText}`.toLowerCase();
      return hay.includes(q);
    });
  }, [specQuery]);

  const handleCopyTestSpec = (item: GovTestSpecItem) => {
    const isEn = lang === 'en';
    const sep = isEn ? ' ; ' : ' ； ';
    const lines = GOV_DEPTS.map((d) => {
      const r = item.depts[d.id];
      const badge = isEn
        ? r.highlightBadgeEn || r.keyLimitBadgeEn || r.highlightBadge || r.keyLimitBadge
        : r.highlightBadge || r.keyLimitBadge;
      const clause = isEn ? r.clauseEn : r.clauseZh;
      const flat = (isEn ? r.criteriaEn : r.criteriaZh).replace(/\n/g, sep);
      return `[${d.short}] ${clause} · ${badge} — ${flat}`;
    });
    const code = item.stpCode || item.id.toUpperCase();
    const header = isEn
      ? `[${code} · ${item.titleEn} — ${item.testStd}]`
      : `【${code} · ${item.titleZh} — ${item.testStd}】`;
    navigator.clipboard?.writeText(`${header}\n${lines.join('\n')}`);
    pushToast(
      tx('已複製部門驗收標準', 'Copied Dept Acceptance Criteria'),
      `${item.stpCode || ''} · ${item.testStd}`
    );
  };

  useEffect(() => {
    if (forcedMode) setMode(forcedMode);
    if (forcedTool) setActiveTool(forcedTool);
    if (forcedProjectContext) setActiveProjectContext(forcedProjectContext);
    if (forcedMode || forcedTool || forcedProjectContext) onConsumeJump?.();
  }, [forcedMode, forcedTool, forcedProjectContext, onConsumeJump]);

  const tools: { id: CalcToolId; Icon: React.ElementType; title: string; sub: string; code: string }[] = [
    { id: 'koden', Icon: Radio, title: 'Koden', sub: 'TM3 · 1:N', code: 'KD' },
    { id: 'sonic', Icon: Activity, title: 'Sonic CSL', sub: 'D6760 · FAT', code: 'SO' },
    { id: 'flowcone', Icon: Timer, title: 'Flow Cone', sub: 'C939 · 0.2s', code: 'FC' },
    { id: 'bleeding', Icon: Droplets, title: 'Bleeding', sub: 'C940 · 0.2%', code: 'BL' },
    { id: 'pointload', Icon: Hammer, title: 'Point Load', sub: 'Is(50) MPa', code: 'PO' },
    { id: 'plt', Icon: Layers, title: 'Plate Load', sub: '4-DG · Es', code: 'PLT' },
    { id: 'inclinometer', Icon: Compass, title: 'Verticality', sub: 'PeeWee · VC', code: 'VC' },
  ];

  return (
    <div
      className="space-y-3 w-full min-w-0"
      style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))' }}
    >
      <div className="rounded-2xl bg-white p-3.5 border border-slate-200/90 shadow-xs space-y-2.5">
        <div>
          <h1 className="text-base font-extrabold text-slate-900">
            {tx('現場計算、編號總表及部門標準', 'Field Calculators, Job Ref. & Specs')}
          </h1>
          <p className="text-[11px] text-slate-500">
            {tx(
              '全 7 項測試單手計算器、Job Ref. 總表及四大政府部門驗收要求',
              'All 7 mobile calculators, Job Ref. registry and HK Dept acceptance criteria'
            )}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-[11px] font-extrabold">
          <button
            type="button"
            onClick={() => setMode('calc')}
            className={`min-h-[44px] inline-flex items-center justify-center gap-1 rounded-lg py-2 cursor-pointer ${
              mode === 'calc' ? 'bg-white text-brand-deep shadow-xs' : 'text-slate-600'
            }`}
          >
            <Calculator className="h-3.5 w-3.5 shrink-0" /> {tx(`計算 · ${tools.length}`, `Calc · ${tools.length}`)}
          </button>
          <button
            type="button"
            onClick={() => setMode('registry')}
            className={`min-h-[44px] inline-flex items-center justify-center gap-1 rounded-lg py-2 cursor-pointer ${
              mode === 'registry' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            <FolderKanban className="h-3.5 w-3.5 shrink-0" /> {tx(`編號 · ${calcRecords.length}`, `Ref. · ${calcRecords.length}`)}
          </button>
          <button
            type="button"
            onClick={() => setMode('specs')}
            className={`min-h-[44px] inline-flex items-center justify-center gap-1 rounded-lg py-2 cursor-pointer ${
              mode === 'specs' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600'
            }`}
          >
            <Landmark className="h-3.5 w-3.5 shrink-0" /> {tx(`標準 · ${HK_GOV_SPECS.length}`, `Specs · ${HK_GOV_SPECS.length}`)}
          </button>
        </div>
      </div>

      {activeProjectContext && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brand/30 bg-brand-wash/75 px-3 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
              {activeProjectContext.jobNo}
            </span>
            <span className="rounded-md bg-brand px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
              {activeProjectContext.testCode}
            </span>
            <span className="truncate font-bold text-slate-900">
              {activeProjectContext.shortName || activeProjectContext.projectTitle}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {onBackToProject && (
              <button
                type="button"
                onClick={() => onBackToProject(activeProjectContext.jobNo)}
                className="rounded-lg bg-white border border-brand/30 px-2 py-1 text-[10px] font-extrabold text-brand-deep cursor-pointer"
              >
                {tx('返回工程', 'Back')}
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveProjectContext(null)}
              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] font-bold text-slate-500 cursor-pointer"
            >
              {tx('清除', 'Clear')}
            </button>
          </div>
        </div>
      )}

      {mode === 'registry' ? (
        <JobRefSummaryView />
      ) : mode === 'calc' ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {tools.map((t) => {
              const active = activeTool === t.id;
              const ToolIcon = t.Icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTool(t.id)}
                  className={`min-h-[56px] rounded-2xl border p-2.5 text-left transition cursor-pointer ${
                    active
                      ? 'border-brand bg-brand-wash ring-2 ring-brand/25'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <ToolIcon className={`h-4 w-4 ${active ? 'text-brand' : 'text-slate-500'}`} />
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-extrabold ${
                        active ? 'bg-brand text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {t.code}
                    </span>
                  </div>
                  <div className="mt-1.5 font-extrabold text-slate-900 leading-snug">{t.title}</div>
                  <div className="text-[11px] text-slate-500 leading-snug">{t.sub}</div>
                </button>
              );
            })}
          </div>
          {activeTool === 'koden' && <MobileKodenCalc />}
          {activeTool === 'sonic' && <MobileSonicCalc />}
          {activeTool === 'flowcone' && <MobileFlowConeCalc />}
          {activeTool === 'bleeding' && <MobileBleedingCalc />}
          {activeTool === 'pointload' && <MobilePointLoadCalc />}
          {activeTool === 'plt' && <MobilePlateLoadCalc />}
          {activeTool === 'inclinometer' && <MobileInclinometerCalc />}
        </>
      ) : (
        <div className="space-y-2.5 text-xs">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={specQuery}
              onChange={(e) => setSpecQuery(e.target.value)}
              placeholder={tx(
                '搜尋 1:75 / 0.5% / 泥釘 / Soil Nail / Table 7.4...',
                'Search 1:75 / 0.5% / Soil Nail / Efflux / Table 7.4...'
              )}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 pr-4">
            <button
              type="button"
              onClick={() => setDeptFilter('ALL')}
              className={`min-h-[44px] rounded-xl px-3.5 py-1.5 font-extrabold shrink-0 cursor-pointer ${
                deptFilter === 'ALL'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {tx('全部部門', 'All Depts')}
            </button>
            {GOV_DEPTS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDeptFilter(d.id)}
                className={`min-h-[44px] rounded-xl px-3 py-1.5 font-extrabold shrink-0 cursor-pointer ${
                  deptFilter === d.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                <span>{d.short}</span>
                <span className="ml-1 font-mono text-[10px] opacity-80">
                  · {lang === 'en' ? d.editionTagEn || d.editionTag : d.editionTag}
                </span>
              </button>
            ))}
            <div className="w-2 shrink-0" aria-hidden="true" />
          </div>

          {filteredSpecs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-6 text-center text-xs font-semibold text-slate-400">
              {tx(
                '找不到符合搜尋條件的政府部門驗收標準',
                'No matching HK Government specification entries found.'
              )}
            </div>
          ) : (
            filteredSpecs.map((sp) => {
              const depts =
                deptFilter === 'ALL' ? GOV_DEPTS : GOV_DEPTS.filter((d) => d.id === deptFilter);
              const targetCalcId: CalcToolId | undefined =
                (sp.calcId as CalcToolId | undefined) ||
                (sp.stpCode ? STP_TO_CALC_ID[sp.stpCode.toUpperCase()] : undefined);

              return (
                <div
                  key={sp.id}
                  className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-extrabold text-sm text-slate-900 leading-snug">
                        {sp.emoji} {lang === 'en' ? sp.titleEn : sp.titleZh}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500 leading-snug">
                        {lang === 'en' ? sp.summaryEn : sp.summaryZh}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyTestSpec(sp)}
                        title={tx('複製此測試 4 部門要求', 'Copy 4-Dept Criteria')}
                        aria-label={tx('複製此測試 4 部門要求', 'Copy 4-Dept Criteria')}
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-600 cursor-pointer"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      {targetCalcId && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTool(targetCalcId);
                            setMode('calc');
                          }}
                          className="min-h-[36px] rounded-xl bg-brand px-3 py-1.5 text-[11px] font-extrabold text-white shrink-0 cursor-pointer"
                        >
                          {tx('開啟計算器', 'Open Calc')}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="font-mono text-[11px] text-slate-500">
                    {sp.testStd}
                    {sp.stpCode ? ` · STP: ${sp.stpCode}` : ''}
                  </div>

                  <div className="space-y-2">
                    {depts.map((d) => {
                      const req = sp.depts[d.id];
                      const badgeText =
                        lang === 'en'
                          ? req.highlightBadgeEn ||
                            req.keyLimitBadgeEn ||
                            req.highlightBadge ||
                            req.keyLimitBadge
                          : req.highlightBadge || req.keyLimitBadge;
                      const metrics = req.metrics || [];
                      const criteriaText = lang === 'en' ? req.criteriaEn : req.criteriaZh;
                      return (
                        <div
                          key={d.id}
                          className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/70 space-y-1.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold border ${d.badgeCls}`}
                              >
                                {d.short}
                              </span>
                              {badgeText && (
                                <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[10px] font-extrabold text-white">
                                  {badgeText}
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[10px] font-bold text-slate-500">
                              {lang === 'en' ? req.clauseEn : req.clauseZh}
                            </span>
                          </div>

                          {metrics.length > 0 ? (
                            <div className="space-y-1.5 pt-0.5">
                              <div className="grid grid-cols-2 gap-1.5">
                                {metrics.map((m, mIdx) => {
                                  const toneCls =
                                    METRIC_TONE_CLASSES[m.tone || 'brand'] ||
                                    METRIC_TONE_CLASSES.brand;
                                  const metricLabel =
                                    lang === 'en' ? m.labelEn || m.label : m.label;
                                  const metricValue =
                                    lang === 'en' ? m.valueEn || m.value : m.value;
                                  return (
                                    <div
                                      key={`${m.label}-${mIdx}`}
                                      className={`rounded-lg border px-2 py-1 ${toneCls}`}
                                    >
                                      <div className="text-[10px] font-bold opacity-80 leading-tight">
                                        {metricLabel}
                                      </div>
                                      <div className="font-mono text-[11px] font-extrabold leading-snug">
                                        {metricValue}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                              <details className="group">
                                <summary className="flex items-center justify-between cursor-pointer select-none rounded-lg px-1.5 py-1 text-[10px] font-bold text-slate-500 hover:bg-white transition list-none">
                                  <span>{tx('完整條款細則', 'Full Clause Criteria')}</span>
                                  <span className="font-mono text-[10px] transition-transform group-open:rotate-180">
                                    ▾
                                  </span>
                                </summary>
                                <div className="mt-1 rounded-lg border border-slate-200/70 bg-white px-2.5 py-2 text-[11px] font-semibold text-slate-700 whitespace-pre-line leading-relaxed">
                                  {criteriaText}
                                </div>
                              </details>
                            </div>
                          ) : (
                            <div className="text-[11px] font-semibold text-slate-800 whitespace-pre-line leading-relaxed">
                              {criteriaText}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {sp.stpCode && (
                    <button
                      type="button"
                      onClick={() => setStpPreviewCode(sp.stpCode!)}
                      className="min-h-[40px] w-full rounded-xl border border-slate-200 py-2 font-bold text-brand-deep cursor-pointer"
                    >
                      {tx(`檢視 ${sp.stpCode} 受控 STP`, `Open ${sp.stpCode} Controlled STP`)}
                    </button>
                  )}
                </div>
              );
            })
          )}

          <div className="rounded-2xl border border-violet-200 bg-violet-50/60 p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <div className="font-extrabold text-violet-900">
                {tx(
                  '🪨 BD 屋宇署 CoP Foundations Table 2.1 · Category 1 岩石級別',
                  '🪨 BD CoP Foundations Table 2.1 · Category 1 Rock'
                )}
              </div>
              <span className="rounded-md border border-violet-200 bg-white px-2 py-0.5 font-mono text-[10px] font-extrabold text-violet-800">
                {tx('連續 1.0 m Core Run', 'Per 1.0 m Core Run')}
              </span>
            </div>
            {BD_ROCK_TABLE_2_1.map((r) => {
              const gradeText = lang === 'en' ? r.gradeEn || r.grade : r.grade;
              const is50Text = lang === 'en' ? r.is50En || r.is50 : r.is50;
              const ucsText = lang === 'en' ? r.ucsEn || r.ucs : r.ucs;
              return (
                <div
                  key={r.cat}
                  className="rounded-xl bg-white p-2.5 border border-violet-100 text-[11px] space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1">
                    <div>
                      <span className="font-extrabold text-violet-900">{r.cat}</span> ·{' '}
                      <span className="font-semibold text-slate-700">{gradeText}</span> ·{' '}
                      <span className="font-mono font-extrabold text-slate-900">TCR {r.tcr}</span>
                    </div>
                    <span className="font-mono font-black text-emerald-700">qa {r.qa}</span>
                  </div>
                  <div className="font-mono text-[10px] font-bold text-slate-600">
                    Is(50): <span className="text-brand-deep">{is50Text}</span> · UCS: {ucsText}
                  </div>
                </div>
              );
            })}
            <div className="rounded-xl border border-violet-200/80 bg-white/80 px-2.5 py-2 text-[10px] font-semibold text-violet-950 leading-relaxed">
              {tx(
                '岩層須鑽探核實最少 5 m 或 2 倍樁徑；HOKLAS 298 及 STP06 僅限徑向及軸向岩芯試樣。',
                'Prove rock to ≥ 5 m depth or 2 × pile dia. · HOKLAS 298 & STP06 cover Diametral & Axial cores only.'
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
