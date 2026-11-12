import {
  TestMethodItem,
  JobItem,
  CalendarEvent,
  EquipmentItem,
  EquipmentLoanRecord,
} from '../types';

export const DOC_TYPE_EN_MAP: Record<string, string> = {
  '受控 STP PDF': 'Controlled STP PDF',
  '空白 Worksheet PDF': 'Blank Worksheet PDF',
  '空白工作紙 PDF': 'Blank Worksheet PDF',
  '空白 Worksheet XLSX': 'Blank Worksheet XLSX',
  '空白 Worksheet XLS': 'Blank Worksheet XLS',
  '正式報告範本 PDF': 'Formal Report Template PDF',
  '正式報告主範本 PDF': 'Master Report Template PDF',
  '測試委託單': 'Test Order Form',
  '測試委託單 PDF': 'Test Order Form PDF',
  '現場每日紀錄': 'Daily Site Record',
  '現場每日紀錄 PDF': 'Daily Site Record PDF',
  '排程表 PDF': 'Schedule PDF',
  'FQS08 委託單': 'Test Order Form',
  'FQS08 委託單 PDF': 'Test Order Form PDF',
  'FQS09 每日紀錄': 'Daily Site Record',
  'FQS09 每日紀錄 PDF': 'Daily Site Record PDF',
  'FQS09 日報表 PDF': 'Daily Site Record PDF',
  '操作指南 PDF': 'Field Guide PDF',
  '同軸度核查表': 'Coaxial Check Sheet',
  '同軸度核查表 PDF': 'Coaxial Check Sheet PDF',
  '750 kPa 反力架結構驗算': '750 kPa Setup Calculation',
  '750 kPa 反力架結構驗算 PDF': '750 kPa Setup Check PDF',
  'HOKLAS 載荷認證範疇及進度 PDF': 'HOKLAS Load Test Scope & Progress PDF',
  'HOKLAS 垂直度認證範疇及進度 PDF': 'HOKLAS Verticality Scope & Progress PDF',
  'Draft STP PDF': 'Draft STP PDF',
  'Draft STP PDF (25p)': 'Draft STP PDF · 25p',
  '參考文件 PDF': 'Reference PDF',
  '會議記錄 PDF': 'Meeting Minutes PDF',
  '培訓排程 PDF': 'Training Schedule PDF',
  'PDF 排程表': 'Schedule PDF',
  'PDF 進度表': 'Progress PDF',
  'PDF 月報': 'Monthly Summary PDF',
  'PDF 簡報': 'Presentation PDF',
  'PDF 總表': 'Register PDF',
  '現場完成紀錄 / 相片': 'Completed Field Record / Photo',
  '簽到表': 'Attendance Sheet',
  '考核表': 'Assessment Checklist',
  'worksheet_template': 'Worksheet PDF',
  'order_form': 'Test Order Form PDF',
};

const HELPER_NAME_EN_MAP: Record<string, string> = {
  '楊敬全': 'Yeung King Chuen',
  '羅錦有': 'Lo Kam Yau',
  '成敏光': 'Shing Man Kwong',
};

export const STP_EN_MAP: Record<
  string,
  { stpRev?: string; keyParams: string[]; versionNotes: Record<string, { ver?: string; note: string }> }
