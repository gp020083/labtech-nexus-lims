import React, { useState, useMemo } from 'react';
import { useApp } from '../store';
import { usePrefs } from '../prefs';
import { FieldCalcPhoto, FieldCalcRecord } from '../types';
import { HK_GOV_SPECS, GOV_DEPTS } from '../data/hkGovSpecs';
import {
  detectCalcPassStatus,
  roundToNearestStep,
  formatNearest02,
} from '../utils/limsRules';
import {
  StructuredCalcPayload,
  SonicStructuredPayload,
  SonicProfileRow,
  BleedingStructuredPayload,
  KodenStructuredPayload,
  FlowConeStructuredPayload,
  PointLoadStructuredPayload,
  generateSequentialJobRefNo,
  collectPreviousClientOptions,
  triggerCompletedExcelDownload,
} from '../utils/completedWorksheetGenerator';
import { nowTimestamp, getHkTodayIso } from '../utils';
import { buildTubePairRows } from '../components/tools/SonicCalcTool';
import {
  makeBlankWorksheetRows,
  computeSpecimenCell,
  addMinutesToHHMM,
  getHkNowHHMM,
  WorksheetRowInput,
} from '../components/tools/BleedingCalcTool';
import { formatSigFigs } from '../components/tools/KodenFlowPointTools';
import { SitePhotoAttachmentControl } from '../components/SitePhotoAttachmentControl';
import { FieldSignOffBox } from '../components/FieldSignOffBox';
import { HoklasReportPreview } from '../components/HoklasReportPreview';
import {
  Copy,
  FileCheck2,
  ChevronDown,
  Plus,
  RotateCcw,
  Save,
  PenTool,
  Printer,
  Award,
  AlertTriangle,
  CheckCircle2,
  Calculator,
  Sparkles,
  Download,
  Clock,
} from 'lucide-react';

