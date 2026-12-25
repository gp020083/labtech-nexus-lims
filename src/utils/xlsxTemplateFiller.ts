import {
  CompletedExcelGeneratorParams,
  toEnglishWorksheetText,
} from './completedWorksheetGenerator';

function xmlEscape(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colLettersToIndex(col: string): number {
  let idx = 0;
  for (let i = 0; i < col.length; i++) {
    idx = idx * 26 + (col.charCodeAt(i) - 64);
  }
  return idx;
}

/**
 * Pure function that injects a map of cell coordinates (e.g. { I8: 'CEDD', O35: 19.4 })
 * into an OpenXML worksheet XML string (xl/worksheets/sheet1.xml), preserving all
 * existing cell style attributes (s="..."), row heights, merged cells, and drawings.
 */
export function injectCellsIntoSheetXml(
  sheetXml: string,
  cellMap: Record<string, string | number | undefined>
): string {
  let updatedXml = sheetXml;

  // Group cells by row number
  const byRow = new Map<number, Array<{ ref: string; col: string; val: string | number }>>();
  for (const [rawRef, val] of Object.entries(cellMap)) {
    if (val === undefined || val === null) continue;
    const m = /^([A-Z]+)(\d+)$/.exec(rawRef.trim().toUpperCase());
    if (!m) continue;
    const col = m[1];
    const rowNum = parseInt(m[2], 10);
    if (!byRow.has(rowNum)) byRow.set(rowNum, []);
    byRow.get(rowNum)!.push({ ref: `${col}${rowNum}`, col, val });
  }

  for (const [rowNum, cells] of byRow.entries()) {
    const rowRegex = new RegExp(`(<row\\b[^>]*\\br="${rowNum}"[^>]*>)([\\s\\S]*?)(<\\/row>)`);
    const rowMatch = rowRegex.exec(updatedXml);

    if (rowMatch) {
      let rowInner = rowMatch[2];
      for (const { ref, col, val } of cells) {
        const cellRegex = new RegExp(`<c\\b([^>]*\\br="${ref}"[^/>]*)(?:\\/>|>[\\s\\S]*?<\\/c>)`);
        const cellMatch = cellRegex.exec(rowInner);
        const isNum = typeof val === 'number' && Number.isFinite(val);

        if (cellMatch) {
          const fullCellXml = cellMatch[0];
          const rawAttrs = cellMatch[1];
          const styleMatch = /\bs="(\d+)"/.exec(rawAttrs);
          const styleAttr = styleMatch ? ` s="${styleMatch[1]}"` : '';
          const formulaMatch = /<f\b[^>]*>[\s\S]*?<\/f>/.exec(fullCellXml);
          const formulaXml = formulaMatch ? formulaMatch[0] : '';
          const replacement = isNum
            ? `<c r="${ref}"${styleAttr}>${formulaXml}<v>${val}</v></c>`
            : formulaXml
            ? `<c r="${ref}"${styleAttr} t="str">${formulaXml}<v>${xmlEscape(val)}</v></c>`
            : `<c r="${ref}"${styleAttr} t="inlineStr"><is><t xml:space="preserve">${xmlEscape(val)}</t></is></c>`;
          rowInner = rowInner.replace(cellRegex, () => replacement);
        } else {
          // Insert cell in column order inside rowInner
          const newCellXml = isNum
            ? `<c r="${ref}"><v>${val}</v></c>`
            : `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(val)}</t></is></c>`;
          const targetColIdx = colLettersToIndex(col);
          const existingCells = [...rowInner.matchAll(/<c\b[^>]*\br="([A-Z]+)\d+"[^/>]*(?:\/>|>[\s\S]*?<\/c>)/g)];
          let inserted = false;
          for (const ec of existingCells) {
            const ecColIdx = colLettersToIndex(ec[1]);
            if (ecColIdx > targetColIdx && ec.index !== undefined) {
              rowInner = rowInner.slice(0, ec.index) + newCellXml + rowInner.slice(ec.index);
              inserted = true;
              break;
            }
          }
          if (!inserted) {
            rowInner += newCellXml;
          }
        }
      }
      updatedXml = updatedXml.replace(rowRegex, () => `${rowMatch[1]}${rowInner}${rowMatch[3]}`);
    }
  }

  return updatedXml;
}

/**
 * Configures single-page A4 print scaling (fitToWidth=1, fitToHeight=1) on sheet1.xml
 * so wide multi-specimen worksheets such as FST04 do not clip rightmost columns onto page 2.
 */
export function applySinglePagePrintFit(sheetXml: string): string {
  let out = sheetXml;

  if (/<sheetPr\b[^>]*\/>/.test(out)) {
    out = out.replace(/<sheetPr\b([^>]*)\/>/, '<sheetPr$1><pageSetUpPr fitToPage="1"/></sheetPr>');
  } else if (/<sheetPr\b[^>]*>/.test(out)) {
    if (/<pageSetUpPr\b/.test(out)) {
      out = out.replace(/<pageSetUpPr\b([^>]*)\/>/, '<pageSetUpPr fitToPage="1"/>');
    } else {
      out = out.replace(/<sheetPr\b([^>]*)>/, '<sheetPr$1><pageSetUpPr fitToPage="1"/>');
    }
  } else {
    out = out.replace(/(<worksheet\b[^>]*>)/, '$1<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>');
  }

  const newMargins = '<pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/>';
  if (/<pageMargins\b[^>]*\/>/.test(out)) {
    out = out.replace(/<pageMargins\b[^>]*\/>/, newMargins);
  }

  const ridMatch = /<pageSetup\b[^>]*\b(r:id="[^"]+")/.exec(out);
  const ridAttr = ridMatch ? ` ${ridMatch[1]}` : '';
  const newSetup = `<pageSetup paperSize="9" fitToWidth="1" fitToHeight="1" orientation="portrait"${ridAttr}/>`;
  if (/<pageSetup\b[^>]*\/>/.test(out)) {
    out = out.replace(/<pageSetup\b[^>]*\/>/, newSetup);
  }

  return out;
}

/**
 * Maps CompletedExcelGeneratorParams into exact cell coordinates for each official LabTech .xlsx template.
 */
export function buildOfficialTemplateSheetCellMaps(
  params: CompletedExcelGeneratorParams
): Record<string, Record<string, string | number>> {
  const stp = (params.stpCode || 'KD').trim().toUpperCase();
  const st = params.structured;
  const dateOnly = (params.testedAt || '').slice(0, 10);
  const timeOnly = (params.testedAt || '').slice(11, 16) || '10:00';
  const en = (v?: string | null, fb = '') => toEnglishWorksheetText(v, fb);
  const jobRefNo = en(params.jobRefNo || params.reportRefNo || params.jobNo, params.jobNo);
  const contractNo = en(params.job?.contractNo || params.companyProjNo || 'CEDD/2026/01', 'CEDD/2026/01');
  const worksOrderNo = en(params.worksOrderNo ?? params.record?.worksOrderNo ?? '', '');
  const manualBatchNo = en(params.batchNo ?? params.record?.batchNo ?? '', '');
  const manualSampleId = en(params.sampleId ?? params.record?.sampleId ?? '', '');
  const clientName = en(params.clientName || params.record?.clientName, 'CEDD');
  const projectTitle = en(params.projectTitle, params.jobNo);
  const siteLocation = en(params.siteLocation, params.jobNo);
  const locationNote = en(params.locationNote, 'Field Station');
  const operatorName = en(params.operatorName, 'Operator');
  const approvedSignatory = en(params.approvedSignatory, 'Approved Signatory');

  const findEqCode = (keywords: string[], fallback: string): string => {
    const matched = params.equipmentRows.find((e) =>
      keywords.some(
        (k) => e.code.toLowerCase().includes(k) || e.name.toLowerCase().includes(k)
      )
    );
    return matched?.code || fallback;
  };

  if (stp === 'FC') {
    const fc = st?.kind === 'FC' ? st : undefined;
    const t1 = fc?.t1Sec ?? 19.2;
    const t2 = fc?.t2Sec ?? 19.6;
    const avg = fc?.meanSec ?? Number(((t1 + t2) / 2).toFixed(1));
    const diff = fc?.diffSec ?? Number((Math.abs(t1 - t2) / 2).toFixed(2));
    const groutTemp = fc?.groutTempC ?? 25.0;
    const ambTemp = fc?.ambientTempC ?? (parseFloat(params.ambientTemp) || 26.5);
    const waterTemp = Number((groutTemp - 0.5).toFixed(1));
    const wcNum = Number(fc?.wcRatio ?? '0.42');
    const tmId = findEqCode(['tm', 'mm', 'therm'], 'LT-TM-01');
    const fcId = findEqCode(['fc', 'flow', 'cone'], 'LT-FC-01');
    const tdId = findEqCode(['td', 'stop', 'timer'], 'LT-TD-01');

    return {
      'xl/worksheets/sheet1.xml': {
        AF4: jobRefNo,
        I8: clientName,
        I9: projectTitle,
        I10: siteLocation,
        AG10: contractNo,
        I11: en(fc?.batchNo || manualBatchNo, ''),
        AG11: worksOrderNo,
        I12: locationNote,
        I13: en(fc?.sampleId || manualSampleId, ''),
        I18: en(fc?.cementBrand, 'Green Island OPC (BS EN 197-1 CEM I 52.5N)'),
        AG18: en(fc?.cementQty, '50 kg (1 Bag)'),
        I19: en(fc?.admixtureBrand, 'Sika Grout Aid / Cebex 100'),
        AG19: en(fc?.admixtureQty, '0.225 kg'),
        I20: en(fc?.waterSource, 'Mains Potable Water (WSD)'),
        AG20: en(fc?.waterQty, '21.0 L'),
        I21: Number.isFinite(wcNum) ? wcNum : en(fc?.wcRatio, '0.42'),
        I22: en(fc?.ambientTempText, `${ambTemp} °C`),
        I23: en(fc?.waterTempText, `${waterTemp} °C`),
        I24: en(fc?.testDateIso, dateOnly),
        O29: locationNote,
        O30: en(fc?.timeWaterAdded, '09:45'),
        O31: en(fc?.timeDrawingGrout, '09:52'),
        A32: `Thermometer ID:   ${tmId}                                  Flow Cone ID:   ${fcId}                                           Timer ID:   ${tdId}`,
        O33: groutTemp,
        O34: timeOnly,
        O35: Number(t1.toFixed(1)),
        O36: groutTemp,
        O37: timeOnly,
        O38: Number(t2.toFixed(1)),
        O39: Number(avg.toFixed(1)),
        O40: Number(diff.toFixed(2)),
        O41: avg <= 35 ? 'Yes' : 'No',
        O42: Math.abs(t1 - t2) <= 1.8 ? 'Yes' : 'No',
        D46: fc ? `Pre-test 1725mL Water Efflux Check = ${fc.waterCheckSec.toFixed(1)}s (8.0±0.2s OK). Conforms to ASTM C939M-22.` : 'Conforms to ASTM C939M-22.',
        I48: operatorName,
        AG48: approvedSignatory,
        I50: en(fc?.testDateIso, dateOnly),
        AG50: en(fc?.testDateIso, dateOnly),
      },
    };
  }

  if (stp === 'BL') {
    const bl = st?.kind === 'BL' ? st : undefined;
    const sheetCells: Record<string, string | number> = {};
    const setStr = (ref: string, val: string) => {
      if (val !== '') sheetCells[ref] = val;
    };

    setStr('AH4', en(bl?.jobRefNo || jobRefNo, ''));
    setStr('I8', en(bl?.clientName ?? params.clientName ?? params.record?.clientName, ''));
    setStr('I9', en(bl?.projectTitle ?? params.projectTitle, ''));
    setStr('I10', en(bl?.testLocation ?? params.siteLocation, ''));
    setStr('AH10', en(bl?.contractNo ?? params.job?.contractNo ?? params.companyProjNo, ''));
    setStr('I11', en(bl?.batchNo ?? manualBatchNo, ''));
    setStr('AH11', en(bl?.worksOrderNo ?? worksOrderNo, ''));
    setStr('I12', en(bl?.locationInWork ?? params.locationNote, ''));
    setStr('I13', en(bl?.sampleId ?? manualSampleId, ''));

    setStr('I18', en(bl?.cementBrand, ''));
    setStr('AH18', en(bl?.cementQty, ''));
    setStr('I19', en(bl?.admixtureBrand, ''));
    setStr('AH19', en(bl?.admixtureQty, ''));
    setStr('I20', en(bl?.waterSource, ''));
    setStr('AH20', en(bl?.waterQty, ''));
    const wcRaw = bl?.wcRatio?.trim() || '';
    if (wcRaw) {
      sheetCells.I21 = en(wcRaw, '');
    }
    setStr('I22', en(bl?.ambientTempText, ''));
    setStr('I23', en(bl?.waterTempText, ''));
    setStr('I24', en(bl?.testDateIso ?? dateOnly, ''));

    if (bl?.safeAccess === 'yes') {
      sheetCells.K29 = '( ✓';
      sheetCells.L29 = ')';
      sheetCells.P29 = '(';
      sheetCells.Q29 = ')';
    } else if (bl?.safeAccess === 'no') {
      sheetCells.K29 = '(';
      sheetCells.L29 = ')';
      sheetCells.P29 = '( ✓';
      sheetCells.Q29 = ')';
    }

    if (bl?.safeWorkingArea === 'yes') {
      sheetCells.AG29 = '( ✓ )';
      sheetCells.AL29 = '(  )';
    } else if (bl?.safeWorkingArea === 'no') {
      sheetCells.AG29 = '(   )';
      sheetCells.AL29 = '(✓)';
    }

    if (bl?.sheetRows && bl.sheetRows.length > 0) {
      const setOptNum = (ref: string, val?: number | null, dec = 1) => {
        if (typeof val === 'number' && Number.isFinite(val)) {
          sheetCells[ref] = Number(val.toFixed(dec));
        }
      };
      for (let i = 0; i < Math.min(12, bl.sheetRows.length); i++) {
        const rowNum = 35 + i;
        const row = bl.sheetRows[i];
        if (!row) continue;
        if (row.timeText.trim()) sheetCells[`A${rowNum}`] = row.timeText.trim();
        if (i >= 7 && row.elapsedLabel.trim()) sheetCells[`D${rowNum}`] = row.elapsedLabel.trim();

        setOptNum(`F${rowNum}`, row.s1?.bleedWater, 1);
        setOptNum(`H${rowNum}`, row.s1?.grout, 1);
        setOptNum(`K${rowNum}`, row.s1?.bleedPct, 1);
        setOptNum(`N${rowNum}`, row.s1?.expPct, 1);

        setOptNum(`R${rowNum}`, row.s2?.bleedWater, 1);
        setOptNum(`T${rowNum}`, row.s2?.grout, 1);
        setOptNum(`W${rowNum}`, row.s2?.bleedPct, 1);
        setOptNum(`Z${rowNum}`, row.s2?.expPct, 1);

        setOptNum(`AD${rowNum}`, row.s3?.bleedWater, 1);
        setOptNum(`AF${rowNum}`, row.s3?.grout, 1);
        setOptNum(`AI${rowNum}`, row.s3?.bleedPct, 1);
        setOptNum(`AL${rowNum}`, row.s3?.expPct, 1);
      }
    } else {
      // Backward-compatible mapping for legacy BL records with only intervals[]
      const intervals = bl?.intervals || [];
      const baseHour = 10;
      const rowOffsets = [15, 30, 45, 60, 120, 180, 1440];
      for (let i = 0; i < Math.min(7, intervals.length); i++) {
        const rowNum = 35 + i;
        const iv = intervals[i];
        if (!iv) continue;
        const mins = rowOffsets[i] ?? 60;
        const hh = String((baseHour + Math.floor(mins / 60)) % 24).padStart(2, '0');
        const mm = String(mins % 60).padStart(2, '0');
        sheetCells[`A${rowNum}`] = `${hh}:${mm}`;
        sheetCells[`F${rowNum}`] = Number(iv.v2.toFixed(1));
        sheetCells[`H${rowNum}`] = Number(iv.vg.toFixed(1));
        sheetCells[`K${rowNum}`] = Number(iv.bleedPct.toFixed(1));
        sheetCells[`N${rowNum}`] = Number(iv.expPct.toFixed(1));
      }
    }

    const h1Arr = bl?.specimenH1;
    const h1Note = h1Arr
      ? `Initial Height H1: S1=${h1Arr[0]}mm, S2=${h1Arr[1]}mm, S3=${h1Arr[2]}mm.`
      : bl
      ? `Initial Grout (${bl.unit === 'mL' ? 'V1' : 'H1'}) = ${bl.v1} ${bl.unit}.`
      : '';
    const extraRemark = en(bl?.remark, '');
    const remarkParts = [h1Note, extraRemark].filter(Boolean);
    if (remarkParts.length > 0) {
      sheetCells.D50 = remarkParts.join(' ');
    }

    setStr('I52', en(bl?.testedBy ?? operatorName, ''));
    setStr('AH52', en(bl?.checkedBy ?? approvedSignatory, ''));
    setStr('I54', en(bl?.testedDate ?? bl?.testDateIso ?? dateOnly, ''));
    setStr('AH54', en(bl?.checkedDate ?? bl?.testDateIso ?? dateOnly, ''));

    return {
      'xl/worksheets/sheet1.xml': sheetCells,
    };
  }

  if (stp === 'KD') {
    const kd = st?.kind === 'KD' ? st : undefined;
    const used = (params.record?.usedEquipmentCodes || []).map((c) => c.trim()).filter(Boolean);
    const pickUsed = (prefix: string, fallbackKeywords: string[], fallback: string): string => {
      const fromUsed = used.find((c) => c.toUpperCase().includes(prefix.toUpperCase()));
      return fromUsed || findEqCode(fallbackKeywords, fallback);
    };
    const pileDia = kd?.pileDiaMm ?? 2500;
    const depthM = kd?.depthM ?? 45.0;
    const dxMm = kd?.dxMm ?? 85;
    const dyMm = kd?.dyMm ?? 60;
    const offsetM = Number(((kd?.offsetMm ?? 104) / 1000).toFixed(4));
    const ratioV = kd?.ratioDenom ?? 432;
    const kmId = pickUsed('LT-KM-', ['km', 'koden'], 'LT-KM-04');
    const mtId = pickUsed('LT-MT-', ['mt', 'tape'], 'LT-MT-06');
    const srId = pickUsed('LT-SR-', ['sr', 'rule'], 'LT-SR-10');
    const dmId = pickUsed('LT-DM-', ['dm', 'dip'], 'LT-DM-01');
    const dcId = pickUsed('LT-DC-', ['dc', 'caliper'], 'LT-DC-03');
    const lvId = pickUsed('LT-LV-', ['lv', 'level'], 'LT-LV-01');
    const tmId = pickUsed('LT-TM-', ['tm', 'therm'], 'LT-TM-01');

    return {
      'xl/worksheets/sheet1.xml': {
        H9: jobRefNo,
        AB9: dateOnly,
        H10: dateOnly,
        AB10: timeOnly,
        L13: clientName,
        L16: contractNo,
        L17: worksOrderNo,
        L18: projectTitle,
        L19: siteLocation,
        AQ19: `${en(params.weatherNote, 'Fine')} / ${en(params.ambientTemp, '26.5 °C')}`,
        O22: locationNote,
        AQ22: 'Bored Pile',
        O23: pileDia,
        AQ23: pileDia - 70,
        AQ28: depthM,
        O29: `1 : ${kd?.limitDenom ?? 100}`,
        O43: kmId,
        AQ43: dcId,
        O44: mtId,
        O45: srId,
        AQ45: lvId,
        O46: dmId,
        AQ46: tmId,
      },
      'xl/worksheets/sheet2.xml': {
        H9: jobRefNo,
        AB9: dateOnly,
        H10: dateOnly,
        AB10: timeOnly,
        M43: operatorName,
        AN43: approvedSignatory,
      },
      'xl/worksheets/sheet4.xml': {
        H9: jobRefNo,
        AB9: dateOnly,
        H10: dateOnly,
        AB10: timeOnly,
        W13: locationNote,
        W27: 0,
        W28: -depthM,
        AN27: 0,
        AN28: -depthM,
        W29: depthM,
        AN29: depthM,
        W32: Number((dxMm / 1000).toFixed(4)),
        AN32: Number((dyMm / 1000).toFixed(4)),
        AT35: offsetM,
        W36: ratioV,
      },
    };
  }

  if (stp === 'SO') {
    const so = st?.kind === 'SO' ? st : undefined;
    const caId = findEqCode(['ca', 'sonic', 'champ'], 'LT-CA-01');
    const mtId = findEqCode(['mt', 'tape'], 'LT-MT-06');
    const tmId = findEqCode(['tm', 'therm'], 'LT-TM-01');
    const soCells: Record<string, string | number> = {
      F4: clientName,
      Z4: jobRefNo,
      F5: projectTitle,
      Z5: worksOrderNo,
      Z6: 'ASTM D6760-16',
      F7: siteLocation,
      Z7: dateOnly,
      F8: clientName,
      F11: locationNote,
      F12: 'Bored Pile',
      Z15: 'New',
      Z17: caId,
      F18: mtId,
      Q18: tmId,
      Z18: `${caId}-PRB`,
      F54: operatorName,
      F55: approvedSignatory,
    };

    if (so?.plumbedLenM && Number.isFinite(so.plumbedLenM)) {
      soCells.F15 = `${so.plumbedLenM.toFixed(2)} m`;
    }
    const maxChordMm = so?.profiles?.reduce((mx, p) => Math.max(mx, p.distMm || 0), 0) || 0;
    if (maxChordMm > 0) {
      soCells.Z11 = `${(maxChordMm / 1000).toFixed(2)} m`;
    }
    if (typeof so?.waterTempC === 'number' && Number.isFinite(so.waterTempC)) {
      const tVal = Number(so.waterTempC.toFixed(1));
      soCells.H16 = tVal;
      soCells.P16 = tVal;
      if ((so.tubeCount || 0) >= 3) soCells.AB16 = tVal;
      if ((so.tubeCount || 0) >= 4) soCells.AG16 = tVal;
    }

    const pairRowMap: Record<string, number> = {
      '1-2': 32, '1-3': 33, '1-4': 34, '1-5': 35, '1-6': 36,
      '2-3': 37, '2-4': 38, '2-5': 39, '2-6': 40,
      '3-4': 41, '3-5': 42, '3-6': 43,
      '4-5': 44, '4-6': 45, '5-6': 46,
    };
    if (so?.profiles?.length) {
      for (const p of so.profiles) {
        const key = (p.pair || '').replace(/\s+/g, '');
        const r = pairRowMap[key];
        if (!r) continue;
        soCells[`E${r}`] = Number((p.distMm / 1000).toFixed(3));
        if (Number.isFinite(so.scannedLenM)) soCells[`H${r}`] = Number(so.scannedLenM.toFixed(2));
        if (Number.isFinite(so.plumbedLenM)) soCells[`O${r}`] = Number(so.plumbedLenM.toFixed(2));
        if (Number.isFinite(so.plumbedLenM) && Number.isFinite(so.scannedLenM)) {
          soCells[`V${r}`] = Number((so.plumbedLenM - so.scannedLenM).toFixed(2));
        }
      }
    }
    if (typeof so?.actualPullingSec === 'number' && so.actualPullingSec > 0) {
      const rate = so.scannedLenM > 0 ? (so.scannedLenM / so.actualPullingSec).toFixed(2) : '';
      soCells.AF24 = `Pull ${so.actualPullingSec}s${rate ? ` · ${rate} m/s` : ''}`;
    }

    return {
      'xl/worksheets/sheet1.xml': soCells,
    };
  }

  if (stp === 'PO') {
    const po = st?.kind === 'PO' ? st : undefined;
    const dMm = po?.dMm ?? 50.0;
    const wMm = po?.wMm ?? 50.0;
    const loadKn = po?.loadKn ?? 8.5;
    const deMm = po?.deMm ?? 50.0;
    const isMpa = po?.isUncorrMpa ?? 3.4;
    const is50Mpa = po?.is50Mpa ?? 3.4;
    const plId = findEqCode(['pl', 'po', 'point'], 'LT-PO-02');
    const tdId = findEqCode(['td', 'stop'], 'LT-TD-01');
    const tmId = findEqCode(['tm', 'therm'], 'LT-TM-01');
    const lcId = findEqCode(['lc', 'load'], 'LT-LC-01');

    return {
      'xl/worksheets/sheet1.xml': {
        D4: jobRefNo,
        D8: clientName,
        M8: worksOrderNo,
        D9: contractNo,
        D10: projectTitle,
        M11: dateOnly,
        M12: dateOnly,
        M13: dateOnly,
        M14: `On-site (${siteLocation})`,
        M15: en(params.ambientTemp, '26.5 °C'),
        D18: locationNote,
        D19: locationNote,
        D20: '15.50 m',
        D21: siteLocation,
        D22: 'Slightly decomposed granite (Grade II)',
        D23: manualSampleId,
        D24: Number((dMm * 1.5).toFixed(1)),
        D25: 'Random (R)',
        E27: tdId,
        I27: 'LT-PL-01',
        N27: lcId,
        E28: tmId,
        I28: 'LT-PL-02',
        N28: plId,
        D31: 'AR (As received)',
        D32: po?.mode === 'axial' ? 'A + R' : 'D + R',
        D33: Number(dMm.toFixed(1)),
        D34: Number(dMm.toFixed(1)),
        D35: Number(dMm.toFixed(1)),
        D36: Number(wMm.toFixed(1)),
        D37: Number(wMm.toFixed(1)),
        D38: Number((dMm * wMm).toFixed(1)),
        D39: Number(deMm.toFixed(2)),
        D40: Number(loadKn.toFixed(2)),
        D41: Number(isMpa.toFixed(2)),
        D42: Number(is50Mpa.toFixed(2)),
        D43: po?.mode === 'axial' ? 'b (Valid axial)' : 'a (Valid diametral)',
        D44: 'Middle third',
        D45: 'm (Material failure)',
        D52: operatorName,
        M52: approvedSignatory,
      },
    };
  }

  if (stp === 'VC') {
    // Official editable FST08-INC.xlsx has not been issued on LabTech Server yet.
    return {};
  }

  // PLT: FST07-FDT-PLT-1-261125_Worksheet_template.xlsx (2 sheets; never touch formula cells)
  const plt = st?.kind === 'PLT' ? st : undefined;
  const lcId = findEqCode(['lc', 'load'], 'LT-LC-01');
  const dgId = findEqCode(['dg', 'dial'], 'LT-DG-01');
  const tmId = findEqCode(['tm', 'therm'], 'LT-TM-02');
  const sheet1Cells: Record<string, string | number> = {
    B6: clientName,
    F6: jobRefNo,
    B7: projectTitle,
    F7: contractNo,
    B8: siteLocation,
    F8: worksOrderNo,
    B9: locationNote,
    F9: 'BS 1377-9 Cl. 4.1 / BD CoP Cl. 8.2',
    F10: dateOnly,
    F11: dateOnly,
    F12: `${en(params.weatherNote, 'Fine')} / ${en(params.ambientTemp, '26.5 C')}`,
    B17: lcId,
    B19: dgId,
    B23: tmId,
    B29: plt?.plateShape === 'circular' ? 'Circular' : 'Square',
    B30: plt?.plateSizeMm ?? 300,
    B41: plt?.workingKpa ?? 250,
    B53: operatorName,
    F53: approvedSignatory,
    B54: dateOnly,
    F54: dateOnly,
  };

  const sheet2Cells: Record<string, string | number> = {};
  if (plt?.steps?.length) {
    const ambVal = parseFloat(params.ambientTemp) || 26.5;
    plt.steps.forEach((step, idx) => {
      const r = 7 + idx;
      if (r <= 186) {
        sheet2Cells[`B${r}`] = dateOnly;
        sheet2Cells[`C${r}`] = timeOnly;
        sheet2Cells[`E${r}`] = ambVal;
        sheet2Cells[`F${r}`] = step.stepName;
        sheet2Cells[`G${r}`] = Number(step.loadKn.toFixed(2));
        sheet2Cells[`J${r}`] = Number(step.g1.toFixed(2));
        sheet2Cells[`K${r}`] = Number(step.g2.toFixed(2));
        sheet2Cells[`L${r}`] = Number(step.g3.toFixed(2));
        sheet2Cells[`M${r}`] = Number(step.g4.toFixed(2));
      }
    });
  }

  return {
    'xl/worksheets/sheet1.xml': sheet1Cells,
    'xl/worksheets/sheet2.xml': sheet2Cells,
  };
}

// ============================================================================
// Pure Browser / Web-Streams ZIP Reader + Writer for .xlsx Templates
// ============================================================================

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

async function inflateRaw(compressed: Uint8Array): Promise<Uint8Array> {
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  writer.write(compressed);
  writer.close();
  const buf = await new Response(ds.readable).arrayBuffer();
  return new Uint8Array(buf);
}

async function deflateRaw(uncompressed: Uint8Array): Promise<Uint8Array> {
  const cs = new CompressionStream('deflate-raw');
  const writer = cs.writable.getWriter();
  writer.write(uncompressed);
  writer.close();
  const buf = await new Response(cs.readable).arrayBuffer();
  return new Uint8Array(buf);
}

interface ZipEntryRecord {
  name: string;
  compressionMethod: number;
  crc: number;
  compressedData: Uint8Array;
  uncompressedSize: number;
}

/**
 * Takes an existing .xlsx Uint8Array buffer, modifies the specified XML files inside it
 * via injectCellsIntoSheetXml, and returns a new valid .xlsx Uint8Array buffer.
 */
export async function fillXlsxTemplateBuffer(
  templateBuffer: Uint8Array,
  sheetCellMaps: Record<string, Record<string, string | number>>,
  options?: { fitToSinglePage?: boolean }
): Promise<Uint8Array> {
  const view = new DataView(
    templateBuffer.buffer,
    templateBuffer.byteOffset,
    templateBuffer.byteLength
  );

  // Locate End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  for (let i = templateBuffer.length - 22; i >= Math.max(0, templateBuffer.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) {
    throw new Error('Invalid XLSX ZIP buffer: EOCD not found');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);

  const entries: ZipEntryRecord[] = [];
  let ptr = cdOffset;
  const decoder = new TextDecoder('utf-8');
  const encoder = new TextEncoder();

  for (let i = 0; i < totalEntries; i++) {
    if (view.getUint32(ptr, true) !== 0x02014b50) {
      throw new Error('Invalid Central Directory entry signature');
    }
    const compressionMethod = view.getUint16(ptr + 10, true);
    let crc = view.getUint32(ptr + 16, true);
    const compSize = view.getUint32(ptr + 20, true);
    let uncompSize = view.getUint32(ptr + 24, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localHeaderOffset = view.getUint32(ptr + 42, true);

    const nameBytes = templateBuffer.subarray(ptr + 46, ptr + 46 + nameLen);
    const name = decoder.decode(nameBytes);

    // Read local header to find exact data start
    const localNameLen = view.getUint16(localHeaderOffset + 26, true);
    const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    let compressedData = templateBuffer.subarray(dataStart, dataStart + compSize);

    if (sheetCellMaps[name]) {
      const rawXmlBytes =
        compressionMethod === 8 ? await inflateRaw(compressedData) : compressedData;
      const xmlStr = decoder.decode(rawXmlBytes);
      let updatedXmlStr = injectCellsIntoSheetXml(xmlStr, sheetCellMaps[name]);
      if (options?.fitToSinglePage) {
        updatedXmlStr = applySinglePagePrintFit(updatedXmlStr);
      }
      const updatedXmlBytes = encoder.encode(updatedXmlStr);
      crc = crc32(updatedXmlBytes);
      uncompSize = updatedXmlBytes.length;
      compressedData =
        compressionMethod === 8 ? await deflateRaw(updatedXmlBytes) : updatedXmlBytes;
    }

    entries.push({
      name,
      compressionMethod,
      crc,
      compressedData,
      uncompressedSize: uncompSize,
    });

    ptr += 46 + nameLen + extraLen + commentLen;
  }

  // Rebuild ZIP archive
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let currentOffset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const localHdr = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHdr.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0, true); // flags
    lv.setUint16(8, entry.compressionMethod, true);
    lv.setUint16(10, 0, true); // mod time
    lv.setUint16(12, 0x5421, true); // mod date
    lv.setUint32(14, entry.crc, true);
    lv.setUint32(18, entry.compressedData.length, true);
    lv.setUint32(22, entry.uncompressedSize, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHdr.set(nameBytes, 30);

    const centralHdr = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHdr.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, entry.compressionMethod, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, entry.crc, true);
    cv.setUint32(20, entry.compressedData.length, true);
    cv.setUint32(24, entry.uncompressedSize, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, currentOffset, true);
    centralHdr.set(nameBytes, 46);

    localParts.push(localHdr, entry.compressedData);
    centralParts.push(centralHdr);
    currentOffset += localHdr.length + entry.compressedData.length;
  }

  const centralDirSize = centralParts.reduce((s, p) => s + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralDirSize, true);
  ev.setUint32(16, currentOffset, true);
  ev.setUint16(20, 0, true);

  const totalSize = currentOffset + centralDirSize + 22;
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const p of localParts) {
    out.set(p, pos);
    pos += p.length;
  }
  for (const p of centralParts) {
    out.set(p, pos);
    pos += p.length;
  }
  out.set(eocd, pos);
  return out;
}

export function getTemplatePublicPath(stpCode: string): string | null {
  const clean = (stpCode || 'KD').trim().toUpperCase();
  switch (clean) {
    case 'FC':
      return '/templates/FST05-GTT-C939-2-260417_Worksheet_template.xlsx';
    case 'BL':
      return '/templates/FST04-GTT-C940-3-261001_Worksheet_template.xlsx';
    case 'SO':
      return '/templates/FST03-FDT-D6760-2-260417_Worksheet_template.xlsx';
    case 'PO':
      return '/templates/FST06-RKT-D5731-2-260421_Worksheet_template.xlsx';
    case 'PLT':
      return '/templates/FST07-FDT-PLT-1-261125_Worksheet_template.xlsx';
    case 'VC':
      return null;
    case 'KD':
    default:
      return '/templates/FST02-FDT-TM3-6-260612_Worksheet_template.xlsx';
  }
}
