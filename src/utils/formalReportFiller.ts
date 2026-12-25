import { CompletedExcelGeneratorParams, toEnglishWorksheetText } from './completedWorksheetGenerator';
import { getEmbeddedFormalReportBytes } from './embeddedTemplates';
import { fillXlsxTemplateBuffer } from './xlsxTemplateFiller';

const PLT_FORMAL_REPORT_PUBLIC_PATH =
  '/server-docs/reports/FDT-PLT-RT-1-261125_Report_template.xlsx';

function parseCycleNumber(stepName: string): number {
  const m = (stepName || '').match(/\bC([1-3])\b/i);
  if (m) return Number(m[1]);
  return 1;
}

/**
 * Pure input-cell mapping for official FDT-PLT-RT-1-261125_Report_template.xlsx (INPUT sheet).
 * Strictly avoids formula cells: L18, L20, L21, L24, and row 54..98 columns C, H, M, N, P, Q.
 */
export function buildPltFormalReportCellMaps(
  params: CompletedExcelGeneratorParams
): Record<string, Record<string, string | number>> {
  const plt = params.structured?.kind === 'PLT' ? params.structured : undefined;
  const en = (v?: string | null, fb = '') => toEnglishWorksheetText(v, fb);
  const dateOnly = (params.testedAt || '').slice(0, 10);
  const timeOnly = (params.testedAt || '').slice(11, 16) || '10:00';
  const jobRefNo = en(params.jobRefNo || params.reportRefNo || params.jobNo, params.jobNo);
  const contractNo = en(params.job?.contractNo || params.companyProjNo || '', '');
  const worksOrderNo = en(params.worksOrderNo ?? params.record?.worksOrderNo ?? '', '');
  const clientName = en(params.clientName || params.record?.clientName, '');
  const projectTitle = en(params.projectTitle, params.jobNo);
  const siteLocation = en(params.siteLocation, params.jobNo);
  const locationNote = en(params.locationNote, 'Field Station');
  const operatorName = en(params.operatorName, '');
  const approvedSignatory = en(params.approvedSignatory, '');

  const summaryRemark = plt
    ? `Peak Pressure ${plt.peakPressureKpa.toFixed(1)} kPa, Max Settlement ${plt.peakSettlementMm.toFixed(2)} mm${plt.esMpa ? `, Es ${plt.esMpa.toFixed(2)} MPa` : ''}.`
    : 'Plate Load Test record generated from LabTech field sheet.';

  const inputCells: Record<string, string | number> = {
    D8: jobRefNo,
    D9: dateOnly,
    D10: projectTitle,
    D11: contractNo,
    D12: clientName,
    D13: locationNote,
    D15: dateOnly,
    D16: dateOnly,
    L7: worksOrderNo,
    L8: siteLocation,
    L12: `${en(params.weatherNote, 'Fine')} / ${en(params.ambientTemp, '26.5 C')}`,
    L15: summaryRemark,
    L17: plt?.plateShape === 'circular' ? 'Circular' : 'Square',
    D22: plt?.plateSizeMm ?? 300,
    D30: plt?.workingKpa ?? 250,
    L28: 0.3,
    D35: operatorName,
    D36: approvedSignatory,
    D37: approvedSignatory,
    D38: 'Approved Signatory',
  };

  if (typeof plt?.peakSettlementMm === 'number' && Number.isFinite(plt.peakSettlementMm)) {
    inputCells.L29 = Number(plt.peakSettlementMm.toFixed(2));
  }

  if (plt?.steps?.length) {
    const ambTemp = parseFloat(params.ambientTemp) || 26.5;
    plt.steps.forEach((step, idx) => {
      const r = 54 + idx;
      if (r <= 98) {
        inputCells[`A${r}`] = dateOnly;
        inputCells[`B${r}`] = timeOnly;
        inputCells[`D${r}`] = ambTemp;
        inputCells[`E${r}`] = parseCycleNumber(step.stepName);
        inputCells[`F${r}`] = step.stepName;
        inputCells[`G${r}`] = Number(step.pressureKpa.toFixed(1));
        inputCells[`I${r}`] = Number(step.g1.toFixed(2));
        inputCells[`J${r}`] = Number(step.g2.toFixed(2));
        inputCells[`K${r}`] = Number(step.g3.toFixed(2));
        inputCells[`L${r}`] = Number(step.g4.toFixed(2));
      }
    });
  }

  return {
    'xl/worksheets/sheet1.xml': inputCells,
  };
}

export async function triggerPltFormalReportDownload(
  params: CompletedExcelGeneratorParams
): Promise<{ ok: boolean; fileName: string }> {
  const safeRef = (params.jobRefNo || params.reportRefNo || params.jobNo || 'PLT')
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `FDT-PLT-RT-1-261125_${safeRef}.xlsx`;

  if (typeof window === 'undefined') {
    return { ok: false, fileName };
  }

  try {
    const embedded = getEmbeddedFormalReportBytes('PLT');
    const tplBytes = embedded
      ? embedded
      : await fetch(PLT_FORMAL_REPORT_PUBLIC_PATH).then((res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer().then((ab) => new Uint8Array(ab));
        });
    const filled = await fillXlsxTemplateBuffer(tplBytes, buildPltFormalReportCellMaps(params));
    const blob = new Blob([filled], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    return { ok: true, fileName };
  } catch (err) {
    console.error('[triggerPltFormalReportDownload] Failed:', err);
    return { ok: false, fileName };
  }
}