> = {
  KD: {
    keyParams: [
      'Measure borehole verticality and diameter profiles along orthogonal X-X and Y-Y axes per HKCI TM3 Issue 2 (2024).',
      'Verify borehole plumbed depth via weighted tape LT-MT-06 against ultrasonic chart depth difference T within 1% or 0.3 m limit.',
      'Perform centralizer zero-offset check and read ultrasonic profile charts using calibrated digital calipers LT-DC-01/03.',
      'Convert chart readings via horizontal scale factor SH where L = Δr × SH and verify borehole diameter and verticality tolerances.',
    ],
    versionNotes: {
      'STP02-FDT-TM3 rev 7': { note: 'Current controlled edition aligned with HKCI TM3 Issue 2 (2024)' },
      'STP02-FDT-TM3 rev 6': { note: 'Superseded & archived — strictly prohibited for site testing or audit' },
      'STP02-FDT-TM3 rev 5': { note: 'Superseded · Obsolete' },
    },
  },
  SO: {
    keyParams: [
      'Fill access tubes completely with clean water free of air bubbles, verify tube water temperature is 0–30 °C, and check tube depth and spacing via weighted tape.',
      'Monitor synchronous probe pulling time with calibrated stopwatch LT-TD-01 so pulling speed stays ≤ 0.5 m/s and meets Min Pulling Time = L / 0.5 s.',
      'Record First Arrival Time FAT, equivalent wave speed m/s, and relative energy attenuation curves across all tube-pair profiles.',
      'Verify PDI CHAMP-Q main unit LT-CA-01, depth encoders LT-DE-01~04, stopwatch LT-TD-01, and thermometers hold valid calibration.',
    ],
    versionNotes: {
      'STP03-FDT-D6760 Rev. 3': { note: 'HOKLAS 298 current controlled edition — added 0–30 °C tube water temp check and LT-TD-01 min pulling time control' },
      'STP03-FDT-D6760 rev 2': { note: 'Archived & obsolete — superseded by Rev. 3' },
      'STP03-FDT-D6760 rev 1': { note: 'Superseded · Obsolete' },
    },
  },
  FC: {
    keyParams: [
      'Verify standard water efflux time using 1725 ± 5 mL clean water prior to testing; reading shall be 8.0 ± 0.2 s.',
      'Record ambient temperature and grout sample temperature at 23.0 ± 2.0 °C using calibrated digital thermometers LT-TM-01/02.',
      'Commence test within 1 min of sampling; two consecutive efflux readings shall differ by ≤ 1.8 s per ASTM C939 repeatability, reported to nearest 0.2 s.',
    ],
    versionNotes: {
      'STP05-GTT-C939 rev 2': { note: 'HOKLAS 298 accredited current controlled edition' },
      'STP05-GTT-C939 rev 1': { note: 'Superseded · Obsolete' },
    },
  },
  BL: {
    keyParams: [
      'Pour 800 ± 10 mL freshly mixed grout into calibrated 1000 mL graduated cylinder LT-GMC / LT-PMC, cover against evaporation, and set on a vibration-free level surface.',
      'Record total volume V2 and upper grout surface Vg at 15, 30, 45, and 60 min, then hourly until 3 hours or 24-hour stabilization.',
      'Calculate Grout Expansion %, Free Expansion %, and decanted Final Bleeding %, rounded to the nearest 0.2%.',
    ],
    versionNotes: {
      'STP04-GTT-C940 rev 2': { note: 'HOKLAS 298 current controlled edition — paired with FST04 rev 3 worksheet' },
      'STP04-GTT-C940 rev 1': { note: 'Superseded · Obsolete' },
    },
  },
  PO: {
    keyParams: [
      "HOKLAS 298 accredited scope covers Diametral and Axial rock core tests only; measure specimen dimensions D, W, and D' using calibrated digital calipers LT-DC-01/03.",
      'Inspect 60° spherically truncated conical platens LT-PL-01~04 for tip wear and coaxial alignment d_max − d_min < 0.20 mm prior to testing.',
      'Apply steady loading so failure occurs within 10–60 s; reject chip-only invalid failure modes and compute size-corrected index Is(50).',
    ],
    versionNotes: {
      'STP06-RKT-D5731 rev 2': { note: 'HOKLAS 298 current controlled edition — Diametral & Axial rock core tests only' },
      'STP06-RKT-D5731 rev 1': { note: 'Superseded · Obsolete' },
    },
  },
  PLT: {
    keyParams: [
      'Assemble 750 kPa kentledge reaction system using 5 blocks of 2250×750×750 mm with UC 305×305×97 steel beams, hydraulic jack, and Load Cell concentrically and plumb.',
      'Mount 4 calibrated 0.01 mm resolution dial gauges symmetrically on an independent reference beam with supports ≥ 2.5B from plate edge under weather shelter.',
      'Execute 3-Cycle loading/unloading 1.0W → 2.0W → 3.0W in 0.5W increments; hold each stage ≥ 10 min until settlement change < 0.05 mm / 10 min, and maintain 3.0W peak load ≥ 72 hours.',
      'Verify maximum settlement Smax ≤ 0.15B and evaluate soil modulus of elasticity Es in accordance with BD CoP Cl. 8.2(2).',
    ],
    versionNotes: {
      'STP07-PLT Issue 0 Draft': { note: 'Includes test order form, daily site record, FST07 worksheet, master report template & 750 kPa setup calculation PDF' },
      'STP07-PLT Issue 0 (Draft)': { note: 'Includes test order form, daily site record, FST07 worksheet, master report template & 750 kPa setup calculation PDF' },
    },
  },
  VC: {
    stpRev: 'In Preparation',
    keyParams: [
      'Survey upward from borehole bottom at 0.5 m / 1.0 m intervals along casing grooves; record biaxial A0 / B0 pass followed by 180°-rotated A180 / B180 pass, or PeeWee / Devishot tilt and magnetic azimuth.',
      'Verify biaxial Checksum = A0 + A180 and B0 + B180 stability to eliminate probe zero-bias drift.',
      'Compute cumulative lateral offsets ΔX, ΔY, resultant deviation R = √(ΔX² + ΔY²), and verticality ratio 1:N against ≤ 1:75 or ≤ 1:100 acceptance limits.',
    ],
    versionNotes: {
      'STP08-INC 籌備版': { ver: 'STP08-INC · In Prep', note: 'Prepared under HOKLAS-5 verticality accreditation plan — targeting 2027 Q2 HOKLAS application' },
    },
  },
};

