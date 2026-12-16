// ==========================================
// Switch 風格：10K 馬拉松知識大挑戰 v12 (p5.js)
// ==========================================

// 遊戲流程: 'TITLE' -> 'CUSTOMIZE' -> 'NAME_INPUT' -> 'RUNNING' -> 'QUIZ' -> 'FEEDBACK' -> 'GAMEOVER'
let gameState = 'TITLE';

// 賽道與選手數據
const TOTAL_DIST = 10.0;
let playerDist = 0.0;
let cpuDist = 0.0;
let stamina = 100.0;
const DRAIN_PER_KM = 10.0; // 每 1km 扣 10% (2km 扣 20%, 1.5km 扣 15%)
let isBoosting = false;

// 玩家自訂名稱與原生輸入框（支援輸入法選字）
let playerName = "跑者小智";
let nameInputDom = null;
const cpuName = "電腦勁敵";
const QUICK_NAMES = ["疾風跑者", "元氣衝刺", "陽光小跑", "馬拉松星", "閃電腳步", "快樂完賽"];

// 補給站與答題狀態
let stations = [];
let currentStation = null;
let stationQuizIndex = 0;
let lastFeedback = { isCorrect: false, item: "", itemKey: "", delta: 0 };
let questionPool = [];
let lastRoundQuestionIds = new Set();

// 動畫與結果
let runCycle = 0;
let endAnimTimer = 0;
let clouds = [];
let trees = [];
let spectators = [];
let confettiList = [];
let gameResult = ""; // 'WIN', 'LOSE_CPU', 'LOSE_STAMINA'

// 造型卡牌翻轉與下拉選單狀態
// cardFlipProgress: 0 = 封面, 1 = 背面
let cardFlipped = false;
let cardFlipProgress = 0.0;
let openDropdownKey = null;

// Web Audio 音效與輕快放鬆 BGM 排程器
let audioCtx = null;
let bgmEnabled = true;
let bgmStep = 0;
let nextBgmTime = 0;
let bgmTimerId = null;
let applauseTimeoutId = null;

// 輕快放鬆的 C 大調柔和旋律 (Hz)
const RELAXED_BGM_NOTES = [
  523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33,
  523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 587.33
];

// 6 個造型部位，每個各 8 種選擇
const APPEARANCE_OPTIONS = {
  hair: [
    { id: 'short_dark', name: '俐落黑短髮', color: '#2D3436' },
    { id: 'spiky_red', name: '熱血紅刺蝟頭', color: '#FF3C28' },
    { id: 'ponytail_br', name: '元氣棕馬尾', color: '#8D5524' },
    { id: 'bob_coral', name: '甜美橘妹妹頭', color: '#E17055' },
    { id: 'side_blue', name: '清爽藍旁分', color: '#0984E3' },
    { id: 'curly_gold', name: '陽光金捲髮', color: '#F39C12' },
    { id: 'twin_pink', name: '俏皮粉雙馬尾', color: '#FD79A8' },
    { id: 'crop_purp', name: '酷帥紫平頭', color: '#6C5CE7' }
  ],
  shirt: [
    { id: 'sw_red', name: 'Switch 紅背心', color: '#FF3C28' },
    { id: 'oc_blue', name: '海洋藍運動衫', color: '#0984E3' },
    { id: 'mt_green', name: '草原綠跑衣', color: '#00B894' },
    { id: 'sn_yellow', name: '陽光黃背心', color: '#FDCB6E' },
    { id: 'lv_purple', name: '薰衣草紫跑衣', color: '#A29BFE' },
    { id: 'pk_coral', name: '珊瑚粉運動衫', color: '#FF7675' },
    { id: 'cb_dark', name: '碳黑專業跑衣', color: '#2D3436' },
    { id: 'wh_teal', name: '薄荷白運動衫', color: '#00CEC9' }
  ],
  pants: [
    { id: 'dk_gray', name: '深灰運動短褲', color: '#2D3436' },
    { id: 'nv_blue', name: '藏青短褲', color: '#1E3799' },
    { id: 'cr_orange', name: '珊瑚橘短褲', color: '#E17055' },
    { id: 'tl_mint', name: '薄荷青短褲', color: '#00CEC9' },
    { id: 'rd_sport', name: '疾風紅短褲', color: '#D63031' },
    { id: 'gn_forest', name: '森林綠短褲', color: '#009432' },
    { id: 'yl_sand', name: '卡其沙短褲', color: '#E58E26' },
    { id: 'pl_berry', name: '莓果紫短褲', color: '#8E44AD' }
  ],
  shoes: [
    { id: 'cl_white', name: '經典白跑鞋', color: '#FFFFFF' },
    { id: 'ne_mint', name: '螢光綠跑鞋', color: '#55EFC4' },
    { id: 'sp_red', name: '疾風紅跑鞋', color: '#FF7675' },
    { id: 'gd_champ', name: '冠軍金跑鞋', color: '#FFEAA7' },
    { id: 'sk_blue', name: '天空藍跑鞋', color: '#74B9FF' },
    { id: 'mg_pink', name: '桃粉活力跑鞋', color: '#FD79A8' },
    { id: 'ob_black', name: '曜石黑跑鞋', color: '#2D3436' },
    { id: 'tg_orange', name: '橘焰競速跑鞋', color: '#FFA502' }
  ],
  headwear: [
    { id: 'none', name: '無頭飾', color: null },
    { id: 'visor_red', name: '紅色遮陽帽', color: '#FF3C28' },
    { id: 'cap_blue', name: '藍色鴨舌帽', color: '#0AB9E6' },
    { id: 'band_gold', name: '金色運動頭帶', color: '#FDCB6E' },
    { id: 'band_mint', name: '薄荷排汗頭巾', color: '#00CEC9' },
    { id: 'cap_yellow', name: '黃色競速帽', color: '#F9CA24' },
    { id: 'crown_star', name: '星星運動冠', color: '#FF9FF3' },
    { id: 'cap_green', name: '森林綠遮陽帽', color: '#2ECC71' }
  ],
  accessory: [
    { id: 'none', name: '無配飾', color: null },
    { id: 'sunglasses', name: '酷炫太陽眼鏡', color: '#2D3436' },
    { id: 'watch', name: 'GPS 運動手錶', color: '#00CEC9' },
    { id: 'star_pin', name: '幸運星星徽章', color: '#FFD166' },
    { id: 'heart_pin', name: '元氣愛心徽章', color: '#FF7675' },
    { id: 'headphone', name: '運動耳機', color: '#6C5CE7' },
    { id: 'scarf_red', name: '加油紅領巾', color: '#FF3C28' },
    { id: 'medal_sil', name: '銀星榮譽徽章', color: '#BDC3C7' }
  ]
};

let playerCustom = {
  hair: 0,
  shirt: 0,
  pants: 0,
  shoes: 0,
  headwear: 0,
  accessory: 0
};

let cpuCustom = {
  hair: 1,
  shirt: 1,
  pants: 1,
  shoes: 1,
  headwear: 2,
  accessory: 1
};

const COLORS = {
  skyTop: '#4FACFE',
  skyBottom: '#00F2FE',
  grass: '#5CD85A',
  grassDark: '#47B845',
  track: '#FF6B4A',
  switchRed: '#FF3C28',
  switchBlue: '#0AB9E6',
  cardBg: '#FFFFFF',
  darkText: '#2D3436'
};

let uiButtons = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  textFont('sans-serif');
  initEnvironment();
  initConfetti();
  prepareMatchData();
  startBgmScheduler();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  initSpectators();
}

function initEnvironment() {
  clouds = [];
  for (let i = 0; i < 7; i++) {
    clouds.push({
      x: random(width),
      y: random(height * 0.05, height * 0.20),
      s: random(0.75, 1.35)
    });
  }
  trees = [];
  for (let i = 0; i < 14; i++) {
    trees.push({
      x: i * 145 + random(-25, 25),
      scale: random(1.42, 1.88)
    });
  }
  initSpectators();
}

function initSpectators() {
  spectators = [];
  let count = max(6, floor(width / 175));
  const shirtPalette = ['#FF3C28', '#0AB9E6', '#FDCB6E', '#A29BFE', '#FF7675', '#00CEC9', '#FFA502'];
  const pomPalette = ['#FFD166', '#FF6B81', '#70A1FF', '#7BED9F', '#FFFFFF'];
  for (let i = 0; i < count; i++) {
    let baseX = (width / (count + 1)) * (i + 1) + random(-18, 18);
    spectators.push({
      x: baseX,
      shirt: shirtPalette[i % shirtPalette.length],
      skin: i % 2 === 0 ? '#FFEAA7' : '#F3C69F',
      pom: pomPalette[i % pomPalette.length],
      phase: random(TWO_PI),
      cheerType: i % 3
    });
  }
}

function initConfetti() {
  confettiList = [];
  const palette = ['#FFD166', '#FF3C28', '#0AB9E6', '#00B894', '#FD79A8', '#A29BFE'];
  for (let i = 0; i < 42; i++) {
    confettiList.push({
      x: random(width),
      y: random(-height, 0),
      size: random(6, 12),
      speedY: random(1.5, 3.5),
      swayPhase: random(TWO_PI),
      color: palette[i % palette.length]
    });
  }
}

function prepareMatchData() {
  if (applauseTimeoutId) {
    clearTimeout(applauseTimeoutId);
    applauseTimeoutId = null;
  }
  playerDist = 0.0;
  cpuDist = 0.0;
  stamina = 100.0;
  isBoosting = false;
  endAnimTimer = 0;
  gameResult = "";
  currentStation = null;
  stationQuizIndex = 0;
  openDropdownKey = null;
  initQuestionPool();
  initStations();
}

function setGameState(nextState) {
  if (gameState !== nextState) {
    gameState = nextState;
    if (gameState === 'CUSTOMIZE') {
      cardFlipped = false;
      cardFlipProgress = 0.0;
      openDropdownKey = null;
    }
    if (gameState === 'NAME_INPUT') {
      showNameInputDom();
    } else {
      hideNameInputDom();
    }
  }
}

function showNameInputDom() {
  if (!nameInputDom) {
    nameInputDom = createInput(playerName);
    nameInputDom.attribute('maxlength', '10');
    nameInputDom.attribute('placeholder', '請輸入跑者名稱');
    nameInputDom.style('font-family', 'sans-serif');
    nameInputDom.style('font-weight', '700');
    nameInputDom.style('text-align', 'center');
    nameInputDom.style('border', '3px solid #0AB9E6');
    nameInputDom.style('border-radius', '12px');
    nameInputDom.style('background', '#F8F9FA');
    nameInputDom.style('color', '#2D3436');
    nameInputDom.style('outline', 'none');
    nameInputDom.style('box-sizing', 'border-box');
    nameInputDom.input(() => {
      playerName = nameInputDom.value();
    });
  } else {
    nameInputDom.value(playerName);
  }
  nameInputDom.show();
}

function hideNameInputDom() {
  if (nameInputDom) {
    nameInputDom.hide();
  }
}

function positionNameInputDom(boxX, boxY, boxW, boxH) {
  if (!nameInputDom) return;
  nameInputDom.position(boxX, boxY);
  nameInputDom.size(boxW, boxH);
  nameInputDom.style('font-size', '18px');
}