export const MobileCalcFooter: React.FC<{
  stpCode: string;
  formula: string;
  copyText: string;
  notes: string[];
  structuredData?: StructuredCalcPayload;
}> = ({ stpCode, formula, copyText, notes, structuredData }) => {
  const { jobs, calcRecords, saveCalcRecord, setStpPreviewCode, pushToast, user } = useApp();
  const { lang, tx } = usePrefs();
  const [open, setOpen] = useState(false);
  const [jobNo, setJobNo] = useState(jobs[0]?.no || 'LT0002');
  const [jobRefNo, setJobRefNo] = useState(() =>
    generateSequentialJobRefNo(jobs[0]?.no || 'LT0002', stpCode, calcRecords)
  );
  const [savedRecordId, setSavedRecordId] = useState<string | null>(null);
  const [clientName, setClientName] = useState('');
  const [worksOrderNo, setWorksOrderNo] = useState('');
  const [batchNo, setBatchNo] = useState('');
  const [sampleId, setSampleId] = useState('');
  const [locNote, setLocNote] = useState('');
  const [sitePhotos, setSitePhotos] = useState<FieldCalcPhoto[]>([]);
  const [signOffExpanded, setSignOffExpanded] = useState(false);
  const [signedBy, setSignedBy] = useState('');
  const [signedRole, setSignedRole] = useState('');
  const [signatureDataUrl, setSignatureDataUrl] = useState('');
  const [previewState, setPreviewState] = useState<{
    record: FieldCalcRecord;
    mode: 'worksheet' | 'formal_report';
  } | null>(null);

  const spec = HK_GOV_SPECS.find((s) => s.stpCode === stpCode);
  const passStatus = detectCalcPassStatus(copyText);
  const selectedJob = jobs.find((j) => j.no === jobNo) || null;
  const effectiveRefNo =
    jobRefNo.trim() || generateSequentialJobRefNo(jobNo, stpCode, calcRecords);
  const previousClients = useMemo(
    () => collectPreviousClientOptions(jobs, calcRecords),
    [jobs, calcRecords]
  );
  const effectiveBatchNo =
    batchNo.trim() ||
    (structuredData?.kind === 'FC' || structuredData?.kind === 'BL'
      ? structuredData.batchNo?.trim()
      : '') ||
    undefined;
  const effectiveSampleId =
    sampleId.trim() ||
    (structuredData?.kind === 'FC' || structuredData?.kind === 'BL'
      ? structuredData.sampleId?.trim()
      : '') ||
    undefined;

  const findMatchingSavedRecord = (): FieldCalcRecord | undefined => {
    if (savedRecordId) {
      const byId = calcRecords.find((r) => r.id === savedRecordId);
      if (byId && (byId.jobRefNo || '').toUpperCase() === effectiveRefNo.trim().toUpperCase()) {
        return byId;
      }
    }
    return calcRecords.find(
      (r) =>
        r.stpCode === stpCode &&
        (r.jobRefNo || '').trim().toUpperCase() === effectiveRefNo.trim().toUpperCase()
    );
  };

  const buildDraftRecord = (): FieldCalcRecord => {
    const existing = findMatchingSavedRecord();
    return {
      id: existing?.id || `${stpCode}-${Date.now().toString().slice(-4)}`,
      jobNo,
      jobRefNo: effectiveRefNo,
      worksOrderNo: worksOrderNo.trim() || existing?.worksOrderNo || undefined,
      clientName: clientName.trim() || existing?.clientName || undefined,
      batchNo: effectiveBatchNo || existing?.batchNo,
      sampleId: effectiveSampleId || existing?.sampleId,
      projectTitle: selectedJob?.project || selectedJob?.shortName || existing?.projectTitle || undefined,
      stpCode,
      title: `${stpCode} Field Calculation`,
      locationNote: locNote.trim() || existing?.locationNote || undefined,
      summary: copyText,
      pass: passStatus,
      testedAt: existing?.testedAt || nowTimestamp(),
      operatorName: existing?.operatorName || user?.name || 'Operator',
      signatureDataUrl: signatureDataUrl || existing?.signatureDataUrl || undefined,
      signedBy: signedBy.trim() || existing?.signedBy || undefined,
      signedRole: signedRole.trim() || existing?.signedRole || undefined,
      signedAt: signatureDataUrl ? existing?.signedAt || nowTimestamp() : existing?.signedAt,
      sitePhotos: sitePhotos.length > 0 ? sitePhotos : existing?.sitePhotos,
      worksOrderAttachment: existing?.worksOrderAttachment,
      worksheetAttachment: existing?.worksheetAttachment,
      structuredData,
    };
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(copyText);
    pushToast(tx('已複製計算結果', 'Calculation Copied'), tx('可直接貼上至報告或訊息', 'Ready to paste'));
  };

  const handleDispatchNewRefNo = () => {
    const nextRef = generateSequentialJobRefNo(jobNo, stpCode, calcRecords);
    setJobRefNo(nextRef);
    setSavedRecordId(null);
    pushToast(
      tx('已編配新工作編號', 'Assigned Next Job Ref. No.'),
      `${nextRef} · ${tx('按儲存紀錄寫入總表', 'Tap Save Record to commit')}`
    );
  };

  const handleSave = () => {
    const saved = saveCalcRecord({
      jobNo,
      jobRefNo: effectiveRefNo,
      worksOrderNo: worksOrderNo.trim() || undefined,
      clientName: clientName.trim() || undefined,
      batchNo: effectiveBatchNo,
      sampleId: effectiveSampleId,
      projectTitle: selectedJob?.project || selectedJob?.shortName || undefined,
      stpCode,
      title: `${stpCode} Field Calculation`,
      locationNote: locNote.trim() || undefined,
      summary: copyText,
      pass: passStatus,
      signatureDataUrl: signatureDataUrl || undefined,
      signedBy: signedBy.trim() || undefined,
      signedRole: signedRole.trim() || undefined,
      signedAt: signatureDataUrl ? nowTimestamp() : undefined,
      sitePhotos: sitePhotos.length > 0 ? sitePhotos : undefined,
      structuredData,
    });
    setSavedRecordId(saved.id);
    if (saved.jobRefNo) {
      setJobRefNo(saved.jobRefNo);
    }
  };

  return (
    <div className="space-y-2.5 pb-2 text-xs">
      <div className="rounded-2xl border border-brand/30 bg-white p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-extrabold text-slate-900">
            💾 {tx('儲存紀錄及預覽工作紙 / 報告', 'Save Record & Preview PDF')}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSignOffExpanded(!signOffExpanded)}
              className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-extrabold cursor-pointer ${
                signOffExpanded || signatureDataUrl
                  ? 'border-brand bg-brand-wash text-brand-deep'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <PenTool className="h-3 w-3" />
              {tx('監工簽署', 'Sign-off')}
            </button>
            <span className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold ${passStatus ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
              {passStatus ? 'PASS' : 'REVIEW'}
            </span>
          </div>
        </div>
        <select
          value={jobNo}
          onChange={(e) => {
            const nextJob = e.target.value;
            setJobNo(nextJob);
            setJobRefNo(generateSequentialJobRefNo(nextJob, stpCode, calcRecords));
            setSavedRecordId(null);
          }}
          className="min-h-[38px] w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-900"
        >
          {jobs.map((j) => (
            <option key={j.no} value={j.no}>{j.no} · {j.shortName}</option>
          ))}
        </select>
        <div className="flex gap-1.5">
          <input
            value={jobRefNo}
            onChange={(e) => {
              setJobRefNo(e.target.value);
              setSavedRecordId(null);
            }}
            placeholder="Job Ref. No."
            className="min-h-[38px] min-w-0 flex-1 rounded-xl border border-brand/40 bg-brand-wash/30 px-2.5 py-1.5 font-mono text-xs font-extrabold text-brand-deep"
          />
          <button
            type="button"
            onClick={handleDispatchNewRefNo}
            className="min-h-[38px] shrink-0 rounded-xl bg-brand px-3 py-1.5 text-[11px] font-extrabold text-white cursor-pointer"
          >
            🎯 {tx('編配', 'New')}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            value={worksOrderNo}
            onChange={(e) => setWorksOrderNo(e.target.value)}
            placeholder={tx('Works Order No.', 'Works Order No.')}
            className="min-h-[38px] min-w-0 rounded-xl border border-amber-300 bg-amber-50/40 px-2.5 py-1.5 font-mono text-xs font-bold text-slate-900"
          />
          <input
            value={locNote}
            onChange={(e) => setLocNote(e.target.value)}
            placeholder={tx('樁號 / 樣本位置', 'Location / Pile Ref')}
            className="min-h-[38px] min-w-0 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            list={`mob-prev-clients-${stpCode}`}
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder={tx('Client 客戶名稱', 'Client Name')}
            className="min-h-[38px] min-w-0 rounded-xl border border-amber-300 bg-amber-50/40 px-2.5 py-1.5 text-xs font-bold text-slate-900"
          />
          <datalist id={`mob-prev-clients-${stpCode}`}>
            {previousClients.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <select
            value=""
            onChange={(e) => {
              if (e.target.value) setClientName(e.target.value);
            }}
            className="min-h-[38px] min-w-0 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-bold text-slate-800"
          >
            <option value="">{tx('📂 歷史客戶...', '📂 Previous Clients...')}</option>
            {previousClients.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input
            value={batchNo}
            onChange={(e) => setBatchNo(e.target.value)}
            placeholder="Batch No."
            className="min-h-[38px] min-w-0 rounded-xl border border-amber-300 bg-amber-50/40 px-2.5 py-1.5 font-mono text-xs font-bold text-slate-900"
          />
          <input
            value={sampleId}
            onChange={(e) => setSampleId(e.target.value)}
            placeholder="Sample ID No."
            className="min-h-[38px] min-w-0 rounded-xl border border-amber-300 bg-amber-50/40 px-2.5 py-1.5 font-mono text-xs font-bold text-slate-900"
          />
        </div>

        <SitePhotoAttachmentControl
          stpCode={stpCode}
          jobNo={jobNo}
          sitePhotos={sitePhotos}
          onChangePhotos={setSitePhotos}
          compact
        />

        {signOffExpanded && (
          <FieldSignOffBox
            stpCode={stpCode}
            jobNo={jobNo}
            signedBy={signedBy}
            onChangeSignedBy={setSignedBy}
            signedRole={signedRole}
            onChangeSignedRole={setSignedRole}
            signatureDataUrl={signatureDataUrl}
            onChangeSignature={setSignatureDataUrl}
            sitePhotos={sitePhotos}
            onChangePhotos={setSitePhotos}
            hidePhotoSection
          />
        )}

        <button
          type="button"
          onClick={handleSave}
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-brand py-2.5 font-extrabold text-white shadow-2xs active:bg-brand-deep cursor-pointer"
        >
          <Save className="h-4 w-4 shrink-0" />
          <span>
            {findMatchingSavedRecord()
              ? tx(`更新紀錄 · ${effectiveRefNo}`, `Update Record · ${effectiveRefNo}`)
              : tx(`儲存紀錄 · ${effectiveRefNo}`, `Save Record · ${effectiveRefNo}`)}
          </span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setPreviewState({ record: buildDraftRecord(), mode: 'worksheet' })}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 font-extrabold text-white active:bg-slate-800 cursor-pointer"
          >
            <Printer className="h-4 w-4 shrink-0" />
            <span>{tx('官方工作紙', 'Official Worksheet')}</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewState({ record: buildDraftRecord(), mode: 'formal_report' })}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 py-2 font-extrabold text-amber-950 active:bg-amber-100 cursor-pointer"
          >
            <Award className="h-4 w-4 shrink-0 text-amber-700" />
            <span>{tx('正式報告', 'Formal Report')}</span>
          </button>
        </div>
      </div>

      {previewState && (
        <HoklasReportPreview
          record={previewState.record}
          structuredData={previewState.record.structuredData || structuredData}
          initialDocMode={previewState.mode}
          onClose={() => setPreviewState(null)}
        />
      )}

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={handleCopy} className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl bg-slate-900 py-3 font-extrabold text-white cursor-pointer">
          <Copy className="h-4 w-4" /> {tx('複製計算結果', 'Copy Result')}
        </button>
        <button type="button" onClick={() => setStpPreviewCode(stpCode)} className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border border-brand/40 bg-white py-3 font-extrabold text-brand-deep cursor-pointer">
          <FileCheck2 className="h-4 w-4" /> {tx(`檢視 ${stpCode} STP`, `Open ${stpCode} STP`)}
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <button type="button" onClick={() => setOpen(!open)} className="flex min-h-[44px] w-full items-center justify-between px-3.5 py-3 font-extrabold text-slate-800 cursor-pointer">
          <span>📐 {tx('公式、注意事項及各部門驗收標準', 'Formula, Notes & Dept Specs')}</span>
          <ChevronDown className={`h-4 w-4 transition ${open ? 'rotate-180' : ''}`} />
        </button>
        {open && (
          <div className="border-t border-slate-100 p-3.5 space-y-2.5 bg-slate-50/60">
            <div className="rounded-xl bg-white border border-brand/20 p-2.5 font-mono text-[11px] font-bold text-brand-deep break-words">{formula}</div>
            {spec && (
              <div className="space-y-1.5">
                {GOV_DEPTS.map((d) => {
                  const req = spec.depts[d.id];
                  const txt = (lang === 'en' ? req.criteriaEn : req.criteriaZh).split('\n').join(tx(' ； ', ' ; '));
                  return (
                    <div key={d.id} className="rounded-xl bg-white border border-slate-200/80 p-2 text-[11px]">
                      <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-extrabold border mr-1.5 ${d.badgeCls}`}>{d.short}</span>
                      <span className="font-semibold text-slate-800">{txt}</span>
                    </div>
                  );
                })}
              </div>
            )}
            <ul className="space-y-1 text-[11px] text-amber-900 bg-amber-50/80 rounded-xl p-2.5 border border-amber-200/80">
              {notes.map((n, i) => <li key={i}>• {n}</li>)}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 1. SO — Crosshole Sonic Logging (STP03-FDT-D6760 Rev 3)
 * ============================================================================ */
export const MobileSonicCalc: React.FC = () => {
  const { tx } = usePrefs();
  const [tubeCount, setTubeCount] = useState<number>(4);
  const [concreteAgeDays, setConcreteAgeDays] = useState('10');
  const [waterTempC, setWaterTempC] = useState('24.5');
  const [shortestTubeLenM, setShortestTubeLenM] = useState('38.50');
  const [scannedLenM, setScannedLenM] = useState('38.15');
  const [actualPullingSec, setActualPullingSec] = useState('86');
  const [rows, setRows] = useState(() => buildTubePairRows(4, 1800));

  const applyPreset = (n: number) => {
    setTubeCount(n);
    setRows(buildTubePairRows(n, 1800));
  };

  const ageNum = parseFloat(concreteAgeDays) || 0;
  const ageOk = ageNum >= 7;
  const tempNum = parseFloat(waterTempC);
  const tempOk = Number.isFinite(tempNum) && tempNum >= 0 && tempNum <= 30;
  const shortLenNum = Math.max(0, parseFloat(shortestTubeLenM) || 0);
  const plumbedLenNum = Math.max(0, Number((shortLenNum - 0.3).toFixed(3)));
  const scannedLenNum = Math.max(0, parseFloat(scannedLenM) || 0);
  const lenDiffM = Math.abs(scannedLenNum - plumbedLenNum);
  const lenTolM = Math.max(0.25, 0.01 * plumbedLenNum);
  const lengthCheckOk = shortLenNum > 0.3 && lenDiffM <= lenTolM + 1e-9;

  const minPullingSec = Math.max(1, Math.ceil(shortLenNum / 0.5));
  const actualPullNum = Math.max(0, parseFloat(actualPullingSec) || 0);
  const pullingOk = actualPullNum >= minPullingSec;

  const computedProfiles = useMemo(
    () =>
      rows.map((r) => {
        const distMm = Math.max(1, parseFloat(r.distMm) || 0);
        const baseFatUs = Math.max(1, parseFloat(r.baseFatUs) || 0);
        const measFatUs = Math.max(1, parseFloat(r.measFatUs) || 0);
        const energyDropDb = Math.max(0, parseFloat(r.energyDropDb) || 0);
        const waveSpeedMs = measFatUs > 0 ? (distMm * 1000) / measFatUs : 0;
        const fatDelayPct = baseFatUs > 0 ? ((measFatUs - baseFatUs) / baseFatUs) * 100 : 0;
        const anomaly = fatDelayPct > 20 || energyDropDb > 6 || waveSpeedMs < 3000;
        return { ...r, distNum: distMm, baseFatNum: baseFatUs, measFatNum: measFatUs, energyDropNum: energyDropDb, waveSpeedMs, fatDelayPct, anomaly };
      }),
    [rows]
  );

  const anomalyCount = computedProfiles.filter((p) => p.anomaly).length;
  const minWaveSpeed = computedProfiles.length ? Math.min(...computedProfiles.map((p) => p.waveSpeedMs)) : 0;
  const isPass = ageOk && tempOk && lengthCheckOk && pullingOk && computedProfiles.length > 0 && anomalyCount === 0;

  const sonicPayload: SonicStructuredPayload = {
    kind: 'SO',
    tubeCount,
    concreteAgeDays: ageNum,
    waterTempC: Number.isFinite(tempNum) ? tempNum : 24.5,
    shortestTubeLenM: shortLenNum,
    plumbedLenM: plumbedLenNum,
    scannedLenM: scannedLenNum,
    minPullingSec,
    actualPullingSec: actualPullNum,
    lengthCheckOk,
    tempOk,
    pullingOk,
    ageOk,
    isPass,
    profiles: computedProfiles.map(
      (p): SonicProfileRow => ({
        pair: p.pair.trim() || '1-2',
        distMm: p.distNum,
        baseFatUs: p.baseFatNum,
        measFatUs: p.measFatNum,
        energyDropDb: p.energyDropNum,
        waveSpeedMs: Number(p.waveSpeedMs.toFixed(0)),
        fatDelayPct: Number(p.fatDelayPct.toFixed(1)),
        anomaly: p.anomaly,
      })
    ),
  };

  const copyText = `[SO Sonic Logging — STP03 Rev 3] Tubes=${tubeCount} (${computedProfiles.length} pairs) | Age=${ageNum}d | WaterTemp=${waterTempC}°C | Plumbed B=${plumbedLenNum.toFixed(2)}m vs Scanned A=${scannedLenNum.toFixed(2)}m | Pull=${actualPullNum}s (Min ${minPullingSec}s) | MinV=${minWaveSpeed.toFixed(0)}m/s -> ${isPass ? 'PASS' : 'ANOMALY / RE-CHECK'}`;

  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-2xl bg-white p-3.5 border border-slate-200/90 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-extrabold text-sm text-slate-900">🔊 {tx('跨孔超聲波透射法 · STP03 Rev 3', 'Sonic Logging · STP03 Rev 3')}</span>
          <button type="button" onClick={() => applyPreset(4)} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 font-bold text-slate-600 cursor-pointer">
            <RotateCcw className="h-3.5 w-3.5" /> {tx('重設', 'Reset')}
          </button>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {[2, 3, 4, 5, 6].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => applyPreset(n)}
              className={`min-h-[40px] rounded-xl font-extrabold cursor-pointer ${
                tubeCount === n ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {n}{tx('管', 'T')}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">{tx('混凝土齡期 · 日', 'Concrete Age · d')}</span>
            <input type="number" value={concreteAgeDays} onChange={(e) => setConcreteAgeDays(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
            <span className={`text-[10px] font-bold ${ageOk ? 'text-emerald-700' : 'text-rose-600'}`}>{ageOk ? '✓ ≥ 7 d' : '⚠️ < 7 d'}</span>
          </label>
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">{tx('管內水溫 · °C', 'Water Temp · °C')}</span>
            <input type="number" step="0.1" value={waterTempC} onChange={(e) => setWaterTempC(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
            <span className={`text-[10px] font-bold ${tempOk ? 'text-emerald-700' : 'text-rose-600'}`}>{tempOk ? '✓ 0–30°C' : '⚠️ 0–30°C'}</span>
          </label>
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">{tx('最短管長 · m', 'Shortest Tube · m')}</span>
            <input type="number" step="0.01" value={shortestTubeLenM} onChange={(e) => setShortestTubeLenM(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
            <span className="font-mono text-[10px] text-slate-500">B = {plumbedLenNum.toFixed(2)} m</span>
          </label>
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">{tx('編碼器長 A · m', 'Scanned A · m')}</span>
            <input type="number" step="0.01" value={scannedLenM} onChange={(e) => setScannedLenM(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
            <span className={`font-mono text-[10px] font-bold ${lengthCheckOk ? 'text-emerald-700' : 'text-rose-600'}`}>
              |A−B| {lenDiffM.toFixed(2)} ≤ {lenTolM.toFixed(2)}m
            </span>
          </label>
          <label className="col-span-2 rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 flex items-center justify-between gap-3">
            <div>
              <span className="font-bold text-slate-700 block">{tx('秒錶實測提拉時間 · s', 'Stopwatch Pull Time · s')}</span>
              <span className={`font-mono text-[10px] font-bold ${pullingOk ? 'text-emerald-700' : 'text-rose-600'}`}>
                {pullingOk ? `✓ ≥ ${minPullingSec} s · ≤ 0.5 m/s` : tx(`⚠️ 最低要求 ${minPullingSec} s · LT-TD-01`, `⚠️ Min req. ${minPullingSec} s · LT-TD-01`)}
              </span>
            </div>
            <input type="number" step="1" value={actualPullingSec} onChange={(e) => setActualPullingSec(e.target.value)} className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
          </label>
        </div>

        <div className={`rounded-2xl border p-3.5 flex items-center justify-between ${isPass ? 'border-emerald-200 bg-emerald-50/70' : 'border-rose-200 bg-rose-50/70'}`}>
          <div>
            <div className="text-[11px] font-bold text-slate-600">{tx(`最低波速 V · 共 ${computedProfiles.length} 剖面`, `Min Speed V · ${computedProfiles.length} Pairs`)}</div>
            <div className="font-mono text-2xl font-black text-slate-900">{minWaveSpeed.toFixed(0)} m/s</div>
            <div className="text-[11px] font-bold text-brand-deep">
              {anomalyCount === 0 ? tx('0 異常剖面', '0 Anomaly Profiles') : tx(`${anomalyCount} 組異常剖面`, `${anomalyCount} Anomalies`)}
            </div>
          </div>
          <span className={`rounded-xl px-3 py-1.5 font-extrabold text-white ${isPass ? 'bg-emerald-600' : 'bg-rose-600'}`}>
            {isPass ? 'PASS' : 'ANOMALY'}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        {computedProfiles.map((p, i) => (
          <div key={i} className={`rounded-2xl border p-3 space-y-2 ${p.anomaly ? 'border-rose-300 bg-rose-50/40' : 'border-slate-200/90 bg-white'}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-500">Pair</span>
                <input value={p.pair} onChange={(e) => setRows((prev) => prev.map((x, idx) => (idx === i ? { ...x, pair: e.target.value } : x)))} className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono font-extrabold" />
              </div>
              <span className={`inline-flex items-center gap-1 font-mono text-[11px] font-extrabold ${p.anomaly ? 'text-rose-700' : 'text-emerald-700'}`}>
                {p.anomaly ? <AlertTriangle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                {p.waveSpeedMs.toFixed(0)} m/s · {p.fatDelayPct >= 0 ? '+' : ''}{p.fatDelayPct.toFixed(1)}%
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block"><span className="text-[10px] font-bold text-slate-500">{tx('管距 D · mm', 'Dist D · mm')}</span><input type="number" value={p.distMm} onChange={(e) => setRows((prev) => prev.map((x, idx) => (idx === i ? { ...x, distMm: e.target.value } : x)))} className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" /></label>
              <label className="block"><span className="text-[10px] font-bold text-slate-500">{tx('衰減 · dB', 'Drop · dB')}</span><input type="number" step="0.1" value={p.energyDropDb} onChange={(e) => setRows((prev) => prev.map((x, idx) => (idx === i ? { ...x, energyDropDb: e.target.value } : x)))} className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" /></label>
              <label className="block"><span className="text-[10px] font-bold text-slate-500">{tx('基準 FAT₀ · μs', 'Base FAT₀ · μs')}</span><input type="number" value={p.baseFatUs} onChange={(e) => setRows((prev) => prev.map((x, idx) => (idx === i ? { ...x, baseFatUs: e.target.value } : x)))} className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" /></label>
              <label className="block"><span className="text-[10px] font-bold text-slate-500">{tx('實測 FAT · μs', 'Meas FAT · μs')}</span><input type="number" value={p.measFatUs} onChange={(e) => setRows((prev) => prev.map((x, idx) => (idx === i ? { ...x, measFatUs: e.target.value } : x)))} className="mt-0.5 w-full rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" /></label>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => setRows((p) => [...p, { pair: `P${p.length + 1}`, distMm: '1270', baseFatUs: '320', measFatUs: '326', energyDropDb: '1.5' }])} className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-slate-300 bg-white py-2.5 font-extrabold text-slate-700 cursor-pointer">
          <Plus className="h-4 w-4" /> {tx('新增測試剖面', 'Add Profile')}
        </button>
      </div>

      <MobileCalcFooter
        stpCode="SO"
        formula="V = (D_mm×1000)/FAT_μs ｜ FAT Delay = (FAT−FAT₀)/FAT₀×100% ｜ B = L_short − 0.3 m ｜ t_min = ⌈L/0.5⌉ s"
        copyText={copyText}
        structuredData={sonicPayload}
        notes={[
          tx('STP03 Rev 3 Cl. 6.10 規定測試前聲測管水溫須為 0°C 至 30°C，並以秒錶 LT-TD-01 監控提拉速率 ≤ 0.5 m/s。', 'Verify tube water temp 0–30°C per Cl. 6.10 and monitor pull speed ≤ 0.5 m/s with stopwatch LT-TD-01.'),
          tx('Rev 3 Cl. 6.19 規定每次單一剖面僅使用單對收發探頭同步提拉。', 'Per Rev 3 Cl. 6.19, use a single transmitter-receiver probe pair per profile.'),
        ]}
      />
    </div>
  );
};

/* ============================================================================
 * 2. BL — Grout Bleeding & Expansion (FST04-GTT-C940-3-261001 · STP04 Rev 2)
 * ============================================================================ */
export const MobileBleedingCalc: React.FC = () => {
  const { jobs, tests, equipment, user, pushToast } = useApp();
  const { tx } = usePrefs();
  const [specIdx, setSpecIdx] = useState<0 | 1 | 2>(0);
  const [h1Inputs, setH1Inputs] = useState<[string, string, string]>(['100', '100', '100']);
  const [startTime, setStartTime] = useState('');
  const [specLimit, setSpecLimit] = useState('2.0');
  const [showExtraRows, setShowExtraRows] = useState(false);
  const [rows, setRows] = useState<WorksheetRowInput[]>(() => makeBlankWorksheetRows());

  const [safeAccess, setSafeAccess] = useState<'yes' | 'no' | ''>('');
  const [safeWorkingArea, setSafeWorkingArea] = useState<'yes' | 'no' | ''>('');
  const [cementBrand, setCementBrand] = useState('');
  const [cementQty, setCementQty] = useState('');
  const [admixtureBrand, setAdmixtureBrand] = useState('');
  const [admixtureQty, setAdmixtureQty] = useState('');
  const [waterSource, setWaterSource] = useState('');
  const [waterQty, setWaterQty] = useState('');
  const [wcRatio, setWcRatio] = useState('');
  const [ambientTempText, setAmbientTempText] = useState('');
  const [waterTempText, setWaterTempText] = useState('');
  const [testDateIso, setTestDateIso] = useState(() => getHkTodayIso());
  const [batchNo, setBatchNo] = useState('');
  const [sampleId, setSampleId] = useState('');
  const [remark, setRemark] = useState('');

  const h1Nums: [number, number, number] = [
    Math.max(0.1, parseFloat(h1Inputs[0]) || 100),
    Math.max(0.1, parseFloat(h1Inputs[1]) || 100),
    Math.max(0.1, parseFloat(h1Inputs[2]) || 100),
  ];
  const activeH1 = h1Nums[specIdx];
  const activeH1Valid = activeH1 >= 95 && activeH1 <= 105;
  const limitNum = Math.max(0, parseFloat(specLimit) || 2.0);
  const specKey = specIdx === 0 ? 's1' : specIdx === 1 ? 's2' : 's3';

  const applyStartTime = (hhmm: string) => {
    setStartTime(hhmm);
    if (!/^(\d{1,2}):(\d{2})$/.test(hhmm.trim())) return;
    setRows((prev) =>
      prev.map((row) =>
        row.offsetMin !== null
          ? { ...row, timeText: addMinutesToHHMM(hhmm, row.offsetMin) }
          : row
      )
    );
  };

  const handleLoadDemo = () => {
    setH1Inputs(['100', '100', '100']);
    setSafeAccess('yes');
    setSafeWorkingArea('yes');
    setCementBrand('Green Island OPC (BS EN 197-1 CEM I 52.5N)');
    setCementQty('50 kg (1 Bag)');
    setAdmixtureBrand('Sika Grout Aid / Cebex 100');
    setAdmixtureQty('0.225 kg');
    setWaterSource('Mains Potable Water (WSD)');
    setWaterQty('21.0 L');
    setWcRatio('0.42');
    setAmbientTempText('23.0 °C');
    setWaterTempText('22.5 °C');
    setBatchNo('B-01');
    setSampleId('BL-S01');
    const demoVals: Array<{ s1: [string, string]; s2: [string, string]; s3: [string, string] }> = [
      { s1: ['100.2', '100.0'], s2: ['100.3', '100.1'], s3: ['100.2', '100.0'] },
      { s1: ['100.4', '99.9'], s2: ['100.5', '100.0'], s3: ['100.4', '99.9'] },
      { s1: ['100.5', '99.7'], s2: ['100.6', '99.8'], s3: ['100.5', '99.7'] },
      { s1: ['100.6', '99.5'], s2: ['100.7', '99.6'], s3: ['100.6', '99.5'] },
      { s1: ['100.8', '99.3'], s2: ['100.9', '99.5'], s3: ['100.8', '99.4'] },
      { s1: ['100.8', '99.3'], s2: ['100.9', '99.5'], s3: ['100.8', '99.4'] },
      { s1: ['100.6', '100.6'], s2: ['100.7', '100.7'], s3: ['100.6', '100.6'] },
    ];
    setStartTime('09:00');
    setRows((prev) =>
      prev.map((row, idx) =>
        idx < 7
          ? {
              ...row,
              timeText: addMinutesToHHMM('09:00', row.offsetMin || 15),
              s1: { bleedWater: demoVals[idx].s1[0], grout: demoVals[idx].s1[1] },
              s2: { bleedWater: demoVals[idx].s2[0], grout: demoVals[idx].s2[1] },
              s3: { bleedWater: demoVals[idx].s3[0], grout: demoVals[idx].s3[1] },
            }
          : row
      )
    );
    pushToast(tx('已載入示範數據', 'Demo Loaded'), 'Specimen 1–3 · 15min–24hour');
  };

  const handleClear = () => {
    setH1Inputs(['100', '100', '100']);
    setStartTime('');
    setSafeAccess('');
    setSafeWorkingArea('');
    setCementBrand('');
    setCementQty('');
    setAdmixtureBrand('');
    setAdmixtureQty('');
    setWaterSource('');
    setWaterQty('');
    setWcRatio('');
    setAmbientTempText('');
    setWaterTempText('');
    setBatchNo('');
    setSampleId('');
    setRemark('');
    setRows(makeBlankWorksheetRows());
  };

  const computedRows = useMemo(
    () =>
      rows.map((r) => ({
        ...r,
        c1: computeSpecimenCell(r.s1, h1Nums[0]),
        c2: computeSpecimenCell(r.s2, h1Nums[1]),
        c3: computeSpecimenCell(r.s3, h1Nums[2]),
      })),
    [rows, h1Nums[0], h1Nums[1], h1Nums[2]]
  );

  const stats = useMemo(() => {
    const bleeds: number[] = [];
    const exps: number[] = [];
    computedRows.forEach((r) => {
      [r.c1, r.c2, r.c3].forEach((c) => {
        if (c.valid && c.bleedPct !== null && c.expPct !== null) {
          bleeds.push(c.bleedPct);
          exps.push(c.expPct);
        }
      });
    });
    const maxBleed = bleeds.length > 0 ? Math.max(...bleeds) : 0;
    const maxExp = exps.length > 0 ? exps.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0) : 0;
    return {
      filledCount: bleeds.length,
      maxBleed,
      maxExp,
      isPass: bleeds.length === 0 ? true : maxBleed <= limitNum,
    };
  }, [computedRows, limitNum]);

  const blPayload: BleedingStructuredPayload = {
    kind: 'BL',
    unit: 'mm',
    v1: h1Nums[0],
    decantedVw: null,
    specLimitPct: limitNum,
    finalBleedAmt: 0,
    finalBleedPct: stats.maxBleed,
    finalExpPct: stats.maxExp,
    isPass: stats.isPass,
    cementBrand,
    cementQty,
    admixtureBrand,
    admixtureQty,
    waterSource,
    waterQty,
    wcRatio,
    ambientTempText,
    waterTempText,
    testDateIso,
    batchNo,
    sampleId,
    specimenH1: h1Nums,
    startTime,
    safeAccess,
    safeWorkingArea,
    remark,
    testedBy: user?.name || '',
    testedDate: testDateIso,
    intervals: computedRows
      .filter((r) => r.c1.valid || r.c2.valid || r.c3.valid)
      .map((r) => {
        const primary = r.c1.valid ? r.c1 : r.c2.valid ? r.c2 : r.c3;
        return {
          timeLabel: r.elapsedLabel || r.timeText || 'Custom',
          v2: primary.bw ?? 0,
          vg: primary.gr ?? 0,
          bleedAmt: Math.max(0, (primary.bw ?? 0) - (primary.gr ?? 0)),
          bleedPct: primary.bleedPct ?? 0,
          expPct: primary.expPct ?? 0,
        };
      }),
    sheetRows: computedRows.map((r) => ({
      timeText: r.timeText,
      elapsedLabel: r.elapsedLabel,
      s1: { bleedWater: r.c1.bw, grout: r.c1.gr, bleedPct: r.c1.bleedPct, expPct: r.c1.expPct },
      s2: { bleedWater: r.c2.bw, grout: r.c2.gr, bleedPct: r.c2.bleedPct, expPct: r.c2.expPct },
      s3: { bleedWater: r.c3.bw, grout: r.c3.gr, bleedPct: r.c3.bleedPct, expPct: r.c3.expPct },
    })),
  };

  const handleDownloadFst04 = () => {
    const outName = triggerCompletedExcelDownload({
      stpCode: 'BL',
      reportRefNo: 'BL-MOBILE',
      batchNo,
      sampleId,
      testedAt: `${testDateIso} ${startTime || '09:00'}`,
      jobNo: jobs[0]?.no || 'LT0002',
      companyProjNo: '',
      projectTitle: '',
      clientName: '',
      siteLocation: '',
      locationNote: '',
      ambientTemp: ambientTempText,
      weatherNote: '',
      operatorName: user?.name || '',
      approvedSignatory: '',
      pass: stats.isPass,
      equipmentRows: [],
      measurementRows: [],
      structured: blPayload,
      tests,
      equipmentRegistry: equipment,
    });
    pushToast(tx('已匯出原裝 FST04 Excel', 'Official FST04 Downloaded'), outName);
  };

  const visibleRows = showExtraRows ? computedRows : computedRows.slice(0, 7);

  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-2xl bg-white p-3.5 border border-slate-200/90 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-extrabold text-sm text-slate-900">💧 {tx('FST04 泌水實時工作紙 · mm', 'FST04 Bleeding Sheet · mm')}</div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={handleLoadDemo} className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 font-bold text-indigo-800 cursor-pointer"><Sparkles className="h-3.5 w-3.5" /> {tx('示範', 'Demo')}</button>
            <button type="button" onClick={handleClear} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 font-bold text-slate-600 cursor-pointer"><RotateCcw className="h-3.5 w-3.5" /> {tx('清空', 'Clear')}</button>
          </div>
        </div>

        {/* Specimen 1 / 2 / 3 Tab Switcher */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 font-extrabold">
          {([0, 1, 2] as const).map((idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSpecIdx(idx)}
              className={`min-h-[38px] rounded-lg py-1.5 cursor-pointer ${
                specIdx === idx ? 'bg-brand text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              Specimen {idx + 1}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button type="button" onClick={() => setSpecLimit('2.0')} className={`min-h-[36px] rounded-xl px-2.5 py-1.5 font-extrabold cursor-pointer ${Math.abs(limitNum - 2.0) < 0.01 ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>
            {tx('樁基灌漿 ≤ 2.0%', 'Piling ≤ 2.0%')}
          </button>
          <button type="button" onClick={() => setSpecLimit('0.5')} className={`min-h-[36px] rounded-xl px-2.5 py-1.5 font-extrabold cursor-pointer ${Math.abs(limitNum - 0.5) < 0.01 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>
            {tx('CEDD 泥釘 ≤ 0.5%', 'CEDD Nail ≤ 0.5%')}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600 text-[11px]">{tx(`試件 ${specIdx + 1} 初始 H1 · mm`, `Spec ${specIdx + 1} H1 · mm`)}</span>
            <input
              type="number"
              step="0.5"
              value={h1Inputs[specIdx]}
              onChange={(e) => {
                const v = e.target.value;
                setH1Inputs((p) => {
                  const n = [...p] as [string, string, string];
                  n[specIdx] = v;
                  return n;
                });
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-sm font-bold"
            />
            <span className={`text-[10px] font-bold ${activeH1Valid ? 'text-emerald-700' : 'text-amber-700'}`}>
              {activeH1Valid ? '✓ 95–105 mm' : '⚠ 建議 95–105 mm'}
            </span>
          </label>
          <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 space-y-1">
            <span className="font-bold text-slate-600 text-[11px] block">{tx('開始時間 · 24h 推算', 'Start Time · 24h Clock')}</span>
            <div className="flex gap-1">
              <input
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={startTime}
                onChange={(e) => applyStartTime(e.target.value)}
                placeholder="09:00"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs font-bold text-center"
              />
              <button type="button" onClick={() => applyStartTime(getHkNowHHMM())} className="inline-flex items-center gap-1 rounded-lg bg-brand-wash px-2.5 py-1 text-[11px] font-extrabold text-brand-deep cursor-pointer shrink-0">
                <Clock className="h-3.5 w-3.5" />
                {tx('現在', 'Now')}
              </button>
            </div>
          </div>
        </div>

        <div className={`rounded-2xl border p-3 flex items-center justify-between ${stats.isPass ? 'border-emerald-200 bg-emerald-50/70' : 'border-rose-200 bg-rose-50/70'}`}>
          <div>
            <div className="text-[11px] font-bold text-slate-600">{tx('全 3 組最高泌水率 · 進位 0.2%', 'Max Bleeding Across 3 Specimens')}</div>
            <div className="font-mono text-xl font-black text-slate-900">
              {formatNearest02(stats.maxBleed)}% <span className="text-xs font-bold text-sky-800">· Free Exp {stats.maxExp >= 0 ? '+' : ''}{formatNearest02(stats.maxExp)}%</span>
            </div>
          </div>
          <span className={`rounded-xl px-3 py-1.5 font-extrabold text-white ${stats.filledCount === 0 ? 'bg-slate-600' : stats.isPass ? 'bg-emerald-600' : 'bg-rose-600'}`}>
            {stats.filledCount === 0 ? 'READY' : stats.isPass ? 'PASS' : 'EXCEED'}
          </span>
        </div>

        <button
          type="button"
          onClick={handleDownloadFst04}
          className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 font-extrabold text-white cursor-pointer"
        >
          <Download className="h-4 w-4" />
          {tx('直接下載原裝 FST04 Excel', 'Download Official FST04 .xlsx')}
        </button>
      </div>

      {/* Interval Cards for Selected Specimen */}
      <div className="space-y-2">
        <div className="rounded-2xl border border-sky-200 bg-sky-50/60 px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 font-mono font-bold text-slate-700">
            <span className="rounded-md bg-white border border-sky-200 px-1.5 py-0.5">{startTime || '—'}</span>
            <span className="rounded-md bg-sky-100 px-1.5 py-0.5 font-sans font-extrabold text-sky-900">0min</span>
            <span>H1 = {activeH1} mm</span>
          </div>
          <span className="font-mono font-bold text-sky-900">Bleed 0.0% · Exp 0.0%</span>
        </div>
        {visibleRows.map((r, i) => {
          const comp = specIdx === 0 ? r.c1 : specIdx === 1 ? r.c2 : r.c3;
          return (
            <div key={i} className="rounded-2xl border border-slate-200/90 bg-white p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <input
                    value={r.timeText}
                    onChange={(e) => setRows((p) => p.map((x, idx) => (idx === i ? { ...x, timeText: e.target.value } : x)))}
                    placeholder="HH:MM"
                    className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs font-bold text-center"
                  />
                  <input
                    value={r.elapsedLabel}
                    onChange={(e) => setRows((p) => p.map((x, idx) => (idx === i ? { ...x, elapsedLabel: e.target.value } : x)))}
                    placeholder={tx('時段', 'Elapsed')}
                    className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-extrabold text-slate-800 text-center"
                  />
                </div>
                <div className="font-mono text-[11px] font-extrabold text-brand-deep">
                  {comp.valid && comp.bleedPct !== null && comp.expPct !== null
                    ? `Bleed ${comp.bleedPct.toFixed(1)}% · Exp ${comp.expPct >= 0 ? '+' : ''}${comp.expPct.toFixed(1)}%`
                    : tx('選填', 'Optional')}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-[11px] font-bold text-slate-500">Bleed Water · mm</span>
                  <input
                    type="number"
                    step="0.1"
                    value={r[specKey].bleedWater}
                    onChange={(e) =>
                      setRows((p) =>
                        p.map((x, idx) =>
                          idx === i ? { ...x, [specKey]: { ...x[specKey], bleedWater: e.target.value } } : x
                        )
                      )
                    }
                    className="mt-0.5 w-full rounded-xl border border-slate-200 px-2.5 py-2 font-mono text-sm font-bold"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold text-slate-500">Grout · mm</span>
                  <input
                    type="number"
                    step="0.1"
                    value={r[specKey].grout}
                    onChange={(e) =>
                      setRows((p) =>
                        p.map((x, idx) =>
                          idx === i ? { ...x, [specKey]: { ...x[specKey], grout: e.target.value } } : x
                        )
                      )
                    }
                    className="mt-0.5 w-full rounded-xl border border-slate-200 px-2.5 py-2 font-mono text-sm font-bold"
                  />
                </label>
              </div>
            </div>
          );
        })}
        <button
          type="button"
          onClick={() => setShowExtraRows(!showExtraRows)}
          className="flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-slate-300 bg-white py-2 font-extrabold text-slate-700 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          {showExtraRows ? tx('收合額外 5 行', 'Hide 5 Extra Rows') : tx('展開額外 5 行自訂時段', 'Show 5 Extra Custom Rows')}
        </button>
      </div>

      {/* Site Conditions & Sample Info */}
      <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-3 space-y-2">
        <div className="font-extrabold text-[11px] text-sky-950">🧪 {tx('FST04 現場環境及樣本資料', 'FST04 Site Conditions & Sample Info')}</div>
        <div className="flex flex-wrap gap-2 text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="font-bold">Safe access:</span>
            <button type="button" onClick={() => setSafeAccess(safeAccess === 'yes' ? '' : 'yes')} className={`rounded px-2 py-0.5 font-bold cursor-pointer ${safeAccess === 'yes' ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300'}`}>Yes</button>
            <button type="button" onClick={() => setSafeAccess(safeAccess === 'no' ? '' : 'no')} className={`rounded px-2 py-0.5 font-bold cursor-pointer ${safeAccess === 'no' ? 'bg-rose-600 text-white' : 'bg-white border border-slate-300'}`}>No</button>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-bold">Safe area:</span>
            <button type="button" onClick={() => setSafeWorkingArea(safeWorkingArea === 'yes' ? '' : 'yes')} className={`rounded px-2 py-0.5 font-bold cursor-pointer ${safeWorkingArea === 'yes' ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300'}`}>Yes</button>
            <button type="button" onClick={() => setSafeWorkingArea(safeWorkingArea === 'no' ? '' : 'no')} className={`rounded px-2 py-0.5 font-bold cursor-pointer ${safeWorkingArea === 'no' ? 'bg-rose-600 text-white' : 'bg-white border border-slate-300'}`}>No</button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Brand of Cement</span><input value={cementBrand} onChange={(e) => setCementBrand(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Cement Qty</span><input value={cementQty} onChange={(e) => setCementQty(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Brand of Admixture</span><input value={admixtureBrand} onChange={(e) => setAdmixtureBrand(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Admixture Qty</span><input value={admixtureQty} onChange={(e) => setAdmixtureQty(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Water</span><input value={waterSource} onChange={(e) => setWaterSource(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Water Qty</span><input value={waterQty} onChange={(e) => setWaterQty(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">W/C Ratio</span><input value={wcRatio} onChange={(e) => setWcRatio(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Date of Testing</span><input type="date" value={testDateIso} onChange={(e) => setTestDateIso(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Ambient Temp · °C</span><input value={ambientTempText} onChange={(e) => setAmbientTempText(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-xs font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Water Temp · °C</span><input value={waterTempText} onChange={(e) => setWaterTempText(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-xs font-bold" /></label>
          <label className="col-span-2 block"><span className="text-[10px] font-bold text-slate-600">Remark</span><input value={remark} onChange={(e) => setRemark(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs" /></label>
        </div>
      </div>

      <MobileCalcFooter
        stpCode="BL"
        formula="Bleeding % = (Bleed Water − Grout) / H1 × 100% ｜ Expansion % = (Bleed Water − H1) / H1 × 100% · Nearest 0.2%"
        copyText={`[FST04 Grout Bleeding — mm] H1=${h1Nums.join('/')}mm | MaxBleed=${formatNearest02(stats.maxBleed)}% (Limit <=${limitNum.toFixed(1)}%) | MaxFreeExp=${stats.maxExp >= 0 ? '+' : ''}${formatNearest02(stats.maxExp)}% -> ${stats.isPass ? 'PASS' : 'REVIEW'}`}
        structuredData={blPayload}
        notes={[
          tx('STP04 Cl. 8.2–8.5 規定百分比進位至最接近 0.2%，室溫維持 23 ± 2°C。', 'Round percentages to nearest 0.2% per STP04 Cl. 8.2–8.5 and maintain 23 ± 2°C ambient temp.'),
          tx('CEDD GS Sec. 7 泥釘灌漿 3h 泌水率上限為 ≤ 0.5% 且 24h 須為 0%。', 'CEDD GS Sec. 7 soil-nail grout requires 3h bleeding ≤ 0.5% and 0% at 24h.'),
        ]}
      />
    </div>
  );
};

/* ============================================================================
 * 3. KD — Koden Ultrasonic Echo Sounder (STP02-FDT-TM3 Rev 7)
 * ============================================================================ */
export const MobileKodenCalc: React.FC = () => {
  const { tx } = usePrefs();
  const [pileDia, setPileDia] = useState('2500');
  const [tapeDepthM, setTapeDepthM] = useState('42.50');
  const [uesDepthM, setUesDepthM] = useState('42.42');
  const [d1M, setD1M] = useState('2.5');
  const [d2M, setD2M] = useState('42.5');
  const [showChartHelper, setShowChartHelper] = useState(false);
  const [shVal, setShVal] = useState('0.0250');
  const [caliperR, setCaliperR] = useState('100.0');
  const [dxMm, setDxMm] = useState('115');
  const [dyMm, setDyMm] = useState('85');
  const [dirX, setDirX] = useState<'E' | 'W'>('E');
  const [dirY, setDirY] = useState<'N' | 'S'>('S');
  const [specN, setSpecN] = useState('75');

  const tapeNum = Math.max(0.1, parseFloat(tapeDepthM) || 42.5);
  const uesNum = Math.max(0.1, parseFloat(uesDepthM) || 42.42);
  const depthDiffM = Math.abs(tapeNum - uesNum);
  const depthTolM = Math.min(0.3, 0.01 * tapeNum);
  const depthVerifyOk = depthDiffM <= depthTolM + 1e-9;

  const d1Num = Math.max(0, parseFloat(d1M) || 0);
  const d2Num = Math.max(d1Num + 0.5, parseFloat(d2M) || 42.5);
  const deltaDM = Number((d2Num - d1Num).toFixed(3));

  const sh4 = Math.round(Math.max(0.0001, parseFloat(shVal) || 0.025) * 10000) / 10000;
  const diaM = Number(((parseFloat(caliperR) || 0) * sh4).toFixed(3));

  const absDx = Math.abs(parseFloat(dxMm) || 0);
  const absDy = Math.abs(parseFloat(dyMm) || 0);
  const lxM = Math.round((absDx / 1000) * 10000) / 10000;
  const lyM = Math.round((absDy / 1000) * 10000) / 10000;
  const vx = lxM > 0 ? deltaDM / lxM : 9999;
  const vy = lyM > 0 ? deltaDM / lyM : 9999;
  const lrM = Math.hypot(lxM, lyM);
  const lr4 = Math.round(lrM * 10000) / 10000;
  const eMm = lrM * 1000;
  const ratio = lr4 > 0 ? deltaDM / lr4 : 9999;
  const vertPct = (lrM / deltaDM) * 100;
  const limit = parseFloat(specN) || 75;
  const pass = ratio >= limit && depthVerifyOk;

  const kdPayload: KodenStructuredPayload = {
    kind: 'KD',
    pileDiaMm: parseFloat(pileDia) || 2500,
    depthM: deltaDM,
    dxMm: dirX === 'E' ? absDx : -absDx,
    dyMm: dirY === 'N' ? absDy : -absDy,
    offsetMm: Number(eMm.toFixed(1)),
    ratioDenom: ratio,
    vertPct,
    limitDenom: limit,
    isPass: pass,
    scaleFactorSh: sh4,
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-2xl bg-white p-3.5 border border-slate-200/90 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-extrabold text-sm text-slate-900">📡 Koden · STP02 Rev 7</span>
          <div className="flex gap-1">
            <button type="button" onClick={() => setSpecN('75')} className={`min-h-[36px] rounded-lg px-2.5 py-1 font-bold cursor-pointer ${specN === '75' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>≤1:75</button>
            <button type="button" onClick={() => setSpecN('100')} className={`min-h-[36px] rounded-lg px-2.5 py-1 font-bold cursor-pointer ${specN === '100' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>≤1:100</button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">{tx('測錘深度 D_tape · m', 'Tape Depth · m')}</span>
            <input type="number" step="0.01" value={tapeDepthM} onChange={(e) => setTapeDepthM(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
          </label>
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">{tx('圖譜深度 D_UES · m', 'UES Depth · m')}</span>
            <input type="number" step="0.01" value={uesDepthM} onChange={(e) => setUesDepthM(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
            <span className={`font-mono text-[10px] font-bold ${depthVerifyOk ? 'text-emerald-700' : 'text-rose-600'}`}>
              {depthVerifyOk ? `✓ |Δ| ${depthDiffM.toFixed(2)} ≤ ${depthTolM.toFixed(2)}m` : `⚠️ |Δ| ${depthDiffM.toFixed(2)} > ${depthTolM.toFixed(2)}m`}
            </span>
          </label>
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">{tx('起算深度 D1 · m', 'Top D1 · m')}</span>
            <input type="number" step="0.1" value={d1M} onChange={(e) => setD1M(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
          </label>
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">{tx('樁底深度 D2 · m', 'Base D2 · m')}</span>
            <input type="number" step="0.1" value={d2M} onChange={(e) => setD2M(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
            <span className="font-mono text-[10px] text-brand-deep">ΔD = {deltaDM.toFixed(1)} m</span>
          </label>
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">|dx| · mm &amp; Dir</span>
            <div className="mt-1 flex gap-1">
              <input type="number" min="0" value={dxMm} onChange={(e) => setDxMm(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-sm font-bold" />
              <select value={dirX} onChange={(e) => setDirX(e.target.value as 'E' | 'W')} className="rounded-lg border border-slate-300 bg-white px-1.5 font-bold"><option value="E">E</option><option value="W">W</option></select>
            </div>
          </label>
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">|dy| · mm &amp; Dir</span>
            <div className="mt-1 flex gap-1">
              <input type="number" min="0" value={dyMm} onChange={(e) => setDyMm(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-sm font-bold" />
              <select value={dirY} onChange={(e) => setDirY(e.target.value as 'N' | 'S')} className="rounded-lg border border-slate-300 bg-white px-1.5 font-bold"><option value="N">N</option><option value="S">S</option></select>
            </div>
          </label>
        </div>

        <button type="button" onClick={() => setShowChartHelper(!showChartHelper)} className="flex min-h-[38px] w-full items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50/50 py-1.5 font-extrabold text-indigo-800 cursor-pointer">
          <Calculator className="h-3.5 w-3.5" /> {tx('SH 橫向比例尺及孔徑換算 L = r × SH', 'SH Scale & Borehole Dia Converter')}
        </button>

        {showChartHelper && (
          <div className="grid grid-cols-3 gap-2 rounded-xl border border-indigo-100 bg-indigo-50/30 p-2.5">
            <label className="block"><span className="text-[10px] font-bold text-slate-600">Pile D · mm</span><input type="number" value={pileDia} onChange={(e) => setPileDia(e.target.value)} className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono font-bold" /></label>
            <label className="block"><span className="text-[10px] font-bold text-slate-600">SH · m/mm</span><input type="number" step="0.0001" value={shVal} onChange={(e) => setShVal(e.target.value)} className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono font-bold" /></label>
            <label className="block"><span className="text-[10px] font-bold text-slate-600">r · mm → {diaM.toFixed(3)}m</span><input type="number" step="0.1" value={caliperR} onChange={(e) => setCaliperR(e.target.value)} className="mt-0.5 w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono font-bold" /></label>
          </div>
        )}

        <div className={`rounded-2xl border p-3.5 flex items-center justify-between ${pass ? 'border-emerald-200 bg-emerald-50/70' : 'border-rose-200 bg-rose-50/70'}`}>
          <div>
            <div className="text-[11px] font-bold text-slate-600">VR · Spec ≤ 1:{limit}</div>
            <div className="font-mono text-2xl font-black text-slate-900">1 : {ratio > 5000 ? '∞' : ratio.toFixed(0)}</div>
            <div className="font-mono text-[11px] font-bold text-brand-deep">
              LR = {eMm.toFixed(1)}mm Towards {dirY}{dirX} · Vx 1:{vx > 5000 ? '∞' : vx.toFixed(0)} · Vy 1:{vy > 5000 ? '∞' : vy.toFixed(0)}
            </div>
          </div>
          <span className={`rounded-xl px-3 py-1.5 font-extrabold text-white ${pass ? 'bg-emerald-600' : 'bg-rose-600'}`}>{pass ? 'PASS' : 'EXCEED'}</span>
        </div>
      </div>

      <MobileCalcFooter
        stpCode="KD"
        formula="T = |D_tape−D_UES| ≤ min(0.3m, 1%) ｜ L = r×ROUND(SH,4) ｜ VR = 1 : (ΔD / ROUND(LR,4)) ｜ U95 = ± 1 mm"
        copyText={`[KD Koden — STP02 Rev 7] D=${pileDia}mm | Tape=${tapeNum.toFixed(2)}m vs UES=${uesNum.toFixed(2)}m (${depthVerifyOk ? 'OK' : 'RE-CHECK'}) | ΔD=${deltaDM.toFixed(1)}m | LR=${eMm.toFixed(1)}mm Towards ${dirY}${dirX} | VR=1:${ratio.toFixed(0)} -> ${pass ? 'PASS' : 'EXCEED / RE-CHECK'}`}
        structuredData={kdPayload}
        notes={[
          tx('STP02 Rev 7 規定量度 NS / WE 正交護筒內徑、控制絞車速率 5–11 m/min，走紙比例 1:50 / 1:100 / 1:200，U95 = ± 1 mm。', 'Measure NS/WE casing ID, keep winch speed at 5–11 m/min, feed rate 1:50/1:100/1:200, U95 = ± 1 mm.'),
        ]}
      />
    </div>
  );
};

/* ============================================================================
 * 4. FC — Flow Cone Efflux Test (STP05-GTT-C939 Rev 2)
 * ============================================================================ */
const MOB_FC_RANGES = [
  { id: 'piling', labelZh: '樁基 11–30s', labelEn: 'Piling 11–30s', min: 11, max: 30 },
  { id: 'nail', labelZh: 'CEDD 泥釘 15–30s', labelEn: 'CEDD Soil Nail 15–30s', min: 15, max: 30 },
  { id: 'bd', labelZh: 'BD 10–30s', labelEn: 'BD 10–30s', min: 10, max: 30 },
  { id: 'hkha', labelZh: 'HKHA 12–30s', labelEn: 'HKHA 12–30s', min: 12, max: 30 },
];

export const MobileFlowConeCalc: React.FC = () => {
  const { tx } = usePrefs();
  const [presetId, setPresetId] = useState('piling');
  const [waterSec, setWaterSec] = useState('8.0');
  const [t1Sec, setT1Sec] = useState('16.4');
  const [t2Sec, setT2Sec] = useState('16.8');
  const [temp, setTemp] = useState('23.0');
  const [cementBrand, setCementBrand] = useState('Green Island OPC · BS EN 197-1 CEM I 52.5N');
  const [cementQty, setCementQty] = useState('50 kg · 1 Bag');
  const [admixtureBrand, setAdmixtureBrand] = useState('Sika Grout Aid / Cebex 100');
  const [admixtureQty, setAdmixtureQty] = useState('0.225 kg');
  const [waterSource, setWaterSource] = useState('Mains Potable Water · WSD');
  const [waterQty, setWaterQty] = useState('21.0 L');
  const [wcRatio, setWcRatio] = useState('0.42');
  const [ambientTempText, setAmbientTempText] = useState('23.0 °C');
  const [waterTempText, setWaterTempText] = useState('23.0 °C');
  const [testDateIso, setTestDateIso] = useState(() => getHkTodayIso());
  const [batchNo, setBatchNo] = useState('');
  const [sampleId, setSampleId] = useState('');
  const [timeWaterAdded, setTimeWaterAdded] = useState('09:15');
  const [timeDrawingGrout, setTimeDrawingGrout] = useState('09:20');

  const preset = MOB_FC_RANGES.find((r) => r.id === presetId) || MOB_FC_RANGES[0];
  const wNum = parseFloat(waterSec) || 0;
  const wOk = wNum >= 7.8 && wNum <= 8.2;
  const n1 = parseFloat(t1Sec) || 0;
  const n2 = parseFloat(t2Sec) || 0;
  const avg = (n1 + n2) / 2;
  const avg02 = roundToNearestStep(avg, 0.2);
  const avgFmt02 = formatNearest02(avg);
  const diff = Math.abs(n1 - n2);
  const repOk = n1 > 0 && n2 > 0 && diff <= 1.8 + 1e-9;
  const tempNum = parseFloat(temp);
  const tempOk = Number.isFinite(tempNum) && tempNum >= 21.0 && tempNum <= 25.0;
  const ceilingOk = n1 > 0 && n2 > 0 && avg <= 35.0 && n1 <= 35.0 && n2 <= 35.0;
  const specOk = avg02 >= preset.min && avg02 <= preset.max;
  const allOk = wOk && repOk && tempOk && ceilingOk && specOk;

  const fcPayload: FlowConeStructuredPayload = {
    kind: 'FC',
    waterCheckSec: wNum,
    waterOk: wOk,
    groutTempC: Number.isFinite(tempNum) ? tempNum : 23.0,
    t1Sec: n1,
    t2Sec: n2,
    meanSec: avg02,
    diffSec: diff,
    repeatOk: repOk,
    specRangeText: `${preset.min}–${preset.max} s`,
    cementBrand,
    cementQty,
    admixtureBrand,
    admixtureQty,
    waterSource,
    waterQty,
    wcRatio,
    ambientTempText,
    waterTempText,
    testDateIso,
    batchNo,
    sampleId,
    timeWaterAdded,
    timeDrawingGrout,
  };

  const failParts: string[] = [];
  if (!wOk) failParts.push('RE-CHECK Nozzle');
  if (!repOk) failParts.push('RE-TEST >1.8s');
  if (!tempOk) failParts.push('RE-TEST Temp');
  if (!ceilingOk) failParts.push('EXCEED 35s Ceiling');
  if (!specOk) failParts.push(`EXCEED ${preset.min}–${preset.max}s`);

  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-2xl bg-white p-3.5 border border-slate-200/90 space-y-3">
        <div className="font-extrabold text-sm text-slate-900">⏱️ {tx('水泥漿流錐 · ASTM C939 · STP05', 'Flow Cone · ASTM C939 · STP05')}</div>

        <div className="grid grid-cols-2 gap-1.5">
          {MOB_FC_RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setPresetId(r.id)}
              className={`min-h-[38px] rounded-xl px-2 py-1.5 font-extrabold cursor-pointer ${
                presetId === r.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {tx(r.labelZh, r.labelEn)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">{tx('清水校準 · s', 'Water Check · s')}</span>
            <input type="number" step="0.1" value={waterSec} onChange={(e) => setWaterSec(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm font-bold" />
            <span className={`text-[10px] font-bold ${wOk ? 'text-emerald-700' : 'text-rose-600'}`}>{wOk ? '✓ 8.0±0.2s' : '⚠️ 7.8–8.2s'}</span>
          </label>
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">{tx('試樣漿溫 · °C', 'Specimen Temp · °C')}</span>
            <input type="number" step="0.1" value={temp} onChange={(e) => setTemp(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm font-bold" />
            <span className={`text-[10px] font-bold ${tempOk ? 'text-emerald-700' : 'text-rose-600'}`}>{tempOk ? '✓ 23.0±2.0°C' : '⚠️ 21–25°C'}</span>
          </label>
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">Run 1 T1 · s</span>
            <input type="number" step="0.1" value={t1Sec} onChange={(e) => setT1Sec(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm font-bold" />
          </label>
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">Run 2 T2 · s</span>
            <input type="number" step="0.1" value={t2Sec} onChange={(e) => setT2Sec(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-sm font-bold" />
          </label>
        </div>

        <div className={`rounded-2xl border p-3.5 flex items-center justify-between ${allOk ? 'border-emerald-200 bg-emerald-50/70' : 'border-rose-200 bg-rose-50/70'}`}>
          <div>
            <div className="text-[11px] font-bold text-slate-600">{tx('平均流出時間 · 進位至 0.2 s', 'Mean Efflux · Nearest 0.2 s')}</div>
            <div className="font-mono text-2xl font-black text-brand-deep">{avgFmt02} s</div>
            <div className="font-mono text-[11px] font-bold text-slate-600">
              |T1−T2|={diff.toFixed(1)}s · |Ti−Avg|={(diff / 2).toFixed(2)}s · {preset.min}–{preset.max}s
            </div>
          </div>
          <span className={`rounded-xl px-3 py-1.5 font-extrabold text-white ${allOk ? 'bg-emerald-600' : 'bg-rose-600'}`}>
            {allOk ? 'PASS' : tx('重測', 'RE-TEST')}
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-3 space-y-2">
        <div className="font-extrabold text-[11px] text-sky-950">🧪 {tx('FST05 樣本資料 · 匯出前可修改', 'FST05 Sample Info · Editable')}</div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Brand of Cement</span><input value={cementBrand} onChange={(e) => setCementBrand(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Cement Qty</span><input value={cementQty} onChange={(e) => setCementQty(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Brand of Admixture</span><input value={admixtureBrand} onChange={(e) => setAdmixtureBrand(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Admixture Qty</span><input value={admixtureQty} onChange={(e) => setAdmixtureQty(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Water</span><input value={waterSource} onChange={(e) => setWaterSource(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Water Qty</span><input value={waterQty} onChange={(e) => setWaterQty(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">W/C Ratio</span><input value={wcRatio} onChange={(e) => setWcRatio(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Date of Testing</span><input type="date" value={testDateIso} onChange={(e) => setTestDateIso(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Ambient Temp</span><input value={ambientTempText} onChange={(e) => setAmbientTempText(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Water Temp</span><input value={waterTempText} onChange={(e) => setWaterTempText(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Batch No.</span><input value={batchNo} onChange={(e) => setBatchNo(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Sample ID</span><input value={sampleId} onChange={(e) => setSampleId(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Time Water Added</span><input value={timeWaterAdded} onChange={(e) => setTimeWaterAdded(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
          <label className="block"><span className="text-[10px] font-bold text-slate-600">Time Drawing Grout</span><input value={timeDrawingGrout} onChange={(e) => setTimeDrawingGrout(e.target.value)} className="mt-0.5 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 font-mono text-[11px] font-bold" /></label>
        </div>
      </div>

      <MobileCalcFooter
        stpCode="FC"
        formula="Water = 8.0±0.2s ｜ Temp = 23.0±2.0°C ｜ Mean = ROUND((T1+T2)/2, 0.2s) ≤ 35s ｜ |T1−T2| ≤ 1.8s"
        copyText={`[FC Flow Cone — STP05 Rev 2] Water=${wNum.toFixed(1)}s (${wOk ? 'OK' : 'RE-CHECK'}) | Temp=${temp}°C (${tempOk ? 'OK' : 'RE-TEST'}) | T1=${n1.toFixed(1)}s, T2=${n2.toFixed(1)}s -> Mean=${avgFmt02}s (Nearest 0.2s, |T1-T2|=${diff.toFixed(1)}s) -> ${allOk ? 'PASS' : failParts.join(' / ')}`}
        structuredData={fcPayload}
        notes={[
          tx('流嘴首次斷流透光即停錶，平均值按 STP05 Cl. 7.5 進位至最接近 0.2 s，方法上限為 ≤ 35.0 s。', 'Stop at first break in continuous stream; report mean to nearest 0.2 s per STP05 Cl. 7.5 (ceiling ≤ 35.0 s).'),
        ]}
      />
    </div>
  );
};

/* ============================================================================
 * 5. PO — Point Load Strength Index (STP06-RKT-D5731 Rev 2 — Core Only)
 * ============================================================================ */
export const MobilePointLoadCalc: React.FC = () => {
  const { tx } = usePrefs();
  const [mode, setMode] = useState<'diametral' | 'axial'>('diametral');
  const [dMm, setDMm] = useState('52.0');
  const [dPrimeMm, setDPrimeMm] = useState('');
  const [wMm, setWMm] = useState('52.0');
  const [freeEndLMm, setFreeEndLMm] = useState('35.0');
  const [loadKn, setLoadKn] = useState('11.8');
  const [sec, setSec] = useState('24');

  const switchMode = (next: 'diametral' | 'axial') => {
    setMode(next);
    if (next === 'axial' && Math.abs((parseFloat(dMm) || 52) - (parseFloat(wMm) || 52)) < 0.01) {
      setDMm('36.0');
      setWMm('52.0');
    } else if (next === 'diametral' && (parseFloat(dMm) || 36) < 40) {
      setDMm('52.0');
    }
  };

  const d = Math.max(1, parseFloat(dMm) || 50);
  const parsedDPrime = parseFloat(dPrimeMm);
  const hasDPrime = dPrimeMm.trim() !== '' && Number.isFinite(parsedDPrime) && parsedDPrime > 0;
  const dEff = hasDPrime ? parsedDPrime : d;
  const dPrimeOk = !hasDPrime || parsedDPrime <= d + 1e-6;

  const w = Math.max(1, parseFloat(wMm) || 50);
  const freeL = Math.max(0, parseFloat(freeEndLMm) || 0);
  const ratioDW = d / w;
  const geomOk =
    dPrimeOk &&
    (mode === 'diametral' ? freeL >= 0.5 * d - 1e-6 : ratioDW >= 0.33 - 1e-6 && ratioDW <= 1.0 + 1e-6);

  const pN = Math.max(0, (parseFloat(loadKn) || 0) * 1000);
  const de2 = mode === 'diametral' ? d * dEff : (4 * w * dEff) / Math.PI;
  const de = Math.sqrt(Math.max(1e-6, de2));
  const isUncorr = pN / Math.max(1e-6, de2);
  const fFactor = Math.pow(de / 50, 0.45);
  const is50 = isUncorr * fFactor;
  const secNum = parseFloat(sec) || 0;
  const timeOk = secNum >= 10 && secNum <= 60;
  const isValid = timeOk && geomOk && pN > 0;

  const poPayload: PointLoadStructuredPayload = {
    kind: 'PO',
    mode,
    dMm: d,
    wMm: w,
    dPrimeMm: hasDPrime ? dEff : undefined,
    loadKn: parseFloat(loadKn) || 0,
    failSec: secNum,
    deMm: Number(de.toFixed(2)),
    isUncorrMpa: Number(isUncorr.toPrecision(3)),
    fFactor: Number(fFactor.toFixed(4)),
    is50Mpa: Number(is50.toPrecision(3)),
    estUcsMpa: Number((is50 * 22).toFixed(1)),
    timeOk: isValid,
  };

  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-2xl bg-white p-3.5 border border-slate-200/90 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-extrabold text-sm text-slate-900">🪨 Point Load · STP06 Rev 2</span>
          <div className="flex gap-1">
            <button type="button" onClick={() => switchMode('diametral')} className={`min-h-[36px] rounded-lg px-2.5 py-1 font-bold cursor-pointer ${mode === 'diametral' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>
              {tx('徑向', 'Diametral')}
            </button>
            <button type="button" onClick={() => switchMode('axial')} className={`min-h-[36px] rounded-lg px-2.5 py-1 font-bold cursor-pointer ${mode === 'axial' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'}`}>
              {tx('軸向 · 僅限岩芯', 'Axial · Core')}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-amber-300 bg-amber-50/75 px-2.5 py-2 text-[11px] font-semibold text-amber-950">
          {tx('HOKLAS 298 及 STP06 Cl. 2.1 嚴禁不規則岩塊測試，僅認可岩芯徑向及軸向測試。', 'HOKLAS 298 & STP06 Cl. 2.1 prohibit irregular lump tests; rock cores only.')}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">{tx('初始壓頭距 D · mm', 'Platen D · mm')}</span>
            <input type="number" step="0.1" value={dMm} onChange={(e) => setDMm(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
          </label>
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">{tx('貫入距 D\' · mm', 'Penetration D\' · mm')}</span>
            <input type="number" step="0.1" value={dPrimeMm} onChange={(e) => setDPrimeMm(e.target.value)} placeholder={tx('選填 · 預設=D', 'Opt · =D')} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
          </label>
          {mode === 'diametral' ? (
            <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
              <span className="font-bold text-slate-600">{tx('端面距 L · mm', 'Free-End L · mm')}</span>
              <input type="number" step="0.5" value={freeEndLMm} onChange={(e) => setFreeEndLMm(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
              <span className={`text-[10px] font-bold ${geomOk ? 'text-emerald-700' : 'text-rose-600'}`}>{geomOk ? '✓ L ≥ 0.5D' : `⚠️ L < ${(0.5 * d).toFixed(1)}mm`}</span>
            </label>
          ) : (
            <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
              <span className="font-bold text-slate-600">{tx('岩芯直徑 W · mm', 'Core Width W · mm')}</span>
              <input type="number" step="0.1" value={wMm} onChange={(e) => setWMm(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
              <span className={`text-[10px] font-bold ${geomOk ? 'text-emerald-700' : 'text-rose-600'}`}>{geomOk ? `✓ D/W=${ratioDW.toFixed(2)}` : '⚠️ 0.33 ≤ D/W ≤ 1.0'}</span>
            </label>
          )}
          <label className="rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 block">
            <span className="font-bold text-slate-600">{tx('破壞荷載 P · kN', 'Load P · kN')}</span>
            <input type="number" step="0.05" value={loadKn} onChange={(e) => setLoadKn(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
          </label>
          <label className="col-span-2 rounded-xl bg-slate-50 p-2.5 border border-slate-200/80 flex items-center justify-between gap-2">
            <div>
              <span className="font-bold text-slate-700 block">{tx('加載破壞時間 · 須為 10–60 秒', 'Time to Failure · Must be 10–60 s')}</span>
              <span className={`text-[10px] font-bold ${timeOk ? 'text-emerald-700' : 'text-rose-600'}`}>
                {timeOk ? tx('✓ 10–60 s 合規', '✓ 10–60 s Valid') : tx('⚠️ 超出 10–60 s 屬無效須重測', '⚠️ Invalid outside 10–60 s')}
              </span>
            </div>
            <input type="number" value={sec} onChange={(e) => setSec(e.target.value)} className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-sm font-bold" />
          </label>
        </div>

        <div className={`rounded-2xl border p-3.5 flex items-center justify-between ${isValid ? 'border-brand/25 bg-brand-wash/50' : 'border-rose-200 bg-rose-50/70'}`}>
          <div>
            <div className="text-[11px] font-bold text-slate-600">{tx('修正點荷載指數 Is(50) · 3 位有效數字', 'Corrected Is(50) · 3 sig. figs')}</div>
            <div className="font-mono text-2xl font-black text-brand-deep">{formatSigFigs(is50, 3)} MPa</div>
            <div className="font-mono text-[11px] text-slate-600">
              Is = {formatSigFigs(isUncorr, 3)} MPa · De = {de.toFixed(1)} mm · UCS ≈ {(is50 * 22).toFixed(0)} MPa
            </div>
          </div>
          <span className={`rounded-xl px-3 py-1.5 font-extrabold text-white ${isValid ? 'bg-violet-700' : 'bg-rose-600'}`}>
            {!isValid ? 'INVALID' : is50 >= 3 ? 'Cat 1(a)' : is50 >= 2 ? 'Cat 1(b)' : is50 >= 1 ? 'Cat 1(c)' : '< 1 MPa'}
          </span>
        </div>
      </div>

      <MobileCalcFooter
        stpCode="PO"
        formula="Diametral De²=D×D' ｜ Axial De²=4WD'/π ｜ Is=P(N)/De² ｜ F=(De/50)^0.45 ｜ Is(50)=F×Is · 3 sig. figs"
        copyText={`[PO Point Load — STP06 Rev 2] ${mode === 'diametral' ? 'Diametral' : 'Axial Core'} D=${d}mm${hasDPrime ? `, D'=${dEff}mm` : ''}, P=${loadKn}kN, Time=${sec}s -> Is=${formatSigFigs(isUncorr, 3)} MPa, Is(50)=${formatSigFigs(is50, 3)} MPa -> ${isValid ? 'PASS' : 'INVALID / RE-TEST'}`}
        structuredData={poPayload}
        notes={[
          tx('破壞時間低於 10 s 或超過 60 s，或破裂面未貫穿兩壓頭接觸點，均屬無效測試須作廢重測。', 'Reject and re-test if failure occurs outside 10–60 s or fracture misses either platen contact point.'),
        ]}
      />
    </div>
  );
};
