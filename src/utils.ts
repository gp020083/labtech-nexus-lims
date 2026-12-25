import { EquipmentItem, TestMethodItem, FieldCalcRecord, JobItem } from './types';
import { resolveDocLink } from './driveDocs';

export function getHkTodayIso(dateObj: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Hong_Kong',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(dateObj);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) return `${y}-${m}-${d}`;
  } catch {}
  return dateObj.toISOString().slice(0, 10);
}

export const REF_TODAY = getHkTodayIso();

export function daysBetween(d1: string, d2: string): number {
  return Math.round((new Date(d2).getTime() - new Date(d1).getTime()) / 86400000);
}

export function isValidIsoDate(d?: string): boolean {
  return !!d && /^\d{4}-\d{2}-\d{2}$/.test(d);
}

export interface CalStatusResult {
  kind: 'ok' | 'warn' | 'bad' | 'mute';
  label: string;
  daysLeft?: number;
  mismatch: boolean;
  disposed: boolean;
  effectiveDue: string;
  canUseInTest: boolean;
}

export function getEquipmentCalStatus(eq: EquipmentItem, today = getHkTodayIso(), lang: 'zh' | 'en' = 'zh'): CalStatusResult {
  const en = lang === 'en';
  const disposed = /dispos/i.test(eq.loc) || /dispos/i.test(eq.store);
  if (disposed) {
    return { kind: 'mute', label: en ? 'Disposed' : 'Disposed 已棄置', mismatch: false, disposed: true, effectiveDue: eq.due, canUseInTest: false };
  }
  const mismatch = !!(eq.certDue && isValidIsoDate(eq.due) && eq.certDue.slice(0, 7) !== eq.due.slice(0, 7));
  if (!isValidIsoDate(eq.due)) {
    if ((eq.req || '').trim().toUpperCase().startsWith('E')) {
      return {
        kind: 'bad',
        label: en ? 'Pending Ext. Cal' : '待續外校',
        mismatch: false,
        disposed: false,
        effectiveDue: eq.due || 'NA',
        canUseInTest: false,
      };
    }
    return {
      kind: 'mute',
      label: eq.req === 'Internal Check' ? 'Internal Check' : en ? 'No Ext. Cal' : '免外校',
      mismatch: false,
      disposed: false,
      effectiveDue: eq.due || '—',
      canUseInTest: true,
    };
  }
  const d = daysBetween(today, eq.due);
  if (d < 0) return { kind: 'bad', label: en ? `Overdue ${-d}d` : `Cal 過期 ${-d} 日`, daysLeft: d, mismatch, disposed: false, effectiveDue: eq.due, canUseInTest: false };
  if (d <= 90) return { kind: 'warn', label: en ? `Due in ${d}d` : `${d} 日後 Cal 到期`, daysLeft: d, mismatch, disposed: false, effectiveDue: eq.due, canUseInTest: true };
  return { kind: 'ok', label: en ? 'Cal Valid' : 'Cal 有效', daysLeft: d, mismatch, disposed: false, effectiveDue: eq.due, canUseInTest: true };
}