// ==========================================
// 音效與更輕快放鬆的背景配樂
// ==========================================
function unlockAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
      nextBgmTime = audioCtx.currentTime + 0.05;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function startBgmScheduler() {
  if (bgmTimerId) clearInterval(bgmTimerId);
  bgmTimerId = setInterval(() => {
    if (!audioCtx || audioCtx.state !== 'running' || !bgmEnabled) return;
    if (gameState === 'GAMEOVER') return;

    while (nextBgmTime < audioCtx.currentTime + 0.16) {
      let noteFreq = RELAXED_BGM_NOTES[bgmStep % RELAXED_BGM_NOTES.length];
      scheduleRelaxedNote(noteFreq, nextBgmTime, 0.24);
      nextBgmTime += 0.28;
      bgmStep++;
    }
  }, 60);
}

function scheduleRelaxedNote(freq, startTime, duration) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  let finalFreq = (isBoosting && gameState === 'RUNNING') ? freq * 1.04 : freq;
  osc.frequency.setValueAtTime(finalFreq, startTime);

  gain.gain.setValueAtTime(0.0008, startTime);
  gain.gain.exponentialRampToValueAtTime(0.045, startTime + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

// 答對：清脆「叮咚」聲
function playDingDong() {
  unlockAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const osc1 = audioCtx.createOscillator();
  const gain1 = audioCtx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(1318.5, now);
  gain1.gain.setValueAtTime(0.001, now);
  gain1.gain.exponentialRampToValueAtTime(0.34, now + 0.012);
  gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
  osc1.connect(gain1);
  gain1.connect(audioCtx.destination);
  osc1.start(now);
  osc1.stop(now + 0.27);

  const osc2 = audioCtx.createOscillator();
  const gain2 = audioCtx.createGain();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(1760.0, now + 0.14);
  gain2.gain.setValueAtTime(0.001, now + 0.14);
  gain2.gain.exponentialRampToValueAtTime(0.38, now + 0.155);
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
  osc2.connect(gain2);
  gain2.connect(audioCtx.destination);
  osc2.start(now + 0.14);
  osc2.stop(now + 0.58);
}

// 答錯：下降音效
function playWrongSound() {
  unlockAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const osc1 = audioCtx.createOscillator();
  const gain1 = audioCtx.createGain();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(310, now);
  osc1.frequency.exponentialRampToValueAtTime(220, now + 0.20);
  gain1.gain.setValueAtTime(0.001, now);
  gain1.gain.exponentialRampToValueAtTime(0.36, now + 0.015);
  gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc1.connect(gain1);
  gain1.connect(audioCtx.destination);
  osc1.start(now);
  osc1.stop(now + 0.23);

  const osc2 = audioCtx.createOscillator();
  const gain2 = audioCtx.createGain();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(235, now + 0.16);
  osc2.frequency.exponentialRampToValueAtTime(145, now + 0.48);
  gain2.gain.setValueAtTime(0.001, now + 0.16);
  gain2.gain.exponentialRampToValueAtTime(0.40, now + 0.175);
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.50);
  osc2.connect(gain2);
  gain2.connect(audioCtx.destination);
  osc2.start(now + 0.16);
  osc2.stop(now + 0.52);
}

// 勝利慶祝音效 + 播完後接續拍手聲
function playVictoryFanfare() {
  unlockAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const notes = [
    { f: 523.25, t: 0.00, d: 0.13 },
    { f: 659.25, t: 0.12, d: 0.13 },
    { f: 783.99, t: 0.24, d: 0.13 },
    { f: 1046.50, t: 0.36, d: 0.28 },
    { f: 783.99, t: 0.64, d: 0.12 },
    { f: 1046.50, t: 0.78, d: 0.55 }
  ];

  for (let n of notes) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(n.f, now + n.t);
    gain.gain.setValueAtTime(0.001, now + n.t);
    gain.gain.exponentialRampToValueAtTime(0.24, now + n.t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now + n.t);
    osc.stop(now + n.t + n.d + 0.03);
  }

  if (applauseTimeoutId) clearTimeout(applauseTimeoutId);
  applauseTimeoutId = setTimeout(() => {
    playApplause();
  }, 1360);
}

// 合成拍手掌聲
function playApplause() {
  unlockAudio();
  if (!audioCtx) return;

  const sampleRate = audioCtx.sampleRate;
  const duration = 1.6;
  const totalSamples = Math.floor(sampleRate * duration);
  const buffer = audioCtx.createBuffer(1, totalSamples, sampleRate);
  const data = buffer.getChannelData(0);

  for (let i = 0; i < totalSamples; i++) {
    let t = i / sampleRate;
    let clapWave = Math.pow(Math.abs(Math.sin(t * Math.PI * 14)), 6);
    let fadeOut = Math.max(0, 1 - t / duration);
    let whiteNoise = Math.random() * 2 - 1;
    data[i] = whiteNoise * clapWave * fadeOut * 0.55;
  }

  const noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = buffer;

  const bandpass = audioCtx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.setValueAtTime(1600, audioCtx.currentTime);
  bandpass.Q.setValueAtTime(0.8, audioCtx.currentTime);

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.45, audioCtx.currentTime);

  noiseSource.connect(bandpass);
  bandpass.connect(gain);
  gain.connect(audioCtx.destination);
  noiseSource.start();
}

// ==========================================
// 題庫初始化（正確答案打亂分散 + 避開上一輪題目）
// ==========================================
function initQuestionPool() {
  let baseQuestions = [
    {
      id: 'q1',
      q: "跑步過程中覺得口渴時，最好的補水方式是什麼？",
      options: ["分幾次慢慢喝水", "一次猛灌一大瓶冰水", "忍著整場都不喝水", "改喝含氣汽水"],
      correctText: "分幾次慢慢喝水"
    },
    {
      id: 'q2',
      q: "跑馬拉松時，吃香蕉主要可以幫身體補充什麼？",
      options: ["能量與防抽筋的營養", "大量的炸物油脂", "安眠成分", "咖啡因"],
      correctText: "能量與防抽筋的營養"
    },
    {
      id: 'q3',
      q: "起跑前做暖身操的主要好處是什麼？",
      options: ["讓身體慢慢進入運動狀態、減少拉傷", "讓鞋子變重", "消耗掉全部體力", "讓心跳立刻停下來"],
      correctText: "讓身體慢慢進入運動狀態、減少拉傷"
    },
    {
      id: 'q4',
      q: "挑選長跑用的鞋子時，尺寸通常怎麼選比較舒服？",
      options: ["腳尖留一點小空間，不會太緊", "故意買小一號夾住腳", "穿完全沒穿過的新鞋硬撐", "穿拖鞋跑 10 公里"],
      correctText: "腳尖留一點小空間，不會太緊"
    },
    {
      id: 'q5',
      q: "跑完 10 公里衝過終點線後，應該怎麼做比較好？",
      options: ["慢慢走幾分鐘再做伸展", "立刻躺下完全不動", "馬上衝去吃高熱量炸物", "立刻洗超燙熱水澡"],
      correctText: "慢慢走幾分鐘再做伸展"
    },
    {
      id: 'q6',
      q: "跑步流很多汗時，運動飲料除了補水還能補什麼？",
      options: ["流汗流失的電解質", "維他命 C 錠", "蛋白質粉", "膳食纖維"],
      correctText: "流汗流失的電解質"
    },
    {
      id: 'q7',
      q: "「10K 馬拉松」的意思是指賽道總長多少？",
      options: ["10 公里", "100 公尺", "42 公里", "1 公里"],
      correctText: "10 公里"
    },
    {
      id: 'q8',
      q: "跑步時如果肚子側邊有點痛（岔氣），可以怎麼調整？",
      options: ["放慢速度、深呼吸並調整步伐", "加快速度用力衝刺", "立刻大口喝飲料", "憋氣不呼吸"],
      correctText: "放慢速度、深呼吸並調整步伐"
    },
    {
      id: 'q9',
      q: "比賽前一天的晚餐，選擇哪一種比較不容易讓隔天腸胃不舒服？",
      options: ["清淡好消化的主食與適量配菜", "超油膩炸物加麻辣鍋", "大量冰品與甜食", "吃到非常撐"],
      correctText: "清淡好消化的主食與適量配菜"
    },
    {
      id: 'q10',
      q: "長跑時穿著透氣排汗的衣服，主要目的是什麼？",
      options: ["幫助散熱、減少悶熱與摩擦", "讓衣服吸滿汗變得很重", "防風雨當雨衣穿", "增加空氣阻力"],
      correctText: "幫助散熱、減少悶熱與摩擦"
    },
    {
      id: 'q11',
      q: "在馬拉松補給站看到「水」和「炸雞排」，跑者應該選哪一個？",
      options: ["水，能補充水分又不增加腸胃負擔", "炸雞排，油脂很多", "都不拿直接跳過", "把雞排塞進口袋"],
      correctText: "水，能補充水分又不增加腸胃負擔"
    },
    {
      id: 'q12',
      q: "跑步時手臂自然擺動有什麼幫助？",
      options: ["幫助維持身體平衡與推進節奏", "讓肩膀越跑越僵硬", "沒有任何作用", "用來扇風降溫"],
      correctText: "幫助維持身體平衡與推進節奏"
    },
    {
      id: 'q13',
      q: "如果一開始就用百米衝刺的速度跑 10 公里，最容易發生什麼事？",
      options: ["體力很快耗盡、後面跑不動", "越跑越輕鬆", "直接飛起來", "體力自動變成 200%"],
      correctText: "體力很快耗盡、後面跑不動"
    },
    {
      id: 'q14',
      q: "在戶外大太陽下跑步，戴帽子或遮陽帽的主要功能是？",
      options: ["遮陽防曬、降低頭部受熱", "增加跑步重量", "擋住視線", "當作水杯裝水"],
      correctText: "遮陽防曬、降低頭部受熱"
    },
    {
      id: 'q15',
      q: "賽前充足的睡眠對跑步有什麼幫助？",
      options: ["讓精神集中、體力恢復較好", "讓肌肉變得很痠痛", "容易在賽道上睡著", "沒有影響"],
      correctText: "讓精神集中、體力恢復較好"
    },
    {
      id: 'q16',
      q: "跑步時如果覺得腳底有點磨擦發熱，可能是什麼原因？",
      options: ["襪子太鬆皺摺或鞋子不合腳", "跑得太慢了", "天氣太涼爽", "喝太多水"],
      correctText: "襪子太鬆皺摺或鞋子不合腳"
    },
    {
      id: 'q17',
      q: "「配速」在跑步裡指的是什麼意思？",
      options: ["每公里花多少時間跑完的速度節奏", "跑者的年齡", "跑鞋的顏色", "補給站的數量"],
      correctText: "每公里花多少時間跑完的速度節奏"
    },
    {
      id: 'q18',
      q: "補給站提供能量果膠或香蕉，主要是為了什麼？",
      options: ["快速補充跑步消耗的能量", "補充睡意", "增加體重", "代替刷牙"],
      correctText: "快速補充跑步消耗的能量"
    },
    {
      id: 'q19',
      q: "跑完步做腿部伸展，最主要是為了？",
      options: ["幫助放鬆緊繃的肌肉", "讓肌肉變得更硬", "縮短休息時間", "增加出汗量"],
      correctText: "幫助放鬆緊繃的肌肉"
    },
    {
      id: 'q20',
      q: "遇到補給站時，拿完水杯後順手丟進垃圾桶或回收區的好處是？",
      options: ["保持賽道乾淨，避免其他跑者踩滑", "讓跑道變窄", "增加工作人員麻煩", "沒有好處"],
      correctText: "保持賽道乾淨，避免其他跑者踩滑"
    },
    {
      id: 'q21',
      q: "練習長跑時，循序漸進增加距離比突然猛跑好，是因為？",
      options: ["讓心肺與關節慢慢適應", "可以更快累倒", "不用穿跑鞋", "可以少喝水"],
      correctText: "讓心肺與關節慢慢適應"
    },
    {
      id: 'q22',
      q: "比賽當天提早到場準備的主要好處是？",
      options: ["有充裕時間熱身、寄物與調整心情", "可以多睡一小時", "不用綁號碼布", "可以直接跳過起跑線"],
      correctText: "有充裕時間熱身、寄物與調整心情"
    }
  ];

  let freshQuestions = baseQuestions.filter(item => !lastRoundQuestionIds.has(item.id));
  let olderQuestions = baseQuestions.filter(item => lastRoundQuestionIds.has(item.id));

  shuffleArray(freshQuestions);
  shuffleArray(olderQuestions);

  let ordered = [...freshQuestions, ...olderQuestions];

  let prepared = ordered.map(item => {
    let optsCopy = [...item.options];
    shuffleArray(optsCopy);
    let newAnsIndex = optsCopy.indexOf(item.correctText);
    return {
      id: item.id,
      q: item.q,
      options: optsCopy,
      ans: newAnsIndex
    };
  });

  let usedThisRound = new Set(prepared.slice(0, 18).map(x => x.id));
  lastRoundQuestionIds = usedThisRound;

  questionPool = prepared.slice(0, 18).reverse();
}

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

