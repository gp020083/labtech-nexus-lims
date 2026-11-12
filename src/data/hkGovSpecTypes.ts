export type GovDeptId = 'CEDD' | 'ASD' | 'HOUSING' | 'BD';

export interface GovDeptMetric {
  label: string;
  labelEn?: string;
  value: string;
  valueEn?: string;
  tone?: 'brand' | 'emerald' | 'amber' | 'rose' | 'violet';
}

export interface GovDeptCriterion {
  dept: GovDeptId;
  clauseZh: string;
  clauseEn: string;
  criteriaZh: string;
  criteriaEn: string;
  keyLimitBadge: string;
  keyLimitBadgeEn?: string;
  highlightBadge?: string;
  highlightBadgeEn?: string;
  metrics?: GovDeptMetric[];
}

export type DeptRequirement = GovDeptCriterion;

export interface GovTestSpecItem {
  id: string;
  stpCode?: string;
  calcId?: 'bleeding' | 'flowcone' | 'koden' | 'sonic' | 'pointload' | 'plt' | 'inclinometer';
  emoji: string;
  titleZh: string;
  titleEn: string;
  testStd: string;
  summaryZh: string;
  summaryEn: string;
  depts: Record<GovDeptId, GovDeptCriterion>;
}

export interface GovDeptMeta {
  id: GovDeptId;
  short: string;
  editionTag: string;
  editionTagEn: string;
  fullZh: string;
  fullEn: string;
  badgeCls: string;
}

export const GOV_DEPTS: GovDeptMeta[] = [
  {
    id: 'CEDD',
    short: 'CEDD',
    editionTag: 'GS 2020 Ed. · 2024修訂',
    editionTagEn: 'GS 2020 Ed. · 2024 Amd.',
    fullZh: 'CEDD 土木工程拓展署 · GS 2020 Ed. · 2024修訂',
    fullEn: 'CEDD · GS for Civil Eng. Works 2020 Ed. w/ 2024 Amendments',
    badgeCls: 'bg-sky-100 text-sky-900 border-sky-200',
  },
  {
    id: 'ASD',
    short: 'ASD',
    editionTag: 'ArchSD GS 2022 Ed.',
    editionTagEn: 'ArchSD GS 2022 Ed.',
    fullZh: 'ASD 建築署 · ArchSD GS Building 2022 Ed.',
    fullEn: 'ASD / ArchSD · GS for Building 2022 Ed.',
    badgeCls: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  },
  {
    id: 'HOUSING',
    short: 'Housing',
    editionTag: 'HA GS 2024 & Piling',
    editionTagEn: 'HA GS 2024 & Piling',
    fullZh: 'Housing 房屋署 · HA GS 2024 & Piling Spec',
    fullEn: 'Housing Authority · HA GS 2024 & Piling Spec',
    badgeCls: 'bg-amber-100 text-amber-900 border-amber-200',
  },
  {
    id: 'BD',
    short: 'BD',
    editionTag: 'CoP 2017 · 2024 Ed.',
    editionTagEn: 'CoP 2017 · 2024 Ed.',
    fullZh: 'BD 屋宇署 · CoP Foundations 2017 · 2024 Ed.',
    fullEn: 'BD · CoP for Foundations 2017 · 2024 Edition',
    badgeCls: 'bg-violet-100 text-violet-900 border-violet-200',
  },
];

export const HK_GOV_DEPTS = GOV_DEPTS;

export interface BdRockCategoryRow {
  cat: string;
  grade: string;
  gradeEn: string;
  tcr: string;
  is50: string;
  is50En: string;
  ucs: string;
  ucsEn: string;
  qa: string;
}

export const BD_ROCK_TABLE_2_1: BdRockCategoryRow[] = [
  {
    cat: 'Cat 1(a)',
    grade: 'Grade I · 新鮮岩石',
    gradeEn: 'Grade I · Fresh Rock',
    tcr: '100%',
    is50: '≥ 3.0 MPa',
    is50En: '≥ 3.0 MPa',
    ucs: '≥ 75 MPa',
    ucsEn: '≥ 75 MPa',
    qa: '10,000 kPa',
  },
  {
    cat: 'Cat 1(b)',
    grade: 'Grade II 或以上',
    gradeEn: 'Grade II or better',
    tcr: '> 95%',
    is50: '≥ 2.0 MPa',
    is50En: '≥ 2.0 MPa',
    ucs: '≥ 50 MPa',
    ucsEn: '≥ 50 MPa',
    qa: '7,500 kPa',
  },
  {
    cat: 'Cat 1(c)',
    grade: 'Grade III 或以上',
    gradeEn: 'Grade III or better',
    tcr: '> 85%',
    is50: '≥ 1.0 MPa',
    is50En: '≥ 1.0 MPa',
    ucs: '≥ 25 MPa',
    ucsEn: '≥ 25 MPa',
    qa: '5,000 kPa',
  },
  {
    cat: 'Cat 1(d)',
    grade: 'Grade III 或以上 · 優於 IV',
    gradeEn: 'Grade III or better · Better than IV',
    tcr: '> 50%',
    is50: '表內不設下限 · STP06 適用 UCS > 15 MPa',
    is50En: 'Not specified in Table · STP06 applies to UCS > 15 MPa',
    ucs: '表內不設下限',
    ucsEn: 'Not specified in Table',
    qa: '3,000 kPa',
  },
];