export const JOB_EN_MAP: Record<string, { shortName: string; mapAddress: string; remark: string }> = {
  LT0002: {
    shortName: 'PolyU House of Innovation',
    mapAddress: 'HKPolyU Campus, 11 Yuk Choi Rd, Hung Hom, Kowloon',
    remark: 'Ongoing Grout Flow Cone & Bleeding tests since Oct 2026; target completion late Dec 2026.',
  },
  LT0004: {
    shortName: 'Sandy Ridge Data Cluster',
    mapAddress: 'Lot No. 953 in D.D. 89, Sha Ling Rd, Sandy Ridge, NT',
    remark: 'Point Load Strength Index testing on 17 rock core samples · PO-260004.',
  },
  LT0006: {
    shortName: 'Shek Kip Mei / Tai Hang Sai',
    mapAddress: 'Woh Chai St / Tai Hang Sai Site, Shek Kip Mei, Kowloon · NKIL 6654',
    remark: 'Scheduled Crosshole Sonic Logging SO and Koden Ultrasonic Echo Sounder KD tests.',
  },
  LT0003: {
    shortName: 'Long Bin Phase 2, Yuen Long',
    mapAddress: 'Castle Peak Rd - Ping Shan, Long Bin Public Housing Phase 2, Yuen Long, NT',
    remark: 'Public housing foundation rock core Point Load strength testing.',
  },
  LT0005: {
    shortName: 'Kwu Tung North Area 29 Complex',
    mapAddress: 'Area 29, Kwu Tung North NDA, Sheung Shui, NT',
    remark: 'ArchSD Contract SS R501 foundation rock Point Load testing.',
  },
  'SO-LCK': {
    shortName: 'Lai Chi Kok Reception Centre',
    mapAddress: '5 Butterfly Valley Rd, Lai Chi Kok, Kowloon',
    remark: 'Shui On Construction crosshole sonic logging & field operator training site.',
  },
  LT0001: {
    shortName: 'Shantung St, Mong Kok · KIL11295',
    mapAddress: 'Junction of Shantung St & Thistle St, Mong Kok, Kowloon · KIL 11295',
    remark: 'Completed C1BP1 Koden test and issued HOKLAS endorsed report on 2026-07-08.',
  },
  'KW-STS': {
    shortName: 'Shing Tak St, Ma Tau Chung',
    mapAddress: 'Shing Tak St Redevelopment Site, Ma Tau Chung, Kowloon · KIL 11290',
    remark: 'Completed SO-260001, FC-260001~03, and BL-260001~03 test reports.',
  },
  TLT0003: {
    shortName: 'ASD 207GK Foundation Tender',
    mapAddress: 'ArchSD Programme 207GK Sites, Hong Kong',
    remark: 'Submitted Koden & Sonic testing tender proposal; pending award.',
  },
};

export const LOAN_EN_MAP: Record<string, { siteLocation?: string; remark: string; returnRemark?: string }> = {
  'LN-261101': { remark: 'Dispatched to PolyU DGP0104 site for Grout Flow Cone testing' },
  'LN-261102': { remark: 'Graduated cylinder for Grout Bleeding & Expansion site test' },
  'LN-261029': { remark: 'EBP06 Sonic Logging · SO-260005 field test & training', returnRemark: 'Test completed; probe cables cleaned and returned to cabinet' },
  'LN-261104': { remark: 'Sandy Ridge PO-260004 · 17 rock cores Point Load testing', returnRemark: 'Testing completed; 60° conical platens verified intact and returned' },
  'LN-261031': { siteLocation: 'Depot Testing Yard', remark: 'Plate Load Test reaction frame assembly & initial training drill', returnRemark: 'Verified normal operation; returned to Office instrument room' },
};