// ==========================================
// 補給站配置：2, 4, 6, 8km 大補給站 + 隨機小補給站
// ==========================================
function initStations() {
  stations = [];

  const majorDists = [2.0, 4.0, 6.0, 8.0];
  for (let d of majorDists) {
    stations.push({
      dist: d,
      type: 'MAJOR',
      triggered: false,
      questions: [questionPool.pop(), questionPool.pop(), questionPool.pop()]
    });
  }

  const minorZones = [
    [1.0, 1.0],
    [2.7, 3.4],
    [4.7, 5.4],
    [6.7, 7.4],
    [8.6, 9.3]
  ];

  for (let zone of minorZones) {
    if (zone[0] === 1.0 || random() < 0.85) {
      let d = round(random(zone[0], zone[1]), 1);
      stations.push({
        dist: d,
        type: 'MINOR',
        triggered: false,
        questions: [questionPool.pop()]
      });
    }
  }

  stations.sort((a, b) => a.dist - b.dist);
}

// ==========================================
// 主迴圈
// ==========================================
function draw() {
  uiButtons = [];

  if (gameState === 'TITLE') {
    drawTitleScreen();
  } else if (gameState === 'CUSTOMIZE') {
    drawCustomizeScreen();
  } else if (gameState === 'NAME_INPUT') {
    drawNameInputScreen();
  } else {
    drawRaceScene(gameState === 'RUNNING');
    drawTopHUD();

    if (gameState === 'RUNNING') {
      updateRunning();
    } else if (gameState === 'QUIZ') {
      drawQuizModal();
    } else if (gameState === 'FEEDBACK') {
      drawFeedbackModal();
    } else if (gameState === 'GAMEOVER') {
      endAnimTimer++;
      drawGameOverOverlay();
    }
  }

  drawMusicToggleChip();
}

function drawMusicToggleChip() {
  let mw = 96;
  let mh = 28;
  let mx = width - mw - 18;
  let my = height - mh - 14;
  drawActionButton(
    mx, my, mw, mh,
    bgmEnabled ? '#FFFFFF' : '#E2E8F0',
    bgmEnabled ? "♪ 配樂：開" : "♪ 配樂：關",
    () => {
      unlockAudio();
      bgmEnabled = !bgmEnabled;
    },
    '#2D3436',
    11.5
  );
}

// ==========================================
// 畫面 1：馬拉松競賽背景 + 標題與遊戲解說
// ==========================================
function drawTitleScreen() {
  playerDist += 0.0022;
  cpuDist += 0.00205 + sin(frameCount * 0.02) * 0.0004;
  if (playerDist > 9.2) {
    playerDist = 0.3;
    cpuDist = 0.25;
  }
  runCycle += 0.14;
  drawRaceScene(true);

  fill(15, 23, 42, 125);
  noStroke();
  rect(0, 0, width, height);

  let cardW = min(width * 0.84, 780);
  let cardH = min(height * 0.82, 580);
  let cx = (width - cardW) / 2;
  let cy = (height - cardH) / 2;

  fill(255, 255, 255, 245);
  stroke('#2D3436');
  strokeWeight(4);
  rect(cx, cy, cardW, cardH, 28);

  noStroke();
  fill(COLORS.switchRed);
  rect(cx + cardW / 2 - 195, cy + 22, 390, 46, 23);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(min(24, cardW * 0.032));
  textStyle(BOLD);
  text("🏃 10K 馬拉松知識大挑戰 🏃", cx + cardW / 2, cy + 45);

  fill('#2D3436');
  textSize(min(17, cardW * 0.022));
  textStyle(BOLD);
  textAlign(LEFT, TOP);
  text("【 遊戲玩法與規則說明 】", cx + 40, cy + 82);

  const rules = [
    "• 賽道全長 10 公里：你與電腦勁敵同場競賽，先到 10km 終點且體力未歸零即可獲勝！",
    "• 體力消耗：初始體力 100%，每 2 公里消耗 20%（每 1km 扣 10%，1.5km 扣 15%）。",
    "• 空白鍵加速：比賽中按住【空白鍵】可加快移動速度，但體力會消耗得比平時更快！",
    "• 大補給站（每 2km，共 4 座）：每站連續回答 3 題不重複題目；答對 +15% 體力，答錯 -10% 體力。",
    "• 小補給站（途中隨機出現）：每站回答 1 題不重複題目；答對 +10% 體力，答錯 -5% 體力。",
    "• 補給品與地雷食物：答對獲得水、香蕉、運動飲料等補給；答錯吃到雞排、蛋糕、珍奶會扣體力！"
  ];

  textStyle(NORMAL);
  textSize(min(15, cardW * 0.0195));
  let lineY = cy + 116;
  let gap = (cardH - 205) / rules.length;
  for (let r of rules) {
    fill('#2D3436');
    text(r, cx + 40, lineY, cardW - 80, gap + 6);
    lineY += gap;
  }

  let btnW = 270;
  let btnH = 52;
  let bx = cx + cardW / 2 - btnW / 2;
  let by = cy + cardH - 70;
  drawActionButton(bx, by, btnW, btnH, COLORS.switchBlue, "下一步：角色造型選擇 ➜", () => {
    unlockAudio();
    openDropdownKey = null;
    setGameState('CUSTOMIZE');
  });
}

