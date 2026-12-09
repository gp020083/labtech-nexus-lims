export interface BilingualText {
  zh: string;
  en: string;
}

export interface TrainingChecklistItem {
  id: string;
  zh: string;
  en: string;
}

export interface TrainingTestModule {
  code: 'KD' | 'SO' | 'FC' | 'BL' | 'PO' | 'PLT' | 'VC';
  titleZh: string;
  titleEn: string;
  minSupervisedRuns: number;
  licensingPathZh: string;
  licensingPathEn: string;
  sopSteps: BilingualText[];
  hoklasRedLines: BilingualText[];
  practicalChecklist: TrainingChecklistItem[];
}

export interface TrainingRefDoc {
  id: string;
  titleZh: string;
  titleEn: string;
  subtitleZh: string;
  subtitleEn: string;
  url: string;
  fileName: string;
}

export const TRAINING_REF_DOCS: TrainingRefDoc[] = [
  {
    id: 'tr-doc-auth',
    titleZh: '合資格操作員及授權簽署人名單',
    titleEn: 'Qualified Operators & Approved Signatories List',
    subtitleZh: '現行 7 項測試之 AS、Op 及見習人員授權總表',
    subtitleEn: 'Current AS, Op & Trainee competence register across 7 tests',
    url: '/server-docs/forms/FQS49_List_of_Qualified_Operator_260323.pdf',
    fileName: 'List_of_Qualified_Operators_260323.pdf',
  },
  {
    id: 'tr-doc-mwi',
    titleZh: '職責說明及人員能力要求',
    titleEn: 'Job Descriptions & Competence Requirements',
    subtitleZh: 'MWI01 rev 4 · 各級人員學歷、訓練及考牌評核準則',
    subtitleEn: 'MWI01 rev 4 · Qualification, training & assessment criteria',
    url: '/server-docs/forms/MWI01_Job_Descriptions_Competence_rev4_260206.pdf',
    fileName: 'MWI01_Job_Descriptions_Competence_rev4_260206.pdf',
  },
  {
    id: 'tr-doc-sched',
    titleZh: '年度技術培訓及評核時間表',
    titleEn: 'Annual Operator Training & Competence Schedule',
    subtitleZh: '內部跟測訓練、見證覆核及 HOKLAS 評核排期',
    subtitleEn: 'Internal supervised training & witness assessment plan',
    url: '/server-docs/schedules/Training_Schedule_20261012.pdf',
    fileName: 'Training_Schedule_20261012.pdf',
  },
  {
    id: 'tr-doc-scope',
    titleZh: 'HOKLAS 298 認可範圍證書',
    titleEn: 'HOKLAS 298 Scope of Accreditation',
    subtitleZh: '核對認可項目、測試標準及有效認證範疇',
    subtitleEn: 'Accredited test items, standards & valid scope boundaries',
    url: '/server-docs/forms/HOKLAS298_Scope_of_Accreditation_260727.pdf',
    fileName: 'HOKLAS298_Scope_of_Accreditation_260727.pdf',
  },
];

