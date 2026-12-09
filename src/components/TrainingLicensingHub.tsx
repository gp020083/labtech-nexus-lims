import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../store';
import { usePrefs } from '../prefs';
import { TRAINING_MODULES, TRAINING_REF_DOCS } from '../data/trainingDatabase';
import { FQS49_MATRIX } from '../data/serverDocsCatalog';
import { Badge } from './Badge';
import type { CalcToolId } from '../pages/ToolsPage';
import {
  GraduationCap,
  Award,
  AlertTriangle,
  CheckCircle2,
  FileText,
  FileSpreadsheet,
  Calculator,
  Users,
  Calendar,
  RotateCcw,
  Eye,
  BookOpen,
  ClipboardCheck,
  ShieldCheck,
} from 'lucide-react';

const CHECKLIST_STORAGE_KEY = 'labtech_training_checklist_v1';

const TEST_TO_CALC_ID: Record<string, CalcToolId> = {
  KD: 'koden',
  SO: 'sonic',
  FC: 'flowcone',
  BL: 'bleeding',
  PO: 'pointload',
  PLT: 'plt',
  VC: 'inclinometer',
};

type SubTab = 'sop' | 'licensing' | 'records';
type MatrixView = 'by_staff' | 'by_test';

interface StaffSummaryRow {
  name: string;
  rolesByTest: Record<string, 'AS' | 'Op' | 'Tr' | null>;
  asCount: number;
  opCount: number;
  trCount: number;
  fieldRecordCount: number;
  eventCount: number;
}

function normalizeStaffKey(raw: string): string {
  return raw.replace(/\s*\([^)]*\)\s*/g, '').trim().toLowerCase();
}