// ==========================================
// 畫面 2：手寫卡牌封面 → 點擊翻轉 → 背面選造型
// ==========================================
function drawCustomizeScreen() {
  let target = cardFlipped ? 1.0 : 0.0;
  cardFlipProgress = lerp(cardFlipProgress, target, 0.16);
  if (abs(cardFlipProgress - target) < 0.008) {
    cardFlipProgress = target;
  }

  for (let y = 0; y < height; y++) {
    let c = lerpColor(color('#F8FAFC'), color('#EEF2F6'), y / height);
    stroke(c);
    line(0, y, width, y);
  }

  let pad = max(18, width * 0.025);
  let bottomBtnH = 48;
  let bottomGap = 12;
  let cardW = min(width - pad * 2, 780);
  let cardH = max(360, height - pad * 2 - bottomBtnH - bottomGap);
  let cx = (width - cardW) / 2;
  let cy = pad;

  let angle = PI * cardFlipProgress;
  let scaleX = cos(angle);
  let showingBack = cardFlipProgress >= 0.5;
  let visualScaleX = max(0.05, abs(scaleX));

  let dropdownMenuRenderer = null;

  push();
  translate(cx + cardW / 2, cy + cardH / 2);
  scale(visualScaleX, 1);
  translate(-cardW / 2, -cardH / 2);

  if (!showingBack) {
    fill('#FFFFFF');
    stroke('#1E293B');
    strokeWeight(4);
    rect(0, 0, cardW, cardH, 26);

    stroke('#94A3B8');
    strokeWeight(1.5);
    rect(12, 12, cardW - 24, cardH - 24, 20);

    noStroke();
    fill('#0F172A');
    textAlign(CENTER, CENTER);
    textSize(min(25, cardW * 0.034));
    textStyle(BOLD);
    text("✎ 跑者造型卡牌（封面）", cardW / 2, 42);

    fill('#475569');
    textSize(14);
    textStyle(NORMAL);
    text("點選卡牌任意處翻轉到背面，即可挑選髮型、上衣、褲子、鞋子、頭飾與配飾！", cardW / 2, 70);

    let leftHalfW = cardW * 0.52;
    let rightHalfX = leftHalfW;
    let rightHalfW = cardW - leftHalfW;

    fill('#FFF5F5');
    stroke('#FCA5A5');
    strokeWeight(2);
    rect(24, 96, leftHalfW - 34, cardH - 154, 18);

    fill('#F0F9FF');
    stroke('#7DD3FC');
    strokeWeight(2);
    rect(rightHalfX + 10, 96, rightHalfW - 34, cardH - 154, 18);

    drawFrontRunner(
      24 + (leftHalfW - 34) / 2,
      96 + (cardH - 154) * 0.58,
      min(1.55, cardH / 340),
      playerCustom,
      `★ ${playerName}（你的角色）`,
      COLORS.switchRed,
      true,
      true
    );

    drawFrontRunner(
      rightHalfX + 10 + (rightHalfW - 34) / 2,
      96 + (cardH - 154) * 0.58,
      min(1.38, cardH / 370),
      cpuCustom,
      `${cpuName}（對手）`,
      COLORS.switchBlue,
      false,
      false
    );

    fill(COLORS.switchBlue);
    noStroke();
    rect(cardW / 2 - 125, cardH - 46, 250, 32, 16);
    fill(255);
    textSize(13.5);
    textStyle(BOLD);
    text("↻ 點擊卡牌翻轉到背面選造型", cardW / 2, cardH - 30);
  } else {
    fill('#FFFFFF');
    stroke('#1E293B');
    strokeWeight(4);
    rect(0, 0, cardW, cardH, 26);

    noStroke();
    fill(COLORS.switchRed);
    rect(18, 16, cardW - 36, 40, 14);
    fill(255);
    textAlign(LEFT, CENTER);
    textSize(17);
    textStyle(BOLD);
    text("✎ 跑者造型卡牌（背面・造型選單）", 34, 36);

    textAlign(RIGHT, CENTER);
    textSize(13);
    text("6 部位 × 各 8 種款式", cardW - 34, 36);

    let panelTop = 68;
    let panelH = cardH - panelTop - 18;
    let previewW = min(cardW * 0.34, 245);
    let previewX = 20;
    let menuX = previewX + previewW + 14;
    let menuW = cardW - menuX - 20;

    fill('#F8FAFC');
    stroke('#CBD5E1');
    strokeWeight(2.5);
    rect(previewX, panelTop, previewW, panelH, 18);

    drawFrontRunner(
      previewX + previewW / 2,
      panelTop + panelH * 0.44,
      min(1.42, panelH / 260),
      playerCustom,
      `★ ${playerName}`,
      COLORS.switchRed,
      true,
      true
    );

    noStroke();
    fill('#334155');
    textAlign(CENTER, CENTER);
    textSize(12);
    textStyle(BOLD);
    text(`對手：${cpuName}`, previewX + previewW / 2, panelTop + panelH - 54);

    fill('#FFFFFF');
    stroke('#CBD5E1');
    strokeWeight(2.5);
    rect(menuX, panelTop, menuW, panelH, 18);

    const partList = [
      { key: 'hair', label: '髮型' },
      { key: 'shirt', label: '上衣' },
      { key: 'pants', label: '褲子' },
      { key: 'shoes', label: '鞋子' },
      { key: 'headwear', label: '頭飾' },
      { key: 'accessory', label: '配飾' }
    ];

    let listStartY = panelTop + 14;
    let rowGap = (panelH - 24) / partList.length;
    let rowH = min(42, rowGap - 4);

    for (let i = 0; i < partList.length; i++) {
      let part = partList[i];
      let opts = APPEARANCE_OPTIONS[part.key];
      let curIdx = playerCustom[part.key];
      let ry = listStartY + i * rowGap;

      noStroke();
      fill('#1E293B');
      textAlign(LEFT, CENTER);
      textSize(14.5);
      textStyle(BOLD);
      text(`${part.label}：`, menuX + 16, ry + rowH / 2);

      let ddX = menuX + 74;
      let ddY = ry + 2;
      let ddW = max(145, menuW - 92);
      let ddH = min(36, rowH - 3);
      let isOpen = (openDropdownKey === part.key);

      let screenDdX = cx + cardW / 2 + (ddX - cardW / 2) * visualScaleX;
      let screenDdY = cy + ddY;
      let screenDdW = ddW * visualScaleX;
      let hover = (!showingBack ? false : (mouseX >= screenDdX && mouseX <= screenDdX + screenDdW && mouseY >= screenDdY && mouseY <= screenDdY + ddH));

      stroke(isOpen ? COLORS.switchBlue : '#1E293B');
      strokeWeight(isOpen ? 2.8 : 2);
      fill(hover || isOpen ? '#FFFBEB' : '#F8FAFC');
      rect(ddX, ddY, ddW, ddH, 10);

      let optColor = opts[curIdx].color || '#E2E8F0';
      noStroke();
      fill(optColor);
      ellipse(ddX + 16, ddY + ddH / 2, 13, 13);
      stroke('#1E293B');
      strokeWeight(1.2);
      noFill();
      ellipse(ddX + 16, ddY + ddH / 2, 13, 13);

      noStroke();
      fill('#1E293B');
      textAlign(LEFT, CENTER);
      textSize(13.5);
      textStyle(NORMAL);
      text(`${opts[curIdx].name} (${curIdx + 1}/8)`, ddX + 30, ddY + ddH / 2);

      textAlign(RIGHT, CENTER);
      textSize(12.5);
      textStyle(BOLD);
      fill(COLORS.switchBlue);
      text(isOpen ? "▲" : "▼", ddX + ddW - 12, ddY + ddH / 2);

      uiButtons.push({
        x: screenDdX,
        y: screenDdY,
        w: screenDdW,
        h: ddH,
        onClick: () => {
          openDropdownKey = (openDropdownKey === part.key) ? null : part.key;
        }
      });

      if (isOpen && cardFlipProgress > 0.96) {
        dropdownMenuRenderer = () => {
          let itemH = 29;
          let menuH = opts.length * itemH + 8;
          let menuY = screenDdY + ddH + 4;
          if (menuY + menuH > height - 12) {
            menuY = max(12, screenDdY - menuH - 4);
          }

          fill(255);
          stroke('#1E293B');
          strokeWeight(2.5);
          rect(screenDdX, menuY, screenDdW, menuH, 12);

          for (let k = 0; k < opts.length; k++) {
            let iy = menuY + 4 + k * itemH;
            let iHover = (mouseX >= screenDdX + 4 && mouseX <= screenDdX + screenDdW - 4 && mouseY >= iy && mouseY <= iy + itemH - 2);
            let selected = (k === curIdx);

            noStroke();
            if (iHover) {
              fill('#FFEAA7');
              rect(screenDdX + 4, iy, screenDdW - 8, itemH - 2, 7);
            } else if (selected) {
              fill('#E0F7FA');
              rect(screenDdX + 4, iy, screenDdW - 8, itemH - 2, 7);
            }

            fill(opts[k].color || '#E2E8F0');
            ellipse(screenDdX + 18, iy + (itemH - 2) / 2, 11, 11);

            fill('#1E293B');
            textAlign(LEFT, CENTER);
            textSize(13);
            textStyle(selected ? BOLD : NORMAL);
            text(`${k + 1}. ${opts[k].name}`, screenDdX + 32, iy + (itemH - 2) / 2);

            uiButtons.push({
              x: screenDdX + 4,
              y: iy,
              w: screenDdW - 8,
              h: itemH - 2,
              onClick: () => {
                playerCustom[part.key] = k;
                openDropdownKey = null;
              }
            });
          }
        };
      }
    }
  }

  pop();

  if (!showingBack && cardFlipProgress < 0.15) {
    uiButtons.push({
      x: cx,
      y: cy,
      w: cardW,
      h: cardH,
      onClick: () => {
        openDropdownKey = null;
        cardFlipped = true;
      }
    });
  }

  if (showingBack && cardFlipProgress > 0.85 && openDropdownKey === null) {
    let previewW = min(cardW * 0.34, 245);
    let previewX = cx + 20;
    let panelTop = cy + 68;
    let panelH = cardH - 68 - 18;
    drawActionButton(
      previewX + 16,
      panelTop + panelH - 38,
      previewW - 32,
      30,
      '#E2E8F0',
      "↻ 翻回封面",
      () => {
        openDropdownKey = null;
        cardFlipped = false;
      },
      '#1E293B',
      12.5
    );
  }

  let botY = cy + cardH + bottomGap;
  drawActionButton(cx, botY, 165, bottomBtnH, '#CBD5E1', "⬅ 返回說明", () => {
    openDropdownKey = null;
    setGameState('TITLE');
  }, '#2D3436', 15);

  let nextW = min(260, width * 0.34);
  drawActionButton(cx + cardW - nextW, botY, nextW, bottomBtnH, COLORS.switchBlue, "下一步：角色取名 ➜", () => {
    openDropdownKey = null;
    setGameState('NAME_INPUT');
  }, '#FFFFFF', 17);

  if (dropdownMenuRenderer) {
    dropdownMenuRenderer();
  }
}

// ==========================================
// 畫面 3：角色取名頁（支援輸入法選字）
// ==========================================
function drawNameInputScreen() {
  for (let y = 0; y < height; y++) {
    let c = lerpColor(color('#E8F5E9'), color('#C8E6C9'), y / height);
    stroke(c);
    line(0, y, width, y);
  }

  let cardW = min(width * 0.84, 680);
  let cardH = min(height * 0.86, 560);
  let cx = (width - cardW) / 2;
  let cy = (height - cardH) / 2;

  fill(255, 255, 255, 248);
  stroke('#2D3436');
  strokeWeight(4);
  rect(cx, cy, cardW, cardH, 26);

  noStroke();
  fill('#2D3436');
  textAlign(CENTER, CENTER);
  textSize(24);
  textStyle(BOLD);
  text("替你的馬拉松角色取名", cx + cardW / 2, cy + 36);

  drawFrontRunner(
    cx + cardW / 2,
    cy + 150,
    1.25,
    playerCustom,
    playerName || "未命名跑者",
    COLORS.switchRed,
    true,
    true
  );

  let boxW = min(380, cardW - 80);
  let boxH = 44;
  let boxX = cx + cardW / 2 - boxW / 2;
  let boxY = cy + 194;

  positionNameInputDom(boxX, boxY, boxW, boxH);

  fill('#64748B');
  textSize(12.5);
  textStyle(NORMAL);
  text("點選上方輸入框可正常打字與選字（最多 10 個字），或點選下方推薦名稱：", cx + cardW / 2, boxY + boxH + 18);

  let chipW = 104;
  let chipH = 32;
  let gapX = 12;
  let totalChipsW = 3 * chipW + 2 * gapX;
  let chipStartX = cx + cardW / 2 - totalChipsW / 2;
  let chipStartY = boxY + boxH + 36;

  for (let i = 0; i < QUICK_NAMES.length; i++) {
    let row = floor(i / 3);
    let col = i % 3;
    let qx = chipStartX + col * (chipW + gapX);
    let qy = chipStartY + row * (chipH + 10);
    drawActionButton(qx, qy, chipW, chipH, '#E2E8F0', QUICK_NAMES[i], () => {
      playerName = QUICK_NAMES[i];
      if (nameInputDom) {
        nameInputDom.value(playerName);
      }
    }, '#2D3436', 13);
  }

  let botY = cy + cardH - 64;
  drawActionButton(cx + 36, botY, 175, 48, '#CBD5E1', "⬅ 重新選造型", () => {
    setGameState('CUSTOMIZE');
  }, '#2D3436', 15);

  drawActionButton(cx + cardW - 236, botY, 200, 48, COLORS.switchRed, "🏁 開始比賽！", () => {
    if (nameInputDom) {
      playerName = nameInputDom.value();
    }
    if (!playerName || playerName.trim() === "") {
      playerName = "跑者小智";
    }
    unlockAudio();
    prepareMatchData();
    setGameState('RUNNING');
  }, '#FFFFFF', 18);
}

// ==========================================
// 跑步邏輯更新
// ==========================================
function updateRunning() {
  isBoosting = (keyIsDown(32) && stamina > 0);

  let staminaFactor = map(stamina, 0, 100, 0.5, 1.15);
  let speedMult = isBoosting ? 1.85 : 1.0;
  let drainMult = isBoosting ? 2.4 : 1.0;

  let playerSpeed = 0.0042 * staminaFactor * speedMult;
  let cpuSpeed = 0.00385 + sin(frameCount * 0.015) * 0.00055;

  let prevDist = playerDist;
  playerDist += playerSpeed;
  cpuDist += cpuSpeed;

  let distDelta = playerDist - prevDist;
  stamina -= distDelta * DRAIN_PER_KM * drainMult;
  stamina = constrain(stamina, 0, 100);

  runCycle += 0.14 * staminaFactor * speedMult;

  if (stamina <= 0) {
    stamina = 0;
    isBoosting = false;
    endAnimTimer = 0;
    gameResult = 'LOSE_STAMINA';
    setGameState('GAMEOVER');
    return;
  }

  for (let st of stations) {
    if (!st.triggered && playerDist >= st.dist) {
      st.triggered = true;
      playerDist = st.dist;
      isBoosting = false;
      currentStation = st;
      stationQuizIndex = 0;
      setGameState('QUIZ');
      return;
    }
  }

  if (playerDist >= TOTAL_DIST || cpuDist >= TOTAL_DIST) {
    isBoosting = false;
    endAnimTimer = 0;
    if (playerDist >= TOTAL_DIST && playerDist >= cpuDist) {
      gameResult = 'WIN';
      playVictoryFanfare();
    } else {
      gameResult = 'LOSE_CPU';
    }
    playerDist = min(playerDist, TOTAL_DIST);
    cpuDist = min(cpuDist, TOTAL_DIST);
    setGameState('GAMEOVER');
  }
}