export const EVENT_EN_MAP: Record<string, { title: string; site: string; notes: string }> = {
  'ev-260225-kd-aud': { title: 'HOKLAS Koden Ultrasonic Borehole On-Site Audit', site: 'Shing Tak Street · Ma Tau Chung KIL11290', notes: 'Completed HOKLAS reassessment audit per STP02-FDT-TM3 rev 7 & HKCI TM3 Issue 2 (2024).' },
  'ev-260225-piling-mtg': { title: 'Piling Dept Bimonthly Meeting · Feb 2026 Update', site: '8/F Office Conference Room', notes: '04.3 Piling Meeting: Reviewed staffing plan, Koden reassessment, and Crosshole Sonic & Flow Cone preparation progress.' },
  'ev-260306-mtg-10': { title: '10th Labtech Internal Meeting · Minutes 10', site: '8/F Office Conference Room', notes: '04.1 Internal Meeting: 10th regular internal meeting held 10:00–11:30 at 8/F Conference Room.' },
  'ev-260320-sts-fc': { title: 'Shing Tak St BP01 Site Test · FC-260001 / BL-260001', site: 'Shing Tak Street · Ma Tau Chung KIL11290', notes: 'Completed BP01 grout Flow Cone & Bleeding tests and issued formal report on 2026-03-24.' },
  'ev-260323-sts-so': { title: 'Shing Tak St BP01 Crosshole Sonic Test · SO-260001', site: 'Shing Tak Street · Ma Tau Chung KIL11290', notes: 'Completed BP01 Crosshole Sonic Logging test SO-260001 and report preparation training.' },
  'ev-260409-mtg-11': { title: '11th Labtech Internal Meeting · Minutes 11', site: '8/F Office Conference Room', notes: '04.1 Internal Meeting: 11th regular meeting preparing late-April HOKLAS scope extension on-site audits.' },
  'ev-260421-lck-so': { title: 'Lai Chi Kok SBP03 Crosshole Sonic Test · SO-260002', site: 'Lai Chi Kok Reception Centre', notes: 'Shui On Construction LCK Reception Centre SBP03 Crosshole Sonic test and pre-audit rehearsal.' },
  'ev-260422-hoklas-so': { title: 'HOKLAS Extension Audit — Sonic SO-260003 & Point Load PO-260001', site: 'Lai Chi Kok Reception Centre & Head Office', notes: 'HKAS assessment team witnessed ASTM D6760 Crosshole Sonic Logging on SBP03 and ASTM D5731 Point Load testing.' },
  'ev-260423-hoklas-fc': { title: 'HOKLAS Extension Audit — Flow Cone & Bleeding FC/BL-260002 & Point Load PO-260002', site: 'Shing Tak Street KIL11290 & Lai Chi Kok', notes: 'On-site HKAS audit for ASTM C939 / C940 at Shing Tak St BP01 and PO-260002 assessment specimens.' },
  'ev-260429-sts-fc': { title: 'Shing Tak St P25 Site Test · FC-260003 / BL-260003', site: 'Shing Tak Street · Ma Tau Chung KIL11290', notes: 'Completed P25 grout Flow Cone & Bleeding tests and dispatched formal report on 2026-05-05.' },
  'ev-260504-mtg-12': { title: '12th Labtech Internal Meeting · Minutes 12', site: '8/F Office Conference Room', notes: '04.1 Internal Meeting: 12th regular meeting reviewing post-audit actions and InterLab comparison tests.' },
  'ev-260507-lck-so': { title: 'Lai Chi Kok SBP03 / SBP14 InterLab Sonic Test · SO-260004', site: 'Lai Chi Kok Reception Centre', notes: 'Completed SBP03 & SBP14 Crosshole Sonic Logging interlaboratory comparison test SO-260004.' },
  'ev-260513-piling-mtg': { title: 'Piling Dept Bimonthly Meeting · May 2026 Update', site: '8/F Office Conference Room', notes: '04.3 Piling Meeting: Reported May testing operations and HOKLAS accreditation progress.' },
  'ev-260608-mtg-13': { title: '13th Labtech Internal Meeting · Minutes 13', site: '8/F Office Conference Room', notes: '04.1 Internal Meeting: 13th regular internal meeting held 10:00–11:30 at 8/F Conference Room.' },
  'ev-260623-mk-kd': { title: 'Shantung St KIL11295 Koden Site Training & Mobilization · LT0001', site: 'Shantung Street / Thistle Street, Mong Kok', notes: 'On-site Koden DM-604RR operational training and LT0001 site preparation at Mong Kok.' },
  'ev-260706-mtg-14': { title: '14th Labtech Internal Meeting · Minutes 14', site: '8/F Office Conference Room', notes: '04.1 Internal Meeting: 14th regular internal meeting held 10:00–11:30 at 8/F Conference Room.' },
  'ev-260708-mk-kd': { title: 'Shantung St KIL11295 Pile C1BP1 Koden Test · KD-260001', site: 'Shantung Street / Thistle Street, Mong Kok', notes: 'Everest Engineering C1BP1 bored pile Koden test completed with HOKLAS report issued same day.' },
  'ev-260722-piling-mtg': { title: 'Piling Dept Bimonthly Meeting · Jul 2026 Update', site: '8/F Office Conference Room', notes: '04.3 Piling Meeting: Reviewed Koden maintenance status and upcoming project mobilization.' },
  'ev-260727-hoklas-cert': { title: 'HOKLAS 298 Updated Scope of Accreditation Issued · KD / SO / FC / BL / PO', site: 'Labtech HQ · HOKLAS Reg. No. 298', notes: 'HKAS officially issued updated HOKLAS 298 Scope of Accreditation covering all 5 accredited tests.' },
  'ev-260803-mtg-15': { title: '15th Labtech Internal Meeting · Minutes 15', site: '8/F Office Conference Room', notes: '04.1 Internal Meeting: 15th regular meeting establishing the standardized Labtech Server folder structure.' },
  'ev-260806-po-pt': { title: 'Point Load Proficiency Test · PO-260003', site: 'Lai Chi Kok Testing Room', notes: 'Completed HOKLAS Point Load Strength Index proficiency testing specimen PO-260003.' },
  'ev-260907-mtg-16': { title: '16th Labtech Internal Meeting · Minutes 16', site: '8/F Office Conference Room', notes: '04.1 Internal Meeting: 16th regular meeting reviewing Plate Load equipment list and Q4 training schedule.' },
  'ev-261003-fc': { title: 'Flow Cone & Bleeding Training · DGP0104', site: 'DGP0104 · PolyU Hung Hom', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: DGP0104 | Trainer: Jeff Lai | Operator: Zoe Chiu.' },
  'ev-261005-fc': { title: 'PolyU DGP0104 Site Testing · FC/BL-260004~06', site: 'PolyU Hung Hom · DGP0104', notes: 'Completed initial PolyU DGP0104 grout Flow Cone & Bleeding reports batch 20261005.' },
  'ev-261005-mtg-17': { title: '17th Labtech Internal Meeting · Minutes 17', site: '8/F Office Conference Room', notes: '04.1 Internal Meeting: 17th regular meeting reviewing draft Plate Load STP and V-Check scope expansion.' },
  'ev-261010-po': { title: 'Point Load Practical Training · Depot', site: 'Depot Testing Yard', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Depot | Trainer: Peter Chu | Operators: Peter Chu, Kim, Law Cheuk Yin.' },
  'ev-261010-so-fl': { title: 'Fanling Area 48 Sonic Logging Site Test & Report Training', site: 'Fanling Area 48 Site', notes: '08:00–12:00 field Crosshole Sonic test; 13:00–18:00 data processing & report compilation training.' },
  'ev-261012-job-reg': { title: 'New Project Registration LT0003~05 & Equipment Inventory Update', site: 'Labtech HQ & Project Sites', notes: 'Updated Job Register LT0003~LT0005, Training Schedule 20261012.pdf, and Equipment Inventory List 261012.pdf.' },
  'ev-261013-fc': { title: 'Flow Cone & Bleeding Training & Site Test · DGP0104', site: 'DGP0104 · PolyU Hung Hom', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: DGP0104 | Trainer: Jeff Lai; completed FC/BL-260007~08 same day.' },
  'ev-261016-fc': { title: 'PolyU DGP0104 Site Testing · FC/BL-260009~10', site: 'PolyU Hung Hom · DGP0104', notes: 'PolyU House of Innovation Grout Curtain routine Flow Cone & Bleeding testing · Batch 20261016.' },
  'ev-261021-mtg': { title: 'Piling Dept Meeting, LT Progress Review & 750 kPa PLT Setup Check', site: 'Labtech HQ Conference Room', notes: 'Reviewed Oct project/training summary, registered Shek Kip Mei NKIL 6654 LT0006, and verified 750 kPa PLT reaction frame calculation.' },
  'ev-261022-fc': { title: 'Flow Cone & Bleeding Training & Site Test · DGP0104', site: 'DGP0104 · PolyU Hung Hom', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: DGP0104 | Trainer: Jeff Lai; completed FC/BL-260011~12 same day.' },
  'ev-261024-fc': { title: 'PolyU DGP0104 Site Testing · FC/BL-260013~14', site: 'PolyU Hung Hom · DGP0104', notes: 'Completed PolyU DGP0104 Batch 20261024 Grout Flow Cone & Bleeding field tests.' },
  'ev-261028-fc': { title: 'PolyU DGP0104 Site Testing · FC/BL-260015~16', site: 'PolyU Hung Hom · DGP0104', notes: 'Completed PolyU DGP0104 Batch 20261028 Grout Flow Cone & Bleeding field tests.' },
  'ev-261028-vcheck': { title: 'Verticality Check · Inclinometer V-Check Field Trial', site: 'Depot / Trial Testing Yard', notes: 'Per 18th Internal Meeting Minutes 18 Item 1.5.3: Completed V-Check inclinometer field trial.' },
  'ev-261029-so': { title: 'Sonic Logging Training & Site Test · LCK Reception Centre', site: 'LCK Reception Centre', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: LCK Reception Centre | Trainer: Ben; completed SO-260005 EBP06.' },
  'ev-261030-fc': { title: 'Flow Cone & Bleeding Training & Site Test · DGP0104', site: 'DGP0104 · PolyU Hung Hom', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: DGP0104 | Trainer: Jeff Lai; completed FC/BL-260017~18.' },
  'ev-261031-plt': { title: 'Plate Load Test Reaction Frame Setup & Training', site: 'Depot / Lung Tin Tsuen', notes: '750 kPa kentledge reaction frame, Load Cell, and 4 symmetrical Dial Gauges setup drill.' },
  'ev-261104-fc': { title: 'Flow Cone & Bleeding Practical Training · DGP0104', site: 'DGP0104 · PolyU Hung Hom', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: DGP0104 | Trainer: Jeff Lai | Operator: Zoe Chiu.' },
  'ev-261105-so': { title: 'Sonic Logging Practical Training · LCK', site: 'Lai Chi Kok Reception Centre', notes: 'CHAMP-Q synchronous probe pulling speed control and anomaly waveform interpretation.' },
  'ev-261105-po': { title: 'Sandy Ridge PO-260004 Rock Testing · 17 Cores', site: 'Sandy Ridge / Lab Testing Room', notes: 'Point Load Strength Index Is(50) testing for 17 DrilTech rock core specimens.' },
  'ev-261106-fc': { title: 'Flow Cone & Bleeding Site Training · DGP0104', site: 'DGP0104 · PolyU Hung Hom', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: DGP0104 | Trainer: Jeff Lai | Operator: Zoe Chiu.' },
  'ev-261107-plt': { title: 'Plate Load Test 3-Cycle Loading Drill', site: 'Depot / Lung Tin Tsuen', notes: 'Practice 0.5W staged loading increments and 10-min settlement stability criterion < 0.05 mm.' },
  'ev-261109-fc-site': { title: 'PolyU DGP0104 Grout Testing & Loaned Equipment Return Check · LT-FC-02 / LT-PMC-01', site: 'PolyU Hung Hom · DGP0104', notes: 'PolyU House of Innovation Grout Curtain Flow Cone & Bleeding test and return inspection for LT-FC-02 & LT-PMC-01.' },
  'ev-261109-fc-trn': { title: 'Flow Cone & Bleeding Practical Training · DGP0104', site: 'DGP0104 · PolyU Hung Hom', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: DGP0104 | Trainer: Jeff Lai | Operator: Zoe Chiu.' },
  'ev-261109-mtg-18': { title: '18th Labtech Internal Meeting · Minutes 18', site: '8/F Office Conference Room', notes: '04.1 Internal Meeting: Reviewed LT Progress 20261109.pdf, Nov monthly summary, Feb 2027 reassessment plan, and scheduled next meeting for Dec 7 at 11:00.' },
  'ev-261111-plt': { title: 'Plate Load Training · Lung Tin Tsuen / Cheung Muk Tau / Depot', site: 'Lung Tin Tsuen / Cheung Muk Tau / Depot', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Lung Tin Tsuen / Cheung Muk Tau / Depot | Trainer: Ben | Operators: Ben, Brian.' },
  'ev-261112-so': { title: 'Sonic Logging Field Training · LCK Reception Centre', site: 'LCK Reception Centre', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: LCK Reception Centre | Trainer: Ben | Operators: Ben, Brian.' },
  'ev-261114-po': { title: 'Point Load Scheduled Refresher Training · Depot', site: 'Depot Testing Yard', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Depot | Trainer: Peter Chu | Operators: Peter Chu, Kim, Law Cheuk Yin.' },
  'ev-261119-kd': { title: 'Koden Ultrasonic Borehole Training · Session 1', site: 'Lung Tin Tsuen / Tai Hang Sai · NKIL 6654', notes: 'Orthogonal X-X / Y-Y borehole profiling using Koden DM-604RR LT-KM-04 per STP02 rev 7.' },
  'ev-261120-fc': { title: 'Flow Cone & Bleeding Practical Training · DGP0104', site: 'DGP0104 · PolyU Hung Hom', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: DGP0104 | Trainer: Jeff Lai | Operators: Zoe Chiu, Winnie Lai, Moon Chan.' },
  'ev-261126-kd': { title: 'Koden Ultrasonic Borehole Training · Tai Hang Sai', site: 'Tai Hang Sai · NKIL 6654', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Tai Hang Sai | Trainer: Lin Chung Kit | Operators: Lin Chung Kit, Ben, Brian.' },
  'ev-261128-plt': { title: 'Plate Load Instrument & Logging Training · Depot', site: 'Depot Testing Yard', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Depot | Trainer: Ben | Operators: Ben, Brian.' },
  'ev-261201-hoklas-prog': { title: 'LT Progress Dec Milestone — Plate Load & V-Check Quality Docs & HOKLAS Review', site: 'Labtech HQ & Depot', notes: 'Per LT_Progress_20261109.pdf: Review Plate Load Test & Verticality Check Inclinometer order forms, quality documents, calibration, internal training, and InterLab comparison readiness.' },
  'ev-261205-cal': { title: 'Dec Batch External Calibration · 11 Items', site: 'HOKLAS Calibration Lab', notes: 'Dispatch instruments due Dec 18–23: LT-LV-01, LT-TM-01, LT-DC-01/03, LT-MT-06/09/10, LT-DM-01, LT-SR-10~13.' },
  'ev-261207-mtg-19': { title: '19th Labtech Internal Meeting · Scheduled per Minutes 18', site: '8/F Office Conference Room', notes: '04.1 Internal Meeting: Convened at 11:00 on 2026-12-07 at 8/F Conference Room per Minutes 18 Item 6.1.' },
  'ev-261212-po': { title: 'Point Load December Refresher Training · Depot', site: 'Depot Testing Yard', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Depot | Trainer: Peter Chu | Operators: Peter Chu, Kim, Law Cheuk Yin.' },
  'ev-261219-plt': { title: 'Plate Load Pre-Assessment Drill · Depot', site: 'Depot Testing Yard', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Depot | Trainer: Ben | Operators: Ben, Brian.' },
  'ev-261224-kd': { title: 'Koden Site Training · Tai Hang Sai', site: 'Tai Hang Sai · NKIL 6654', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Tai Hang Sai | Trainer: Lin Chung Kit | Operators: Lin Chung Kit, Ben, Brian.' },
  'ev-261231-kd': { title: 'Koden Year-End Site Training · Tai Hang Sai', site: 'Tai Hang Sai · NKIL 6654', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Tai Hang Sai | Trainer: Lin Chung Kit | Operators: Lin Chung Kit, Ben, Brian.' },
  'ev-270107-kd': { title: 'Koden Jan 2027 Refresher Session · Tai Hang Sai', site: 'Tai Hang Sai · NKIL 6654', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Tai Hang Sai | Trainer: Lin Chung Kit | Operators: Lin Chung Kit, Ben, Brian.' },
  'ev-270109-plt': { title: 'Plate Load Jan Drill & HOKLAS Internal Audit · Depot', site: 'Depot Testing Yard', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Depot | Trainer: Ben | Operators: Ben, Brian.' },
  'ev-270116-po': { title: 'Point Load Jan 2027 Refresher Training · Session 1', site: 'Depot Testing Yard', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Depot | Trainer: Peter Chu | Operators: Peter Chu, Kim, Law Cheuk Yin.' },
  'ev-270121-kd': { title: 'Koden Jan 2027 Refresher Session · Tai Hang Sai', site: 'Tai Hang Sai · NKIL 6654', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Tai Hang Sai | Trainer: Lin Chung Kit | Operators: Lin Chung Kit, Ben, Brian.' },
  'ev-270123-po': { title: 'Point Load Jan 2027 Refresher Training · Session 2', site: 'Depot Testing Yard', notes: 'Training Schedule All Test: 09:00–12:00 Training | Site: Depot | Trainer: Ben | Operators: Peter Chu, Kim, Law Cheuk Yin.' },
  'ev-270128-cal': { title: 'Jan/Feb Batch External Calibration · Load Cell, Dial Gauge & Point Load Tester', site: 'HOKLAS Calibration Lab', notes: 'Dispatch instruments due late Jan / early Feb: LT-LC-01 due 1/28, LT-DG-01 & LT-PL-01~04 due 2/01, LT-PO-02 due 2/05.' },
};

export function localizeDocType(dt: string | undefined, lang: 'zh' | 'en'): string | undefined {
  if (!dt || lang !== 'en') return dt;
  return DOC_TYPE_EN_MAP[dt] || dt;
}

export function localizeTest(t: TestMethodItem, lang: 'zh' | 'en'): TestMethodItem {
  if (lang !== 'en') return t;
  const m = STP_EN_MAP[t.code];
  return {
    ...t,
    stpRev: m?.stpRev || (t.stpRev === '籌備中' ? 'In Preparation' : t.stpRev),
    keyParams: m?.keyParams || t.keyParams,
    qualifiedOperators: t.qualifiedOperators?.map((op) =>
      op.replace('[培訓中]', '[In Training]').replace('[籌備中]', '[In Prep]')
    ),
    versions: (t.versions || []).map((v) => {
      const vm = m?.versionNotes[v.ver];
      const fallbackNote = v.note === '已作廢' ? 'Superseded · Obsolete' : v.note;
      return { ...v, ver: vm?.ver || v.ver, note: vm?.note || fallbackNote };
    }),
    stpFiles: t.stpFiles?.map((f) => ({ ...f, docType: localizeDocType(f.docType, 'en') })),
  };
}

export function localizeJob(j: JobItem, lang: 'zh' | 'en'): JobItem {
  if (lang !== 'en') return j;
  const m = JOB_EN_MAP[j.no];
  return m ? { ...j, shortName: m.shortName, mapAddress: m.mapAddress, remark: m.remark } : j;
}

const SITE_LOCATION_EN_PAIRS: Array<[string, string]> = [
  ['PolyU 紅磡創新樓', 'PolyU House of Innovation'],
  ['沙嶺數據中心園區', 'Sandy Ridge Data Cluster'],
  ['沙嶺數據園區', 'Sandy Ridge Data Cluster'],
  ['沙嶺數據中心', 'Sandy Ridge Data Cluster'],
  ['石硤尾／大坑西', 'Shek Kip Mei / Tai Hang Sai'],
  ['石硤尾 / 大坑西', 'Shek Kip Mei / Tai Hang Sai'],
  ['大坑西／石硤尾', 'Shek Kip Mei / Tai Hang Sai'],
  ['大坑西 / 石硤尾', 'Shek Kip Mei / Tai Hang Sai'],
  ['石硤尾', 'Shek Kip Mei'],
  ['大坑西', 'Tai Hang Sai'],
  ['元朗朗邊二期', 'Long Bin Phase 2, Yuen Long'],
  ['元龍街朗邊二期', 'Long Bin Phase 2, Yuen Long'],
  ['古洞北 29 區聯用大樓', 'Kwu Tung North Area 29 Complex'],
  ['古洞北第 29 區綜合發展', 'Kwu Tung North Area 29 Complex'],
  ['古洞北第29區', 'Kwu Tung North Area 29 Complex'],
  ['古洞北 29 區', 'Kwu Tung North Area 29 Complex'],
  ['荔枝角收押所重建', 'Lai Chi Kok Reception Centre'],
  ['荔枝角收押所', 'Lai Chi Kok Reception Centre'],
  ['旺角山東街 KIL11295', 'Shantung St, Mong Kok · KIL11295'],
  ['旺角山東街', 'Shantung St, Mong Kok'],
  ['馬頭涌盛德街 KIL11290', 'Shing Tak St, Ma Tau Chung · KIL11290'],
  ['馬頭涌盛德街', 'Shing Tak St, Ma Tau Chung'],
  ['建築署 207GK 投標項目', 'ASD 207GK Foundation Tender'],
  ['建築署 207GK 地基標書', 'ASD 207GK Foundation Tender'],
  ['樟木頭', 'Cheung Muk Tau'],
  ['龍田村', 'Lung Tin Tsuen'],
  ['粉嶺第 48 區', 'Fanling Area 48'],
  ['粉嶺48區', 'Fanling Area 48'],
  ['地盤現場', 'Project Site'],
  ['Depot 試驗場', 'Depot Testing Yard'],
  ['維修中 / 待檢查', 'Under Maintenance / Check'],
];

export function localizeSiteLocationText(raw: string | undefined, jobNo?: string): string {
  if (!raw) return '';
  let out = raw;
  for (const [zh, en] of SITE_LOCATION_EN_PAIRS) {
    if (out.includes(zh)) {
      out = out.split(zh).join(en);
    }
  }
  // Normalize parenthetical project/contract codes like " (DGP0104)" or "（DGP0104）" -> " · DGP0104"
  out = out.replace(/\s*[（(]([^()（）]+)[)）]/g, ' · $1').replace(/\s*·\s*·\s*/g, ' · ').trim();
  if (/[\u4e00-\u9fff]/.test(out) && jobNo && JOB_EN_MAP[jobNo]) {
    return JOB_EN_MAP[jobNo].shortName;
  }
  return out;
}

export function localizeLoan(ln: EquipmentLoanRecord, lang: 'zh' | 'en'): EquipmentLoanRecord {
  if (lang !== 'en') return ln;
  const m = LOAN_EN_MAP[ln.id];
  const localizedSite = m?.siteLocation || localizeSiteLocationText(ln.siteLocation, ln.jobNo);
  if (!m) return { ...ln, siteLocation: localizedSite };
  return {
    ...ln,
    siteLocation: localizedSite,
    remark: m.remark || ln.remark,
    returnRemark: m.returnRemark || ln.returnRemark,
  };
}

export function localizeEquipment(eq: EquipmentItem, lang: 'zh' | 'en'): EquipmentItem {
  if (lang !== 'en') return eq;
  const lnMap = eq.currentLoan ? LOAN_EN_MAP[eq.currentLoan.loanId] : undefined;
  return {
    ...eq,
    req: eq.req === '12 個月校驗' ? '12-Month Cal' : eq.req,
    loc: localizeSiteLocationText(eq.loc),
    remark:
      eq.remark === '每月內部核查項目' || eq.remark === 'FCC01 每月內檢項目'
        ? 'Monthly In-house Check'
        : eq.remark?.includes('歐美大地倉')
        ? eq.remark.replace('歐美大地倉', 'Earth Products Warehouse')
        : eq.remark,
    currentLoan: eq.currentLoan
      ? {
          ...eq.currentLoan,
          siteLocation:
            lnMap?.siteLocation ||
            localizeSiteLocationText(eq.currentLoan.siteLocation, eq.currentLoan.jobNo),
          remark: lnMap?.remark || eq.currentLoan.remark,
        }
      : null,
  };
}

export function localizeEvent(ev: CalendarEvent, lang: 'zh' | 'en'): CalendarEvent {
  if (lang !== 'en') return ev;
  const m = EVENT_EN_MAP[ev.id];
  const localizedHelpers = ev.helpers?.map((h) => HELPER_NAME_EN_MAP[h] || h);
  const localizedAttachments = ev.attachments?.map((a) => ({
    ...a,
    docType: localizeDocType(a.docType, 'en'),
  }));
  if (m) {
    return {
      ...ev,
      title: m.title,
      site: m.site,
      notes: m.notes,
      helpers: localizedHelpers,
      attachments: localizedAttachments,
    };
  }
  return {
    ...ev,
    title: ev.title?.replace(/\s*實操培訓$/, ' Practical Training'),
    helpers: localizedHelpers,
    attachments: localizedAttachments,
  };
}
