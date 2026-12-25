import {
  FieldCalcRecord,
  JobItem,
  OfficialDocCategory,
  TestCode,
} from '../types';
import { DRIVE_FILE_MAP } from './driveFileMap';

export const ALL_TEST_CODES: TestCode[] = ['KD', 'SO', 'FC', 'BL', 'PO', 'PLT', 'VC'];

export type CalcToolSlug =
  | 'koden'
  | 'sonic'
  | 'flowcone'
  | 'bleeding'
  | 'pointload'
  | 'plt'
  | 'inclinometer';

export interface TestCodeMeta {
  code: TestCode;
  calcToolId: CalcToolSlug;
  titleZh: string;
  titleEn: string;
  stdRef: string;
  isAccredited: boolean;
  defaultSpecs: string[];
}

export const TEST_CODE_META: Record<TestCode, TestCodeMeta> = {
  KD: {
    code: 'KD',
    calcToolId: 'koden',
    titleZh: 'Koden 超聲波孔壁垂直度',
    titleEn: 'Ultrasonic Echo Sounder Test',
    stdRef: 'HKCI TM3 Issue 2',
    isAccredited: true,
    defaultSpecs: ['BD 1:75', 'BD 1:100', 'HD 1:100'],
  },
  SO: {
    code: 'SO',
    calcToolId: 'sonic',
    titleZh: '跨孔超聲波測井 CSL',
    titleEn: 'Crosshole Sonic Logging',
    stdRef: 'ASTM D6760-16',
    isAccredited: true,
    defaultSpecs: ['Pulling <= 0.5 m/s', 'Water 0-30 C'],
  },
  FC: {
    code: 'FC',
    calcToolId: 'flowcone',
    titleZh: '水泥漿流錐流動度',
    titleEn: 'Flow of Grout by Flow Cone',
    stdRef: 'ASTM C939/C939M-22',
    isAccredited: true,
    defaultSpecs: ['Water 8.0 ± 0.2 s', 'Grout 11-30 s'],
  },
  BL: {
    code: 'BL',
    calcToolId: 'bleeding',
    titleZh: '水泥漿泌水及自由膨脹',
    titleEn: 'Bleeding & Free Expansion of Grout',
    stdRef: 'ASTM C940-22',
    isAccredited: true,
    defaultSpecs: ['Piling <= 2.0%', 'CEDD <= 0.5%'],
  },
  PO: {
    code: 'PO',
    calcToolId: 'pointload',
    titleZh: '岩石點荷載強度指數',
    titleEn: 'Point Load Strength Index',
    stdRef: 'ASTM D5731-16',
    isAccredited: true,
    defaultSpecs: ['Radial Core', 'Axial Core'],
  },
  PLT: {
    code: 'PLT',
    calcToolId: 'plt',
    titleZh: '平板載荷試驗 PLT',
    titleEn: 'Plate Load Test',
    stdRef: 'BS 1377-9 / BD CoP Cl. 8.2',
    isAccredited: false,
    defaultSpecs: ['Working 250 kPa', '3-Cycle 750 kPa', 'Smax <= 0.15B'],
  },
  VC: {
    code: 'VC',
    calcToolId: 'inclinometer',
    titleZh: '鑽孔垂直度檢測',
    titleEn: 'Verticality Check Test',
    stdRef: 'BD CoP Foundations / Geospec 3',
    isAccredited: false,
    defaultSpecs: ['BD 1:75', 'BD 1:100', 'PeeWee / Biaxial'],
  },
};

export function isAccreditedTestCode(code?: string): boolean {
  if (!code) return false;
  const clean = code.trim().toUpperCase() as TestCode;
  return clean === 'KD' || clean === 'SO' || clean === 'FC' || clean === 'BL' || clean === 'PO';
}

export interface OfficialDocAsset {
  docId: string;
  testCode: TestCode;
  category: OfficialDocCategory;
  formCode: string;
  revision: string;
  titleZh: string;
  titleEn: string;
  publicPreviewUrl?: string;
  editableTemplateUrl?: string;
  driveFileId?: string;
  serverMissingStatus: 'available_local' | 'pending_vm_pull' | 'draft_pending';
  isAccreditedTest: boolean;
  note?: string;
}