// ==========================================
// 完整賽道場景繪製（樹大於補給站；草皮觀眾變大但不大於跑者）
// ==========================================
function drawRaceScene(animate) {
  let horizonY = height * 0.52;
  let trackTopY = height * 0.57;
  let trackHeight = height * 0.235;
  let bottomGrassY = trackTopY + trackHeight;

  for (let y = 0; y < horizonY; y++) {
    let c = lerpColor(color(COLORS.skyTop), color(COLORS.skyBottom), y / horizonY);
    stroke(c);
    line(0, y, width, y);
  }
  noStroke();

  fill(255, 255, 255, 225);
  for (let cl of clouds) {
    if (animate) cl.x -= 0.3;
    if (cl.x < -120) cl.x = width + 120;
    drawCloud(cl.x, cl.y, cl.s);
  }

  fill('#88E086');
  ellipse(width * 0.22, horizonY, width * 0.6, height * 0.20);
  ellipse(width * 0.78, horizonY, width * 0.7, height * 0.24);

  fill(COLORS.grass);
  rect(0, horizonY - 12, width, trackTopY - horizonY + 14);

  for (let t of trees) {
    let screenX = ((t.x - playerDist * 380) % (width + 200) + (width + 200)) % (width + 200) - 100;
    drawTree(screenX, trackTopY - 4, t.scale);
  }

  fill(COLORS.track);
  rect(0, trackTopY, width, trackHeight);

  stroke(255, 255, 255, 210);
  strokeWeight(4);
  line(0, trackTopY + 2, width, trackTopY + 2);
  line(0, trackTopY + trackHeight * 0.5, width, trackTopY + trackHeight * 0.5);
  line(0, trackTopY + trackHeight - 2, width, trackTopY + trackHeight - 2);

  drawTrackAndStations(trackTopY, trackHeight);
  drawSideRunners(trackTopY, trackHeight, animate);

  noStroke();
  fill(COLORS.grassDark);
  rect(0, bottomGrassY, width, height - bottomGrassY);

  fill('#5CD85A');
  rect(0, bottomGrassY + 12, width, height - bottomGrassY - 12);

  let runnerScale = constrain(height / 720, 0.85, 1.25);
  drawCheeringCrowd(bottomGrassY + (height - bottomGrassY) * 0.58, animate, runnerScale);
}

function drawCloud(x, y, s) {
  push();
  translate(x, y);
  scale(s);
  ellipse(0, 0, 72, 42);
  ellipse(-26, 6, 52, 32);
  ellipse(26, 6, 56, 34);
  pop();
}

function drawTree(x, y, s) {
  push();
  translate(x, y);
  scale(s);
  stroke('#2D3436');
  strokeWeight(2.5);
  fill('#8D6E63');
  rect(-7, -30, 14, 30, 3);
  fill('#2ECC71');
  ellipse(0, -54, 62, 56);
  ellipse(-20, -40, 42, 38);
  ellipse(20, -40, 42, 38);
  pop();
}

function drawTrackAndStations(trackTopY, trackHeight) {
  const playerScreenX = width * 0.25;
  const pxPerKm = max(360, width * 0.42);

  for (let km = 1; km <= TOTAL_DIST; km++) {
    let sx = playerScreenX + (km - playerDist) * pxPerKm;
    if (sx > -80 && sx < width + 80) {
      stroke(255, 255, 255, 130);
      strokeWeight(3);
      line(sx, trackTopY + 4, sx, trackTopY + trackHeight - 4);

      noStroke();
      fill('#2D3436');
      rect(sx - 3, trackTopY - 32, 6, 32);
      fill('#FFFFFF');
      stroke('#2D3436');
      strokeWeight(2.5);
      rect(sx - 26, trackTopY - 54, 52, 24, 8);
      noStroke();
      fill('#2D3436');
      textAlign(CENTER, CENTER);
      textSize(12);
      textStyle(BOLD);
      text(km + " km", sx, trackTopY - 42);
    }
  }

  let finishX = playerScreenX + (TOTAL_DIST - playerDist) * pxPerKm;
  if (finishX > -120 && finishX < width + 120) {
    let rows = 8;
    let cellH = (trackHeight - 6) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 2; c++) {
        fill((r + c) % 2 === 0 ? 255 : 30);
        noStroke();
        rect(finishX - 10 + c * 10, trackTopY + 3 + r * cellH, 10, cellH);
      }
    }
    fill(COLORS.switchRed);
    stroke('#2D3436');
    strokeWeight(3);
    rect(finishX - 50, trackTopY - 92, 100, 34, 10);
    noStroke();
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(15);
    text("GOAL 10K", finishX, trackTopY - 75);
  }

  for (let st of stations) {
    let sx = playerScreenX + (st.dist - playerDist) * pxPerKm;
    if (sx > -160 && sx < width + 160) {
      drawStationBooth(sx, trackTopY - 3, st.type, st.triggered);
    }
  }
}

function drawStationBooth(x, y, type, triggered) {
  push();
  translate(x, y);
  let isMajor = (type === 'MAJOR');
  let w = isMajor ? 116 : 78;
  let h = isMajor ? 72 : 54;

  stroke('#2D3436');
  strokeWeight(3);
  line(-w / 2 + 8, 0, -w / 2 + 8, -h);
  line(w / 2 - 8, 0, w / 2 - 8, -h);

  fill(triggered ? '#B2BEC3' : '#FFEAA7');
  rect(-w / 2, -22, w, 22, 4);

  fill(triggered ? '#95A5A6' : (isMajor ? COLORS.switchRed : COLORS.switchBlue));
  beginShape();
  vertex(-w / 2 - 7, -h + 16);
  vertex(0, -h - 17);
  vertex(w / 2 + 7, -h + 16);
  endShape(CLOSE);

  noStroke();
  fill(255);
  textAlign(CENTER, CENTER);
  textStyle(BOLD);
  textSize(isMajor ? 14 : 12);
  text(isMajor ? "大補給站 (3題)" : "小補給", 0, -h + 6);

  if (!triggered) {
    fill('#00CEC9');
    rect(-15, -34, 10, 12, 2);
    if (isMajor) {
      fill('#FDCB6E');
      arc(13, -27, 17, 12, 0, PI);
    }
  }
  pop();
}

function drawSideRunners(trackTopY, trackHeight, animate) {
  const playerScreenX = width * 0.25;
  const pxPerKm = max(360, width * 0.42);

  let cpuScreenX = playerScreenX + (cpuDist - playerDist) * pxPerKm;
  cpuScreenX = constrain(cpuScreenX, 70, width - 70);

  let sc = constrain(height / 720, 0.85, 1.25);

  drawSideRunnerCharacter(
    cpuScreenX,
    trackTopY + trackHeight * 0.27,
    sc,
    cpuCustom,
    cpuName,
    COLORS.switchBlue,
    runCycle * 0.95 + 1.5,
    animate,
    false
  );

  drawSideRunnerCharacter(
    playerScreenX,
    trackTopY + trackHeight * 0.78,
    sc,
    playerCustom,
    playerName,
    COLORS.switchRed,
    runCycle,
    animate,
    isBoosting
  );
}

function drawSideRunnerCharacter(x, y, sc, custom, label, tagColor, cycle, animate, boosting) {
  const hair = APPEARANCE_OPTIONS.hair[custom.hair];
  const shirt = APPEARANCE_OPTIONS.shirt[custom.shirt];
  const pants = APPEARANCE_OPTIONS.pants[custom.pants];
  const shoes = APPEARANCE_OPTIONS.shoes[custom.shoes];
  const hw = APPEARANCE_OPTIONS.headwear[custom.headwear];
  const acc = APPEARANCE_OPTIONS.accessory[custom.accessory];

  push();
  translate(x, y);
  scale(sc);

  if (boosting) {
    noStroke();
    fill(255, 214, 102, 120);
    ellipse(-18, -12, 54, 24);
    stroke('#FF9F43');
    strokeWeight(2.5);
    line(-34, -22, -20, -22);
    line(-38, -10, -22, -10);
    line(-32, 2, -18, 2);
  }

  noStroke();
  fill(0, 0, 0, 45);
  ellipse(0, 24, 42, 10);

  let bounce = animate ? abs(sin(cycle)) * -6 : 0;
  let legAngle = animate ? sin(cycle) * 0.7 : 0.1;
  let armAngle = animate ? -sin(cycle) * 0.8 : -0.2;

  translate(0, bounce);
  stroke('#2D3436');
  strokeWeight(2.8);
  strokeJoin(ROUND);

  push();
  translate(0, 7);
  rotate(-legAngle);
  fill(pants.color);
  rect(-4, 0, 8, 14, 4);
  fill(shoes.color);
  rect(-4, 11, 13, 6.5, 3);
  pop();

  push();
  translate(0, -10);
  rotate(-armAngle);
  fill('#FFEAA7');
  rect(-4, 0, 8, 14, 4);
  pop();

  fill(shirt.color);
  rect(-13, -15, 26, 24, 9);

  if (acc.id === 'scarf_red') {
    fill(acc.color);
    rect(-12, -16, 24, 5, 2);
  }

  noStroke();
  fill(255);
  rect(-8, -9, 16, 9, 3);
  fill('#2D3436');
  textSize(7.5);
  textAlign(CENTER, CENTER);
  text(tagColor === COLORS.switchRed ? "01" : "02", 0, -4.5);

  stroke('#2D3436');
  strokeWeight(2.8);
  push();
  translate(0, 7);
  rotate(legAngle);
  fill(pants.color);
  rect(-4, 0, 8, 14, 4);
  fill(shoes.color);
  rect(-4, 11, 13, 6.5, 3);
  pop();

  fill('#FFEAA7');
  ellipse(2, -29, 30, 28);

  fill(hair.color);
  arc(2, -32, 31, 22, PI, TWO_PI, CHORD);
  if (hair.id.includes('ponytail') || hair.id.includes('twin')) {
    ellipse(-14, -33, 12, 8);
  }

  if (hw.id.includes('visor')) {
    fill(hw.color);
    rect(-12, -41, 28, 5.5, 2.5);
    rect(8, -37, 13, 4, 2);
  } else if (hw.id.includes('cap')) {
    fill(hw.color);
    arc(2, -34, 31, 20, PI, TWO_PI, CHORD);
    rect(4, -35, 17, 4.5, 2);
  } else if (hw.id.includes('band') || hw.id.includes('crown')) {
    fill(hw.color);
    rect(-13, -38, 30, 5.5, 2.5);
  }

  noStroke();
  if (acc.id === 'sunglasses') {
    fill(acc.color);
    rect(1, -32, 14, 6.5, 2);
  } else {
    fill('#2D3436');
    ellipse(9, -29, 3.8, 4.8);
  }
  if (acc.id === 'headphone') {
    stroke(acc.color);
    strokeWeight(3);
    noFill();
    arc(2, -31, 34, 32, PI, TWO_PI);
    noStroke();
    fill(acc.color);
    ellipse(-14, -29, 6, 10);
  }

  stroke('#2D3436');
  strokeWeight(2.8);
  push();
  translate(0, -10);
  rotate(armAngle);
  fill('#FFEAA7');
  rect(-4, 0, 8, 14, 4);
  if (acc.id === 'watch') {
    fill(acc.color);
    noStroke();
    rect(-5, 8, 10, 4, 1);
  }
  pop();

  noStroke();
  fill(tagColor);
  let tw = max(62, textWidth(label) + 18);
  rect(-tw / 2, -64, tw, 18, 9);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(10);
  textStyle(BOLD);
  text(label, 0, -55);

  pop();
}