export const TrainingLicensingHub: React.FC<{
  onStartCalc?: (id: CalcToolId) => void;
}> = ({ onStartCalc }) => {
  const { tests, events, calcRecords, accounts, openPreviewDoc } = useApp();
  const { lang, tx } = usePrefs();

  const [subTab, setSubTab] = useState<SubTab>('sop');
  const [selectedTestCode, setSelectedTestCode] = useState<string>('KD');
  const [matrixView, setMatrixView] = useState<MatrixView>('by_staff');

  const allStaffNames = useMemo(() => {
    const map = new Map<string, string>();
    FQS49_MATRIX.forEach((row) => {
      [...row.signatories, ...row.qualifiedOperators, ...row.trainees].forEach((n) => {
        const key = normalizeStaffKey(n);
        if (key && !map.has(key)) map.set(key, n);
      });
    });
    accounts.forEach((a) => {
      const key = normalizeStaffKey(a.name);
      if (key && !map.has(key)) map.set(key, `${a.name} · ${a.staffId}`);
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [accounts]);

  const [selectedTrainee, setSelectedTrainee] = useState<string>(() => allStaffNames[0] || '');

  useEffect(() => {
    if (!selectedTrainee && allStaffNames.length > 0) {
      setSelectedTrainee(allStaffNames[0]);
    }
  }, [allStaffNames, selectedTrainee]);

  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [checkedMap]);

  const activeModule = useMemo(
    () => TRAINING_MODULES.find((m) => m.code === selectedTestCode) || TRAINING_MODULES[0],
    [selectedTestCode]
  );

  const activeTest = useMemo(
    () => tests.find((t) => t.code === activeModule.code) || tests[0],
    [tests, activeModule]
  );

  const staffRows = useMemo<StaffSummaryRow[]>(() => {
    const byKey = new Map<string, { displayName: string; rolesByTest: Record<string, 'AS' | 'Op' | 'Tr' | null> }>();
    const ensure = (rawName: string) => {
      const key = normalizeStaffKey(rawName);
      if (!byKey.has(key)) {
        byKey.set(key, { displayName: rawName, rolesByTest: {} });
      }
      return byKey.get(key)!;
    };

    FQS49_MATRIX.forEach((r) => {
      r.trainees.forEach((n) => {
        const item = ensure(n);
        if (!item.rolesByTest[r.code]) item.rolesByTest[r.code] = 'Tr';
      });
      r.qualifiedOperators.forEach((n) => {
        const item = ensure(n);
        if (item.rolesByTest[r.code] !== 'AS') item.rolesByTest[r.code] = 'Op';
      });
      r.signatories.forEach((n) => {
        const item = ensure(n);
        item.rolesByTest[r.code] = 'AS';
      });
    });

    return Array.from(byKey.entries())
      .map(([key, item]) => {
        let asCount = 0;
        let opCount = 0;
        let trCount = 0;
        Object.values(item.rolesByTest).forEach((role) => {
          if (role === 'AS') asCount += 1;
          else if (role === 'Op') opCount += 1;
          else if (role === 'Tr') trCount += 1;
        });
        const fieldRecordCount = calcRecords.filter((rec) => {
          const op = normalizeStaffKey(rec.operatorName || '');
          const sb = normalizeStaffKey(rec.signedBy || '');
          return (op && (op.includes(key) || key.includes(op))) || (sb && (sb.includes(key) || key.includes(sb)));
        }).length;
        const eventCount = events.filter((ev) => {
          const pool = [...(ev.operators || []), ...(ev.helpers || []), ...(ev.signatories || [])];
          return pool.some((p) => {
            const pk = normalizeStaffKey(p);
            return pk && (pk.includes(key) || key.includes(pk));
          });
        }).length;
        return {
          name: item.displayName,
          rolesByTest: item.rolesByTest,
          asCount,
          opCount,
          trCount,
          fieldRecordCount,
          eventCount,
        };
      })
      .sort((a, b) => b.asCount - a.asCount || b.opCount - a.opCount || b.trCount - a.trCount || a.name.localeCompare(b.name));
  }, [calcRecords, events]);

  const trainingEvents = useMemo(
    () =>
      events
        .filter((ev) => ev.type === 'training' || ev.type === 'hoklas')
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date)),
    [events]
  );

  const traineeTracksCount = useMemo(
    () => FQS49_MATRIX.reduce((acc, r) => acc + r.trainees.length, 0),
    []
  );

  const checklistPrefix = `${normalizeStaffKey(selectedTrainee || 'default')}::${activeModule.code}::`;
  const completedChecks = activeModule.practicalChecklist.filter((c) => checkedMap[`${checklistPrefix}${c.id}`]).length;
  const totalChecks = activeModule.practicalChecklist.length;
  const checkPct = totalChecks > 0 ? Math.round((completedChecks / totalChecks) * 100) : 0;

  const toggleCheckItem = (itemId: string) => {
    const k = `${checklistPrefix}${itemId}`;
    setCheckedMap((prev) => ({ ...prev, [k]: !prev[k] }));
  };

  const resetActiveChecklist = () => {
    setCheckedMap((prev) => {
      const next = { ...prev };
      activeModule.practicalChecklist.forEach((c) => {
        delete next[`${checklistPrefix}${c.id}`];
      });
      return next;
    });
  };

  const openDoc = (title: string, url: string, fileName: string, subtitle?: string) => {
    openPreviewDoc({ title, url, fileName, subtitle });
  };

  return (
    <div className="space-y-4">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-2xl border border-slate-200/85 bg-white p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>{tx('覆蓋測試與 SOP', 'Tests & SOPs')}</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1 text-xl font-extrabold text-slate-900">
            {tests.filter((t) => t.acc).length} HOKLAS · {tests.filter((t) => !t.acc).length} {tx('擴項', 'Prep')}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">{tx('7 大核心測試完整收錄', 'All 7 core field tests indexed')}</div>
        </div>

        <div className="rounded-2xl border border-slate-200/85 bg-white p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>{tx('見習考牌軌道', 'Trainee Tracks')}</span>
            <GraduationCap className="h-4 w-4 text-violet-600" />
          </div>
          <div className="mt-1 text-xl font-extrabold text-slate-900">{traineeTracksCount}</div>
          <div className="mt-0.5 text-[11px] text-slate-500">{tx('橫跨現行培訓與考牌項目', 'Active Tr → Op progression tracks')}</div>
        </div>

        <div className="rounded-2xl border border-slate-200/85 bg-white p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>{tx('培訓及見證日程', 'Training & Audits')}</span>
            <Calendar className="h-4 w-4 text-brand" />
          </div>
          <div className="mt-1 text-xl font-extrabold text-slate-900">{trainingEvents.length}</div>
          <div className="mt-0.5 text-[11px] text-slate-500">{tx('同步排程日曆內部訓練紀錄', 'Synced from Scheduling Calendar')}</div>
        </div>

        <div className="rounded-2xl border border-slate-200/85 bg-white p-3.5 shadow-xs">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>{tx('實地數碼紀錄', 'Field Calc Evidence')}</span>
            <ClipboardCheck className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-1 text-xl font-extrabold text-slate-900">{calcRecords.length}</div>
          <div className="mt-0.5 text-[11px] text-slate-500">{tx('可追溯操作員實戰經驗', 'Traceable operator test evidence')}</div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {([
          ['sop', tx('1. SOP 培訓與實操評核', '1. SOP & Practical Training'), BookOpen],
          ['licensing', tx('2. 考牌與授權梯隊', '2. Licensing & Competence'), Award],
          ['records', tx('3. 培訓日程與實測紀錄', '3. Training & Site Logs'), Calendar],
        ] as const).map(([id, label, Icon]) => {
          const active = subTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: SOP Training & Practical Checklist */}
      {subTab === 'sop' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {TRAINING_MODULES.map((m) => {
              const tMeta = tests.find((t) => t.code === m.code);
              const isSelected = m.code === activeModule.code;
              return (
                <button
                  key={m.code}
                  type="button"
                  onClick={() => setSelectedTestCode(m.code)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition cursor-pointer ${
                    isSelected
                      ? 'bg-brand text-white shadow-2xs'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="font-mono">{m.code}</span>
                  <span className="hidden sm:inline font-semibold opacity-90">{tMeta?.short || m.code}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : tMeta?.acc
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {tMeta?.acc ? 'HOKLAS' : tx('擴項', 'Prep')}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-3xl border border-slate-200/85 bg-white p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-slate-100 pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-slate-900 px-2.5 py-1 font-mono text-xs font-extrabold text-white">
                    {activeModule.code}
                  </span>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                    {lang === 'en' ? activeModule.titleEn : activeModule.titleZh}
                  </h2>
                  <Badge tone={activeTest?.acc ? 'ok' : 'warn'}>
                    {activeTest?.acc ? 'HOKLAS 298' : tx('目標 2027 Q2 認可', 'Target 2027 Q2')}
                  </Badge>
                </div>
                <div className="text-xs text-slate-500">
                  {activeTest?.std} · {activeTest?.stpDocCode} {activeTest?.stpRev} · {tx(`考牌基本跟測要求：不少於 ${activeModule.minSupervisedRuns} 次`, `Minimum supervised runs: ${activeModule.minSupervisedRuns}`)}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeTest?.stpPdfUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      openDoc(
                        `${activeTest.stpDocCode} · ${activeTest.stpRev}`,
                        activeTest.stpPdfUrl!,
                        `${activeTest.stpDocCode}.pdf`,
                        activeTest.std
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" /> {tx('預覽受控 STP', 'Preview STP')}
                  </button>
                )}
                {(activeTest?.worksheetPdfUrl || activeTest?.worksheetUrl) && (
                  <button
                    type="button"
                    onClick={() =>
                      openDoc(
                        `${activeTest.code} Worksheet`,
                        (activeTest.worksheetPdfUrl || activeTest.worksheetUrl)!,
                        activeTest.worksheetCode,
                        activeTest.std
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" /> {tx('預覽空白工作紙', 'Preview Worksheet')}
                  </button>
                )}
                {onStartCalc && TEST_TO_CALC_ID[activeModule.code] && (
                  <button
                    type="button"
                    onClick={() => onStartCalc(TEST_TO_CALC_ID[activeModule.code])}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-3 py-2 text-xs font-extrabold text-white hover:bg-brand-deep cursor-pointer"
                  >
                    <Calculator className="h-3.5 w-3.5" /> {tx('開啟數碼工作紙', 'Open Digital Calc')}
                  </button>
                )}
              </div>
            </div>

            {/* Licensing Pathway Banner */}
            <div className="rounded-2xl border border-sky-200/80 bg-sky-50/70 p-3.5 text-xs text-slate-700">
              <div className="font-extrabold text-sky-900 mb-0.5">
                {tx('考牌及升級路徑', 'Licensing & Progression Pathway')}
              </div>
              <div>{lang === 'en' ? activeModule.licensingPathEn : activeModule.licensingPathZh}</div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Left: SOP Steps + Equipment */}
              <div className="space-y-4">
                <div className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-2.5">
                  <div className="text-xs font-extrabold text-slate-900">
                    {tx('標準現場操作步驟 SOP', 'Standard Field Execution Steps')}
                  </div>
                  <ol className="space-y-2 text-xs text-slate-700">
                    {activeModule.sopSteps.map((st, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[10px] font-extrabold text-white">
                          {idx + 1}
                        </span>
                        <span className="leading-relaxed">{lang === 'en' ? st.en : st.zh}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {activeTest?.equipmentTypes?.length > 0 && (
                  <div className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-2">
                    <div className="text-xs font-extrabold text-slate-900">
                      {tx('必備校準儀器清單', 'Required Calibrated Equipment')}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeTest.equipmentTypes.map((eq) => (
                        <span
                          key={eq}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-700"
                        >
                          {eq}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Right: HOKLAS Red Lines + Interactive Checklist */}
              <div className="space-y-4">
                <div className="rounded-2xl border border-amber-300/90 bg-amber-50/70 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>{tx('HOKLAS 審核紅線與防錯要點', 'HOKLAS Audit Red Lines')}</span>
                  </div>
                  <ul className="space-y-1.5 text-xs text-amber-950">
                    {activeModule.hoklasRedLines.map((rl, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-amber-600 shrink-0" />
                        <span className="leading-relaxed">{lang === 'en' ? rl.en : rl.zh}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-2xl border border-slate-200/90 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>{tx('上崗及考牌實操評核 Checklist', 'Practical Exam & Onboarding Checklist')}</span>
                    </div>
                    <button
                      type="button"
                      onClick={resetActiveChecklist}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-50 cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" /> {tx('重設', 'Reset')}
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <label className="text-[11px] font-bold text-slate-500 shrink-0">
                      {tx('評核人員：', 'Candidate:')}
                    </label>
                    <select
                      value={selectedTrainee}
                      onChange={(e) => setSelectedTrainee(e.target.value)}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 outline-none focus:border-brand"
                    >
                      {allStaffNames.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                    <span className="font-mono text-xs font-extrabold text-brand-deep shrink-0">
                      {completedChecks}/{totalChecks} · {checkPct}%
                    </span>
                  </div>

                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${checkPct}%` }}
                    />
                  </div>

                  <div className="space-y-1.5">
                    {activeModule.practicalChecklist.map((item) => {
                      const isChecked = !!checkedMap[`${checklistPrefix}${item.id}`];
                      return (
                        <label
                          key={item.id}
                          className={`flex items-start gap-2.5 rounded-xl border px-3 py-2 text-xs cursor-pointer transition ${
                            isChecked
                              ? 'border-emerald-200 bg-emerald-50/60 text-emerald-950'
                              : 'border-slate-200/80 bg-slate-50/40 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleCheckItem(item.id)}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 text-emerald-600 accent-emerald-600 cursor-pointer"
                          />
                          <span className={isChecked ? 'font-semibold' : ''}>
                            {lang === 'en' ? item.en : item.zh}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Licensing & FQS49 Matrix */}
      {subTab === 'licensing' && (
        <div className="space-y-4">
          {/* Controlled Governance PDFs Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {TRAINING_REF_DOCS.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() =>
                  openDoc(
                    lang === 'en' ? doc.titleEn : doc.titleZh,
                    doc.url,
                    doc.fileName,
                    lang === 'en' ? doc.subtitleEn : doc.subtitleZh
                  )
                }
                className="flex flex-col justify-between rounded-2xl border border-slate-200/85 bg-white p-3.5 text-left hover:border-brand/50 hover:bg-brand-wash/20 transition cursor-pointer shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900">
                      {lang === 'en' ? doc.titleEn : doc.titleZh}
                    </span>
                    <Eye className="h-3.5 w-3.5 text-brand shrink-0" />
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    {lang === 'en' ? doc.subtitleEn : doc.subtitleZh}
                  </div>
                </div>
                <div className="mt-2 text-[11px] font-bold text-brand-deep">{tx('開啟受控 PDF →', 'Open Controlled PDF →')}</div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 ring-1 ring-slate-200/80">
              {([
                ['by_staff', tx('按人員梯隊檢視', 'By Staff'), Users],
                ['by_test', tx('按測試項目檢視', 'By Test'), Award],
              ] as const).map(([k, label, Icon]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setMatrixView(k)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    matrixView === k ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-500">
              <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-emerald-800">AS · {tx('授權簽署人', 'Signatory')}</span>
              <span className="rounded-md bg-blue-100 px-2 py-0.5 text-blue-800">Op · {tx('合資格操作員', 'Operator')}</span>
              <span className="rounded-md bg-violet-100 px-2 py-0.5 text-violet-800">Tr · {tx('見習培訓中', 'Trainee')}</span>
            </div>
          </div>

          {matrixView === 'by_staff' ? (
            <div className="overflow-x-auto rounded-3xl border border-slate-200/85 bg-white shadow-xs">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/90 font-extrabold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">{tx('人員姓名', 'Staff Name')}</th>
                    {TRAINING_MODULES.map((m) => (
                      <th key={m.code} className="px-2.5 py-3 text-center font-mono">
                        {m.code}
                      </th>
                    ))}
                    <th className="px-3 py-3 text-center">{tx('現場計算紀錄', 'Calc Logs')}</th>
                    <th className="px-4 py-3 text-center">{tx('排程次數', 'Schedules')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffRows.map((row) => (
                    <tr key={row.name} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-extrabold text-slate-900 whitespace-nowrap">{row.name}</td>
                      {TRAINING_MODULES.map((m) => {
                        const role = row.rolesByTest[m.code];
                        return (
                          <td key={m.code} className="px-2.5 py-3 text-center">
                            {role === 'AS' ? (
                              <span className="inline-block rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-extrabold text-emerald-800">
                                AS
                              </span>
                            ) : role === 'Op' ? (
                              <span className="inline-block rounded-md bg-blue-100 px-2 py-0.5 font-mono text-[11px] font-extrabold text-blue-800">
                                Op
                              </span>
                            ) : role === 'Tr' ? (
                              <span className="inline-block rounded-md bg-violet-100 px-2 py-0.5 font-mono text-[11px] font-extrabold text-violet-800">
                                Tr
                              </span>
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="px-3 py-3 text-center font-mono font-bold text-slate-700">{row.fieldRecordCount}</td>
                      <td className="px-4 py-3 text-center font-mono font-bold text-slate-700">{row.eventCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-3xl border border-slate-200/85 bg-white shadow-xs">
              <table className="w-full min-w-[820px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/90 font-extrabold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">{tx('測試項目', 'Test')}</th>
                    <th className="px-3 py-3">{tx('認可狀態', 'Status')}</th>
                    <th className="px-3 py-3">{tx('授權簽署人 AS', 'Approved Signatories')}</th>
                    <th className="px-3 py-3">{tx('合資格操作員 Op', 'Qualified Operators')}</th>
                    <th className="px-4 py-3">{tx('考牌見習人員 Tr', 'Trainees')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {FQS49_MATRIX.map((r) => (
                    <tr key={r.code} className="hover:bg-slate-50/80 align-top">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-extrabold text-white">
                            {r.code}
                          </span>
                          <span className="font-extrabold text-slate-900">{r.testName}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">{r.standard}</div>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <Badge tone={r.hoklasStatus === 'Accredited' ? 'ok' : 'warn'}>
                          {r.hoklasStatus === 'Accredited' ? 'HOKLAS 298' : tx('目標 2027 Q2', 'Target 2027 Q2')}
                        </Badge>
                      </td>
                      <td className="px-3 py-3.5 text-slate-700">{r.signatories.join(lang === 'en' ? ', ' : '、') || '—'}</td>
                      <td className="px-3 py-3.5 text-slate-700">{r.qualifiedOperators.join(lang === 'en' ? ', ' : '、') || '—'}</td>
                      <td className="px-4 py-3.5 text-violet-800 font-semibold">
                        {r.trainees.join(lang === 'en' ? ', ' : '、') || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: Training Schedule & Field Test Logs */}
      {subTab === 'records' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-3xl border border-slate-200/85 bg-white p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                {tx('內部培訓與 HOKLAS 評核日程', 'Training & HOKLAS Assessment Events')}
              </h3>
              <Badge tone="info">{trainingEvents.length}</Badge>
            </div>
            {trainingEvents.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">
                {tx('暫未有培訓或 HOKLAS 評核排程紀錄，可於排程日曆新增。', 'No training or HOKLAS events logged yet; add via Calendar.')}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {trainingEvents.map((ev) => (
                  <div key={ev.id} className="py-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-extrabold text-brand-deep">{ev.date}</span>
                      <div className="flex items-center gap-1.5">
                        <Badge tone={ev.type === 'hoklas' ? 'warn' : 'info'}>
                          {ev.type === 'hoklas' ? 'HOKLAS' : tx('培訓', 'Training')}
                        </Badge>
                        <Badge tone={ev.status === 'done' ? 'ok' : ev.status === 'cancelled' ? 'mute' : 'info'}>
                          {ev.status}
                        </Badge>
                      </div>
                    </div>
                    <div className="font-extrabold text-slate-900">{ev.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {tx('測試', 'Tests')}: {ev.tests.join(', ') || '—'} · {tx('參與人員', 'Staff')}: {[...ev.operators, ...ev.helpers].join(', ') || '—'}
                    </div>
                    {ev.notes && <div className="text-[11px] text-slate-600">{ev.notes}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-slate-200/85 bg-white p-4 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900">
                {tx('近期實地計算與跟測紀錄', 'Recent Digital Field Test Records')}
              </h3>
              <Badge tone="ok">{calcRecords.length}</Badge>
            </div>
            {calcRecords.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 p-4 text-xs text-slate-500">
                {tx('暫無已儲存計算紀錄。', 'No saved field calc records yet.')}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {calcRecords.slice(0, 8).map((rec) => (
                  <div key={rec.id} className="py-3 space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
                          {rec.stpCode}
                        </span>
                        <span className="font-mono font-bold text-slate-700">{rec.jobNo}</span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500">{rec.testedAt}</span>
                    </div>
                    <div className="font-extrabold text-slate-900">{rec.title}</div>
                    <div className="text-[11px] text-slate-500">
                      {tx('操作員', 'Operator')}: {rec.operatorName || '—'}
                      {rec.signedBy ? ` · ${tx('簽署', 'Signed')}: ${rec.signedBy}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