export function nowTimestamp(dateObj: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Hong_Kong',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(dateObj);
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    const rawH = parts.find((p) => p.type === 'hour')?.value;
    const min = parts.find((p) => p.type === 'minute')?.value;
    if (y && m && d && rawH && min) {
      const h = rawH === '24' ? '00' : rawH;
      return `${y}-${m}-${d} ${h}:${min}`;
    }
  } catch {}
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(dateObj.getDate())} ${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`;
}

function resolveActiveLang(explicitLang?: 'zh' | 'en'): 'zh' | 'en' {
  if (explicitLang) return explicitLang;
  try {
    const p = JSON.parse(localStorage.getItem('labtech_ui_prefs_v1') || '{}');
    if (p.lang === 'en' || p.lang === 'zh') return p.lang;
  } catch {}
  return 'zh';
}

export function downloadBlankTemplate(test: TestMethodItem, lang?: 'zh' | 'en') {
  if (test.worksheetUrl) {
    const resolved = resolveDocLink(test.worksheetUrl, test.worksheetCode);
    const a = document.createElement('a');
    a.href = resolved.downloadUrl || test.worksheetUrl;
    a.download = test.worksheetCode;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
    return;
  }
  const en = resolveActiveLang(lang) === 'en';
  const bom = '\uFEFF';
  const rows = en
    ? [
        ['LABTECH TESTING LTD — CONTROLLED BLANK FIELD WORKSHEET'],
        ['Test Item', test.name, 'Code', test.code],
        ['Standard Method', test.std, 'Controlled STP Rev', `${test.stpDocCode} ${test.stpRev} · Eff: ${test.stpEffectiveDate}`],
        ['Template File', test.worksheetCode, 'Downloaded At', nowTimestamp()],
        [],
        ['Job No. / Site Name:', '', 'Test Location / Pile Ref:', ''],
        ['Test Date / Time:', '', 'Operator Name & Signature:', ''],
        ['Equipment Code Used:', '', '', ''],
        [],
        ['Key Standard Checkpoints'],
        ...test.keyParams.map((k, i) => [`Step ${i + 1}`, k, 'Reading / Check:', '']),
      ]
    : [
        ['LABTECH TESTING LTD — 受控空白現場紀錄紙 · BLANK WORKSHEET'],
        ['試驗項目', test.name, '代碼', test.code],
        ['標準方法', test.std, '受控 STP 版本', `${test.stpDocCode} ${test.stpRev} · 生效日期: ${test.stpEffectiveDate}`],
        ['範本檔名', test.worksheetCode, '下載時間', nowTimestamp()],
        [],
        ['Job No. / 地盤簡稱:', '', '測試位置 / 樁號:', ''],
        ['測試日期 / 時間:', '', 'Operator 姓名及簽署:', ''],
        ['所用器材編號:', '', '', ''],
        [],
        ['標準程序關鍵檢查項目'],
        ...test.keyParams.map((k, i) => [`Step ${i + 1}`, k, '讀數 / 確認:', '']),
      ];
  const csv = bom + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = test.worksheetCode.replace(/\.xlsx$/i, '.csv');
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadCalcRecordCsv(rec: FieldCalcRecord, job?: JobItem, lang?: 'zh' | 'en') {
  const en = resolveActiveLang(lang) === 'en';
  const bom = '\uFEFF';
  const summaryLines = rec.summary.split('\n').map((l, idx) => [`Calculation Line ${idx + 1}`, l]);
  const rows = [
    [
      en
        ? 'LABTECH TESTING LTD — HOKLAS 298 FIELD TEST CALCULATION SHEET'
        : 'LABTECH TESTING LTD — HOKLAS 298 現場測試計算紀錄表 · FIELD TEST CALCULATION SHEET',
    ],
    ['Record ID', rec.id, 'Test Date / Time', rec.testedAt],
    ['Site ID · Job No.', rec.jobNo, 'Company Project No.', job?.companyProjNo || '—'],
    ['Site Name', job?.shortName || '—', 'Site Address', job?.mapAddress || job?.site || '—'],
    ['Test Code · STP', rec.stpCode, 'Test Method', rec.title],
    ['Pile / Sample Ref', rec.locationNote || '—', 'Operator', rec.operatorName],
    [
      'Compliance Verdict',
      rec.pass
        ? en
          ? 'PASS Compliant'
          : 'PASS 合規'
        : en
        ? 'EXCEED / REVIEW Required'
        : 'EXCEED / REVIEW 超標／需覆核',
      '',
      '',
    ],
    [],
    [en ? 'Calculation Summary' : '計算明細 · Calculation Summary'],
    ...summaryLines,
  ];
  const csv = bom + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Labtech_${rec.jobNo}_${rec.stpCode}_${rec.id}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '1 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}