// ==========================================
// 正面面向螢幕的跑者（支援一般表情、痛哭流涕表情與縮小標籤）
// ==========================================
function drawFrontRunner(x, y, sc, custom, label, tagColor, isPlayer, highlightSelf = false, crying = false, compactBadge = false) {
  const hair = APPEARANCE_OPTIONS.hair[custom.hair];
  const shirt = APPEARANCE_OPTIONS.shirt[custom.shirt];
  const pants = APPEARANCE_OPTIONS.pants[custom.pants];
  const shoes = APPEARANCE_OPTIONS.shoes[custom.shoes];
  const hw = APPEARANCE_OPTIONS.headwear[custom.headwear];
  const acc = APPEARANCE_OPTIONS.accessory[custom.accessory];

  push();
  translate(x, y);
  scale(sc);

  noStroke();
  fill(0, 0, 0, 35);
  ellipse(0, 22, 54, 11);

  stroke('#2D3436');
  strokeWeight(2.8);
  strokeJoin(ROUND);

  if (hair.id.includes('twin')) {
    fill(hair.color);
    ellipse(-19, -24, 11, 18);
    ellipse(19, -24, 11, 18);
  } else if (hair.id.includes('ponytail')) {
    fill(hair.color);
    ellipse(0, -45, 14, 10);
  }

  fill(pants.color);
  rect(-11, 4, 9, 13, 4);
  rect(2, 4, 9, 13, 4);

  fill(shoes.color);
  rect(-13, 14, 12, 7, 3);
  rect(1, 14, 12, 7, 3);

  fill(pants.color);
  rect(-13, 0, 26, 8, 4);

  fill('#FFEAA7');
  rect(-19, -15, 7, 15, 3.5);
  rect(12, -15, 7, 15, 3.5);

  if (acc.id === 'watch') {
    noStroke();
    fill(acc.color);
    rect(-19.5, -5, 8, 4, 1);
    stroke('#2D3436');
    strokeWeight(2.8);
  }

  fill(shirt.color);
  rect(-14, -17, 28, 20, 8);

  if (acc.id === 'scarf_red') {
    fill(acc.color);
    rect(-12, -18, 24, 5, 2);
  }

  if (acc.id === 'star_pin' || acc.id === 'heart_pin' || acc.id === 'medal_sil') {
    fill(acc.color);
    stroke('#2D3436');
    strokeWeight(1.5);
    ellipse(7, -11, 7, 7);
    stroke('#2D3436');
    strokeWeight(2.8);
  }

  noStroke();
  fill(255);
  rect(-8, -8, 16, 8, 2.5);
  fill('#2D3436');
  textSize(7);
  textAlign(CENTER, CENTER);
  text(isPlayer ? "01" : "02", 0, -4);

  stroke('#2D3436');
  strokeWeight(2.8);
  fill('#FFEAA7');
  ellipse(0, -30, 32, 28);

  fill(hair.color);
  if (hair.id.includes('bob') || hair.id.includes('twin')) {
    arc(0, -32, 34, 24, PI, TWO_PI, CHORD);
    rect(-16, -32, 6, 13, 3);
    rect(10, -32, 6, 13, 3);
  } else {
    arc(0, -33, 33, 22, PI, TWO_PI, CHORD);
  }

  if (hw.id.includes('visor')) {
    fill(hw.color);
    rect(-15, -42, 30, 6, 3);
  } else if (hw.id.includes('cap')) {
    fill(hw.color);
    arc(0, -35, 33, 20, PI, TWO_PI, CHORD);
    rect(-14, -36, 28, 5, 2);
  } else if (hw.id.includes('band') || hw.id.includes('crown')) {
    fill(hw.color);
    rect(-15, -39, 30, 5.5, 2.5);
  }

  noStroke();
  if (crying) {
    stroke('#2D3436');
    strokeWeight(2.2);
    line(-10, -31, -4, -28);
    line(-10, -28, -4, -31);
    line(4, -31, 10, -28);
    line(4, -28, 10, -31);

    noStroke();
    fill('#00CEC9');
    let tearLen = 10 + sin(frameCount * 0.25) * 4.5;
    rect(-9.5, -27, 4.2, tearLen, 2);
    rect(5.5, -27, 4.2, tearLen, 2);

    fill('#FF7675');
    stroke('#2D3436');
    strokeWeight(2);
    ellipse(0, -22, 10.5, 8.5);
  } else {
    if (acc.id === 'sunglasses') {
      fill(acc.color);
      rect(-11, -33, 9.5, 6.5, 2);
      rect(1.5, -33, 9.5, 6.5, 2);
      stroke(acc.color);
      strokeWeight(2);
      line(-1.5, -30, 1.5, -30);
      noStroke();
    } else {
      fill('#2D3436');
      ellipse(-6, -30, 3.8, 4.8);
      ellipse(6, -30, 3.8, 4.8);
    }

    fill(255, 118, 117, 150);
    ellipse(-10, -25, 5.5, 3);
    ellipse(10, -25, 5.5, 3);

    stroke('#2D3436');
    strokeWeight(1.8);
    noFill();
    arc(0, -25, 7, 5, 0.15 * PI, 0.85 * PI);
  }

  if (acc.id === 'headphone') {
    stroke(acc.color);
    strokeWeight(3);
    noFill();
    arc(0, -31, 36, 32, PI, TWO_PI);
    noStroke();
    fill(acc.color);
    ellipse(-17, -29, 6, 10);
    ellipse(17, -29, 6, 10);
  }

  // 名稱小框框（compactBadge 時縮小並收緊，避免撞到框框邊界）
  let fontSz = compactBadge ? 7.8 : 10.5;
  textSize(fontSz);
  textStyle(BOLD);
  let tw = compactBadge
    ? min(66, max(44, textWidth(label) + 10))
    : max(84, textWidth(label) + 24);
  let th = compactBadge ? 15 : 22;
  let ty = compactBadge ? -63 : -71;

  fill(tagColor);
  stroke('#2D3436');
  strokeWeight(compactBadge ? 1.5 : 2);
  rect(-tw / 2, ty, tw, th, th / 2);

  noStroke();
  fill(255);
  textAlign(CENTER, CENTER);
  text(label, 0, ty + th / 2);

  pop();
}

function drawCheeringCrowd(baseY, animate, runnerScale) {
  let maxCrowdScale = min(1.14, runnerScale * 0.92);

  for (let sp of spectators) {
    let t = animate ? frameCount * 0.12 + sp.phase : sp.phase;
    let jump = abs(sin(t)) * -5;
    let wave = sin(t * 1.4) * 0.45;

    push();
    translate(sp.x, baseY + jump);
    scale(maxCrowdScale);

    noStroke();
    fill(0, 0, 0, 30);
    ellipse(0, 16, 26, 7);

    stroke('#2D3436');
    strokeWeight(2.2);

    fill('#2D3436');
    rect(-7, 2, 5, 11, 2.5);
    rect(2, 2, 5, 11, 2.5);

    fill(sp.shirt);
    rect(-9, -12, 18, 16, 6);

    push();
    translate(-10, -10);
    rotate(-0.7 + wave);
    fill(sp.skin);
    rect(-3, -10, 5, 11, 2.5);
    if (sp.cheerType === 0) {
      noStroke();
      fill(sp.pom);
      rect(-3, -18, 5, 9, 2);
    }
    pop();

    push();
    translate(10, -10);
    rotate(0.7 - wave);
    fill(sp.skin);
    rect(-2, -10, 5, 11, 2.5);
    if (sp.cheerType === 0) {
      noStroke();
      fill(sp.pom);
      rect(-2, -18, 5, 9, 2);
    } else if (sp.cheerType === 1) {
      noStroke();
      fill(sp.pom);
      ellipse(0, -14, 9, 9);
    }
    pop();

    stroke('#2D3436');
    strokeWeight(2.2);
    fill(sp.skin);
    ellipse(0, -21, 18, 17);

    noStroke();
    fill('#2D3436');
    ellipse(-3.5, -22, 2.5, 3);
    ellipse(3.5, -22, 2.5, 3);

    pop();
  }
}

