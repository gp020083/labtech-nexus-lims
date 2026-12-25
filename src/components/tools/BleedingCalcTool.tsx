import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../../store';
import { ProjectTestContext } from '../../types';
import labtechLogoUrl from '../../assets/labtech-logo.png';
import { usePrefs } from '../../prefs';
import { getHkTodayIso } from '../../utils';
import { formatNearest02, roundToNearestStep } from '../../utils/limsRules';
import {
  BleedingStructuredPayload,
  BleedingSheetRow,
  generateSequentialJobRefNo,
  triggerCompletedExcelDownload,
} from '../../utils/completedWorksheetGenerator';
import { ToolGuideCard } from './ToolGuideCard';
import {
  Download,
  RotateCcw,
  Sparkles,
  Clock,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';

export type BleedUnit = 'mL' | 'mm';

export interface WorksheetSpecimenInput {
  bleedWater: string;
  grout: string;
}

export interface WorksheetRowInput {
  timeText: string;
  elapsedLabel: string;
  offsetMin: number | null;
  s1: WorksheetSpecimenInput;
  s2: WorksheetSpecimenInput;
  s3: WorksheetSpecimenInput;
}

const STANDARD_INTERVALS: Array<{ label: string; offsetMin: number }> = [
  { label: '15min', offsetMin: 15 },
  { label: '30min', offsetMin: 30 },
  { label: '45min', offsetMin: 45 },
  { label: '60min', offsetMin: 60 },
  { label: '2hour', offsetMin: 120 },
  { label: '3hour', offsetMin: 180 },
  { label: '24hour', offsetMin: 1440 },
];

export function parseIntervalMinutes(label: string): number {
  const clean = label.trim().toLowerCase();
  const minMatch = clean.match(/(\d+)\s*m/);
  if (minMatch) return parseInt(minMatch[1], 10);
  const hrMatch = clean.match(/(\d+(?:\.\d+)?)\s*h/);
  if (hrMatch) return Math.round(parseFloat(hrMatch[1]) * 60);
  const raw = parseInt(clean, 10);
  return Number.isFinite(raw) && raw > 0 ? raw : 60;
}

export function addMinutesToHHMM(startHHMM: string, addMinutes: number): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(startHHMM.trim());
  if (!m) return '';
  const hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  if (!Number.isFinite(hh) || !Number.isFinite(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return '';
  }
  const total = (hh * 60 + mm + addMinutes) % (24 * 60);
  const outH = String(Math.floor(total / 60)).padStart(2, '0');
  const outM = String(total % 60).padStart(2, '0');
  return `${outH}:${outM}`;
}

export function getHkNowHHMM(): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Hong_Kong',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date());
  } catch {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
}

export function makeBlankWorksheetRows(): WorksheetRowInput[] {
  const std: WorksheetRowInput[] = STANDARD_INTERVALS.map((iv) => ({
    timeText: '',
    elapsedLabel: iv.label,
    offsetMin: iv.offsetMin,
    s1: { bleedWater: '', grout: '' },
    s2: { bleedWater: '', grout: '' },
    s3: { bleedWater: '', grout: '' },
  }));
  const extra: WorksheetRowInput[] = Array.from({ length: 5 }, () => ({
    timeText: '',
    elapsedLabel: '',
    offsetMin: null,
    s1: { bleedWater: '', grout: '' },
    s2: { bleedWater: '', grout: '' },
    s3: { bleedWater: '', grout: '' },
  }));
  return [...std, ...extra];
}

function makeDemoWorksheetRows(startTime = '09:00'): WorksheetRowInput[] {
  const demoVals: Array<{
    s1: [string, string];
    s2: [string, string];
    s3: [string, string];
  }> = [
    { s1: ['100.2', '100.0'], s2: ['100.3', '100.1'], s3: ['100.2', '100.0'] },
    { s1: ['100.4', '99.9'], s2: ['100.5', '100.0'], s3: ['100.4', '99.9'] },
    { s1: ['100.5', '99.7'], s2: ['100.6', '99.8'], s3: ['100.5', '99.7'] },
    { s1: ['100.6', '99.5'], s2: ['100.7', '99.6'], s3: ['100.6', '99.5'] },
    { s1: ['100.8', '99.3'], s2: ['100.9', '99.5'], s3: ['100.8', '99.4'] },
    { s1: ['100.8', '99.3'], s2: ['100.9', '99.5'], s3: ['100.8', '99.4'] },
    { s1: ['100.6', '100.6'], s2: ['100.7', '100.7'], s3: ['100.6', '100.6'] },
  ];
  const std: WorksheetRowInput[] = STANDARD_INTERVALS.map((iv, idx) => ({
    timeText: addMinutesToHHMM(startTime, iv.offsetMin),
    elapsedLabel: iv.label,
    offsetMin: iv.offsetMin,
    s1: { bleedWater: demoVals[idx].s1[0], grout: demoVals[idx].s1[1] },
    s2: { bleedWater: demoVals[idx].s2[0], grout: demoVals[idx].s2[1] },
    s3: { bleedWater: demoVals[idx].s3[0], grout: demoVals[idx].s3[1] },
  }));
  const extra: WorksheetRowInput[] = Array.from({ length: 5 }, () => ({
    timeText: '',
    elapsedLabel: '',
    offsetMin: null,
    s1: { bleedWater: '', grout: '' },
    s2: { bleedWater: '', grout: '' },
    s3: { bleedWater: '', grout: '' },
  }));
  return [...std, ...extra];
}

