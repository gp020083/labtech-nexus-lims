import React, { useMemo } from 'react';
import { useApp } from '../../store';
import { usePrefs } from '../../prefs';
import {
  JobItem,
  ProjectDocAttachment,
  ProjectTestContext,
  ProjectTestPlanItem,
  TestCode,
} from '../../types';
import {
  ALL_TEST_CODES,
  OFFICIAL_TEST_DOC_BUNDLES,
  TEST_CODE_META,
  resolveJobSelectedTests,
} from '../../data/officialDocRegistry';
import { nowTimestamp } from '../../utils';
import { buildPinnedGoogleMapsUrl } from '../SiteMapBox';
import { ProjectTestBundleCard } from './ProjectTestBundleCard';
import {
  ArrowLeft,
  Check,
  Edit3,
  ExternalLink,
  FolderOpen,
  History,
  MapPin,
} from 'lucide-react';

export const ProjectWorkspacePanel: React.FC<{
  job: JobItem;
  onBack?: () => void;
  onEditJob?: (j: JobItem) => void;
  onOpenLegacyDrawer?: (j: JobItem) => void;
  onStartCalc: (ctx: ProjectTestContext) => void;
  onJumpEquipment: (ctx: ProjectTestContext) => void;
  onJumpSchedule: (ctx: ProjectTestContext) => void;
}> = ({
  job,
  onBack,
  onEditJob,
  onOpenLegacyDrawer,
  onStartCalc,
  onJumpEquipment,
  onJumpSchedule,
}) => {
  const { jobs, calcRecords, addOrUpdateJob, pushToast } = useApp();
  const { lang, tx } = usePrefs();

  const liveJob = useMemo(
    () => jobs.find((j) => j.no === job.no) || job,
    [jobs, job]
  );

  const selectedTests = useMemo(
    () => resolveJobSelectedTests(liveJob, calcRecords),
    [liveJob, calcRecords]
  );

  const planMap = useMemo(() => {
    const m = new Map<TestCode, ProjectTestPlanItem>();
    for (const p of liveJob.testPlans || []) m.set(p.testCode, p);
    return m;
  }, [liveJob.testPlans]);

  const recordCountByTest = useMemo(() => {
    const m: Partial<Record<TestCode, number>> = {};
    for (const r of calcRecords) {
      if (r.jobNo !== liveJob.no) continue;
      const code = (r.stpCode || '').trim().toUpperCase() as TestCode;
      m[code] = (m[code] || 0) + 1;
    }
    return m;
  }, [calcRecords, liveJob.no]);

  const persistJobUpdate = (nextSelected: TestCode[], nextPlans: ProjectTestPlanItem[], nextAttachments?: ProjectDocAttachment[]) => {
    const ordered = ALL_TEST_CODES.filter((c) => nextSelected.includes(c));
    addOrUpdateJob({
      ...liveJob,
      selectedTestItems: ordered,
      testPlans: nextPlans,
      projectDocAttachments: nextAttachments ?? liveJob.projectDocAttachments,
      updatedAt: nowTimestamp(),
    });
  };

  const toggleTestCode = (code: TestCode) => {
    const ts = nowTimestamp();
    const currentlyOn = selectedTests.includes(code);
    const nextSelected = currentlyOn
      ? selectedTests.filter((c) => c !== code)
      : [...selectedTests, code];

    const existingPlans = new Map<TestCode, ProjectTestPlanItem>();
    for (const p of liveJob.testPlans || []) existingPlans.set(p.testCode, p);
    const prev = existingPlans.get(code);
    existingPlans.set(code, {
      testCode: code,
      ...prev,
      enabled: !currentlyOn,
      updatedAt: ts,
    });

    persistJobUpdate(nextSelected, Array.from(existingPlans.values()));
    pushToast(
      currentlyOn
        ? tx(`已從 ${liveJob.no} 移除 ${code}`, `Removed ${code} from ${liveJob.no}`)
        : tx(`已加入 ${code} 並自動掛載官方文件`, `Added ${code} with official docs`),
      liveJob.shortName
    );
  };

  const updatePlanItem = (code: TestCode, patch: Partial<ProjectTestPlanItem>) => {
    const ts = nowTimestamp();
    const existingPlans = new Map<TestCode, ProjectTestPlanItem>();
    for (const p of liveJob.testPlans || []) existingPlans.set(p.testCode, p);
    const prev = existingPlans.get(code);
    existingPlans.set(code, {
      testCode: code,
      enabled: true,
      ...prev,
      ...patch,
      updatedAt: ts,
    });
    const nextSelected = selectedTests.includes(code) ? selectedTests : [...selectedTests, code];
    persistJobUpdate(nextSelected, Array.from(existingPlans.values()));
  };

  const handleAttachProjectDoc = (att: ProjectDocAttachment) => {
    const nextAtts = [att, ...(liveJob.projectDocAttachments || [])];
    persistJobUpdate(selectedTests, liveJob.testPlans || [], nextAtts);
  };

  const handleRemoveProjectDoc = (attId: string) => {
    const nextAtts = (liveJob.projectDocAttachments || []).filter((a) => a.id !== attId);
    persistJobUpdate(selectedTests, liveJob.testPlans || [], nextAtts);
  };

  return (
    <div className="space-y-4">
      {/* Top Project Summary Header */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>{tx('返回列表', 'Back')}</span>
                </button>
              )}
              <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-extrabold text-white">
                {liveJob.no}
              </span>
              {liveJob.companyProjNo && (
                <span className="rounded-lg bg-brand-wash px-2.5 py-0.5 font-mono text-xs font-extrabold text-brand-deep">
                  {liveJob.companyProjNo}
                </span>
              )}
              <span
                className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                  liveJob.status === 'active'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {liveJob.status === 'active' ? tx('進行中', 'Active') : tx('已完結', 'Completed')}
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
              {liveJob.shortName}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">{liveJob.project}</p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold text-slate-500">
              <span>{tx('客戶', 'Client')}: <strong className="text-slate-800">{liveJob.client || '—'}</strong></span>
              {(liveJob.contractNo || liveJob.contract) && (
                <span>{tx('合約', 'Contract')}: <strong className="text-slate-800">{liveJob.contractNo || liveJob.contract}</strong></span>
              )}
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {liveJob.mapAddress || liveJob.site}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={buildPinnedGoogleMapsUrl(liveJob)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-xl bg-brand/10 px-3 py-2 text-xs font-bold text-brand-deep hover:bg-brand/15"
            >
              <span>Maps</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            {onOpenLegacyDrawer && (
              <button
                type="button"
                onClick={() => onOpenLegacyDrawer(liveJob)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <History className="h-3.5 w-3.5" />
                <span>{tx('歷史與借用', 'History')}</span>
              </button>
            )}
            {onEditJob && (
              <button
                type="button"
                onClick={() => onEditJob(liveJob)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{tx('編輯地盤', 'Edit')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Test Item Picker */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900">
              {tx('揀選本工程需要執行之測試項目', 'Select Test Items for this Project')}
            </h3>
            <p className="text-[11px] text-slate-500">
              {tx(
                '勾選後會自動掛載對應 LabTech Server 官方委託單、STP、工作紙、正式報告主範本與配套文件',
                'Selecting an item mounts the official LabTech Server order form, STP, worksheet, formal report and refs'
              )}
            </p>
          </div>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-extrabold text-slate-700">
            {selectedTests.length} / {ALL_TEST_CODES.length}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {ALL_TEST_CODES.map((code) => {
            const active = selectedTests.includes(code);
            const meta = TEST_CODE_META[code];
            const bundle = OFFICIAL_TEST_DOC_BUNDLES[code];
            const recCnt = recordCountByTest[code] || 0;
            const pendingCnt = bundle.docs.filter((d) => d.serverMissingStatus === 'pending_vm_pull').length;
            return (
              <button
                key={code}
                type="button"
                onClick={() => toggleTestCode(code)}
                className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition cursor-pointer ${
                  active
                    ? 'border-brand bg-brand-wash/75 ring-2 ring-brand/20 shadow-xs'
                    : 'border-slate-200 bg-slate-50/40 hover:bg-white'
                }`}
              >
                <div className="flex w-full items-center justify-between">
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-extrabold ${
                      active ? 'bg-brand text-white' : 'bg-slate-200/80 text-slate-700'
                    }`}
                  >
                    {code}
                  </span>
                  {active && <Check className="h-4 w-4 text-brand-deep" />}
                </div>
                <div className="text-[11px] font-extrabold text-slate-900 leading-tight">
                  {lang === 'en' ? meta.titleEn : meta.titleZh}
                </div>
                <div className="text-[10px] font-semibold text-slate-500 leading-tight">
                  {meta.isAccredited ? 'HOKLAS 298' : tx('非認可', 'Non-HOKLAS')}
                  {recCnt > 0 ? ` · ${recCnt}` : ''}
                </div>
                <div className="text-[10px] text-slate-400">
                  {pendingCnt > 0
                    ? tx(`${bundle.docs.length} 份 · 待發 ${pendingCnt}`, `${bundle.docs.length} docs · ${pendingCnt} pending`)
                    : tx(`${bundle.docs.length} 份官方檔`, `${bundle.docs.length} official docs`)}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mounted Official Document Bundle Cards */}
      {selectedTests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center space-y-2">
          <FolderOpen className="mx-auto h-8 w-8 text-slate-300" />
          <div className="text-sm font-extrabold text-slate-700">
            {tx('尚未揀選任何測試項目', 'No test items selected yet')}
          </div>
          <p className="text-xs text-slate-500">
            {tx(
              '請於上方勾選本工程所需之測試代碼，系統會即時掛載所有官方受控文件',
              'Toggle the test codes above to mount official LabTech controlled document bundles'
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {selectedTests.map((code) => (
            <ProjectTestBundleCard
              key={`${liveJob.no}-${code}`}
              job={liveJob}
              testCode={code}
              planItem={planMap.get(code)}
              onUpdatePlan={(patch) => updatePlanItem(code, patch)}
              onRemoveTest={() => toggleTestCode(code)}
              onStartCalc={onStartCalc}
              onJumpEquipment={onJumpEquipment}
              onJumpSchedule={onJumpSchedule}
              onAttachProjectDoc={handleAttachProjectDoc}
              onRemoveProjectDoc={handleRemoveProjectDoc}
            />
          ))}
        </div>
      )}
    </div>
  );
};