// ==========================================
// 頂部儀表板 HUD（兩框等高變大＋內部元素放大）
// ==========================================
function drawTopHUD() {
  let pad = 18;
  let hudW1 = min(335, width * 0.32);
  let hudW2 = width - pad * 3 - hudW1;
  let hudX2 = pad * 2 + hudW1;
  let hudH = 118;

  fill(255, 255, 255, 245);
  stroke('#2D3436');
  strokeWeight(3.2);
  rect(pad, 14, hudW1, hudH, 18);

  noStroke();
  fill('#2D3436');
  textAlign(LEFT, CENTER);
  textSize(16);
  textStyle(BOLD);
  text("⚡ 選手體力值", pad + 16, 36);

  textAlign(RIGHT, CENTER);
  fill(stamina > 40 ? '#00B894' : '#D63031');
  textSize(19);
  text(nf(stamina, 1, 0) + "%", pad + hudW1 - 16, 36);

  fill('#E2E8F0');
  rect(pad + 16, 56, hudW1 - 32, 22, 11);

  let barColor = stamina > 50 ? '#00B894' : (stamina > 25 ? '#FDCB6E' : '#FF3C28');
  fill(barColor);
  let barW = map(stamina, 0, 100, 0, hudW1 - 32);
  if (barW > 0) rect(pad + 16, 56, barW, 22, 11);

  textAlign(LEFT, CENTER);
  textSize(13);
  textStyle(BOLD);
  fill(isBoosting ? '#FF3C28' : '#475569');
  text(isBoosting ? "🔥 空白鍵加速中！體力快速消耗！" : "按住 [空白鍵] 加速（耗體較快）", pad + 16, 100);

  fill(255, 255, 255, 245);
  stroke('#2D3436');
  strokeWeight(3.2);
  rect(hudX2, 14, hudW2, hudH, 18);

  noStroke();
  fill('#2D3436');
  textAlign(LEFT, CENTER);
  textSize(14.5);
  textStyle(BOLD);
  text(`🏁 10K 進度：${playerName} ${nf(playerDist, 1, 2)} km  |  ${cpuName} ${nf(cpuDist, 1, 2)} km`, hudX2 + 18, 34);

  if (hudW2 > 470) {
    let legX = hudX2 + hudW2 - 175;
    let legY = 34;
    fill(COLORS.switchRed);
    quad(legX, legY - 6.5, legX + 6.5, legY, legX, legY + 6.5, legX - 6.5, legY);
    fill('#2D3436');
    textSize(12.5);
    textStyle(BOLD);
    text("大補給", legX + 11, legY);

    fill(COLORS.switchBlue);
    triangle(legX + 72, legY + 6, legX + 66, legY - 5.5, legX + 78, legY - 5.5);
    fill('#2D3436');
    text("小補給", legX + 83, legY);
  }

  let trackX = hudX2 + 40;
  let trackW = max(130, hudW2 - 88);
  let trackY = 86;

  let segCount = 10;
  let segW = trackW / segCount;
  for (let s = 0; s < segCount; s++) {
    stroke(s % 2 === 0 ? '#FF8A65' : '#FFAB91');
    strokeWeight(10);
    line(trackX + s * segW, trackY, trackX + (s + 1) * segW, trackY);
  }

  let flagX = trackX + trackW;
  stroke('#2D3436');
  strokeWeight(2.5);
  line(flagX, trackY - 17, flagX, trackY + 17);
  noStroke();
  fill(COLORS.switchRed);
  rect(flagX, trackY - 17, 15, 10);
  fill(255);
  rect(flagX + 7.5, trackY - 17, 7.5, 5);

  for (let st of stations) {
    let sx = trackX + (st.dist / TOTAL_DIST) * trackW;
    if (st.type === 'MAJOR') {
      fill(st.triggered ? '#CBD5E1' : COLORS.switchRed);
      stroke('#2D3436');
      strokeWeight(1.8);
      quad(sx, trackY - 9, sx + 8, trackY, sx, trackY + 9, sx - 8, trackY);
    } else {
      fill(st.triggered ? '#CBD5E1' : COLORS.switchBlue);
      stroke('#2D3436');
      strokeWeight(1.8);
      triangle(sx, trackY + 8, sx - 6.5, trackY - 6, sx + 6.5, trackY - 6);
    }
  }

  let playerX = trackX + constrain(playerDist / TOTAL_DIST, 0, 1) * trackW;
  let cpuX = trackX + constrain(cpuDist / TOTAL_DIST, 0, 1) * trackW;

  drawTopBottomBellyRunner(playerX, trackY - 17, playerCustom, playerName, COLORS.switchRed, true);
  drawTopBottomBellyRunner(cpuX, trackY + 21, cpuCustom, cpuName, COLORS.switchBlue, false);
}

function drawTopBottomBellyRunner(x, y, custom, name, tagColor, isTop) {
  const shirt = APPEARANCE_OPTIONS.shirt[custom.shirt];
  const hair = APPEARANCE_OPTIONS.hair[custom.hair];
  let hop = sin(frameCount * 0.25 + (isTop ? 0 : 2)) * 2.0;

  push();
  translate(x, y + hop);
  scale(1.22);

  stroke('#2D3436');
  strokeWeight(1.6);
  fill('#FFEAA7');
  ellipse(0, -11, 9.5, 9.5);
  noStroke();
  fill(hair.color);
  arc(0, -12, 9.5, 7.5, PI, TWO_PI, CHORD);

  stroke('#2D3436');
  strokeWeight(1.6);
  fill(shirt.color);
  rect(-4.8, -6, 9.6, 7.5, 2);

  noStroke();
  fill(tagColor);
  let nw = max(40, textWidth(name) * 0.78 + 8);
  rect(-nw / 2, -1, nw, 11.5, 5.75);

  fill(255);
  textAlign(CENTER, CENTER);
  textSize(8);
  textStyle(BOLD);
  text(name, 0, 4.75);

  pop();
}

// ==========================================
// 補給站選擇題視窗
// ==========================================
function drawQuizModal() {
  fill(0, 0, 0, 135);
  noStroke();
  rect(0, 0, width, height);

  let isMajor = (currentStation.type === 'MAJOR');
  let qObj = currentStation.questions[stationQuizIndex];

  let mw = min(width * 0.88, 740);
  let mh = min(height * 0.78, 475);
  let mx = (width - mw) / 2;
  let my = (height - mh) / 2;

  fill(255);
  stroke('#2D3436');
  strokeWeight(4);
  rect(mx, my, mw, mh, 24);

  noStroke();
  fill(isMajor ? COLORS.switchRed : COLORS.switchBlue);
  rect(mx + 2, my + 2, mw - 4, 56, 21, 21, 0, 0);

  fill(255);
  textAlign(LEFT, CENTER);
  textSize(18);
  textStyle(BOLD);
  let titleText = isMajor
    ? `⛺ 大補給站 (${currentStation.dist} km) — 第 ${stationQuizIndex + 1} / 3 題`
    : `🥤 小補給站 (${currentStation.dist} km) — 知識問答`;
  text(titleText, mx + 24, my + 30);

  textAlign(RIGHT, CENTER);
  textSize(14);
  text(isMajor ? "答對 +15% / 答錯 -10%" : "答對 +10% / 答錯 -5%", mx + mw - 24, my + 30);

  fill('#2D3436');
  textAlign(LEFT, TOP);
  textSize(22);
  textStyle(BOLD);
  text(qObj.q, mx + 32, my + 74, mw - 64, 76);

  const labels = ["A", "B", "C", "D"];
  let optStartY = my + 158;
  let optGap = (mh - 178) / 4;

  for (let i = 0; i < 4; i++) {
    let bx = mx + 32;
    let by = optStartY + i * optGap;
    let bw = mw - 64;
    let bh = min(52, optGap - 8);

    let isHover = (mouseX > bx && mouseX < bx + bw && mouseY > by && mouseY < by + bh);

    stroke('#2D3436');
    strokeWeight(2.5);
    fill(isHover ? '#FFEAA7' : '#F8F9FA');
    rect(bx, by, bw, bh, 12);

    noStroke();
    fill(isHover ? COLORS.switchRed : '#2D3436');
    ellipse(bx + 26, by + bh / 2, 28, 28);
    fill(255);
    textAlign(CENTER, CENTER);
    textSize(14.5);
    textStyle(BOLD);
    text(labels[i], bx + 26, by + bh / 2);

    fill('#2D3436');
    textAlign(LEFT, CENTER);
    textSize(18);
    textStyle(BOLD);
    text(qObj.options[i], bx + 54, by + bh / 2);

    uiButtons.push({
      x: bx, y: by, w: bw, h: bh,
      onClick: () => handleAnswer(i === qObj.ans)
    });
  }
}

// ==========================================
// 答題結果與補給品回饋畫面（僅框框內變色：答對綠、答錯紅；人物標籤縮小不撞框）
// ==========================================
function drawFeedbackModal() {
  fill(0, 0, 0, 140);
  noStroke();
  rect(0, 0, width, height);

  let ok = lastFeedback.isCorrect;

  let mw = min(width * 0.86, 650);
  let mh = 340;
  let mx = (width - mw) / 2;
  let my = (height - mh) / 2;

  if (ok) {
    fill('#F0FDF4');
    stroke('#16A34A');
    strokeWeight(4);
  } else {
    fill('#FEF2F2');
    stroke('#DC2626');
    strokeWeight(4);
  }
  rect(mx, my, mw, mh, 24);

  noStroke();
  fill(ok ? '#DCFCE7' : '#FEE2E2');
  rect(mx + mw * 0.35, my + 62, mw * 0.65 - 6, mh - 68, 16);

  fill(ok ? '#16A34A' : '#EF4444');
  rect(mx + 2, my + 2, mw - 4, 56, 21, 21, 0, 0);

  fill(255);
  textAlign(CENTER, CENTER);
  textSize(21);
  textStyle(BOLD);
  text(ok ? "🎉 回答正確！叮咚！" : "💥 回答錯誤！嘟嘟～", mx + mw / 2, my + 30);

  // 左側放大人物＋縮小標籤，避免與回饋框框撞到
  let charX = mx + mw * 0.18;
  let charY = my + 224;
  let charScale = min(1.75, mw * 0.0026);
  drawFrontRunner(
    charX,
    charY,
    charScale,
    playerCustom,
    playerName,
    ok ? '#16A34A' : '#DC2626',
    true,
    false,
    !ok,
    true
  );

  // 右側補給品與體力變化資訊
  let infoCenterX = mx + mw * 0.675;
  drawSupplyItemIcon(infoCenterX, my + 114, lastFeedback.itemKey);

  fill('#2D3436');
  textSize(18);
  textStyle(BOLD);
  text(`獲得補給：【${lastFeedback.item}】`, infoCenterX, my + 178);

  fill(ok ? '#15803D' : '#B91C1C');
  textSize(22);
  let sign = lastFeedback.delta > 0 ? "+" : "";
  text(`體力 ${sign}${lastFeedback.delta}%  (目前體力: ${nf(stamina, 1, 0)}%)`, infoCenterX, my + 220);

  fill(ok ? '#166534' : '#991B1B');
  textSize(13.5);
  textStyle(NORMAL);
  text("點擊畫面任意處繼續...", infoCenterX, my + 276);
}

function drawSupplyItemIcon(x, y, key) {
  push();
  translate(x, y);
  stroke('#2D3436');
  strokeWeight(3);

  if (key === 'WATER') {
    fill('#74B9FF');
    rect(-14, -22, 28, 46, 6);
    fill('#0984E3');
    rect(-8, -30, 16, 8, 2);
    fill(255);
    noStroke();
    rect(-12, -5, 24, 12);
  } else if (key === 'BANANA') {
    fill('#FFEAA7');
    arc(0, -5, 56, 48, 0.2, PI - 0.2, CHORD);
    fill('#636E72');
    rect(-28, -8, 6, 6);
  } else if (key === 'SPORTS_DRINK') {
    fill('#55EFC4');
    rect(-15, -22, 30, 46, 8);
    fill('#FFFFFF');
    rect(-7, -30, 14, 8, 2);
    fill('#FDCB6E');
    noStroke();
    triangle(-3, -10, 5, -2, -1, -2);
    triangle(3, 8, -5, 0, 1, 0);
  } else if (key === 'CHICKEN') {
    fill('#E17055');
    beginShape();
    vertex(-26, -10);
    vertex(0, -24);
    vertex(28, -6);
    vertex(20, 20);
    vertex(-22, 16);
    endShape(CLOSE);
    fill('#FAB1A0');
    noStroke();
    ellipse(-6, -4, 8, 8);
    ellipse(10, 4, 6, 6);
  } else if (key === 'CAKE') {
    fill('#FDCB6E');
    triangle(-25, 18, 25, 18, 25, -12);
    fill('#FFF');
    rect(-25, 4, 50, 6);
    fill('#FF3C28');
    ellipse(12, -16, 12, 12);
  } else {
    fill('#D6A2E8');
    quad(-16, -20, 16, -20, 12, 24, -12, 24);
    fill('#2D3436');
    noStroke();
    ellipse(-5, 16, 5, 5);
    ellipse(3, 18, 5, 5);
    ellipse(0, 12, 5, 5);
    ellipse(6, 13, 5, 5);
  }
  pop();
}