export function computeSpecimenCell(
  input: WorksheetSpecimenInput,
  h1Num: number
): {
  valid: boolean;
  bw: number | null;
  gr: number | null;
  bleedPct: number | null;
  expPct: number | null;
} {
  const bw = parseFloat(input.bleedWater);
  const gr = parseFloat(input.grout);
  const valid =
    input.bleedWater.trim() !== '' &&
    input.grout.trim() !== '' &&
    Number.isFinite(bw) &&
    Number.isFinite(gr) &&
    bw > 0 &&
    gr > 0 &&
    h1Num > 0;
  if (!valid) {
    return { valid: false, bw: null, gr: null, bleedPct: null, expPct: null };
  }
  const bleedRaw = (Math.max(0, bw - gr) / h1Num) * 100;
  const expRaw = ((bw - h1Num) / h1Num) * 100;
  return {
    valid: true,
    bw,
    gr,
    bleedPct: roundToNearestStep(bleedRaw, 0.2),
    expPct: roundToNearestStep(expRaw, 0.2),
  };
}

export const BleedingCalcTool: React.FC<{
  initialProjectContext?: ProjectTestContext | null;
  onViewAllSpecs?: () => void;
}> = ({ initialProjectContext, onViewAllSpecs }) => {
  const { jobs, tests, equipment, calcRecords, user, pushToast } = useApp();
  const { tx } = usePrefs();

  const [selectedJobNo, setSelectedJobNo] = useState<string>('');
  const [jobRefNo, setJobRefNo] = useState<string>(() =>
    generateSequentialJobRefNo(jobs[0]?.no || 'LT0002', 'BL', calcRecords)
  );
  const [clientName, setClientName] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [testLocation, setTestLocation] = useState('');
  const [contractNo, setContractNo] = useState('');

  useEffect(() => {
    if (!initialProjectContext?.jobNo) return;
    setSelectedJobNo(initialProjectContext.jobNo);
    setJobRefNo(generateSequentialJobRefNo(initialProjectContext.jobNo, 'BL', calcRecords));
    if (initialProjectContext.clientName) setClientName(initialProjectContext.clientName);
    if (initialProjectContext.projectTitle) setProjectTitle(initialProjectContext.projectTitle);
    if (initialProjectContext.testLocation) setTestLocation(initialProjectContext.testLocation);
    if (initialProjectContext.contractNo) setContractNo(initialProjectContext.contractNo);
  }, [
    initialProjectContext?.jobNo,
    initialProjectContext?.clientName,
    initialProjectContext?.projectTitle,
    initialProjectContext?.testLocation,
    initialProjectContext?.contractNo,
  ]);
  const [batchNo, setBatchNo] = useState('');
  const [worksOrderNo, setWorksOrderNo] = useState('');
  const [locationInWork, setLocationInWork] = useState('');
  const [sampleId, setSampleId] = useState('');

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

  const [safeAccess, setSafeAccess] = useState<'yes' | 'no' | ''>('');
  const [safeWorkingArea, setSafeWorkingArea] = useState<'yes' | 'no' | ''>('');

  const [h1Inputs, setH1Inputs] = useState<[string, string, string]>(['100', '100', '100']);
  const [startTime, setStartTime] = useState('');
  const [specLimit, setSpecLimit] = useState('2.0');
  const [showExtraRows, setShowExtraRows] = useState(false);
  const [rows, setRows] = useState<WorksheetRowInput[]>(() => makeBlankWorksheetRows());

  const [remark, setRemark] = useState('');
  const [testedBy, setTestedBy] = useState(() => user?.name || '');
  const [testedDate, setTestedDate] = useState(() => getHkTodayIso());
  const [checkedBy, setCheckedBy] = useState('');
  const [checkedDate, setCheckedDate] = useState('');

  const h1Nums: [number, number, number] = [
    Math.max(0.1, parseFloat(h1Inputs[0]) || 100),
    Math.max(0.1, parseFloat(h1Inputs[1]) || 100),
    Math.max(0.1, parseFloat(h1Inputs[2]) || 100),
  ];
  const h1OutOfRange = h1Nums.map((v) => v < 95 || v > 105);
  const limitNum = Math.max(0, parseFloat(specLimit) || 2.0);

  const handleSelectJob = (nextNo: string) => {
    setSelectedJobNo(nextNo);
    const job = jobs.find((j) => j.no === nextNo);
    if (!job) return;
    setClientName(job.client || '');
    setProjectTitle(job.project || job.shortName || '');
    setTestLocation(job.site || job.mapAddress || '');
    setContractNo(job.contractNo || job.companyProjNo || '');
    setJobRefNo(generateSequentialJobRefNo(job.no, 'BL', calcRecords, testDateIso));
    if (!testedBy) setTestedBy(user?.name || '');
    pushToast(tx('已套用工程資料', 'Job Info Applied'), `${job.no} · ${job.shortName}`);
  };

  const applyStartTimeToStandardRows = (hhmm: string) => {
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

  const handleSetNowStartTime = () => {
    const nowStr = getHkNowHHMM();
    applyStartTimeToStandardRows(nowStr);
  };

  const handleClearSheet = () => {
    setSelectedJobNo('');
    setClientName('');
    setProjectTitle('');
    setTestLocation('');
    setContractNo('');
    setBatchNo('');
    setWorksOrderNo('');
    setLocationInWork('');
    setSampleId('');
    setCementBrand('');
    setCementQty('');
    setAdmixtureBrand('');
    setAdmixtureQty('');
    setWaterSource('');
    setWaterQty('');
    setWcRatio('');
    setAmbientTempText('');
    setWaterTempText('');
    setSafeAccess('');
    setSafeWorkingArea('');
    setH1Inputs(['100', '100', '100']);
    setStartTime('');
    setRows(makeBlankWorksheetRows());
    setRemark('');
    setCheckedBy('');
    setCheckedDate('');
    pushToast(tx('已清空工作表', 'Worksheet Cleared'), tx('可開始填寫實測數據', 'Ready for live site entry'));
  };

  const handleLoadDemo = () => {
    const firstJob = jobs[0];
    if (firstJob) {
      setSelectedJobNo(firstJob.no);
      setClientName(firstJob.client || 'CEDD');
      setProjectTitle(firstJob.project || firstJob.shortName);
      setTestLocation(firstJob.site || '');
      setContractNo(firstJob.contractNo || firstJob.companyProjNo || '');
      setJobRefNo(generateSequentialJobRefNo(firstJob.no, 'BL', calcRecords, testDateIso));
    } else {
      setClientName('CEDD');
      setProjectTitle('Foundation & Grouting Works');
      setTestLocation('Site Area A');
      setContractNo('CEDD/2026/01');
    }
    setBatchNo('B-01');
    setWorksOrderNo('WO-2026-018');
    setLocationInWork('Soil Nail SN-12');
    setSampleId('BL-S01');
    setCementBrand('Green Island OPC (BS EN 197-1 CEM I 52.5N)');
    setCementQty('50 kg (1 Bag)');
    setAdmixtureBrand('Sika Grout Aid / Cebex 100');
    setAdmixtureQty('0.225 kg');
    setWaterSource('Mains Potable Water (WSD)');
    setWaterQty('21.0 L');
    setWcRatio('0.42');
    setAmbientTempText('23.0 °C');
    setWaterTempText('22.5 °C');
    setSafeAccess('yes');
    setSafeWorkingArea('yes');
    setH1Inputs(['100', '100', '100']);
    setStartTime('09:00');
    setRows(makeDemoWorksheetRows('09:00'));
    setTestedBy(user?.name || 'Operator');
    setTestedDate(testDateIso);
    pushToast(tx('已載入示範數據', 'Demo Data Loaded'), 'Specimen 1–3 · 15min–24hour');
  };

  const updateRowMeta = (idx: number, field: 'timeText' | 'elapsedLabel', val: string) => {
    setRows((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      return next;
    });
  };

  const updateSpecimenCell = (
    idx: number,
    specKey: 's1' | 's2' | 's3',
    field: 'bleedWater' | 'grout',
    val: string
  ) => {
    setRows((prev) => {
      const next = [...prev];
      next[idx] = {
        ...next[idx],
        [specKey]: { ...next[idx][specKey], [field]: val },
      };
      return next;
    });
  };

  const computedRows = useMemo(() => {
    return rows.map((r) => ({
      ...r,
      c1: computeSpecimenCell(r.s1, h1Nums[0]),
      c2: computeSpecimenCell(r.s2, h1Nums[1]),
      c3: computeSpecimenCell(r.s3, h1Nums[2]),
    }));
  }, [rows, h1Nums[0], h1Nums[1], h1Nums[2]]);

  // Aggregate KPIs across all filled specimen readings
  const stats = useMemo(() => {
    const allBleeds: number[] = [];
    const allExps: number[] = [];
    let latestBleed = 0;
    let latestExp = 0;
    let filledCount = 0;
    const specHasData = [false, false, false];

    computedRows.forEach((r) => {
      const list = [r.c1, r.c2, r.c3];
      list.forEach((c, idx) => {
        if (c.valid && c.bleedPct !== null && c.expPct !== null) {
          specHasData[idx] = true;
          filledCount += 1;
          allBleeds.push(c.bleedPct);
          allExps.push(c.expPct);
          latestBleed = c.bleedPct;
          latestExp = c.expPct;
        }
      });
    });

    const maxBleed = allBleeds.length > 0 ? Math.max(...allBleeds) : 0;
    const maxExp = allExps.length > 0 ? allExps.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0) : 0;
    const activeSpecCount = specHasData.filter(Boolean).length || 1;
    const isPass = filledCount === 0 ? true : maxBleed <= limitNum;

    return {
      filledCount,
      activeSpecCount,
      maxBleed,
      latestBleed,
      latestExp,
      maxExp,
      isPass,
    };
  }, [computedRows, limitNum]);

  const sheetRowsPayload: BleedingSheetRow[] = useMemo(
    () =>
      computedRows.map((r) => ({
        timeText: r.timeText,
        elapsedLabel: r.elapsedLabel,
        s1: {
          bleedWater: r.c1.bw,
          grout: r.c1.gr,
          bleedPct: r.c1.bleedPct,
          expPct: r.c1.expPct,
        },
        s2: {
          bleedWater: r.c2.bw,
          grout: r.c2.gr,
          bleedPct: r.c2.bleedPct,
          expPct: r.c2.expPct,
        },
        s3: {
          bleedWater: r.c3.bw,
          grout: r.c3.gr,
          bleedPct: r.c3.bleedPct,
          expPct: r.c3.expPct,
        },
      })),
    [computedRows]
  );

  // Build legacy-compatible intervals[] from rows with at least Specimen 1 valid data
  const legacyIntervals = useMemo(() => {
    return computedRows
      .filter((r) => r.c1.valid || r.c2.valid || r.c3.valid)
      .map((r) => {
        const primary = r.c1.valid ? r.c1 : r.c2.valid ? r.c2 : r.c3;
        const h1Ref = r.c1.valid ? h1Nums[0] : r.c2.valid ? h1Nums[1] : h1Nums[2];
        const bw = primary.bw ?? 0;
        const gr = primary.gr ?? 0;
        return {
          timeLabel: r.elapsedLabel || r.timeText || 'Custom',
          v2: bw,
          vg: gr,
          bleedAmt: Math.max(0, bw - gr),
          bleedPct: primary.bleedPct ?? 0,
          expPct: primary.expPct ?? 0,
          groutExpPct: roundToNearestStep(((gr - h1Ref) / h1Ref) * 100, 0.2),
        };
      });
  }, [computedRows, h1Nums]);

  const blPayload: BleedingStructuredPayload = {
    kind: 'BL',
    unit: 'mm',
    v1: h1Nums[0],
    decantedVw: null,
    specLimitPct: limitNum,
    finalBleedAmt: 0,
    finalBleedPct: stats.maxBleed,
    finalExpPct: stats.maxExp,
    specimenCount: stats.activeSpecCount,
    isPass: stats.isPass,
    intervals: legacyIntervals,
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
    clientName,
    projectTitle,
    testLocation,
    contractNo,
    worksOrderNo,
    locationInWork,
    jobRefNo,
    testedBy,
    testedDate,
    checkedBy,
    checkedDate,
    sheetRows: sheetRowsPayload,
  };

  const handleDownloadOfficialXlsx = () => {
    const selectedJob = jobs.find((j) => j.no === selectedJobNo) || null;
    const outName = triggerCompletedExcelDownload({
      stpCode: 'BL',
      reportRefNo: jobRefNo || 'BL-DRAFT',
      jobRefNo: jobRefNo || 'BL-DRAFT',
      worksOrderNo,
      batchNo,
      sampleId,
      testedAt: `${testDateIso} ${startTime || '09:00'}`,
      jobNo: selectedJobNo || 'LT0002',
      companyProjNo: contractNo,
      projectTitle,
      clientName,
      siteLocation: testLocation,
      locationNote: locationInWork,
      ambientTemp: ambientTempText,
      weatherNote: '',
      operatorName: testedBy || user?.name || '',
      approvedSignatory: checkedBy,
      pass: stats.isPass,
      equipmentRows: [],
      measurementRows: [],
      structured: blPayload,
      tests,
      equipmentRegistry: equipment,
      job: selectedJob,
    });
    pushToast(
      tx('已匯出公司原裝 FST04 Excel', 'Official FST04 Excel Downloaded'),
      `${outName} · ${tx('已套用單頁 A4 縮放', 'Single-page A4 print fit applied')}`
    );
  };

  const copySummary = `[FST04 Grout Bleeding — mm] Job=${selectedJobNo || 'Custom'} | Ref=${jobRefNo} | H1=${h1Nums.join('/') }mm | MaxBleed=${formatNearest02(stats.maxBleed)}% (Limit <=${limitNum.toFixed(1)}%) | MaxFreeExp=${stats.maxExp >= 0 ? '+' : ''}${formatNearest02(stats.maxExp)}% -> ${stats.isPass ? 'PASS' : 'REVIEW'}`;

  const visibleRows = showExtraRows ? computedRows : computedRows.slice(0, 7);

  return (
    <div className="space-y-4">
      {/* Top Toolbar: Job Auto-fill, Demo/Clear, Direct Excel Export */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-brand/10 px-2.5 py-1 font-mono text-xs font-black text-brand-deep">
              FST04-GTT-C940-3-261001
            </span>
            <span className="text-sm font-extrabold text-slate-900">
              {tx('公司原裝格式實時工作紙 · Grouting Bleeding', 'Official Real-time Worksheet · Grouting Bleeding')}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {tx('載入示範數據', 'Load Demo')}
            </button>
            <button
              type="button"
              onClick={handleClearSheet}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {tx('清空重填', 'Clear')}
            </button>
            <button
              type="button"
              onClick={handleDownloadOfficialXlsx}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              {tx('下載原裝 FST04 Excel', 'Download FST04 .xlsx')}
            </button>
          </div>
        </div>

        {/* Job Selector & Auxiliary H1 / Start Time / Spec Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5 border-t border-slate-100 pt-2.5 text-xs">
          <div className="lg:col-span-4 flex flex-col gap-1">
            <span className="font-bold text-slate-600">
              {tx('選擇工程自動帶入資料', 'Select Job to Auto-fill Header')}
            </span>
            <select
              value={selectedJobNo}
              onChange={(e) => handleSelectJob(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-bold text-slate-900"
            >
              <option value="">{tx('— 空白手動填寫或揀選工程 —', '— Blank Manual Entry or Select Job —')}</option>
              {jobs.map((j) => (
                <option key={j.no} value={j.no}>
                  {j.no} · {j.shortName} · {j.client}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3 flex flex-col gap-1">
            <span className="font-bold text-slate-600">
              {tx('開始時間 · 自動推算各時段', 'Start Time · Auto-fill Clock')}
            </span>
            <div className="flex gap-1.5">
              <input
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={startTime}
                onChange={(e) => applyStartTimeToStandardRows(e.target.value)}
                placeholder="09:00"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 font-mono font-bold text-slate-900"
              />
              <button
                type="button"
                onClick={handleSetNowStartTime}
                className="inline-flex items-center gap-1 rounded-xl border border-brand/30 bg-brand-wash px-2.5 py-1.5 font-extrabold text-brand-deep hover:bg-brand/15 cursor-pointer shrink-0"
              >
                <Clock className="h-3.5 w-3.5" />
                {tx('現在', 'Now')}
              </button>
            </div>
          </div>

          <div className="lg:col-span-3 flex flex-col gap-1">
            <span className="font-bold text-slate-600">
              {tx('三組初始高度 H1 · mm 預設 100', 'Initial Height H1 · mm · 100±5')}
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="relative">
                  <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                    S{idx + 1}
                  </span>
                  <input
                    type="number"
                    step="0.5"
                    value={h1Inputs[idx]}
                    onChange={(e) => {
                      const val = e.target.value;
                      setH1Inputs((prev) => {
                        const next = [...prev] as [string, string, string];
                        next[idx] = val;
                        return next;
                      });
                    }}
                    className={`w-full rounded-xl border pl-7 pr-1.5 py-1.5 font-mono font-bold text-right ${
                      h1OutOfRange[idx]
                        ? 'border-amber-400 bg-amber-50 text-amber-900'
                        : 'border-slate-300 bg-white text-slate-900'
                    }`}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-600">{tx('上限 %', 'Spec %')}</span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setSpecLimit('2.0')}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                    specLimit === '2.0' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  2.0%
                </button>
                <button
                  type="button"
                  onClick={() => setSpecLimit('0.5')}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold cursor-pointer ${
                    specLimit === '0.5' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  0.5%
                </button>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                step="0.1"
                value={specLimit}
                onChange={(e) => setSpecLimit(e.target.value)}
                className="w-16 rounded-xl border border-slate-300 bg-white px-2 py-1.5 font-mono font-bold text-slate-900"
              />
              <span
                className={`inline-flex flex-1 items-center justify-center gap-1 rounded-xl px-2 py-1.5 font-mono text-[11px] font-extrabold ${
                  stats.filledCount === 0
                    ? 'bg-slate-100 text-slate-600'
                    : stats.isPass
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-rose-100 text-rose-800'
                }`}
              >
                {stats.filledCount === 0 ? (
                  'READY'
                ) : stats.isPass ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> {formatNearest02(stats.maxBleed)}%
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" /> {formatNearest02(stats.maxBleed)}%
                  </>
                )}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Paper-Faithful FST04-GTT-C940-3-261001 Worksheet Canvas */}
      <div className="light-island rounded-xl border-2 border-slate-900 bg-white p-4 sm:p-6 text-slate-950 shadow-sm space-y-4 font-sans text-xs">
        {/* Letterhead Row */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <img
            src={labtechLogoUrl}
            alt="LaBTECH"
            className="h-10 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
          <div className="text-center flex-1 min-w-[200px]">
            <div className="text-sm font-black tracking-wide uppercase">WORKSHEET</div>
            <div className="text-sm font-bold">Bleeding and free expansion of grout</div>
          </div>
          <div className="font-mono text-[11px] font-bold text-slate-800 text-right">
            FST04-GTT-C940-3-261001
          </div>
        </div>

        {/* Row 4: Test Method & Job Reference No */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          <div className="md:col-span-6 flex items-center gap-2">
            <span className="w-36 shrink-0 font-semibold">Test Method</span>
            <span>:</span>
            <span className="font-bold">ASTM C940 - 22</span>
          </div>
          <div className="md:col-span-6 flex items-center gap-2">
            <span className="w-32 shrink-0 font-semibold">Job Reference No</span>
            <span>:</span>
            <input
              value={jobRefNo}
              onChange={(e) => setJobRefNo(e.target.value)}
              placeholder="BL-260001"
              className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono font-bold outline-none focus:bg-sky-50/50"
            />
          </div>
        </div>

        {/* Section 1: Information Supplied by Client */}
        <div className="space-y-1.5 pt-1">
          <div className="font-bold underline underline-offset-2">Information Supplied by Client</div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-1.5">
            <div className="md:col-span-12 flex items-center gap-2">
              <span className="w-36 shrink-0">Client</span>
              <span>:</span>
              <input
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-semibold outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-12 flex items-center gap-2">
              <span className="w-36 shrink-0">Project</span>
              <span>:</span>
              <input
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-semibold outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-7 flex items-center gap-2">
              <span className="w-36 shrink-0">Test Location</span>
              <span>:</span>
              <input
                value={testLocation}
                onChange={(e) => setTestLocation(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-semibold outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-5 flex items-center gap-2">
              <span className="w-28 shrink-0">Contract No</span>
              <span>:</span>
              <input
                value={contractNo}
                onChange={(e) => setContractNo(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono font-semibold outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-7 flex items-center gap-2">
              <span className="w-36 shrink-0">Batch No</span>
              <span>:</span>
              <input
                value={batchNo}
                onChange={(e) => setBatchNo(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-5 flex items-center gap-2">
              <span className="w-28 shrink-0">Works order No</span>
              <span>:</span>
              <input
                value={worksOrderNo}
                onChange={(e) => setWorksOrderNo(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-12 flex items-center gap-2">
              <span className="w-36 shrink-0">Location in Work</span>
              <span>:</span>
              <input
                value={locationInWork}
                onChange={(e) => setLocationInWork(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-12 flex items-center gap-2">
              <span className="w-36 shrink-0">Sample identification No</span>
              <span>:</span>
              <input
                value={sampleId}
                onChange={(e) => setSampleId(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono outline-none focus:bg-sky-50/50"
              />
            </div>
          </div>
        </div>

        <div className="border-t-2 border-b border-slate-900 h-1" />

        {/* Section 2: Sample Information */}
        <div className="space-y-1.5">
          <div className="font-bold underline underline-offset-2">Sample Information</div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-x-4 gap-y-1.5">
            <div className="md:col-span-7 flex items-center gap-2">
              <span className="w-36 shrink-0">Brand of Cement</span>
              <span>:</span>
              <input
                value={cementBrand}
                onChange={(e) => setCementBrand(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-5 flex items-center gap-2">
              <span className="w-24 shrink-0">Quantity</span>
              <span>:</span>
              <input
                value={cementQty}
                onChange={(e) => setCementQty(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-7 flex items-center gap-2">
              <span className="w-36 shrink-0">Brand of admixture</span>
              <span>:</span>
              <input
                value={admixtureBrand}
                onChange={(e) => setAdmixtureBrand(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-5 flex items-center gap-2">
              <span className="w-24 shrink-0">Quantity</span>
              <span>:</span>
              <input
                value={admixtureQty}
                onChange={(e) => setAdmixtureQty(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-7 flex items-center gap-2">
              <span className="w-36 shrink-0">Water</span>
              <span>:</span>
              <input
                value={waterSource}
                onChange={(e) => setWaterSource(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-5 flex items-center gap-2">
              <span className="w-24 shrink-0">Quantity</span>
              <span>:</span>
              <input
                value={waterQty}
                onChange={(e) => setWaterQty(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-7 flex items-center gap-2">
              <span className="w-36 shrink-0">Water / Cement Ratio</span>
              <span>:</span>
              <input
                value={wcRatio}
                onChange={(e) => setWcRatio(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-7 flex items-center gap-2">
              <span className="w-36 shrink-0">Ambient Temperature</span>
              <span>:</span>
              <input
                value={ambientTempText}
                onChange={(e) => setAmbientTempText(e.target.value)}
                placeholder="°C"
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-7 flex items-center gap-2">
              <span className="w-36 shrink-0">Water Temperature</span>
              <span>:</span>
              <input
                value={waterTempText}
                onChange={(e) => setWaterTempText(e.target.value)}
                placeholder="°C"
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-7 flex items-center gap-2">
              <span className="w-36 shrink-0">Date of Testing</span>
              <span>:</span>
              <input
                type="date"
                value={testDateIso}
                onChange={(e) => setTestDateIso(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono outline-none focus:bg-sky-50/50"
              />
            </div>
          </div>
        </div>

        {/* Site conditions bar */}
        <div className="border-t-2 border-b-2 border-slate-900 py-1.5 space-y-1">
          <div className="font-bold">Site conditions of test location:</div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="font-semibold">Safe access provided:</span>
              <button
                type="button"
                onClick={() => setSafeAccess(safeAccess === 'yes' ? '' : 'yes')}
                className={`font-mono px-1.5 py-0.5 rounded cursor-pointer ${
                  safeAccess === 'yes' ? 'bg-emerald-100 font-black text-emerald-900' : 'hover:bg-slate-100'
                }`}
              >
                {safeAccess === 'yes' ? '( ✓ ) Yes' : '(   ) Yes'}
              </button>
              <button
                type="button"
                onClick={() => setSafeAccess(safeAccess === 'no' ? '' : 'no')}
                className={`font-mono px-1.5 py-0.5 rounded cursor-pointer ${
                  safeAccess === 'no' ? 'bg-rose-100 font-black text-rose-900' : 'hover:bg-slate-100'
                }`}
              >
                {safeAccess === 'no' ? '( ✓ ) No' : '(   ) No'}
              </button>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-semibold">Safe working area provided:</span>
              <button
                type="button"
                onClick={() => setSafeWorkingArea(safeWorkingArea === 'yes' ? '' : 'yes')}
                className={`font-mono px-1.5 py-0.5 rounded cursor-pointer ${
                  safeWorkingArea === 'yes' ? 'bg-emerald-100 font-black text-emerald-900' : 'hover:bg-slate-100'
                }`}
              >
                {safeWorkingArea === 'yes' ? '( ✓ ) Yes' : '(   ) Yes'}
              </button>
              <button
                type="button"
                onClick={() => setSafeWorkingArea(safeWorkingArea === 'no' ? '' : 'no')}
                className={`font-mono px-1.5 py-0.5 rounded cursor-pointer ${
                  safeWorkingArea === 'no' ? 'bg-rose-100 font-black text-rose-900' : 'hover:bg-slate-100'
                }`}
              >
                {safeWorkingArea === 'no' ? '( ✓ ) No' : '(   ) No'}
              </button>
            </div>
          </div>
        </div>

        {/* 14-Column Side-by-Side 3-Specimen Table */}
        <div className="border-2 border-slate-900 overflow-x-auto">
          <table className="w-full border-collapse text-center text-[11px]">
            <thead>
              <tr className="border-b border-slate-900 bg-slate-50 font-bold">
                <th rowSpan={3} className="border-r border-slate-800 px-1.5 py-1 min-w-[68px]">
                  Time
                </th>
                <th rowSpan={3} className="border-r border-slate-900 px-1.5 py-1 min-w-[74px]">
                  Elapsed Time
                </th>
                <th colSpan={4} className="border-r-2 border-slate-900 px-1 py-1">
                  Specimen No. 1 · H1 = {h1Nums[0]} mm
                </th>
                <th colSpan={4} className="border-r-2 border-slate-900 px-1 py-1">
                  Specimen No. 2 · H1 = {h1Nums[1]} mm
                </th>
                <th colSpan={4} className="px-1 py-1">
                  Specimen No. 3 · H1 = {h1Nums[2]} mm
                </th>
              </tr>
              <tr className="border-b border-slate-800 bg-slate-50 font-bold">
                <th colSpan={2} className="border-r border-slate-800 px-1 py-0.5">
                  Reading (mm)
                </th>
                <th rowSpan={2} className="border-r border-slate-800 px-1 py-0.5 min-w-[54px]">
                  Bleeding (%)
                </th>
                <th rowSpan={2} className="border-r-2 border-slate-900 px-1 py-0.5 min-w-[58px]">
                  Expansion (%)
                </th>
                <th colSpan={2} className="border-r border-slate-800 px-1 py-0.5">
                  Reading (mm)
                </th>
                <th rowSpan={2} className="border-r border-slate-800 px-1 py-0.5 min-w-[54px]">
                  Bleeding (%)
                </th>
                <th rowSpan={2} className="border-r-2 border-slate-900 px-1 py-0.5 min-w-[58px]">
                  Expansion (%)
                </th>
                <th colSpan={2} className="border-r border-slate-800 px-1 py-0.5">
                  Reading (mm)
                </th>
                <th rowSpan={2} className="border-r border-slate-800 px-1 py-0.5 min-w-[54px]">
                  Bleeding (%)
                </th>
                <th rowSpan={2} className="px-1 py-0.5 min-w-[58px]">
                  Expansion (%)
                </th>
              </tr>
              <tr className="border-b-2 border-slate-900 bg-slate-50 font-semibold text-[10px]">
                <th className="border-r border-slate-800 px-1 py-0.5 min-w-[58px]">Bleed Water</th>
                <th className="border-r border-slate-800 px-1 py-0.5 min-w-[58px]">Grout</th>
                <th className="border-r border-slate-800 px-1 py-0.5 min-w-[58px]">Bleed Water</th>
                <th className="border-r border-slate-800 px-1 py-0.5 min-w-[58px]">Grout</th>
                <th className="border-r border-slate-800 px-1 py-0.5 min-w-[58px]">Bleed Water</th>
                <th className="border-r border-slate-800 px-1 py-0.5 min-w-[58px]">Grout</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-300">
              <tr className="bg-sky-50/60 text-slate-700">
                <td className="border-r border-slate-800 px-1 py-1 font-mono font-semibold">
                  {startTime || '—'}
                </td>
                <td className="border-r border-slate-900 px-1 py-1 font-bold">
                  0min
                </td>
                {([0, 1, 2] as const).map((sIdx) => (
                  <React.Fragment key={sIdx}>
                    <td className="border-r border-slate-300 px-1 py-1 font-mono font-semibold">
                      {h1Nums[sIdx]}
                    </td>
                    <td className="border-r border-slate-300 px-1 py-1 font-mono font-semibold">
                      {h1Nums[sIdx]}
                    </td>
                    <td className="border-r border-slate-300 px-1 py-1 font-mono font-bold text-slate-500">
                      0.0
                    </td>
                    <td
                      className={`${
                        sIdx < 2 ? 'border-r-2 border-slate-900' : ''
                      } px-1 py-1 font-mono font-bold text-slate-500`}
                    >
                      0.0
                    </td>
                  </React.Fragment>
                ))}
              </tr>
              {visibleRows.map((r, idx) => (
                <tr key={idx} className="hover:bg-sky-50/35">
                  <td className="border-r border-slate-800 p-0.5">
                    <input
                      value={r.timeText}
                      onChange={(e) => updateRowMeta(idx, 'timeText', e.target.value)}
                      placeholder="HH:MM"
                      className="w-full bg-transparent px-1 py-1 text-center font-mono outline-none focus:bg-sky-50"
                    />
                  </td>
                  <td className="border-r border-slate-900 p-0.5">
                    <input
                      value={r.elapsedLabel}
                      onChange={(e) => updateRowMeta(idx, 'elapsedLabel', e.target.value)}
                      placeholder={idx >= 7 ? tx('自訂', 'Custom') : ''}
                      className="w-full bg-transparent px-1 py-1 text-center font-semibold outline-none focus:bg-sky-50"
                    />
                  </td>

                  {/* Specimen 1, 2, 3 */}
                  {([
                    ['s1', r.c1, true],
                    ['s2', r.c2, true],
                    ['s3', r.c3, false],
                  ] as const).map(([specKey, comp, hasRightHeavy]) => (
                    <React.Fragment key={specKey}>
                      <td className="border-r border-slate-300 p-0.5">
                        <input
                          type="number"
                          step="0.1"
                          value={r[specKey].bleedWater}
                          onChange={(e) => updateSpecimenCell(idx, specKey, 'bleedWater', e.target.value)}
                          className="w-full bg-transparent px-1 py-1 text-center font-mono font-semibold outline-none focus:bg-sky-50"
                        />
                      </td>
                      <td className="border-r border-slate-300 p-0.5">
                        <input
                          type="number"
                          step="0.1"
                          value={r[specKey].grout}
                          onChange={(e) => updateSpecimenCell(idx, specKey, 'grout', e.target.value)}
                          className="w-full bg-transparent px-1 py-1 text-center font-mono font-semibold outline-none focus:bg-sky-50"
                        />
                      </td>
                      <td className="border-r border-slate-300 px-1 py-1 font-mono font-extrabold text-brand-deep bg-slate-50/70">
                        {comp.valid && comp.bleedPct !== null ? comp.bleedPct.toFixed(1) : ''}
                      </td>
                      <td
                        className={`${
                          hasRightHeavy ? 'border-r-2 border-slate-900' : ''
                        } px-1 py-1 font-mono font-bold text-sky-900 bg-slate-50/70`}
                      >
                        {comp.valid && comp.expPct !== null ? comp.expPct.toFixed(1) : ''}
                      </td>
                    </React.Fragment>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <button
            type="button"
            onClick={() => setShowExtraRows(!showExtraRows)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {showExtraRows ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            {showExtraRows
              ? tx('收合額外 5 行自訂時段', 'Hide 5 Extra Custom Rows')
              : tx('展開原裝表底 5 行空白自訂時段', 'Show 5 Extra Custom Rows (Rows 42–46)')}
          </button>
          <span>
            {tx(
              'Bleeding % = (Bleed Water − Grout) / H1 × 100% ｜ Expansion % = (Bleed Water − H1) / H1 × 100% · 進位至 0.2%',
              'Bleeding % = (Bleed Water − Grout) / H1 × 100% ｜ Expansion % = (Bleed Water − H1) / H1 × 100% · Nearest 0.2%'
            )}
          </span>
        </div>

        {/* Footer: Remark, Tested By / Checked By, Dates */}
        <div className="space-y-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold shrink-0">Remark:</span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600 shrink-0">
              H1: S1={h1Nums[0]}mm, S2={h1Nums[1]}mm, S3={h1Nums[2]}mm
            </span>
            <input
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder={tx('補充備註 · 自動附加於 H1 紀錄後', 'Additional remarks appended after H1 summary')}
              className="flex-1 min-w-[200px] border-b border-slate-900 bg-transparent px-1 py-0.5 outline-none focus:bg-sky-50/50"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-x-6 gap-y-2 pt-1">
            <div className="md:col-span-6 flex items-center gap-2">
              <span className="w-24 shrink-0">Tested By</span>
              <span>:</span>
              <input
                value={testedBy}
                onChange={(e) => setTestedBy(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-semibold outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-6 flex items-center gap-2">
              <span className="w-24 shrink-0">Checked By</span>
              <span>:</span>
              <input
                value={checkedBy}
                onChange={(e) => setCheckedBy(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-semibold outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-6 flex items-center gap-2">
              <span className="w-24 shrink-0">Date</span>
              <span>:</span>
              <input
                type="date"
                value={testedDate}
                onChange={(e) => setTestedDate(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono outline-none focus:bg-sky-50/50"
              />
            </div>
            <div className="md:col-span-6 flex items-center gap-2">
              <span className="w-24 shrink-0">Date</span>
              <span>:</span>
              <input
                type="date"
                value={checkedDate}
                onChange={(e) => setCheckedDate(e.target.value)}
                className="flex-1 border-b border-slate-900 bg-transparent px-1 py-0.5 font-mono outline-none focus:bg-sky-50/50"
              />
            </div>
          </div>
        </div>
      </div>

      {/* LIMS Save, Photo Attachment, Sign-off & Guide Card */}
      <ToolGuideCard
        stpCode="BL"
        standardRef="ASTM C940-22 · STP04-GTT-C940 rev 2 · Height mm (FST04-GTT-C940-3-261001)"
        formulaText="Bleeding % = (Bleed Water − H_grout) / H1 × 100% ｜ Expansion % = (Bleed Water − H1) / H1 × 100% · Nearest 0.2%"
        structuredData={blPayload}
        hideMetadataInputs
        externalJobNo={selectedJobNo || jobs[0]?.no || 'LT0002'}
        steps={[
          {
            title: tx('3 分鐘內注入 3 組平行試件並加蓋', 'Pour 3 Replicate Specimens Within 3 Min'),
            detail: tx(
              '拌漿後 3 分鐘內注入 3 個直徑 100 ± 10 mm 透明量杯至初始高度 H1 = 100 ± 5 mm，維持室溫 23 ± 2°C 並立即加蓋密封。',
              'Within 3 min of mixing, pour grout into 3 replicate covered beakers to initial height H1 = 100 ± 5 mm at 23 ± 2°C.'
            ),
          },
          {
            title: tx('按標準時段讀取泌水及漿體面', 'Record Prescribed Interval Readings'),
            detail: tx(
              '首小時於 15min、30min、45min、60min 各讀一次，其後於 2hour、3hour 及 24hour 讀取 Bleed Water 與 Grout 高度，並可於額外 5 行記錄自訂時段。',
              'Read Bleed Water and Grout heights at 15min, 30min, 45min, 60min, 2hour, 3hour, and 24hour, plus up to 5 custom rows.'
            ),
          },
          {
            title: tx('按 0.2% 修約並匯出 FST04 原裝 Excel', 'Round to Nearest 0.2% & Export Official FST04'),
            detail: tx(
              '全部百分比自動按 STP04 Cl. 8.2–8.5 進位至最接近 0.2%，匯出時直接套用公司 FST04-GTT-C940-3-261001 原裝範本並縮放至單頁 A4。',
              'All percentages round to nearest 0.2% per STP04 Cl. 8.2–8.5 and export into official FST04-GTT-C940-3-261001 fitted to one A4 page.'
            ),
          },
        ]}
        pitfalls={[
          tx(
            'CEDD GS Sec. 7 泥釘及岩栓灌漿之 3 小時泌水率上限為 ≤ 0.5% 且 24 小時須全數吸收至 0%，切勿誤用一般樁基 ≤ 2.0% 標準。',
            'CEDD GS Sec. 7 soil-nail grout requires 3h bleeding ≤ 0.5% and 0% free water at 24h — do not confuse with ≤ 2.0% piling grout.'
          ),
          tx(
            '試件檯面必須以水平尺 LT-LV-01 核實水平且無任何施工震動，室溫須維持於 23 ± 2°C。',
            'Keep beakers on a level, vibration-free surface checked with spirit level LT-LV-01 and maintain 23 ± 2°C ambient temperature.'
          ),
        ]}
        copyText={copySummary}
        onViewAllSpecs={onViewAllSpecs}
      />
    </div>
  );
};