export interface OfficialTestDocBundle {
  testCode: TestCode;
  isAccreditedTest: boolean;
  titleZh: string;
  titleEn: string;
  stdRef: string;
  docs: OfficialDocAsset[];
  availabilityNote?: string;
}

function makeDoc(
  def: Omit<OfficialDocAsset, 'driveFileId'>
): OfficialDocAsset {
  const driveKey = def.publicPreviewUrl || def.editableTemplateUrl;
  const driveFileId =
    (driveKey ? DRIVE_FILE_MAP[driveKey] : undefined) ||
    (def.editableTemplateUrl ? DRIVE_FILE_MAP[def.editableTemplateUrl] : undefined);
  return {
    ...def,
    driveFileId,
  };
}

const S = '/server-docs/stp/';
const W = '/server-docs/worksheets/';
const F = '/server-docs/forms/';
const R = '/server-docs/reports/';
const SC = '/server-docs/schedules/';
const T = '/templates/';

export const OFFICIAL_TEST_DOC_BUNDLES: Record<TestCode, OfficialTestDocBundle> = {
  KD: {
    testCode: 'KD',
    isAccreditedTest: true,
    titleZh: TEST_CODE_META.KD.titleZh,
    titleEn: TEST_CODE_META.KD.titleEn,
    stdRef: TEST_CODE_META.KD.stdRef,
    docs: [
      makeDoc({
        docId: 'kd-fqs08-260417',
        testCode: 'KD',
        category: 'order_form',
        formCode: 'FQS08-FDT-TM3',
        revision: '260417',
        titleZh: '測試委託單',
        titleEn: 'Test Order Form',
        publicPreviewUrl: `${F}FQS08-FDT-TM3_Test_Order_Form_260417.pdf`,
        editableTemplateUrl: `${F}FQS08-FDT-TM3_Test_Order_Form_260417.doc`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'kd-stp02-rev7',
        testCode: 'KD',
        category: 'stp',
        formCode: 'STP02-FDT-TM3',
        revision: 'rev 7 · 260206',
        titleZh: '受控標準測試程序',
        titleEn: 'Standard Test Procedure',
        publicPreviewUrl: `${S}STP02-FDT-TM3_rev7_260206.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'kd-fst02-260612',
        testCode: 'KD',
        category: 'worksheet',
        formCode: 'FST02-FDT-TM3-6',
        revision: '260612',
        titleZh: '官方現場工作紙',
        titleEn: 'Field Worksheet Template',
        publicPreviewUrl: `${W}FST02-FDT-TM3-6-260612_Worksheet_blank.pdf`,
        editableTemplateUrl: `${T}FST02-FDT-TM3-6-260612_Worksheet_template.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'kd-rt-6-260708',
        testCode: 'KD',
        category: 'formal_report',
        formCode: 'FDT-TM3-RT-6',
        revision: '260708',
        titleZh: '正式報告主範本',
        titleEn: 'Formal Report Template',
        publicPreviewUrl: `${R}FDT-TM3-RT_Report_template.pdf`,
        editableTemplateUrl: `${R}FDT-TM3-RT-6-260708_Report_template.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'kd-fqs09-260417',
        testCode: 'KD',
        category: 'daily_record',
        formCode: 'FQS09-FDT-TM3',
        revision: '260417',
        titleZh: '現場每日紀錄表',
        titleEn: 'Daily Site Record',
        publicPreviewUrl: `${F}FQS09-FDT-TM3_Daily_Record_260417.pdf`,
        editableTemplateUrl: `${F}FQS09-FDT-TM3_Daily_Record_260417.doc`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'kd-mu-fc03',
        testCode: 'KD',
        category: 'supporting_ref',
        formCode: 'FC03-TM3-MU',
        revision: '240219',
        titleZh: '測量不確定度試算表',
        titleEn: 'Measurement Uncertainty Sheet',
        editableTemplateUrl: `${F}FC03-TM3-MU_Koden_Uncertainty_template.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'kd-jobref-261006',
        testCode: 'KD',
        category: 'supporting_ref',
        formCode: 'JobRef-KD',
        revision: '261006',
        titleZh: '工程參考摘要',
        titleEn: 'Job Reference Summary',
        publicPreviewUrl: `${F}Labtech_Job_Reference_Koden_261006.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
    ],
  },
  SO: {
    testCode: 'SO',
    isAccreditedTest: true,
    titleZh: TEST_CODE_META.SO.titleZh,
    titleEn: TEST_CODE_META.SO.titleEn,
    stdRef: TEST_CODE_META.SO.stdRef,
    docs: [
      makeDoc({
        docId: 'so-fqs08-260417',
        testCode: 'SO',
        category: 'order_form',
        formCode: 'FQS08-FDT-D6760',
        revision: '260417',
        titleZh: '測試委託單',
        titleEn: 'Test Order Form',
        publicPreviewUrl: `${F}FQS08-FDT-D6760_Test_Order_Form_260417.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'so-stp03-rev3',
        testCode: 'SO',
        category: 'stp',
        formCode: 'STP03-FDT-D6760',
        revision: 'Rev. 3 · 260502',
        titleZh: '受控標準測試程序',
        titleEn: 'Standard Test Procedure',
        publicPreviewUrl: `${S}STP03-FDT-D6760_rev3_260502.pdf`,
        editableTemplateUrl: `${S}STP03-FDT-D6760_rev3_260502.docx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'so-fst03-260417',
        testCode: 'SO',
        category: 'worksheet',
        formCode: 'FST03-FDT-D6760-2',
        revision: '260417',
        titleZh: '官方現場工作紙',
        titleEn: 'Field Worksheet Template',
        publicPreviewUrl: `${W}FST03-FDT-D6760-2-260417_Worksheet_template.pdf`,
        editableTemplateUrl: `${T}FST03-FDT-D6760-2-260417_Worksheet_template.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'so-rt-241209',
        testCode: 'SO',
        category: 'formal_report',
        formCode: 'FDT-D6760-RT',
        revision: '241209',
        titleZh: '正式報告主範本',
        titleEn: 'Formal Report Template',
        publicPreviewUrl: `${R}FDT-D6760-RT_Report_template.pdf`,
        editableTemplateUrl: `${R}FDT-D6760-RT-241209_Report_template.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'so-fqs09-260502',
        testCode: 'SO',
        category: 'daily_record',
        formCode: 'FQS09-FDT-D6760',
        revision: '260502',
        titleZh: '現場每日紀錄表',
        titleEn: 'Daily Site Record',
        publicPreviewUrl: `${F}FQS09-FDT-D6760_Daily_Record_260502.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'so-mu-model-250804',
        testCode: 'SO',
        category: 'supporting_ref',
        formCode: 'MU Model',
        revision: '250804',
        titleZh: '通用不確定度模型參考',
        titleEn: 'Generic MU Model Reference',
        editableTemplateUrl: `${F}MU_model_250804.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
        note: '伺服器無獨立 MU-FDT-D6760，暫附通用 MU 模型',
      }),
      makeDoc({
        docId: 'so-jobref-261006',
        testCode: 'SO',
        category: 'supporting_ref',
        formCode: 'JobRef-SO',
        revision: '261006',
        titleZh: '工程參考摘要',
        titleEn: 'Job Reference Summary',
        publicPreviewUrl: `${F}Labtech_Job_Reference_Sonic_261006.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
    ],
  },
  FC: {
    testCode: 'FC',
    isAccreditedTest: true,
    titleZh: TEST_CODE_META.FC.titleZh,
    titleEn: TEST_CODE_META.FC.titleEn,
    stdRef: TEST_CODE_META.FC.stdRef,
    docs: [
      makeDoc({
        docId: 'fc-fqs08-260417',
        testCode: 'FC',
        category: 'order_form',
        formCode: 'FQS08-GTT-C939/940',
        revision: '260417',
        titleZh: '測試委託單',
        titleEn: 'Test Order Form',
        publicPreviewUrl: `${F}FQS08-GTT-C939_940_Test_Order_Form_260417.pdf`,
        editableTemplateUrl: `${F}FQS08-GTT-C939_940_Test_Order_Form_260417.doc`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'fc-stp05-rev2',
        testCode: 'FC',
        category: 'stp',
        formCode: 'STP05-GTT-C939',
        revision: 'rev 2 · 260417',
        titleZh: '受控標準測試程序',
        titleEn: 'Standard Test Procedure',
        publicPreviewUrl: `${S}STP05-GTT-C939_rev2_260417.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'fc-fst05-260417',
        testCode: 'FC',
        category: 'worksheet',
        formCode: 'FST05-GTT-C939-2',
        revision: '260417',
        titleZh: '官方現場工作紙',
        titleEn: 'Field Worksheet Template',
        publicPreviewUrl: `${W}FST05-GTT-C939-2-260417_Worksheet_template.pdf`,
        editableTemplateUrl: `${T}FST05-GTT-C939-2-260417_Worksheet_template.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'fc-rt-2-261001',
        testCode: 'FC',
        category: 'formal_report',
        formCode: 'GTT-C939-RT-2',
        revision: '261001',
        titleZh: '正式報告主範本',
        titleEn: 'Formal Report Template',
        publicPreviewUrl: `${R}GTT-C939-RT_Report_template.pdf`,
        editableTemplateUrl: `${R}GTT-C939-RT-2-261001_Report_template.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'fc-fqs09-261001',
        testCode: 'FC',
        category: 'daily_record',
        formCode: 'FQS09-GTT-C939',
        revision: '261001',
        titleZh: '現場每日紀錄表',
        titleEn: 'Daily Site Record',
        publicPreviewUrl: `${F}FQS09-GTT-C939_Daily_Record_261001.pdf`,
        editableTemplateUrl: `${F}FQS09-GTT-C939_Daily_Record_261001.doc`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'fc-mu-260421',
        testCode: 'FC',
        category: 'supporting_ref',
        formCode: 'MU-GTT-C939',
        revision: '260421',
        titleZh: '測量不確定度試算表',
        titleEn: 'Measurement Uncertainty Sheet',
        publicPreviewUrl: `${F}MU-GTT-C939_FlowCone_Uncertainty_260421.pdf`,
        editableTemplateUrl: `${F}MU-GTT-C939_FlowCone_Uncertainty_260421.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'fc-jobref',
        testCode: 'FC',
        category: 'supporting_ref',
        formCode: 'JobRef-FC/BL',
        revision: 'Current',
        titleZh: '工程參考摘要',
        titleEn: 'Job Reference Summary',
        publicPreviewUrl: `${F}Labtech_Job_Reference_FlowCone_Bleeding.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
    ],
  },
  BL: {
    testCode: 'BL',
    isAccreditedTest: true,
    titleZh: TEST_CODE_META.BL.titleZh,
    titleEn: TEST_CODE_META.BL.titleEn,
    stdRef: TEST_CODE_META.BL.stdRef,
    availabilityNote: '已達 1:1 原裝公司紙本工作紙基準',
    docs: [
      makeDoc({
        docId: 'bl-fqs08-260417',
        testCode: 'BL',
        category: 'order_form',
        formCode: 'FQS08-GTT-C939/940',
        revision: '260417',
        titleZh: '測試委託單',
        titleEn: 'Test Order Form',
        publicPreviewUrl: `${F}FQS08-GTT-C939_940_Test_Order_Form_260417.pdf`,
        editableTemplateUrl: `${F}FQS08-GTT-C939_940_Test_Order_Form_260417.doc`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'bl-stp04-rev2',
        testCode: 'BL',
        category: 'stp',
        formCode: 'STP04-GTT-C940',
        revision: 'rev 2 · 260417',
        titleZh: '受控標準測試程序',
        titleEn: 'Standard Test Procedure',
        publicPreviewUrl: `${S}STP04-GTT-C940_rev2_260417.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'bl-fst04-261001',
        testCode: 'BL',
        category: 'worksheet',
        formCode: 'FST04-GTT-C940-3',
        revision: '261001',
        titleZh: '官方現場工作紙',
        titleEn: 'Field Worksheet Template',
        publicPreviewUrl: `${W}FST04-GTT-C940-3-261001_Worksheet_template.pdf`,
        editableTemplateUrl: `${T}FST04-GTT-C940-3-261001_Worksheet_template.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'bl-rt-2-261001',
        testCode: 'BL',
        category: 'formal_report',
        formCode: 'GTT-C940-RT-2',
        revision: '261001',
        titleZh: '正式報告主範本',
        titleEn: 'Formal Report Template',
        publicPreviewUrl: `${R}GTT-C940-RT_Report_template.pdf`,
        editableTemplateUrl: `${R}GTT-C940-RT-2-261001_Report_template.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'bl-fqs09-261001',
        testCode: 'BL',
        category: 'daily_record',
        formCode: 'FQS09-GTT-C940',
        revision: '261001',
        titleZh: '現場每日紀錄表',
        titleEn: 'Daily Site Record',
        publicPreviewUrl: `${F}FQS09-GTT-C940_Daily_Record_261001.pdf`,
        editableTemplateUrl: `${F}FQS09-GTT-C940_Daily_Record_261001.doc`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'bl-mu-260421',
        testCode: 'BL',
        category: 'supporting_ref',
        formCode: 'MU-GTT-C940',
        revision: '260421',
        titleZh: '測量不確定度試算表',
        titleEn: 'Measurement Uncertainty Sheet',
        publicPreviewUrl: `${F}MU-GTT-C940_Bleeding_Uncertainty_260421.pdf`,
        editableTemplateUrl: `${F}MU-GTT-C940_Bleeding_Uncertainty_260421.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'bl-jobref',
        testCode: 'BL',
        category: 'supporting_ref',
        formCode: 'JobRef-FC/BL',
        revision: 'Current',
        titleZh: '工程參考摘要',
        titleEn: 'Job Reference Summary',
        publicPreviewUrl: `${F}Labtech_Job_Reference_FlowCone_Bleeding.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
    ],
  },
  PO: {
    testCode: 'PO',
    isAccreditedTest: true,
    titleZh: TEST_CODE_META.PO.titleZh,
    titleEn: TEST_CODE_META.PO.titleEn,
    stdRef: TEST_CODE_META.PO.stdRef,
    docs: [
      makeDoc({
        docId: 'po-fqs08-240715',
        testCode: 'PO',
        category: 'order_form',
        formCode: 'FQS08-RKT-D5731',
        revision: '240715',
        titleZh: '測試委託單',
        titleEn: 'Test Order Form',
        publicPreviewUrl: `${F}FQS08-RKT-D5731_Test_Order_Form_240715.pdf`,
        editableTemplateUrl: `${F}FQS08-RKT-D5731_Test_Order_Form_240715_template.doc`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'po-stp06-rev2',
        testCode: 'PO',
        category: 'stp',
        formCode: 'STP06-RKT-D5731',
        revision: 'rev 2 · 260417',
        titleZh: '受控標準測試程序',
        titleEn: 'Standard Test Procedure',
        publicPreviewUrl: `${S}STP06-RKT-D5731_rev2_260417.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'po-fst06-260421',
        testCode: 'PO',
        category: 'worksheet',
        formCode: 'FST06-RKT-D5731-2',
        revision: '260421',
        titleZh: '官方現場工作紙',
        titleEn: 'Field Worksheet Template',
        publicPreviewUrl: `${W}FST06-RKT-D5731-2-260421_Worksheet_template.pdf`,
        editableTemplateUrl: `${T}FST06-RKT-D5731-2-260421_Worksheet_template.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'po-rt-2-260730',
        testCode: 'PO',
        category: 'formal_report',
        formCode: 'RKT-D5731-RT-2',
        revision: '260730',
        titleZh: '正式報告主範本',
        titleEn: 'Formal Report Template',
        publicPreviewUrl: `${R}RKT-D5731-RT_Report_template.pdf`,
        editableTemplateUrl: `${R}RKT-D5731-RT-2-260730_Report_template.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'po-fqs09-260417',
        testCode: 'PO',
        category: 'daily_record',
        formCode: 'FQS09-RKT-D5731',
        revision: '260417',
        titleZh: '現場每日紀錄表',
        titleEn: 'Daily Site Record',
        publicPreviewUrl: `${F}FQS09-RKT-D5731_Daily_Record_260417.pdf`,
        editableTemplateUrl: `${F}FQS09-RKT-D5731_Daily_Record_260417.doc`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'po-coaxial-260720',
        testCode: 'PO',
        category: 'supporting_ref',
        formCode: 'FSTxx Coaxial',
        revision: '260720',
        titleZh: '圓錐壓頭同軸度核查表',
        titleEn: 'Coaxial Alignment Check',
        publicPreviewUrl: `${W}FSTxx-RKT-D5731-0-260720_Coaxial_check.pdf`,
        editableTemplateUrl: `${W}FSTxx-RKT-D5731-0-260720_Coaxial_check.xls`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
      makeDoc({
        docId: 'po-mu-260421',
        testCode: 'PO',
        category: 'supporting_ref',
        formCode: 'MU-RKT-D5731',
        revision: '260421',
        titleZh: '測量不確定度試算表',
        titleEn: 'Measurement Uncertainty Sheet',
        publicPreviewUrl: `${F}MU-RKT-D5731_PointLoad_Uncertainty_260421.pdf`,
        editableTemplateUrl: `${F}MU-RKT-D5731_PointLoad_Uncertainty_260421.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: true,
      }),
    ],
  },
  PLT: {
    testCode: 'PLT',
    isAccreditedTest: false,
    titleZh: TEST_CODE_META.PLT.titleZh,
    titleEn: TEST_CODE_META.PLT.titleEn,
    stdRef: TEST_CODE_META.PLT.stdRef,
    availabilityNote: '非 HOKLAS 298 認可範圍 · 已切換 261125 新版工作紙與報告範本',
    docs: [
      makeDoc({
        docId: 'plt-fqs08-261125',
        testCode: 'PLT',
        category: 'order_form',
        formCode: 'FQS08-FDT-PLT',
        revision: '261125',
        titleZh: '測試委託單',
        titleEn: 'Test Order Form',
        publicPreviewUrl: `${F}FQS08-FDT-PLT_Test_Order_Form_261125.pdf`,
        editableTemplateUrl: `${F}FQS08-FDT-PLT_Test_Order_Form_261125_template.docx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: false,
      }),
      makeDoc({
        docId: 'plt-stp07-draft',
        testCode: 'PLT',
        category: 'stp',
        formCode: 'STP07-PLT',
        revision: 'Draft rev 0 · 261027',
        titleZh: '標準測試程序草稿',
        titleEn: 'Standard Test Procedure Draft',
        publicPreviewUrl: `${S}STP07-PLT_Draft_rev0_261027.pdf`,
        serverMissingStatus: 'draft_pending',
        isAccreditedTest: false,
        note: '伺服器 Formal Record 暫空，待正式簽署發行',
      }),
      makeDoc({
        docId: 'plt-fst07-261125',
        testCode: 'PLT',
        category: 'worksheet',
        formCode: 'FST07-FDT-PLT-1',
        revision: '261125',
        titleZh: '官方現場工作紙',
        titleEn: 'Field Worksheet Template',
        publicPreviewUrl: `${W}FST07-FDT-PLT-1-261125_Worksheet_template.pdf`,
        editableTemplateUrl: `${T}FST07-FDT-PLT-1-261125_Worksheet_template.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: false,
      }),
      makeDoc({
        docId: 'plt-rt-1-261125',
        testCode: 'PLT',
        category: 'formal_report',
        formCode: 'FDT-PLT-RT-1',
        revision: '261125',
        titleZh: '正式報告主範本',
        titleEn: 'Formal Report Template',
        publicPreviewUrl: `${R}FDT-PLT-RT-1-261125_Report_template.pdf`,
        editableTemplateUrl: `${R}FDT-PLT-RT-1-261125_Report_template.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: false,
      }),
      makeDoc({
        docId: 'plt-fqs09',
        testCode: 'PLT',
        category: 'daily_record',
        formCode: 'FQS09-FDT-PLT',
        revision: 'Current',
        titleZh: '現場每日紀錄表',
        titleEn: 'Daily Site Record',
        publicPreviewUrl: `${F}FQS09-FDT-PLT_Daily_Record.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: false,
      }),
      makeDoc({
        docId: 'plt-we-calc-261125',
        testCode: 'PLT',
        category: 'supporting_ref',
        formCode: 'PLT Loading & We Calc',
        revision: '261125',
        titleZh: '荷載編程及自重 We 計算表',
        titleEn: 'Loading Schedule & We Calculator',
        publicPreviewUrl: `${W}PLT_Loading_Schedule_and_We_Calculator_261125.pdf`,
        editableTemplateUrl: `${W}PLT_Loading_Schedule_and_We_Calculator_261125.xlsx`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: false,
      }),
      makeDoc({
        docId: 'plt-cad-revc-a1',
        testCode: 'PLT',
        category: 'supporting_ref',
        formCode: 'PLT Setup CAD Rev C',
        revision: 'A1 r4 · 261128',
        titleZh: '反力架配置圖則 ISO A1',
        titleEn: 'Setup Drawing Rev C A1',
        publicPreviewUrl: `${S}PLT_Setup_CAD_RevC_A1_r4.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: false,
      }),
      makeDoc({
        docId: 'plt-setup-chk-750',
        testCode: 'PLT',
        category: 'supporting_ref',
        formCode: 'PLT Checking 750 kPa',
        revision: '261021',
        titleZh: '750 kPa 反力架結構驗算',
        titleEn: '750 kPa Setup Checking',
        publicPreviewUrl: `${S}PLT_Setup_Checking_750kPa_261021.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: false,
      }),
      makeDoc({
        docId: 'plt-hoklas4',
        testCode: 'PLT',
        category: 'supporting_ref',
        formCode: 'HOKLAS-4-Loading',
        revision: '20241104',
        titleZh: '載荷認證籌備參考',
        titleEn: 'Loading Accreditation Ref',
        publicPreviewUrl: `${SC}HOKLAS-4-Loading-20241104.pdf`,
        serverMissingStatus: 'available_local',
        isAccreditedTest: false,
      }),
    ],
  },
  VC: {
    testCode: 'VC',
    isAccreditedTest: false,
    titleZh: TEST_CODE_META.VC.titleZh,
    titleEn: TEST_CODE_META.VC.titleEn,
    stdRef: TEST_CODE_META.VC.stdRef,
    availabilityNote: '伺服器尚未發行 STP08 / FST08-INC.xlsx / INC-RT.xlsx 官方原檔，僅供參考 PDF，嚴禁自創或錯用 PLT 範本',
    docs: [
      makeDoc({
        docId: 'vc-fqs08-ref',
        testCode: 'VC',
        category: 'order_form',
        formCode: 'FQS08-INC',
        revision: 'Reference PDF',
        titleZh: '測試委託單參考 PDF',
        titleEn: 'Test Order Form Reference',
        publicPreviewUrl: `${F}FQS08-INC_Test_Order_Form.pdf`,
        serverMissingStatus: 'draft_pending',
        isAccreditedTest: false,
        note: '伺服器暫無可編輯原檔',
      }),
      makeDoc({
        docId: 'vc-hoklas5-ref',
        testCode: 'VC',
        category: 'stp',
        formCode: 'HOKLAS-5',
        revision: '20241104',
        titleZh: '垂直度認證規劃參考 · 待發 STP08',
        titleEn: 'Verticality Ref · STP08 Pending',
        publicPreviewUrl: `${SC}HOKLAS-5-Verticalitycheck-20241104.pdf`,
        serverMissingStatus: 'pending_vm_pull',
        isAccreditedTest: false,
        note: '伺服器尚未發行正式 STP08-INC',
      }),
      makeDoc({
        docId: 'vc-fst08-ref',
        testCode: 'VC',
        category: 'worksheet',
        formCode: 'FST08-INC',
        revision: 'Pending Official .xlsx',
        titleZh: '現場工作紙參考 PDF · 暫無官方 .xlsx',
        titleEn: 'Worksheet Reference · No Official .xlsx',
        publicPreviewUrl: `${W}FST08-INC_Worksheet_template.pdf`,
        editableTemplateUrl: undefined,
        serverMissingStatus: 'pending_vm_pull',
        isAccreditedTest: false,
        note: '嚴禁錯用 PLT 範本，待公司發行官方 FST08-INC.xlsx',
      }),
      makeDoc({
        docId: 'vc-inc-rt-ref',
        testCode: 'VC',
        category: 'formal_report',
        formCode: 'INC-RT',
        revision: 'Pending Official .xlsx',
        titleZh: '正式報告參考 PDF · 暫無官方原檔',
        titleEn: 'Report Reference · No Official Editable',
        publicPreviewUrl: `${R}INC-RT_Report_template.pdf`,
        editableTemplateUrl: undefined,
        serverMissingStatus: 'pending_vm_pull',
        isAccreditedTest: false,
        note: '待公司發行官方 INC-RT 可編輯主範本',
      }),
      makeDoc({
        docId: 'vc-fqs09-ref',
        testCode: 'VC',
        category: 'daily_record',
        formCode: 'FQS09-INC',
        revision: 'Reference PDF',
        titleZh: '現場每日紀錄參考 PDF',
        titleEn: 'Daily Record Reference',
        publicPreviewUrl: `${F}FQS09-INC_Daily_Record.pdf`,
        serverMissingStatus: 'pending_vm_pull',
        isAccreditedTest: false,
      }),
    ],
  },
};

const SCOPE_PATTERNS: Array<{ code: TestCode; re: RegExp }> = [
  { code: 'KD', re: /\bKD\b|Koden|TM3|Echo\s*Sounder/i },
  { code: 'SO', re: /\bSO\b|Sonic|D6760|\bCSL\b|Crosshole/i },
  { code: 'FC', re: /\bFC\b|Flow\s*Cone|C939/i },
  { code: 'BL', re: /\bBL\b|Bleed|C940|Expansion/i },
  { code: 'PO', re: /\bPO\b|Point\s*Load|D5731/i },
  { code: 'PLT', re: /\bPLT\b|Plate\s*Load/i },
  { code: 'VC', re: /\bVC\b|Verticality|Inclinom|PeeWee|Devishot/i },
];

export function resolveJobSelectedTests(
  job: Pick<JobItem, 'no' | 'scope' | 'selectedTestItems' | 'testPlans'>,
  calcRecords?: Array<Pick<FieldCalcRecord, 'jobNo' | 'stpCode'>>
): TestCode[] {
  const validSet = new Set<string>(ALL_TEST_CODES);

  if (Array.isArray(job.selectedTestItems)) {
    const picked = new Set<TestCode>();
    for (const raw of job.selectedTestItems) {
      const up = String(raw || '').trim().toUpperCase();
      if (validSet.has(up)) picked.add(up as TestCode);
    }
    return ALL_TEST_CODES.filter((c) => picked.has(c));
  }

  if (Array.isArray(job.testPlans) && job.testPlans.length > 0) {
    const picked = new Set<TestCode>();
    for (const p of job.testPlans) {
      const up = String(p.testCode || '').trim().toUpperCase();
      if (p.enabled !== false && validSet.has(up)) picked.add(up as TestCode);
    }
    return ALL_TEST_CODES.filter((c) => picked.has(c));
  }

  const inferred = new Set<TestCode>();
  const scopeText = job.scope || '';
  for (const rule of SCOPE_PATTERNS) {
    if (rule.re.test(scopeText)) inferred.add(rule.code);
  }
  if (calcRecords && job.no) {
    for (const rec of calcRecords) {
      if (rec.jobNo === job.no) {
        const up = String(rec.stpCode || '').trim().toUpperCase();
        if (validSet.has(up)) inferred.add(up as TestCode);
      }
    }
  }
  return ALL_TEST_CODES.filter((c) => inferred.has(c));
}