// ==========================================
// 結算畫面（中途死掉僅框框內紅＋左邊人放大且不撞字）
// ==========================================
function drawGameOverOverlay() {
  let isFailedFinish = (gameResult !== 'WIN');
  // 螢幕外圍維持一般深色半透明遮罩，只有框框內呈現紅色
  fill(color(15, 23, 42, 165));
  noStroke();
  rect(0, 0, width, height);

  if (gameResult === 'WIN') {
    drawConfettiEffect();
  }

  let mw = min(width * 0.92, 820);
  let mh = min(height * 0.88, 560);
  let mx = (width - mw) / 2;
  let my = (height - mh) / 2;

  if (isFailedFinish) {
    fill('#FEE2E2');
    stroke('#991B1B');
    strokeWeight(5);
  } else {
    fill(255);
    stroke('#2D3436');
    strokeWeight(4);
  }
  rect(mx, my, mw, mh, 28);

  noStroke();
  textAlign(CENTER, CENTER);

  if (gameResult === 'WIN') {
    fill('#00B894');
    textSize(min(28, mw * 0.038));
    textStyle(BOLD);
    text(`🏆 恭喜完賽！${playerName} 勇奪冠軍！`, mx + mw / 2, my + 38);

    drawChampionOnStep(
      mx + mw * 0.30,
      my + 368,
      endAnimTimer,
      min(1.60, mw * 0.0021),
      playerCustom,
      `★ 冠軍 ${playerName}`
    );

    drawBigChampionTrophy(
      mx + mw * 0.72,
      my + 258,
      endAnimTimer,
      min(1.60, mw * 0.0021)
    );

    fill('#2D3436');
    textSize(16);
    textStyle(BOLD);
    text(`剩餘體力：${nf(stamina, 1, 0)}%  |  完美征服 10.00 km 賽道！`, mx + mw / 2, my + mh - 98);
  } else if (gameResult === 'LOSE_STAMINA') {
    fill('#B91C1C');
    textSize(min(28, mw * 0.036));
    textStyle(BOLD);
    text(`❌ 挑戰失敗！${playerName} 中途體力透支！`, mx + mw / 2, my + 40);

    // 左側放大型痛哭角色，並與右側框區留出充足安全間距
    let sobShake = sin(endAnimTimer * 0.25) * 4;
    let leftCharX = mx + mw * 0.22 + sobShake;
    let rightBoxX = mx + mw * 0.44;
    let rightBoxW = mw * 0.51;

    drawFrontRunner(
      leftCharX,
      my + 276,
      min(2.55, mw * 0.0031),
      playerCustom,
      playerName,
      '#DC2626',
      true,
      false,
      true,
      true
    );

    fill('#FCA5A5');
    stroke('#991B1B');
    strokeWeight(3);
    rect(rightBoxX, my + 106, rightBoxW, mh - 216, 18);

    noStroke();
    fill('#7F1D1D');
    textSize(21);
    textStyle(BOLD);
    text("中途體力耗盡！", rightBoxX + rightBoxW / 2, my + 146);

    fill('#450A0A');
    textSize(15);
    textStyle(BOLD);
    text(
      `你在 ${nf(playerDist, 1, 2)} 公里處體力歸零\n\n` +
      `• 每跑 2km 消耗 20% 體力\n` +
      `• 按空白鍵加速會更快耗體\n` +
      `• 補給站答對可補回體力！`,
      rightBoxX + 18,
      my + 184,
      rightBoxW - 36,
      190
    );
  } else {
    fill('#B91C1C');
    textSize(min(27, mw * 0.035));
    textStyle(BOLD);
    text(`❌ 挑戰失敗！${cpuName} 搶先衝線，你尚未抵達終點！`, mx + mw / 2, my + 40);

    let sobShake = sin(endAnimTimer * 0.22) * 4;
    let leftCharX = mx + mw * 0.22 + sobShake;
    let rightBoxX = mx + mw * 0.44;
    let rightBoxW = mw * 0.51;

    drawFrontRunner(
      leftCharX,
      my + 276,
      min(2.45, mw * 0.0030),
      playerCustom,
      playerName,
      '#DC2626',
      true,
      false,
      true,
      true
    );

    fill('#FCA5A5');
    stroke('#991B1B');
    strokeWeight(3);
    rect(rightBoxX, my + 106, rightBoxW, mh - 216, 18);

    noStroke();
    fill('#7F1D1D');
    textSize(21);
    textStyle(BOLD);
    text("未能率先抵達終點！", rightBoxX + rightBoxW / 2, my + 146);

    fill('#450A0A');
    textSize(15);
    textStyle(BOLD);
    text(
      `你的進度：${nf(playerDist, 1, 2)} km\n` +
      `電腦勁敵：${nf(cpuDist, 1, 2)} km\n\n` +
      `善用空白鍵加速與補給站答題，\n` +
      `下次一定能衝向終點！`,
      rightBoxX + 18,
      my + 184,
      rightBoxW - 36,
      190
    );
  }

  drawActionButton(mx + mw / 2 - 225, my + mh - 74, 210, 50, COLORS.switchBlue, "↻ 再玩一次", () => {
    unlockAudio();
    prepareMatchData();
    setGameState('RUNNING');
  }, '#FFFFFF', 18);

  drawActionButton(mx + mw / 2 + 15, my + mh - 74, 210, 50, COLORS.switchRed, "🎨 重新選造型", () => {
    openDropdownKey = null;
    setGameState('CUSTOMIZE');
  }, '#FFFFFF', 17);
}

// 冠軍專屬台階（下方寫 1）+ 冠軍角色動畫
function drawChampionOnStep(x, baseY, timer, sc, custom, label) {
  let rise = min(1, timer / 30);
  let stepH = 54 * rise;
  let jump = abs(sin(timer * 0.12)) * -7 * rise;

  push();
  translate(x, baseY);
  scale(sc);

  stroke('#2D3436');
  strokeWeight(3);
  fill('#FFD166');
  rect(-58, -stepH, 116, stepH, 8, 8, 0, 0);

  noStroke();
  fill('#2D3436');
  textAlign(CENTER, CENTER);
  textSize(20);
  textStyle(BOLD);
  text("1", 0, -stepH / 2);

  drawFrontRunner(0, -stepH - 22 + jump, 1.15, custom, label, COLORS.switchRed, true, false, false);

  pop();
}

function drawConfettiEffect() {
  noStroke();
  for (let c of confettiList) {
    c.y += c.speedY;
    let sx = c.x + sin(endAnimTimer * 0.05 + c.swayPhase) * 14;
    if (c.y > height + 20) {
      c.y = -20;
      c.x = random(width);
    }
    fill(c.color);
    rect(sx, c.y, c.size, c.size * 0.65, 2);
  }
}

// 冠軍大獎盃動畫
function drawBigChampionTrophy(x, y, timer, sc = 1.6) {
  let bob = sin(timer * 0.08) * 9;
  let tilt = sin(timer * 0.05) * 0.05;

  push();
  translate(x, y + bob);
  scale(sc);
  rotate(tilt);

  stroke('#2D3436');
  strokeWeight(3);
  strokeJoin(ROUND);

  fill('#B2BEC3');
  rect(-38, 44, 76, 15, 4);
  fill('#636E72');
  rect(-15, 24, 30, 22, 3);

  noFill();
  stroke('#F39C12');
  strokeWeight(7.5);
  arc(-28, -6, 28, 32, HALF_PI, PI + HALF_PI);
  arc(28, -6, 28, 32, -HALF_PI, HALF_PI);

  stroke('#2D3436');
  strokeWeight(3);
  fill('#FFD166');
  beginShape();
  vertex(-30, -30);
  vertex(30, -30);
  vertex(24, 12);
  vertex(0, 26);
  vertex(-24, 12);
  endShape(CLOSE);

  noStroke();
  fill('#FFF59D');
  ellipse(0, -5, 18, 18);

  pop();
}

// ==========================================
// 通用按鈕、滑鼠與鍵盤事件
// ==========================================
function drawActionButton(x, y, w, h, baseColor, label, onClick, textColor = '#FFFFFF', tSize = 16) {
  let hover = (mouseX >= x && mouseX <= x + w && mouseY >= y && mouseY <= y + h);

  push();
  stroke('#2D3436');
  strokeWeight(2.5);
  let c = color(baseColor);
  if (hover) {
    c = lerpColor(c, color('#FFFFFF'), 0.22);
  }
  fill(c);
  rect(x, y, w, h, min(26, h / 2));

  noStroke();
  fill(textColor);
  textAlign(CENTER, CENTER);
  textSize(tSize);
  textStyle(BOLD);
  text(label, x + w / 2, y + h / 2);
  pop();

  uiButtons.push({ x, y, w, h, onClick });
}

function mousePressed() {
  unlockAudio();

  for (let i = uiButtons.length - 1; i >= 0; i--) {
    let b = uiButtons[i];
    if (mouseX >= b.x && mouseX <= b.x + b.w && mouseY >= b.y && mouseY <= b.y + b.h) {
      b.onClick();
      return;
    }
  }

  if (openDropdownKey !== null) {
    openDropdownKey = null;
    return;
  }

  if (gameState === 'FEEDBACK') {
    if (stamina <= 0) {
      stamina = 0;
      endAnimTimer = 0;
      gameResult = 'LOSE_STAMINA';
      setGameState('GAMEOVER');
      return;
    }

    stationQuizIndex++;
    if (stationQuizIndex < currentStation.questions.length) {
      setGameState('QUIZ');
    } else {
      currentStation = null;
      setGameState('RUNNING');
    }
  }
}

function keyPressed() {
  if (gameState === 'NAME_INPUT') {
    if (keyCode === ENTER) {
      if (nameInputDom) {
        playerName = nameInputDom.value();
      }
      if (!playerName || playerName.trim() === "") {
        playerName = "跑者小智";
      }
      unlockAudio();
      prepareMatchData();
      setGameState('RUNNING');
      return false;
    }
  }
}

function handleAnswer(isCorrect) {
  let isMajor = (currentStation.type === 'MAJOR');
  let delta = 0;
  let item = "";
  let itemKey = "";

  const goodItems = [
    { name: "電解質運動飲料", key: "SPORTS_DRINK" },
    { name: "能量補給香蕉", key: "BANANA" },
    { name: "純淨礦泉水", key: "WATER" }
  ];
  const badItems = [
    { name: "油膩大雞排", key: "CHICKEN" },
    { name: "高糖奶油蛋糕", key: "CAKE" },
    { name: "全糖珍珠奶茶", key: "BOBA" }
  ];

  if (isCorrect) {
    playDingDong();
    delta = isMajor ? 15 : 10;
    let pick = random(goodItems);
    item = pick.name;
    itemKey = pick.key;
  } else {
    playWrongSound();
    delta = isMajor ? -10 : -5;
    let pick = random(badItems);
    item = pick.name;
    itemKey = pick.key;
  }

  stamina = constrain(stamina + delta, 0, 100);
  lastFeedback = { isCorrect, item, itemKey, delta };
  setGameState('FEEDBACK');
}