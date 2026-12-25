import React, { useRef, useState } from 'react';
import { useApp } from '../../store';
import { usePrefs } from '../../prefs';
import {
  JobItem,
  OfficialDocCategory,
  ProjectDocAttachment,
  ProjectTestContext,
  ProjectTestPlanItem,
  TestCode,
} from '../../types';
import {
  OFFICIAL_TEST_DOC_BUNDLES,
  OfficialDocAsset,
  TEST_CODE_META,
} from '../../data/officialDocRegistry';
import { resolveDocLink } from '../../driveDocs';
import { uploadFileToDrive } from '../../cloudDb';
import { extractBase64Payload } from '../../utils/batchUpload';
import { formatFileSize, getEquipmentCalStatus, nowTimestamp, readFileAsDataUrl } from '../../utils';
import { TARGET_DRIVE_UPLOADS_FOLDER_ID } from '../../utils/sitePhotoUtils';
import {
  AlertTriangle,
  Calculator,
  CalendarDays,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Loader2,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';

const CATEGORY_ORDER: OfficialDocCategory[] = [
  'order_form',
  'stp',
  'worksheet',
  'formal_report',
  'daily_record',
  'supporting_ref',
];

const CATEGORY_LABEL: Record<OfficialDocCategory, { zh: string; en: string }> = {
  order_form: { zh: '1. 測試委託單', en: '1. Order Form' },
  stp: { zh: '2. 受控程序 STP', en: '2. STP Procedure' },
  worksheet: { zh: '3. 現場工作紙', en: '3. Field Worksheet' },
  formal_report: { zh: '4. 正式報告範本', en: '4. Formal Report' },
  daily_record: { zh: '5. 現場每日紀錄', en: '5. Daily Record' },
  supporting_ref: { zh: '6. 配套參考與 MU', en: '6. Supporting & MU' },
  cal_cert: { zh: '校準證書', en: 'Cal Certificate' },
};

const STAGE_LABEL: Record<string, { zh: string; en: string; cls: string }> = {
  not_started: { zh: '未開工', en: 'Not Started', cls: 'bg-slate-100 text-slate-600' },
  field_done: { zh: '已完測', en: 'Field Done', cls: 'bg-sky-50 text-sky-800 border border-sky-200' },
  draft_report: { zh: '草稿報告', en: 'Draft Report', cls: 'bg-amber-50 text-amber-800 border border-amber-200' },
  as_reviewed: { zh: 'AS 已核', en: 'AS Reviewed', cls: 'bg-indigo-50 text-indigo-800 border border-indigo-200' },
  issued: { zh: '已簽發', en: 'Issued', cls: 'bg-emerald-50 text-emerald-800 border border-emerald-200' },
  delivered: { zh: '已交付', en: 'Delivered', cls: 'bg-emerald-100 text-emerald-900 border border-emerald-300' },
};

export const ProjectTestBundleCard: React.FC<{
  job: JobItem;
  testCode: TestCode;
  planItem?: ProjectTestPlanItem;
  onUpdatePlan: (patch: Partial<ProjectTestPlanItem>) => void;
  onRemoveTest: () => void;
  onStartCalc: (ctx: ProjectTestContext) => void;
  onJumpEquipment: (ctx: ProjectTestContext) => void;
  onJumpSchedule: (ctx: ProjectTestContext) => void;
  onAttachProjectDoc: (att: ProjectDocAttachment) => void;
  onRemoveProjectDoc: (attId: string) => void;
}> = ({
  job,
  testCode,
  planItem,
  onUpdatePlan,
  onRemoveTest,
  onStartCalc,
  onJumpEquipment,
  onJumpSchedule,
  onAttachProjectDoc,
  onRemoveProjectDoc,
}) => {
  const { equipment, calcRecords, openPreviewDoc, pushToast, user } = useApp();
  const { lang, tx } = usePrefs();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const meta = TEST_CODE_META[testCode];
  const bundle = OFFICIAL_TEST_DOC_BUNDLES[testCode];

  const matchingEquipment = equipment.filter((e) => {
    if (e.inUse === 'N') return false;
    const tags =
      e.testTags && e.testTags.length > 0
        ? e.testTags
        : (e.tests || '')
            .split('+')
            .map((s) => s.trim().toUpperCase())
            .filter(Boolean);
    return tags.includes(testCode);
  });
  const usableEquipment = matchingEquipment.filter((e) => getEquipmentCalStatus(e).canUseInTest);

  const relatedRecords = calcRecords.filter(
    (r) => r.jobNo === job.no && (r.stpCode || '').trim().toUpperCase() === testCode
  );
  const projectAttachments = (job.projectDocAttachments || []).filter((a) => a.testCode === testCode);

  const buildContext = (): ProjectTestContext => ({
    jobNo: job.no,
    testCode,
    companyProjNo: job.companyProjNo,
    shortName: job.shortName,
    projectTitle: job.project,
    clientName: job.client,
    contractNo: job.contractNo || job.contract,
    testLocation: job.mapAddress || job.site,
    specProfile: planItem?.specProfile,
    worksOrderRef: planItem?.worksOrderRef,
  });

  const handlePreviewAsset = (doc: OfficialDocAsset) => {
    const targetUrl = doc.publicPreviewUrl || doc.editableTemplateUrl;
    if (!targetUrl) return;
    openPreviewDoc({
      title: `${doc.formCode} · ${lang === 'en' ? doc.titleEn : doc.titleZh}`,
      subtitle: `${job.no} · ${job.shortName} · ${doc.revision} · ${doc.isAccreditedTest ? 'HOKLAS 298' : tx('非 HOKLAS 認可範圍', 'Non-HOKLAS Scope')}`,
      url: targetUrl,
      fileName: targetUrl.split('/').pop() || `${doc.formCode}.pdf`,
    });
  };

  const handleDownloadAsset = (doc: OfficialDocAsset) => {
    const targetUrl = doc.editableTemplateUrl || doc.publicPreviewUrl;
    if (!targetUrl) return;
    const resolved = resolveDocLink(targetUrl, targetUrl.split('/').pop());
    const a = document.createElement('a');
    a.href = resolved.downloadUrl || targetUrl;
    a.download = targetUrl.split('/').pop() || doc.formCode;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.click();
  };

  const handleProjectFileUpload = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const parsed = extractBase64Payload(dataUrl);
      if (!parsed?.base64Data) {
        pushToast(tx('無法讀取檔案內容', 'Unable to read file'), file.name);
        return;
      }
      const serverPath = `Jobs/${job.no}/${testCode}/${file.name}`;
      const res = await uploadFileToDrive({
        fileName: `${job.no}_${testCode}_${file.name}`,
        mimeType: parsed.mimeType || file.type || 'application/octet-stream',
        base64Data: parsed.base64Data,
        category: 'order_form',
        folderId: TARGET_DRIVE_UPLOADS_FOLDER_ID,
        serverPath,
      });
      if (!res?.ok || !res.driveId) {
        pushToast(tx('附件上傳失敗', 'Attachment upload failed'), file.name);
        return;
      }
      const att: ProjectDocAttachment = {
        id: `pdoc-${job.no}-${testCode}-${Date.now().toString(36)}`,
        testCode,
        category: 'order_form',
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        driveId: res.driveId,
        driveViewUrl: res.viewUrl,
        serverPath,
        uploadedBy: user?.name || 'Operator',
        uploadedAt: nowTimestamp(),
      };
      onAttachProjectDoc(att);
      pushToast(tx('已上傳地盤專屬附件至 Google Drive', 'Project attachment uploaded to Drive'), `${job.no} · ${testCode} · ${file.name}`);
    } catch (err) {
      pushToast(tx('附件上傳錯誤', 'Upload error'), err instanceof Error ? err.message : file.name);
    } finally {
      setUploading(false);
    }
  };

  const targetQty = planItem?.targetQty;
  const quotaText =
    typeof targetQty === 'number' && targetQty > 0
      ? tx(`已測 ${relatedRecords.length} / 目標 ${targetQty}`, `Done ${relatedRecords.length} / Target ${targetQty}`)
      : tx(`已存 ${relatedRecords.length} 筆紀錄`, `${relatedRecords.length} Records`);

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3.5">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-extrabold text-white">
              {testCode}
            </span>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
              {lang === 'en' ? meta.titleEn : meta.titleZh}
            </h3>
            {bundle.isAccreditedTest ? (
              <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                HOKLAS 298
              </span>
            ) : (
              <span className="rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
                {tx('非 HOKLAS 認可範圍', 'Non-HOKLAS Scope')}
              </span>
            )}
          </div>
          <div className="text-[11px] font-semibold text-slate-500">
            {meta.stdRef} · {quotaText} ·{' '}
            {tx(
              `合格儀器 ${usableEquipment.length} / ${matchingEquipment.length}`,
              `Cal OK Gear ${usableEquipment.length} / ${matchingEquipment.length}`
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onRemoveTest}
          title={tx('從此工程移除測試項目', 'Remove test item from project')}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer shrink-0"
        >
          <X className="h-3.5 w-3.5" />
          <span>{tx('移除', 'Remove')}</span>
        </button>
      </div>

      <div className="p-4 space-y-4">
        {/* Availability Banner for Draft / Pending Server Docs */}
        {bundle.availabilityNote && (
          <div
            className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] font-bold ${
              testCode === 'VC'
                ? 'border-rose-200 bg-rose-50 text-rose-900'
                : testCode === 'BL'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-amber-200 bg-amber-50 text-amber-900'
            }`}
          >
            {testCode === 'BL' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <span>{bundle.availabilityNote}</span>
          </div>
        )}

        {/* Spec & Quota Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <label className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              {tx('驗收規格 Spec', 'Acceptance Spec')}
            </span>
            <input
              list={`specs-${job.no}-${testCode}`}
              value={planItem?.specProfile || ''}
              onChange={(e) => onUpdatePlan({ specProfile: e.target.value })}
              placeholder={meta.defaultSpecs[0] || ''}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-2.5 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-brand focus:bg-white"
            />
            <datalist id={`specs-${job.no}-${testCode}`}>
              {meta.defaultSpecs.map((sp) => (
                <option key={sp} value={sp} />
              ))}
            </datalist>
          </label>

          <label className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              {tx('目標次數配額 Quota', 'Target Qty Quota')}
            </span>
            <input
              type="number"
              min={0}
              value={typeof planItem?.targetQty === 'number' ? String(planItem.targetQty) : ''}
              onChange={(e) => {
                const raw = e.target.value.trim();
                onUpdatePlan({ targetQty: raw === '' ? undefined : Math.max(0, Number(raw) || 0) });
              }}
              placeholder={tx('例如 10', 'e.g. 10')}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-2.5 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-brand focus:bg-white tabular-nums"
            />
          </label>

          <label className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              {tx('Works Order 編號', 'Works Order Ref')}
            </span>
            <input
              value={planItem?.worksOrderRef || ''}
              onChange={(e) => onUpdatePlan({ worksOrderRef: e.target.value })}
              placeholder={tx('例如 WO/2026/001', 'e.g. WO/2026/001')}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-2.5 py-2 text-xs font-semibold text-slate-900 outline-none focus:border-brand focus:bg-white"
            />
          </label>
        </div>

        {/* Context Action Buttons */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onStartCalc(buildContext())}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-brand-deep cursor-pointer"
          >
            <Calculator className="h-3.5 w-3.5" />
            <span>{tx('開啟現場工作紙', 'Open Field Worksheet')}</span>
          </button>

          <button
            type="button"
            onClick={() => onJumpEquipment(buildContext())}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <Wrench className="h-3.5 w-3.5 text-amber-600" />
            <span>
              {tx(
                `借出合格儀器 · ${usableEquipment.length}`,
                `Loan Cal OK Gear · ${usableEquipment.length}`
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onJumpSchedule(buildContext())}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-extrabold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <CalendarDays className="h-3.5 w-3.5 text-indigo-600" />
            <span>{tx('安排 FQS49 排程', 'Schedule FQS49')}</span>
          </button>
        </div>

        {/* Official Controlled Document Bundle */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
              {tx('LabTech Server 官方受控文件組', 'Official LabTech Controlled Documents')}
            </h4>
            <span className="text-[10px] font-bold text-slate-400">
              {tx('零自創範本', 'Official Files Only')}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {CATEGORY_ORDER.flatMap((cat) =>
              bundle.docs
                .filter((d) => d.category === cat)
                .map((doc) => (
                  <div
                    key={doc.docId}
                    className="flex items-start justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/40 px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-extrabold text-slate-500">
                          {lang === 'en' ? CATEGORY_LABEL[doc.category].en : CATEGORY_LABEL[doc.category].zh}
                        </span>
                        {doc.serverMissingStatus === 'pending_vm_pull' && (
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-extrabold text-rose-800">
                            {tx('待發原檔', 'Pending')}
                          </span>
                        )}
                        {doc.serverMissingStatus === 'draft_pending' && (
                          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                            {tx('草稿', 'Draft')}
                          </span>
                        )}
                      </div>
                      <div className="font-bold text-slate-900 break-words">
                        {doc.formCode} · {lang === 'en' ? doc.titleEn : doc.titleZh}
                      </div>
                      <div className="font-mono text-[10px] text-slate-500">{doc.revision}</div>
                      {doc.note && (
                        <div className="text-[10px] font-semibold text-amber-800 leading-snug">{doc.note}</div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0 pt-0.5">
                      {doc.publicPreviewUrl && (
                        <button
                          type="button"
                          onClick={() => handlePreviewAsset(doc)}
                          title={tx('預覽 PDF', 'Preview PDF')}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-700 hover:border-brand hover:text-brand-deep cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      )}
                      {doc.editableTemplateUrl && (
                        <button
                          type="button"
                          onClick={() => handleDownloadAsset(doc)}
                          title={tx('下載原裝可編輯範本', 'Download Official Editable File')}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-brand/30 bg-brand-wash px-2 text-[11px] font-bold text-brand-deep hover:bg-brand/15 cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
            )}
          </div>
        </div>

        {/* Project-Specific Signed Attachments */}
        <div className="space-y-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
              {tx('本工程專屬已簽委託單與附件', 'Project Signed Order Forms & Attachments')}
            </h4>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={handleProjectFileUpload}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:border-brand hover:text-brand-deep disabled:opacity-50 cursor-pointer"
              >
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                <span>{uploading ? tx('上傳中', 'Uploading') : tx('上傳至 Drive', 'Upload to Drive')}</span>
              </button>
            </div>
          </div>

          {projectAttachments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-3 py-2 text-[11px] text-slate-400">
              {tx('尚未上傳本工程專屬委託單掃描本或圖則附件', 'No project-specific signed attachments uploaded yet')}
            </div>
          ) : (
            <div className="space-y-1.5">
              {projectAttachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 text-brand shrink-0" />
                    <div className="min-w-0">
                      <div className="truncate font-bold text-slate-900">{att.fileName}</div>
                      <div className="text-[10px] text-slate-500">
                        {att.fileSize} · {att.uploadedBy} · {att.uploadedAt}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {att.driveViewUrl && (
                      <a
                        href={att.driveViewUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:text-brand-deep"
                        title={tx('開啟 Google Drive 檔案', 'Open Drive file')}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveProjectDoc(att.id)}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      title={tx('移除連結', 'Remove attachment')}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Saved Records for this Project + Test */}
        {relatedRecords.length > 0 && (
          <div className="space-y-1.5 border-t border-slate-100 pt-3">
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
              {tx('近期現場測試紀錄', 'Recent Field Records')}
            </h4>
            <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
              {relatedRecords.slice(0, 5).map((rec) => {
                const st = rec.reportStage || (rec.worksheetAttachment ? 'draft_report' : 'field_done');
                const stMeta = STAGE_LABEL[st] || STAGE_LABEL.field_done;
                return (
                  <div key={rec.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-mono font-extrabold text-slate-900">{rec.jobRefNo || rec.id}</span>
                      <span className="ml-2 text-slate-500">{rec.testedAt}</span>
                      <div className="truncate text-[11px] text-slate-600">{rec.summary}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${stMeta.cls}`}>
                        {lang === 'en' ? stMeta.en : stMeta.zh}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold ${
                          rec.pass ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {rec.pass ? 'PASS' : 'CHECK'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