export const TRAINING_MODULES: TrainingTestModule[] = [
  {
    code: 'KD',
    titleZh: '超聲波孔壁剖面測試 — Koden',
    titleEn: 'Ultrasonic Echo Sounder Test — Koden',
    minSupervisedRuns: 5,
    licensingPathZh: '見習員完成不少於 5 次現場跟測並通過實操與判讀評核，可晉升合資格操作員；經技術主管及 HOKLAS 見證評核後可成為授權簽署人。',
    licensingPathEn: 'Complete at least 5 supervised field runs plus practical & trace reading assessment to qualify as Operator; progress to Approved Signatory after technical endorsement and HOKLAS witness audit.',
    sopSteps: [
      {
        zh: '架設前檢查 Koden 主機 LT-KM-04、重錘卷尺、數顯卡尺及測斜儀均處於有效校準期內。',
        en: 'Verify valid calibration of Koden echo sounder LT-KM-04, weighted tape, digital caliper, and spirit level before setup.',
      },
      {
        zh: '以重錘卷尺核對鑽孔實際深度，與超聲波紀錄深度差 T 不得超過 1% 或 0.3 m。',
        en: 'Cross-check borehole depth with weighted tape; depth discrepancy T must not exceed 1% or 0.3 m.',
      },
      {
        zh: '於孔口置中感應器並調校零位，按 X-X 及 Y-Y 兩個正交方向穩定下放掃描全孔剖面。',
        en: 'Center sensor at borehole collar, zero baseline, and lower smoothly along orthogonal X-X and Y-Y axes.',
      },
      {
        zh: '以經校準數顯卡尺讀取紀錄紙偏離量 Δr，乘以水平比例因子 SH 換算孔徑及垂直度。',
        en: 'Measure trace offset Δr with calibrated digital caliper and multiply by horizontal scale factor SH for diameter and verticality.',
      },
    ],
    hoklasRedLines: [
      {
        zh: '嚴禁在未以重錘卷尺覆核孔深的情況下直接出數，必須保留深度對比紀錄。',
        en: 'Never issue results without tape depth cross-check; depth comparison must be recorded.',
      },
      {
        zh: 'X-X 與 Y-Y 方向必須與現場參考基準軸一致並清楚標示，不得事後憑記憶補填。',
        en: 'X-X and Y-Y orientations must match site reference axes and be labeled immediately on site.',
      },
      {
        zh: '使用過期校準卡尺或未記錄感應器置中調零核查，將構成嚴重 HOKLAS 不符合項。',
        en: 'Using an expired caliper or omitting sensor centering zero-check triggers a major HOKLAS NCR.',
      },
    ],
    practicalChecklist: [
      { id: 'kd-1', zh: '核查主機、100 m 重錘卷尺及卡尺有效校準證書與到期日', en: 'Verify calibration certs & due dates for Koden unit, 100 m tape & caliper' },
      { id: 'kd-2', zh: '正確完成孔口導架置中、水平校準及零位設定', en: 'Execute collar frame centering, spirit leveling & zero calibration' },
      { id: 'kd-3', zh: '完成 X-X 及 Y-Y 正交雙向掃描並核對深度誤差 ≤ 1% 或 0.3 m', en: 'Complete X-X & Y-Y scans and verify depth discrepancy ≤ 1% or 0.3 m' },
      { id: 'kd-4', zh: '準確量度 Δr、計算垂直度 1:N 並無誤填寫數碼工作紙', en: 'Measure Δr accurately, compute verticality 1:N & log digital worksheet' },
    ],
  },
  {
    code: 'SO',
    titleZh: '跨孔超聲波樁基完整性測試 — Sonic',
    titleEn: 'Crosshole Sonic Logging Test — Sonic',
    minSupervisedRuns: 5,
    licensingPathZh: '見習員完成不少於 5 次現場跟測及波形判讀訓練，經實操評核合格可獲授權為合資格操作員；累積案例審查經驗後可申請成為授權簽署人。',
    licensingPathEn: 'Complete at least 5 supervised runs plus waveform interpretation training to qualify as Operator; advance to Approved Signatory upon case review endorsement.',
    sopSteps: [
      {
        zh: '檢查聲測管是否注滿清水且無阻塞，以溫度計量度管內水溫並確保介乎 0 至 30 °C。',
        en: 'Confirm access tubes are full of clean water without blockage and record tube water temperature within 0 to 30 °C.',
      },
      {
        zh: '以重錘卷尺核對各聲測管深度及管口中心距離，確認與設計樁身剖面圖相符。',
        en: 'Measure tube depths and center-to-center spacings using weighted tape and verify against pile layout.',
      },
      {
        zh: '同步下放發射及接收探頭至管底，以秒錶監控均勻拉升速率不超過 0.5 m/s。',
        en: 'Lower transmitter and receiver probes to base and pull synchronously with stopwatch control at ≤ 0.5 m/s.',
      },
      {
        zh: '於數碼工作紙紀錄首波到達時間 FAT、波速及能量衰減 dB，標記異常深度區段。',
        en: 'Record First Arrival Time FAT, wave velocity, and energy drop dB, flagging any anomalous depth zones.',
      },
    ],
    hoklasRedLines: [
      {
        zh: '拉升時間少於最小規定時間 L / 0.5 s 或未用秒錶核查，測試數據必須作廢重測。',
        en: 'Pulling faster than 0.5 m/s or omitting stopwatch timing invalidates the profile and requires re-testing.',
      },
      {
        zh: '聲測管水位不足或未記錄 0 至 30 °C 水溫核查，不得視作有效測試。',
        en: 'Insufficient water coupling or missing 0 to 30 °C water temperature check invalidates test results.',
      },
      {
        zh: '四個深度編碼器 LT-DE-01 至 LT-DE-04 須於外校準則合格期內使用，嚴禁混用未檢編碼器。',
        en: 'Only verified depth encoders within external calibration criteria may be used on site.',
      },
    ],
    practicalChecklist: [
      { id: 'so-1', zh: '核查 CHAMP-Q 主機、深度編碼器、秒錶及溫度計有效校準', en: 'Verify calibration of CHAMP-Q analyzer, encoders, stopwatch & thermometer' },
      { id: 'so-2', zh: '完成管深、管距量度及 0 至 30 °C 管內水溫核查', en: 'Measure tube depths, spacings & verify 0 to 30 °C water temperature' },
      { id: 'so-3', zh: '以 ≤ 0.5 m/s 均勻拉升完成全部剖面組合並記錄實測秒數', en: 'Pull all tube pairs uniformly at ≤ 0.5 m/s and record pulling durations' },
      { id: 'so-4', zh: '正確判讀 FAT 延遲、波速下降及能量衰減異常區段', en: 'Correctly identify FAT delays, velocity drops & energy attenuation anomalies' },
    ],
  },
  {
    code: 'FC',
    titleZh: '水泥漿流錐流動度測試 — Flow Cone',
    titleEn: 'Flow of Grout by Flow Cone',
    minSupervisedRuns: 3,
    licensingPathZh: '見習員完成 3 次現場跟測並掌握 1725 mL 清水校核及溫控操作，通過現場實操評核後可獲授權為合資格操作員。',
    licensingPathEn: 'Complete 3 supervised runs mastering 1725 mL water calibration and temperature control to qualify as Operator after practical sign-off.',
    sopSteps: [
      {
        zh: '將流錐垂直穩固架設於無震動支架上，以水平尺核對錐口保持水平。',
        en: 'Mount flow cone rigidly on vibration-free stand and verify top rim level with spirit level.',
      },
      {
        zh: '測試前先注入 1725 ± 5 mL 清水作校核試驗，流出時間須為 8.0 ± 0.2 秒。',
        en: 'Perform pre-test water calibration with 1725 ± 5 mL clean water; efflux time must read 8.0 ± 0.2 s.',
      },
      {
        zh: '記錄環境與水泥漿溫度 23.0 ± 2.0 °C，取樣後 1 分鐘內測試連續兩次流出時間。',
        en: 'Record ambient and grout temperatures at 23.0 ± 2.0 °C; test two consecutive runs within 1 minute of sampling.',
      },
      {
        zh: '核對兩次流出時間差不得超過 1.8 秒，計算平均值並修約至最接近 0.2 秒。',
        en: 'Check difference between two runs is ≤ 1.8 s and report average rounded to nearest 0.2 s.',
      },
    ],
    hoklasRedLines: [
      {
        zh: '每日開測前清水校核若偏離 8.0 ± 0.2 秒，必須清潔或停用該流錐，嚴禁繼續測試水泥漿。',
        en: 'If water calibration falls outside 8.0 ± 0.2 s, clean or withdraw the cone immediately before testing grout.',
      },
      {
        zh: '未記錄環境及漿體溫度，或兩次讀數差超過 1.8 秒仍直接取平均值，屬嚴重違反標準。',
        en: 'Omitting temperature logs or averaging two runs differing by > 1.8 s breaches ASTM C939.',
      },
    ],
    practicalChecklist: [
      { id: 'fc-1', zh: '核查流錐、秒錶、溫度計及水平尺校準有效狀態', en: 'Verify calibration status of flow cone, stopwatch, thermometer & level' },
      { id: 'fc-2', zh: '正確執行 1725 mL 清水基準校核並達 8.0 ± 0.2 秒要求', en: 'Execute 1725 mL water calibration within 8.0 ± 0.2 s tolerance' },
      { id: 'fc-3', zh: '於 1 分鐘內完成取樣測試，確保兩次時間差 ≤ 1.8 秒', en: 'Test within 1 minute of sampling with run difference ≤ 1.8 s' },
      { id: 'fc-4', zh: '準確記錄溫度並將平均流出時間修約至 0.2 秒', en: 'Record temperatures accurately and round mean efflux time to 0.2 s' },
    ],
  },
  {
    code: 'BL',
    titleZh: '水泥漿泌水率及自由膨脹率測試 — Bleeding',
    titleEn: 'Bleeding & Free Expansion of Grout',
    minSupervisedRuns: 3,
    licensingPathZh: '見習員完成 3 次完整觀測週期訓練，能準確讀取 V2、Vg 及執行傾析量度後，經評核合格可獲授權為合資格操作員。',
    licensingPathEn: 'Complete 3 full monitoring cycles covering V2/Vg readings and decantation measurement to qualify as Operator.',
    sopSteps: [
      {
        zh: '將 1000 mL 校準量筒置於水平無震動桌面，核查液面水平及環境溫度紀錄。',
        en: 'Place calibrated 1000 mL cylinder on level, vibration-free surface and log ambient temperature.',
      },
      {
        zh: '緩慢注入 800 ± 10 mL 新鮮攪拌水泥漿，記錄初始體積 V1 並立即加蓋防蒸發。',
        en: 'Pour 800 ± 10 mL fresh grout gently, record initial volume V1, and cover immediately to prevent evaporation.',
      },
      {
        zh: '於 15、30、45、60 分鐘及之後每小時記錄總體積 V2 及漿體頂面 Vg，直至 3 小時或 24 小時穩定。',
        en: 'Record V2 and Vg at 15, 30, 45, 60 min and hourly thereafter until 3 h or 24 h stabilization.',
      },
      {
        zh: '傾析收集最終泌水體積並計算泌水率及自由膨脹率，結果修約至最接近 0.2%。',
        en: 'Decant final bleed water, compute bleeding and free expansion percentages, and round to nearest 0.2%.',
      },
    ],
    hoklasRedLines: [
      {
        zh: '嚴禁使用待續外校狀態之量筒如 LT-GMC-04 至 LT-GMC-06，借還系統會強制攔截。',
        en: 'Never use cylinders pending external calibration such as LT-GMC-04 to LT-GMC-06.',
      },
      {
        zh: '未加蓋防止水分蒸發或於有震動位置擺放量筒，會令泌水及膨脹數據失真。',
        en: 'Leaving cylinders uncovered or on vibrating surfaces invalidates bleeding and expansion readings.',
      },
    ],
    practicalChecklist: [
      { id: 'bl-1', zh: '選用有效校準量筒，確認未誤用待校準清單內之量筒', en: 'Select calibrated cylinder and confirm exclusion of pending-cal units' },
      { id: 'bl-2', zh: '準確注入 800 ± 10 mL 試樣、記錄 V1 並加蓋密封', en: 'Pour 800 ± 10 mL sample accurately, log V1 & seal cover' },
      { id: 'bl-3', zh: '按規定時間點準確讀取 V2、Vg 及完成最終傾析量度', en: 'Log V2 & Vg at scheduled intervals and perform final decantation' },
      { id: 'bl-4', zh: '準確計算最終泌水率與自由膨脹率並修約至 0.2%', en: 'Compute final bleeding & free expansion accurately to 0.2%' },
    ],
  },
  {
    code: 'PO',
    titleZh: '岩石點荷載強度指數測試 — Point Load',
    titleEn: 'Point Load Strength Index of Rock',
    minSupervisedRuns: 4,
    licensingPathZh: '見習員完成不少於 4 組岩芯測試及破壞模式判別訓練，並通過壓頭同軸度核查實操，可獲授權為合資格操作員。',
    licensingPathEn: 'Complete at least 4 rock core test sets including failure mode screening and platen coaxial checks to qualify as Operator.',
    sopSteps: [
      {
        zh: '測試前檢查點荷載儀 LT-PO-02、Load Cell LT-LC-01、60 度圓錐壓頭及卡尺校準狀態。',
        en: 'Check calibration of point load frame LT-PO-02, load cell LT-LC-01, 60-deg conical platens & digital caliper.',
      },
      {
        zh: '執行圓錐壓頭同軸度檢查，確認上下壓頭尖端偏心差小於 0.20 mm。',
        en: 'Perform conical platen coaxial verification confirming tip offset < 0.20 mm.',
      },
      {
        zh: '量度岩芯試件尺寸 D、W、L 並核對徑向與軸向長徑比符合 HOKLAS 298 認可範疇。',
        en: 'Measure core dimensions D, W, L and verify diametral/axial aspect ratios within HOKLAS 298 scope.',
      },
      {
        zh: '均勻加壓使岩芯於 10 至 60 秒內破壞，剔除無效崩角後計算修正強度指數 Is50。',
        en: 'Apply steady load to failure within 10 to 60 s, reject invalid corner chips, and compute Is50.',
      },
    ],
    hoklasRedLines: [
      {
        zh: 'LabTech HOKLAS 298 認可範疇僅限徑向及軸向岩芯測試，不規則塊狀試件不得出認可報告。',
        en: 'HOKLAS 298 scope covers diametral and axial cores only; irregular lumps must not carry HOKLAS claims.',
      },
      {
        zh: '破壞時間少於 10 秒或超過 60 秒，或貫穿面未同時經過上下加載點，必須標記為無效試件。',
        en: 'Failure outside 10 to 60 s or fracture not passing through both loading points must be marked invalid.',
      },
      {
        zh: '四組壓頭 LT-PL-01 至 LT-PL-04 須綁定各自獨立校準證書並檢查尖端半徑磨損。',
        en: 'Conical platens LT-PL-01 to LT-PL-04 must match individual calibration certs and tip wear checks.',
      },
    ],
    practicalChecklist: [
      { id: 'po-1', zh: '核對壓頭獨立證書及執行同軸度偏差 < 0.20 mm 檢查', en: 'Verify individual platen certs & coaxiality offset < 0.20 mm' },
      { id: 'po-2', zh: '準確量度 D、W、L 並確認符合徑向或軸向長徑比要求', en: 'Measure D, W, L accurately & verify diametral/axial aspect ratio' },
      { id: 'po-3', zh: '控制加載速率於 10 至 60 秒內破壞並正確判別破壞模式', en: 'Control loading failure within 10 to 60 s & classify failure mode' },
      { id: 'po-4', zh: '計算等效直徑 De、修正因子 F 及 Is50 指數', en: 'Compute equivalent diameter De, size correction F & Is50' },
    ],
  },
  {
    code: 'PLT',
    titleZh: '平板載荷測試 — Plate Load Test',
    titleEn: 'Plate Load Test — Soil & Rock',
    minSupervisedRuns: 3,
    licensingPathZh: '配合 2027 Q2 HOKLAS 擴項認證目標，見習員須跟足 3 次完整 3-Cycle 現場測試並熟習反力架安全與獨立基準樑架設，方可參與評核考牌。',
    licensingPathEn: 'Aligned with Target 2027 Q2 HOKLAS accreditation, trainees must complete 3 full 3-Cycle tests mastering reaction frame safety and independent reference beam setup.',
    sopSteps: [
      {
        zh: '核查壓重反力系統、UC 305×305×97 鋼樑、Load Cell LT-LC-01 及千斤頂同心垂直架設。',
        en: 'Verify kentledge reaction frame, UC 305x305x97 beams, load cell LT-LC-01 & vertical jack alignment.',
      },
      {
        zh: '架設 75×40 U-Channel 與 Y16 獨立基準樑，支點距承載板邊緣 ≥ 2.5B，安裝 4 隻 0.01 mm 百分表。',
        en: 'Install independent 75x40 U-channel & Y16 reference beam with supports ≥ 2.5B clear, mounting 4 dial gauges.',
      },
      {
        zh: '加設遮陽防風保護棚，執行座實預壓後按 3-Cycle 1.0W → 2.0W → 3.0W 分級加卸載。',
        en: 'Erect sun/wind shelter, apply seating load, and execute 3-Cycle 1.0W → 2.0W → 3.0W loading stages.',
      },
      {
        zh: '每級維持至少 10 分鐘至沉降變化 < 0.05 mm/10 min；3.0W 峰值維持 ≥ 72 小時並繪製 3-Cycle 沉降曲線。',
        en: 'Hold each stage ≥ 10 min until rate < 0.05 mm/10 min; hold 3.0W ≥ 72 h and plot 3-Cycle curve.',
      },
    ],
    hoklasRedLines: [
      {
        zh: '基準樑必須採用「一端夾緊滑動、一端固定焊接」並完全獨立於反力系統及承載板。',
        en: 'Reference beam must use clamped sliding + fixed welded supports completely independent of reaction frame.',
      },
      {
        zh: '目前 PLT 屬籌備認證項目，正式報告嚴禁誤印 HKAS / HOKLAS 298 認可標誌。',
        en: 'PLT is currently pending accreditation; formal reports must NOT display the HKAS / HOKLAS 298 mark.',
      },
      {
        zh: '必須確認千斤頂、Load Cell 與 300×300 mm 承載板同心受壓，避免偏心傾覆風險。',
        en: 'Ensure concentric vertical alignment of jack, load cell, and 300x300 mm plate to avoid eccentric loading.',
      },
    ],
    practicalChecklist: [
      { id: 'plt-1', zh: '核查反力壓重塊數量、鋼樑配置及千斤頂同心垂直架設', en: 'Verify kentledge count, reaction beam layout & concentric jack setup' },
      { id: 'plt-2', zh: '按規定架設獨立基準樑及對稱安裝 4 隻 0.01 mm 百分表', en: 'Install independent reference beam & 4 symmetrical 0.01 mm dial gauges' },
      { id: 'plt-3', zh: '準確執行 3-Cycle 分級加卸載與沉降穩定判讀記錄', en: 'Execute 3-Cycle loading stages & settlement stabilization checks' },
      { id: 'plt-4', zh: '正確核對最大沉降 Smax ≤ 0.15B 及彈性模量 Es 計算', en: 'Verify Smax ≤ 0.15B criterion & elastic modulus Es calculation' },
    ],
  },
  {
    code: 'VC',
    titleZh: '鑽孔垂直度及測斜儀測試 — Verticality',
    titleEn: 'Verticality Check — Inclinometer',
    minSupervisedRuns: 3,
    licensingPathZh: '配合 2027 Q2 HOKLAS 擴項認證目標，見習員須掌握雙軸正反 180° 複測及 Checksum 零點漂移核查，經 3 次實測跟組後方可應考操作員資格。',
    licensingPathEn: 'Aligned with Target 2027 Q2 accreditation, trainees must complete 3 supervised checks mastering 180-deg dual-pass readings and checksum drift validation.',
    sopSteps: [
      {
        zh: '檢查雙軸測斜探頭、電纜及絞盤深度標記，確認探頭導輪順暢且無鬆脫。',
        en: 'Inspect biaxial inclinometer probe, cable depth marks, and guide wheels before lowering.',
      },
      {
        zh: '將探頭下放至孔底穩定溫度後，由底向上每 0.5 m 或 1.0 m 讀取正向 A0 / B0 讀數。',
        en: 'Lower probe to bottom for thermal equilibration, then log A0 / B0 upward every 0.5 m or 1.0 m.',
      },
      {
        zh: '旋轉探頭 180° 重覆相同深度點讀取反向 A180 / B180，用以消除儀器零點偏移。',
        en: 'Rotate probe 180 deg and repeat readings A180 / B180 at identical depths to cancel zero bias.',
      },
      {
        zh: '核查 Checksum 穩定性並計算累積水平偏移 ΔX、ΔY、合成偏移 R 及垂直度 1:N。',
        en: 'Verify Checksum stability and compute cumulative ΔX, ΔY, resultant R & verticality ratio 1:N.',
      },
    ],
    hoklasRedLines: [
      {
        zh: '未進行 180° 正反雙向複測或 Checksum 出現明顯跳變時，必須現場重測該深度段。',
        en: 'Omitting 180-deg reverse pass or observing unstable Checksum requires immediate re-measurement on site.',
      },
      {
        zh: '孔口基準方向必須明確對準設計圖軸線，避免 ΔX 與 ΔY 正負方向反轉。',
        en: 'Collar reference azimuth must align with design drawing axes to avoid reversing ΔX / ΔY signs.',
      },
    ],
    practicalChecklist: [
      { id: 'vc-1', zh: '檢查雙軸探頭導輪、電纜深度標記及孔口基準方向定位', en: 'Inspect probe wheels, cable marks & collar reference azimuth alignment' },
      { id: 'vc-2', zh: '完成孔底熱平衡及正反兩次 180° 逐段量測', en: 'Complete thermal equilibration & A0/B0 + A180/B180 dual-pass logging' },
      { id: 'vc-3', zh: '核查 Checksum 穩定性以確認無探頭零點漂移異常', en: 'Verify Checksum consistency to rule out abnormal probe drift' },
      { id: 'vc-4', zh: '準確計算合成偏移量 R 及鑽孔垂直度 1:N', en: 'Compute resultant deviation R & borehole verticality 1:N accurately' },
    ],
  },
];
