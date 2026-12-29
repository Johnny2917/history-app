(function () {
  const STORAGE_KEY = 'history_practice_state_v1';

  const RESEARCH_PROMPTS = [
    {
      title: '今天仿真 / 实验复盘',
      hint: '把今天调的参数、遇到的问题和结果，按“结论 → 过程 → 下一步”讲 2 分钟。',
      starter: '今天我主要在调……结果发现……明天准备……'
    },
    {
      title: '用大白话给外行讲懂我的课题',
      hint: '假设对面是文科同学，不用一堆缩写，2 分钟讲清楚你的研究是干嘛的、难在哪、有什么用。',
      starter: '我做的东西简单来说就是……它最难的地方在于……'
    },
    {
      title: '复盘一篇最近读的论文',
      hint: '别念摘要！直接说：它想解决什么老问题？用了什么新招？对我自己的课题有什么启发？',
      starter: '最近看了一篇论文，它核心解决的问题是……'
    },
    {
      title: '拆解最近踩过的一个技术坑',
      hint: '讲清楚现象是什么、排查了哪几步、最后怎么定位解决的，以后组会和面试都能直接用。',
      starter: '前阵子遇到一个挺折腾的坑，现象是……'
    },
    {
      title: '如果明天开组会，我的 2 分钟汇报',
      hint: '假装导师就在屏幕对面，不看稿，把本周进度、卡点和下周计划顺一遍。',
      starter: '老师好，我汇报一下这周的进展。结论上来说……'
    },
    {
      title: '复盘一次竞赛或项目经历',
      hint: '挑一个你做过的项目（比如嵌入式果园系统或研电赛），讲清你的分工、亮点和收获。',
      starter: '这个项目里我主要负责……当时最大的难点是……'
    }
  ];

  const DAILY_PROMPTS = [
    {
      title: '今天印象最深的一件小事',
      hint: '状态累的时候就聊这个，重点不在内容高大上，而在保持“张嘴流畅不断档”。',
      starter: '今天有一件事挺有意思的……'
    },
    {
      title: '点评今天吃得最好或最踩雷的一顿饭',
      hint: '按“值不值得吃（结论）→ 味道和体验（过程）→ 下次还去不去（下一步）”讲完。',
      starter: '今天去吃了……先说结论，我觉得……'
    },
    {
      title: '复述最近看过的一个好视频或新闻',
      hint: '用 2 分钟把一个 15 分钟的视频讲给别人听，这是练信息提炼最好的办法。',
      starter: '最近刷到一个很有意思的视频，它核心讲的是……'
    },
    {
      title: '聊聊明天最想先搞定的一件事',
      hint: '顺便把明天的工作理顺，讲完刚好安心睡觉。',
      starter: '明天我最想优先推进的是……具体打算分两步……'
    }
  ];

  const DEFAULT_CUSTOM_TEXT =
    '我在课题组主要做微同轴滤波器的建模和仿真。今年以学生第一作者发表了一篇国际会议论文，目前已经被检索。接下来我会重点完善理论分析和仿真测试方案，把开题后的研究工作逐项落实到位。';

  const DEFAULT_REPLACEMENTS = [
    {
      hard: '荣获全国大学生嵌入式芯片与系统设计竞赛全国总决赛三等奖',
      easy: '嵌入式国赛，我带队，拿了全国三等奖'
    },
    {
      hard: '在科研之余，本人积极投身各类学科竞赛与团学组织工作',
      easy: '除了平时在实验室做课题，我还打了两场比赛，也一直在组织部干活'
    },
    {
      hard: '在理论分析深度与时间统筹规划方面仍有待进一步提升',
      easy: '前阵子事情撞在一起，时间安排有点紧，理论分析这块也还得再抠细一点'
    }
  ];

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getRecentDays(n) {
    const res = [];
    const now = new Date();
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      res.push({
        key: `${y}-${m}-${day}`,
        label: `${d.getMonth() + 1}/${d.getDate()}`
      });
    }
    return res;
  }

  function loadState() {
    const defaultState = {
      subTab: new Date().getHours() >= 18 ? 'night' : 'morning',
      readMode: 'breath', // 'breath' | 'modern' | 'classical' | 'zpd' | 'custom'
      storyIndex: -1,
      paraIndex: 0,
      zpdIndex: 0,
      zpdParaIndex: 0,
      zpdQuizOpen: {},
      customText: DEFAULT_CUSTOM_TEXT,
      nightCategory: 'history', // 'history' | 'zpd' | 'research' | 'daily'
      nightTopicIdx: 0,
      nightStoryIdx: 0,
      logs: {}, // { 'YYYY-MM-DD': { morning: bool, night: bool } }
      checks: {}, // { 'YYYY-MM-DD': [bool, bool, bool] }
      replacements: DEFAULT_REPLACEMENTS
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState;
      const parsed = JSON.parse(raw);
      return Object.assign({}, defaultState, parsed);
    } catch (e) {
      return defaultState;
    }
  }

  let pState = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pState));
    } catch (e) {}
  }

  function getStories() {
    return window.HISTORY_STORIES || [];
  }

  function getZpdArticles() {
    return window.ZPD_ARTICLES || [];
  }

  function getZpdParagraphs(article) {
    if (!article || !article.sections) return [];
    const list = [];
    article.sections.forEach((sec) => {
      (sec.paragraphs || []).forEach((p) => {
        list.push({ heading: sec.heading, text: p });
      });
    });
    return list;
  }

  function ensureStoryIndices() {
    const stories = getStories();
    if (stories.length) {
      const daySeed = Number(getTodayKey().replace(/-/g, '')) || 1;
      if (pState.storyIndex < 0 || pState.storyIndex >= stories.length) {
        pState.storyIndex = daySeed % stories.length;
        pState.paraIndex = 0;
      }
      const story = stories[pState.storyIndex];
      if (!story.paragraphs || pState.paraIndex >= story.paragraphs.length) {
        pState.paraIndex = 0;
      }
      if (pState.nightStoryIdx < 0 || pState.nightStoryIdx >= stories.length) {
        pState.nightStoryIdx = (daySeed + 3) % stories.length;
      }
    }
    const zpd = getZpdArticles();
    if (zpd.length) {
      if (pState.zpdIndex < 0 || pState.zpdIndex >= zpd.length) {
        pState.zpdIndex = 0;
      }
      const zParas = getZpdParagraphs(zpd[pState.zpdIndex]);
      if (pState.zpdParaIndex < 0 || pState.zpdParaIndex >= zParas.length) {
        pState.zpdParaIndex = 0;
      }
    }
  }

  // Split text into short breath-friendly chunks (10-20 chars per line)
  function splitToBreathLines(text) {
    if (!text) return [];
    const cleaned = text.replace(/\s+/g, '').trim();
    // First split by sentence endings
    const sentences = cleaned.match(/[^。！？；]+[。！？；]?/g) || [cleaned];
    const lines = [];
    sentences.forEach((sent) => {
      if (sent.length <= 20) {
        lines.push({ text: sent, majorPause: /[。！？；]$/.test(sent) });
      } else {
        // Split further on commas/colons
        const parts = sent.match(/[^，、：]+[，、：]?/g) || [sent];
        let buf = '';
        parts.forEach((pt, idx) => {
          const isLast = idx === parts.length - 1;
          if (buf && (buf + pt).length > 20) {
            lines.push({ text: buf, majorPause: false });
            buf = pt;
          } else {
            buf += pt;
          }
          if (isLast && buf) {
            lines.push({ text: buf, majorPause: /[。！？；]$/.test(buf) });
          }
        });
      }
    });
    return lines;
  }

  function calcStreak() {
    let streak = 0;
    const now = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const rec = pState.logs[key];
      const done = rec && (rec.morning || rec.night);
      if (done) {
        streak++;
      } else if (i === 0) {
        // Today not checked yet doesn't break yesterday's streak
        continue;
      } else {
        break;
      }
    }
    return streak;
  }

  // Runtime timers & audio recorder (memory only, zero upload)
  let breathTimer = null;
  let breathRunning = false;
  let breathSet = 1;
  let breathPhase = 'ready'; // 'ready' | 'inhale' | 'hiss' | 'rest' | 'done'
  let breathRemain = 0;
  let breathTotal = 1;

  let readTimer = null;
  let readRunning = false;
  let readRemain = 120;

  let nightTimer = null;
  let nightRunning = false;
  let nightDuration = 120;
  let nightRemain = 120;

  let mediaRecorder = null;
  let recChunks = [];
  let isRecording = false;
  let audioUrl = null;
  let recError = '';

  function clearAllTimers() {
    if (breathTimer) clearInterval(breathTimer);
    if (readTimer) clearInterval(readTimer);
    if (nightTimer) clearInterval(nightTimer);
    breathTimer = null;
    readTimer = null;
    nightTimer = null;
    breathRunning = false;
    readRunning = false;
    nightRunning = false;
  }

  function formatMMSS(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function renderPractice() {
    const root = document.getElementById('practiceView');
    if (!root) return;
    ensureStoryIndices();

    const today = getTodayKey();
    const todayLog = pState.logs[today] || { morning: false, night: false };
    const streak = calcStreak();
    const recent7 = getRecentDays(7);

    root.innerHTML = `
      <div class="practice-dashboard">
        <div class="practice-dash-top">
          <div>
            <div class="practice-dash-title">每日表达训练 · 早晚 8 分钟</div>
            <div class="practice-dash-sub">早上练「稳气不发抖」，睡前练「脱稿不卡壳」，联动读史素材</div>
          </div>
          <div class="streak-pill">连续打卡 <strong>${streak}</strong> 天</div>
        </div>
        <div class="practice-status-row">
          <span class="status-chip ${todayLog.morning ? 'done' : ''}">🌅 今日起床后：${todayLog.morning ? '已完成 ✓' : '待训练'}</span>
          <span class="status-chip ${todayLog.night ? 'done' : ''}">🌙 今日睡前：${todayLog.night ? '已完成 ✓' : '待训练'}</span>
        </div>
        <div class="week-grid">
          ${recent7
            .map((d) => {
              const log = pState.logs[d.key] || {};
              return `
                <div class="week-cell ${d.key === today ? 'today' : ''}">
                  <div class="week-date">${d.label}</div>
                  <div class="week-dots">
                    <span class="wdot ${log.morning ? 'm-done' : ''}" title="起床后">早</span>
                    <span class="wdot ${log.night ? 'n-done' : ''}" title="睡前">晚</span>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>

      <div class="practice-subtabs" id="practiceSubtabs">
        <button class="subtab-btn ${pState.subTab === 'morning' ? 'active' : ''}" data-sub="morning">🌅 起床后 · 3分钟稳气朗读</button>
        <button class="subtab-btn ${pState.subTab === 'night' ? 'active' : ''}" data-sub="night">🌙 睡前 · 3-5分钟脱稿复述</button>
        <button class="subtab-btn ${pState.subTab === 'zpd' ? 'active' : ''}" data-sub="zpd">🧠 每日认知拓展（ZPD）</button>
        <button class="subtab-btn ${pState.subTab === 'kit' ? 'active' : ''}" data-sub="kit">⚡ 上台急救 &amp; 嘴瓢本</button>
      </div>

      <div id="practiceBody">
        ${pState.subTab === 'morning' ? renderMorningHtml(todayLog) : ''}
        ${pState.subTab === 'night' ? renderNightHtml(todayLog, today) : ''}
        ${pState.subTab === 'zpd' ? renderZpdHtml() : ''}
        ${pState.subTab === 'kit' ? renderKitHtml() : ''}
      </div>
    `;

    bindPracticeEvents();
  }

  function renderMorningHtml(todayLog) {
    const stories = getStories();
    const story = stories[pState.storyIndex];
    const para = story ? story.paragraphs[pState.paraIndex] : null;
    const zpdList = getZpdArticles();
    const zpdArt = zpdList[pState.zpdIndex];
    const zpdParas = getZpdParagraphs(zpdArt);
    const zpdPara = zpdParas[pState.zpdParaIndex];

    let readHtml = '';
    if (pState.readMode === 'custom') {
      const lines = splitToBreathLines(pState.customText);
      readHtml = `
        <textarea class="notes-textarea custom-read-input" id="customReadInput" placeholder="粘贴你的论文引言、开题报告或组会发言稿，下方自动拆成换气短句...">${escapeHtml(pState.customText)}</textarea>
        <div class="breath-text-box" id="customBreathPreview">
          ${renderBreathLinesHtml(lines)}
        </div>
      `;
    } else if (pState.readMode === 'zpd' && zpdPara) {
      const lines = splitToBreathLines(zpdPara.text);
      readHtml = `
        <div class="zpd-read-heading">${escapeHtml(zpdPara.heading)}</div>
        <div class="breath-text-box">${renderBreathLinesHtml(lines)}</div>
      `;
    } else if (para) {
      if (pState.readMode === 'breath') {
        const lines = splitToBreathLines(para.modern);
        readHtml = `<div class="breath-text-box">${renderBreathLinesHtml(lines)}</div>`;
      } else if (pState.readMode === 'modern') {
        readHtml = `<div class="plain-read-box">${escapeHtml(para.modern)}</div>`;
      } else {
        readHtml = `<div class="plain-read-box classical-font">${escapeHtml(para.classical)}</div>`;
      }
    }

    const phaseMap = {
      ready: '准备就绪 · 点击开始第 1 组',
      inhale: `第 ${breathSet}/3 组 · 鼻子慢吸气（肚子微鼓，胸不耸）`,
      hiss: `第 ${breathSet}/3 组 · 嘴微闭匀速发「嘶——」（稳住别晃）`,
      rest: `第 ${breathSet}/3 组 · 放松肩膀，自然呼吸`,
      done: '✓ 3 组稳气训练已完成！喉咙已热身，进入第 2 步朗读'
    };
    const pct = breathPhase === 'ready' ? 0 : breathPhase === 'done' ? 100 : Math.round(((breathTotal - breathRemain) / breathTotal) * 100);

    return `
      <div class="guide-banner">
        <strong>🥤 准备动作（10 秒）：</strong>刚醒声带偏干，<strong>先喝两口温水润嗓</strong>，别一睁眼干嚎；站直或坐直，肩膀完全沉下去、脖子放松。
      </div>

      <!-- Step 1: 稳气 -->
      <div class="practice-card">
        <div class="step-header">
          <span class="step-badge">第 1 步 · 1 分钟</span>
          <h3>腹式「嘶——」稳气训练（治大声发抖）</h3>
        </div>
        <div class="step-rules">
          <div>• <strong>怎么做</strong>：鼻慢吸 <strong>3 秒</strong>（肚子微鼓）→ 嘴微闭匀速发 <strong>「嘶——」18 秒</strong> → 放松 4 秒，共 <strong>3 组</strong>。</div>
          <div>• <strong>练什么</strong>：练横膈膜稳稳托住气流，解决“后半句气空、靠嗓子硬撑导致声音发抖”。</div>
        </div>

        <div class="breath-widget">
          <div class="breath-phase-label" id="breathPhaseLabel">${phaseMap[breathPhase]}</div>
          <div class="breath-clock" id="breathClock">${breathPhase === 'ready' ? '00:00' : breathPhase === 'done' ? '完成' : `${breathRemain} 秒`}</div>
          <div class="breath-bar-track">
            <div class="breath-bar-fill ${breathPhase}" id="breathBarFill" style="width:${pct}%"></div>
          </div>
          <div class="breath-sets">
            <span class="set-dot ${breathSet > 1 || breathPhase === 'done' ? 'done' : breathSet === 1 && breathRunning ? 'active' : ''}">第 1 组</span>
            <span class="set-dot ${breathSet > 2 || breathPhase === 'done' ? 'done' : breathSet === 2 && breathRunning ? 'active' : ''}">第 2 组</span>
            <span class="set-dot ${breathPhase === 'done' ? 'done' : breathSet === 3 && breathRunning ? 'active' : ''}">第 3 组</span>
          </div>
          <div class="widget-actions">
            <button class="primary-btn" id="breathStartBtn">${breathRunning ? '暂停' : breathPhase === 'done' ? '再练一轮' : '开始稳气计时'}</button>
            <button class="icon-btn" id="breathResetBtn">重置</button>
          </div>
        </div>
      </div>

      <!-- Step 2: 朗读 -->
      <div class="practice-card">
        <div class="step-header">
          <span class="step-badge">第 2 步 · 2 分钟</span>
          <h3>中大音量慢速朗读（历史素材脱敏）</h3>
        </div>
        <div class="step-rules">
          <div>• <strong>音量要求</strong>：用<strong>“对着 3 米外的人说话”</strong>的音量（比聊天大 1.5 倍，但绝不喊破音，喉咙放松）。</div>
          <div>• <strong>断句要求</strong>：嘴张开、语速刻意放慢，<strong>遇到句号或 🫁 必须停半秒吸气再读下一句</strong>。</div>
        </div>

        <div class="material-toolbar">
          <div class="mode-pills" id="readModePills">
            <button class="mini-pill ${pState.readMode === 'breath' ? 'active' : ''}" data-rmode="breath">⚡ 历史短句换气</button>
            <button class="mini-pill ${pState.readMode === 'zpd' ? 'active' : ''}" data-rmode="zpd">🧠 每日认知（ZPD）</button>
            <button class="mini-pill ${pState.readMode === 'modern' ? 'active' : ''}" data-rmode="modern">💬 历史大白话</button>
            <button class="mini-pill ${pState.readMode === 'classical' ? 'active' : ''}" data-rmode="classical">📜 文言原文</button>
            <button class="mini-pill ${pState.readMode === 'custom' ? 'active' : ''}" data-rmode="custom">🔬 自贴专业稿</button>
          </div>

          ${
            pState.readMode === 'zpd' && zpdArt
              ? `
            <div class="story-picker-row">
              <select class="story-select" id="morningZpdSelect">
                ${zpdList
                  .map(
                    (a, idx) =>
                      `<option value="${idx}" ${idx === pState.zpdIndex ? 'selected' : ''}>Day ${a.day} · ${escapeHtml(a.title)}</option>`
                  )
                  .join('')}
              </select>
              <button class="icon-btn" id="prevZpdParaBtn">上一段</button>
              <button class="icon-btn" id="nextZpdParaBtn">下一段</button>
            </div>
            <div class="material-meta">
              当前认知素材：<strong>Day ${zpdArt.day} · ${escapeHtml(zpdArt.domain)}</strong>（第 ${pState.zpdParaIndex + 1} / ${zpdParas.length} 段）
              <button class="link-btn" id="jumpZpdFullBtn">看完整文章 &amp; 3道检验题 →</button>
            </div>
          `
              : pState.readMode !== 'custom' && story
              ? `
            <div class="story-picker-row">
              <select class="story-select" id="morningStorySelect">
                ${stories
                  .map(
                    (s, idx) =>
                      `<option value="${idx}" ${idx === pState.storyIndex ? 'selected' : ''}>${escapeHtml(s.era)} · ${escapeHtml(s.figure)}（${s.paragraphs.length}段）</option>`
                  )
                  .join('')}
              </select>
              <button class="icon-btn" id="prevParaBtn">上一段</button>
              <button class="icon-btn" id="nextParaBtn">下一段</button>
              <button class="icon-btn" id="randStoryBtn">🎲 换一篇</button>
            </div>
            <div class="material-meta">
              当前素材：<strong>${escapeHtml(story.title)}</strong>（第 ${pState.paraIndex + 1} / ${story.paragraphs.length} 段）
              <button class="link-btn" id="jumpMorningStoryBtn">去读全文 →</button>
            </div>
          `
              : ''
          }
        </div>

        ${readHtml}

        <div class="timer-bar-card">
          <div>
            <div class="timer-label">2 分钟朗读倒计时</div>
            <div class="timer-num" id="readClock">${formatMMSS(readRemain)}</div>
          </div>
          <div class="widget-actions">
            <button class="primary-btn" id="readTimerBtn">${readRunning ? '暂停计时' : '开始 2 分钟朗读'}</button>
            <button class="icon-btn" id="readResetBtn">重置</button>
          </div>
        </div>

        <button class="checkin-btn ${todayLog.morning ? 'done' : ''}" id="checkinMorningBtn">
          ${todayLog.morning ? '✓ 今日起床后训练已打卡（点击取消）' : '🌅 完成今日起床后 3 分钟训练 · 打卡'}
        </button>
      </div>
    `;
  }

  function renderBreathLinesHtml(lines) {
    if (!lines.length) return '<div class="empty-state">暂无文本，请先选择故事或粘贴内容。</div>';
    return lines
      .map(
        (l) => `
        <div class="breath-line ${l.majorPause ? 'major' : ''}">
          <span class="breath-line-text">${escapeHtml(l.text)}</span>
          ${l.majorPause ? '<span class="breath-tag">🫁 停0.5秒换气</span>' : ''}
        </div>
      `
      )
      .join('');
  }

  function renderNightHtml(todayLog, today) {
    const stories = getStories();
    const checks = pState.checks[today] || [false, false, false];

    const zpdList = getZpdArticles();
    let topicCardHtml = '';
    if (pState.nightCategory === 'zpd' && zpdList.length) {
      const zArt = zpdList[pState.zpdIndex % zpdList.length];
      topicCardHtml = `
        <div class="topic-box">
          <div class="topic-badge">🧠 认知拓展脱稿复述（用 2 分钟讲懂今天学的新原理）</div>
          <div class="topic-title">Day ${zArt.day} · ${escapeHtml(zArt.title)}</div>
          <div class="topic-meta">${escapeHtml(zArt.domain)} · ${escapeHtml(zArt.difficulty)}</div>
          <div class="topic-hint">
            建议套路：先说<strong>核心原理是什么</strong> → 举<strong>1 个跨学科案例</strong>（别看原文！）→ 说<strong>怎么迁移到你自己的科研或表达里</strong>。
          </div>
          <div class="topic-actions">
            <button class="icon-btn" id="nextNightTopicBtn">🎲 换一篇认知文章</button>
            <button class="link-btn" id="jumpNightZpdBtn">讲完去核对原文 &amp; 做检验题 →</button>
          </div>
        </div>
      `;
    } else if (pState.nightCategory === 'history' && stories.length) {
      const st = stories[pState.nightStoryIdx % stories.length];
      topicCardHtml = `
        <div class="topic-box">
          <div class="topic-badge">📚 读史脱稿复述（不看全文，用自己的话讲 2 分钟）</div>
          <div class="topic-title">${escapeHtml(st.title)}</div>
          <div class="topic-meta">人物：${escapeHtml(st.figure)} · 关键词：${st.tags.map((t) => `#${escapeHtml(t)}`).join(' ')}</div>
          <div class="topic-hint">
            建议套路：先说<strong>一句话结论</strong>（这人牛在哪/败在哪）→ 讲<strong>1～2 个最关键的转折过程</strong> → 最后说<strong>对现实或科研的 1 点启发</strong>。
          </div>
          <div class="topic-actions">
            <button class="icon-btn" id="nextNightTopicBtn">🎲 换一篇历史</button>
            <button class="link-btn" id="jumpNightStoryBtn">讲完去核对原文 →</button>
          </div>
        </div>
      `;
    } else {
      const pool = pState.nightCategory === 'research' ? RESEARCH_PROMPTS : DAILY_PROMPTS;
      const item = pool[pState.nightTopicIdx % pool.length];
      topicCardHtml = `
        <div class="topic-box">
          <div class="topic-badge">${pState.nightCategory === 'research' ? '🔬 科研 / 专业脱稿复盘' : '☕ 日常轻松聊（零压力不断档）'}</div>
          <div class="topic-title">${escapeHtml(item.title)}</div>
          <div class="topic-hint">${escapeHtml(item.hint)}</div>
          <div class="topic-starter">起手句参考：「${escapeHtml(item.starter)}」</div>
          <div class="topic-actions">
            <button class="icon-btn" id="nextNightTopicBtn">🎲 换一个题目</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="guide-banner">
        <strong>🎯 睡前核心原则：</strong><strong>绝不照稿念，直接开口讲 2～3 分钟！</strong>想词时允许安静停顿 1 秒，尽量少用“嗯、啊、就是、然后”塞满停顿；卡壳别重头再来，直接换大白话接下去。
      </div>

      <!-- 3-Step Framework -->
      <div class="practice-card">
        <div class="step-header">
          <span class="step-badge">万能骨架</span>
          <h3>三步脱稿结构（每天照这个顺序讲）</h3>
        </div>
        <div class="framework-grid">
          <div class="fw-item">
            <div class="fw-num">① 结论 · 20秒</div>
            <div class="fw-desc">先给一句话结果，别绕弯子。<br><span class="fw-eg">「今天核心搞定了 / 主要卡在……」</span></div>
          </div>
          <div class="fw-item">
            <div class="fw-num">② 过程 · 1分30秒</div>
            <div class="fw-desc">做了啥尝试、遇到啥坑、怎么调的。<br><span class="fw-eg">「我先试了……发现……后来改成……」</span></div>
          </div>
          <div class="fw-item">
            <div class="fw-num">③ 下一步 · 30秒</div>
            <div class="fw-desc">明天/接下来打算怎么推进或总结。<br><span class="fw-eg">「明天准备重点把……验证完。」</span></div>
          </div>
        </div>
      </div>

      <!-- Topic & Speaking Timer + Local Recorder -->
      <div class="practice-card">
        <div class="step-header">
          <span class="step-badge">第 1 步 · 2～3 分钟</span>
          <h3>选一个题目，脱稿讲完</h3>
        </div>

        <div class="mode-pills" id="nightCatPills">
          <button class="mini-pill ${pState.nightCategory === 'history' ? 'active' : ''}" data-ncat="history">📚 读史脱稿复述</button>
          <button class="mini-pill ${pState.nightCategory === 'zpd' ? 'active' : ''}" data-ncat="zpd">🧠 认知拓展复述</button>
          <button class="mini-pill ${pState.nightCategory === 'research' ? 'active' : ''}" data-ncat="research">🔬 科研/专业复盘</button>
          <button class="mini-pill ${pState.nightCategory === 'daily' ? 'active' : ''}" data-ncat="daily">☕ 日常轻松聊</button>
        </div>

        ${topicCardHtml}

        <div class="timer-bar-card">
          <div>
            <div class="timer-label">脱稿倒计时（<button class="link-btn" id="toggleNightDurBtn">切换 ${nightDuration === 120 ? '3分钟' : '2分钟'}</button>）</div>
            <div class="timer-num" id="nightClock">${formatMMSS(nightRemain)}</div>
          </div>
          <div class="widget-actions">
            <button class="primary-btn" id="nightTimerBtn">${nightRunning ? '暂停' : '开始计时'}</button>
            <button class="icon-btn" id="nightResetBtn">重置</button>
          </div>
        </div>

        <!-- Local Browser Recorder -->
        <div class="recorder-card">
          <div class="recorder-top">
            <div>
              <strong>🎙️ 本地录音回听（可选 · 仅存当前页面不上传）</strong>
              <div class="recorder-sub">隔两天录一次听 1 分钟，只抓“哪一口气太长喘不上气”和“哪个词特别拗口”。</div>
            </div>
            <button class="icon-btn ${isRecording ? 'active' : ''}" id="recordBtn">
              ${isRecording ? '⏹ 停止录音' : '● 开始录音'}
            </button>
          </div>
          ${recError ? `<div class="rec-error">${escapeHtml(recError)}</div>` : ''}
          ${
            audioUrl
              ? `<div class="audio-wrap"><audio controls src="${audioUrl}" style="width:100%;height:38px;"></audio></div>`
              : ''
          }
        </div>
      </div>

      <!-- Night Checklist -->
      <div class="practice-card">
        <div class="step-header">
          <span class="step-badge">第 2 步 · 30 秒</span>
          <h3>讲完自检 &amp; 打卡</h3>
        </div>
        <div class="checklist">
          ${[
            '语速稳住了，没有越讲越赶',
            '有意识停顿换气，没有一口气憋到底',
            '如果刚才某个词卡壳了，已记到「嘴瓢本」换成大白话'
          ]
            .map(
              (label, idx) => `
            <label class="check-item">
              <input type="checkbox" class="night-check" data-cidx="${idx}" ${checks[idx] ? 'checked' : ''} />
              <span>${label}</span>
            </label>
          `
            )
            .join('')}
        </div>

        <button class="checkin-btn ${todayLog.night ? 'done' : ''}" id="checkinNightBtn">
          ${todayLog.night ? '✓ 今日睡前训练已打卡（点击取消）' : '🌙 完成今日睡前脱稿训练 · 打卡'}
        </button>
      </div>
    `;
  }

  function renderZpdHtml() {
    const zpdList = getZpdArticles();
    if (!zpdList.length) {
      return '<div class="empty-state">暂无认知拓展文章。</div>';
    }
    const art = zpdList[pState.zpdIndex];
    const openMap = pState.zpdQuizOpen || {};

    return `
      <div class="practice-card">
        <div class="zpd-top-bar">
          <select class="story-select" id="zpdArticleSelect">
            ${zpdList
              .map(
                (a, idx) =>
                  `<option value="${idx}" ${idx === pState.zpdIndex ? 'selected' : ''}>Day ${a.day}（${a.date}）· ${escapeHtml(a.title)}</option>`
              )
              .join('')}
          </select>
          <button class="primary-btn" id="sendZpdToMorningBtn">🌅 去起床板块朗读</button>
        </div>

        <div class="zpd-meta-pills">
          <span class="step-badge accent">Day ${art.day} · ${escapeHtml(art.date)}</span>
          <span class="step-badge">${escapeHtml(art.domain)}</span>
          <span class="step-badge">${escapeHtml(art.difficulty)}</span>
        </div>

        <h2 class="zpd-title">${escapeHtml(art.title)}</h2>
        <div class="zpd-subtitle">${escapeHtml(art.subtitle)}</div>

        <div class="zpd-bridge">
          <div><strong>🎯 ${escapeHtml(art.anchor)}</strong></div>
          <div><strong>🚀 ${escapeHtml(art.leap)}</strong></div>
        </div>

        <div class="zpd-sections">
          ${art.sections
            .map(
              (sec) => `
            <div class="zpd-section">
              <h3>${escapeHtml(sec.heading)}</h3>
              ${sec.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
            </div>
          `
            )
            .join('')}
        </div>

        <div class="zpd-refs">
          <h4>🔗 可核实参考来源</h4>
          <ul>
            ${art.references
              .map(
                (ref) =>
                  `<li><a href="${escapeHtml(ref.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(ref.title)}</a></li>`
              )
              .join('')}
          </ul>
        </div>
      </div>

      <div class="practice-card">
        <div class="step-header">
          <span class="step-badge accent">核心原理自测</span>
          <h3>3 道具体检验题（先自己口头作答，再点开核对）</h3>
        </div>
        <div class="zpd-quiz-list">
          ${art.quiz
            .map((item, idx) => {
              const qKey = `${art.id}_${idx}`;
              const isOpen = !!openMap[qKey];
              return `
                <div class="zpd-quiz-item">
                  <div class="zpd-quiz-q">${escapeHtml(item.q)}</div>
                  <button class="icon-btn zpd-quiz-toggle" data-qkey="${qKey}">
                    ${isOpen ? '收起参考答案 ▲' : '查看参考答案 ▼'}
                  </button>
                  ${isOpen ? `<div class="zpd-quiz-a"><strong>参考答案：</strong>${escapeHtml(item.answer)}</div>` : ''}
                </div>
              `;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  function renderKitHtml() {
    return `
      <div class="practice-card emergency-card">
        <div class="step-header">
          <span class="step-badge accent">答辩 / 汇报前必看</span>
          <h3>⚡ 上台感觉声音要发抖 · 3 秒急救法</h3>
        </div>
        <div class="reassure-box">
          <strong>先记住一个事实：</strong>你自我感觉发抖（骨传导 + 喉部肌肉触觉放大了十倍），但<strong>上次录音根本听不出来，台下压根不知道你在抖</strong>。
        </div>
        <ol class="emergency-steps">
          <li><strong>借翻页 PPT 主动停 1.5 秒</strong>：把肺里剩的一口浊气吐掉，重新吸一口稳气，直接打断喉咙硬撑。</li>
          <li><strong>音量降半格，语速慢 10%</strong>：不要靠挤嗓子顶音量，稳比响更让人信服。</li>
          <li><strong>只盯住下一句的前三个字</strong>：稳稳吐清楚，口腔肌肉就会立刻回到正常节奏。</li>
        </ol>
      </div>

      <div class="practice-card">
        <div class="step-header">
          <span class="step-badge">写稿铁律</span>
          <h3>短句大白话改造标准（每句 ≤ 15 字）</h3>
        </div>
        <div class="compare-mini">
          <div class="cm-row bad"><strong>❌ 书面压缩（拗口易卡）：</strong>荣获全国大学生嵌入式芯片与系统设计竞赛全国总决赛三等奖。</div>
          <div class="cm-row ok"><strong>✅ 短句口语（又精简又顺嘴）：</strong>嵌入式国赛，我带队，拿了全国三等奖。</div>
        </div>
        <div class="step-rules" style="margin-top:10px;">
          <div>• <strong>降字数，不提语速</strong>：2 分钟汇报压到 <strong>350～400 字</strong>，用 180 字/分从容说完。</div>
          <div>• <strong>多用句号，按换气点换行</strong>：每行 10～15 字，凡是试念卡壳超过两次的词，直接换成大白话。</div>
        </div>
      </div>

      <div class="practice-card">
        <div class="step-header">
          <span class="step-badge">离线保存</span>
          <h3>📝 我的嘴瓢词替换本</h3>
        </div>
        <div class="step-rules">
          <div>每次朗读或睡前复盘遇到烫嘴的书面词，随手记下来，换成你脱口而出的大白话：</div>
        </div>

        <div class="rep-form">
          <input type="text" id="repHardInput" class="search-input" placeholder="原来拗口的词/句（如：致力于开展……）" />
          <input type="text" id="repEasyInput" class="search-input" placeholder="顺嘴的大白话替代（如：主要在琢磨……）" />
          <button class="primary-btn" id="addRepBtn">＋ 添加替换</button>
        </div>

        <div class="rep-list">
          ${
            pState.replacements.length
              ? pState.replacements
                  .map(
                    (r, idx) => `
              <div class="rep-item">
                <div class="rep-content">
                  <div class="rep-hard">原句：${escapeHtml(r.hard)}</div>
                  <div class="rep-easy">换成：<strong>${escapeHtml(r.easy)}</strong></div>
                </div>
                <button class="icon-btn rep-del-btn" data-ridx="${idx}" title="删除">✕</button>
              </div>
            `
                  )
                  .join('')
              : '<div class="empty-state">还没有记录，遇到卡壳词随时记一笔。</div>'
          }
        </div>
      </div>
    `;
  }

  function startBreathCycle() {
    if (breathRunning) {
      clearInterval(breathTimer);
      breathTimer = null;
      breathRunning = false;
      renderPractice();
      return;
    }

    if (breathPhase === 'ready' || breathPhase === 'done') {
      breathSet = 1;
      breathPhase = 'inhale';
      breathTotal = 3;
      breathRemain = 3;
    }
    breathRunning = true;
    renderPractice();

    breathTimer = setInterval(() => {
      breathRemain--;
      if (breathRemain <= 0) {
        if (breathPhase === 'inhale') {
          breathPhase = 'hiss';
          breathTotal = 18;
          breathRemain = 18;
        } else if (breathPhase === 'hiss') {
          if (breathSet >= 3) {
            breathPhase = 'done';
            breathRunning = false;
            clearInterval(breathTimer);
            breathTimer = null;
          } else {
            breathPhase = 'rest';
            breathTotal = 4;
            breathRemain = 4;
          }
        } else if (breathPhase === 'rest') {
          breathSet++;
          breathPhase = 'inhale';
          breathTotal = 3;
          breathRemain = 3;
        }
      }
      renderPractice();
    }, 1000);
  }

  function toggleReadTimer() {
    if (readRunning) {
      clearInterval(readTimer);
      readTimer = null;
      readRunning = false;
      renderPractice();
      return;
    }
    if (readRemain <= 0) readRemain = 120;
    readRunning = true;
    renderPractice();
    readTimer = setInterval(() => {
      readRemain--;
      if (readRemain <= 0) {
        readRemain = 0;
        readRunning = false;
        clearInterval(readTimer);
        readTimer = null;
      }
      const el = document.getElementById('readClock');
      if (el) el.textContent = formatMMSS(readRemain);
      if (!readRunning) renderPractice();
    }, 1000);
  }

  function toggleNightTimer() {
    if (nightRunning) {
      clearInterval(nightTimer);
      nightTimer = null;
      nightRunning = false;
      renderPractice();
      return;
    }
    if (nightRemain <= 0) nightRemain = nightDuration;
    nightRunning = true;
    renderPractice();
    nightTimer = setInterval(() => {
      nightRemain--;
      if (nightRemain <= 0) {
        nightRemain = 0;
        nightRunning = false;
        clearInterval(nightTimer);
        nightTimer = null;
      }
      const el = document.getElementById('nightClock');
      if (el) el.textContent = formatMMSS(nightRemain);
      if (!nightRunning) renderPractice();
    }, 1000);
  }

  async function toggleRecorder() {
    recError = '';
    if (isRecording && mediaRecorder) {
      mediaRecorder.stop();
      isRecording = false;
      renderPractice();
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      recError = '当前浏览器不支持网页录音，可直接用手机自带录音机回听。';
      renderPractice();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recChunks = [];
      mediaRecorder = new MediaRecorder(stream);
      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recChunks.push(e.data);
      };
      mediaRecorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        const blob = new Blob(recChunks, { type: mediaRecorder.mimeType || 'audio/webm' });
        audioUrl = URL.createObjectURL(blob);
        renderPractice();
      };
      mediaRecorder.start();
      isRecording = true;
      renderPractice();
    } catch (err) {
      recError = '无法获取麦克风权限（本地直接打开文件或未授权时可能受限），部署到 GitHub Pages（HTTPS）后即可直接录音，或先用手机自带录音机。';
      isRecording = false;
      renderPractice();
    }
  }

  function bindPracticeEvents() {
    const subtabs = document.getElementById('practiceSubtabs');
    if (subtabs) {
      subtabs.addEventListener('click', (e) => {
        const btn = e.target.closest('.subtab-btn');
        if (!btn) return;
        pState.subTab = btn.dataset.sub;
        saveState();
        renderPractice();
      });
    }

    // Morning events
    const breathStartBtn = document.getElementById('breathStartBtn');
    if (breathStartBtn) breathStartBtn.addEventListener('click', startBreathCycle);

    const breathResetBtn = document.getElementById('breathResetBtn');
    if (breathResetBtn) {
      breathResetBtn.addEventListener('click', () => {
        if (breathTimer) clearInterval(breathTimer);
        breathTimer = null;
        breathRunning = false;
        breathSet = 1;
        breathPhase = 'ready';
        breathRemain = 0;
        renderPractice();
      });
    }

    const readModePills = document.getElementById('readModePills');
    if (readModePills) {
      readModePills.addEventListener('click', (e) => {
        const btn = e.target.closest('.mini-pill');
        if (!btn) return;
        pState.readMode = btn.dataset.rmode;
        saveState();
        renderPractice();
      });
    }

    const morningStorySelect = document.getElementById('morningStorySelect');
    if (morningStorySelect) {
      morningStorySelect.addEventListener('change', () => {
        pState.storyIndex = Number(morningStorySelect.value);
        pState.paraIndex = 0;
        saveState();
        renderPractice();
      });
    }

    const prevParaBtn = document.getElementById('prevParaBtn');
    if (prevParaBtn) {
      prevParaBtn.addEventListener('click', () => {
        const st = getStories()[pState.storyIndex];
        if (!st) return;
        pState.paraIndex = (pState.paraIndex - 1 + st.paragraphs.length) % st.paragraphs.length;
        saveState();
        renderPractice();
      });
    }

    const nextParaBtn = document.getElementById('nextParaBtn');
    if (nextParaBtn) {
      nextParaBtn.addEventListener('click', () => {
        const st = getStories()[pState.storyIndex];
        if (!st) return;
        pState.paraIndex = (pState.paraIndex + 1) % st.paragraphs.length;
        saveState();
        renderPractice();
      });
    }

    const randStoryBtn = document.getElementById('randStoryBtn');
    if (randStoryBtn) {
      randStoryBtn.addEventListener('click', () => {
        const stories = getStories();
        if (stories.length < 2) return;
        let next = pState.storyIndex;
        while (next === pState.storyIndex) {
          next = Math.floor(Math.random() * stories.length);
        }
        pState.storyIndex = next;
        pState.paraIndex = 0;
        saveState();
        renderPractice();
      });
    }

    const jumpMorningStoryBtn = document.getElementById('jumpMorningStoryBtn');
    if (jumpMorningStoryBtn) {
      jumpMorningStoryBtn.addEventListener('click', () => {
        const st = getStories()[pState.storyIndex];
        if (st && window.openHistoryStory) window.openHistoryStory(st.id);
      });
    }

    const morningZpdSelect = document.getElementById('morningZpdSelect');
    if (morningZpdSelect) {
      morningZpdSelect.addEventListener('change', () => {
        pState.zpdIndex = Number(morningZpdSelect.value);
        pState.zpdParaIndex = 0;
        saveState();
        renderPractice();
      });
    }

    const prevZpdParaBtn = document.getElementById('prevZpdParaBtn');
    if (prevZpdParaBtn) {
      prevZpdParaBtn.addEventListener('click', () => {
        const zParas = getZpdParagraphs(getZpdArticles()[pState.zpdIndex]);
        if (!zParas.length) return;
        pState.zpdParaIndex = (pState.zpdParaIndex - 1 + zParas.length) % zParas.length;
        saveState();
        renderPractice();
      });
    }

    const nextZpdParaBtn = document.getElementById('nextZpdParaBtn');
    if (nextZpdParaBtn) {
      nextZpdParaBtn.addEventListener('click', () => {
        const zParas = getZpdParagraphs(getZpdArticles()[pState.zpdIndex]);
        if (!zParas.length) return;
        pState.zpdParaIndex = (pState.zpdParaIndex + 1) % zParas.length;
        saveState();
        renderPractice();
      });
    }

    const jumpZpdFullBtn = document.getElementById('jumpZpdFullBtn');
    if (jumpZpdFullBtn) {
      jumpZpdFullBtn.addEventListener('click', () => {
        pState.subTab = 'zpd';
        saveState();
        renderPractice();
      });
    }

    const customReadInput = document.getElementById('customReadInput');
    if (customReadInput) {
      customReadInput.addEventListener('input', () => {
        pState.customText = customReadInput.value;
        saveState();
        const preview = document.getElementById('customBreathPreview');
        if (preview) preview.innerHTML = renderBreathLinesHtml(splitToBreathLines(pState.customText));
      });
    }

    const readTimerBtn = document.getElementById('readTimerBtn');
    if (readTimerBtn) readTimerBtn.addEventListener('click', toggleReadTimer);

    const readResetBtn = document.getElementById('readResetBtn');
    if (readResetBtn) {
      readResetBtn.addEventListener('click', () => {
        if (readTimer) clearInterval(readTimer);
        readTimer = null;
        readRunning = false;
        readRemain = 120;
        renderPractice();
      });
    }

    const checkinMorningBtn = document.getElementById('checkinMorningBtn');
    if (checkinMorningBtn) {
      checkinMorningBtn.addEventListener('click', () => {
        const today = getTodayKey();
        if (!pState.logs[today]) pState.logs[today] = { morning: false, night: false };
        pState.logs[today].morning = !pState.logs[today].morning;
        saveState();
        renderPractice();
      });
    }

    // Night events
    const nightCatPills = document.getElementById('nightCatPills');
    if (nightCatPills) {
      nightCatPills.addEventListener('click', (e) => {
        const btn = e.target.closest('.mini-pill');
        if (!btn) return;
        pState.nightCategory = btn.dataset.ncat;
        saveState();
        renderPractice();
      });
    }

    const nextNightTopicBtn = document.getElementById('nextNightTopicBtn');
    if (nextNightTopicBtn) {
      nextNightTopicBtn.addEventListener('click', () => {
        if (pState.nightCategory === 'history') {
          const len = getStories().length || 1;
          pState.nightStoryIdx = (pState.nightStoryIdx + 1) % len;
        } else if (pState.nightCategory === 'zpd') {
          const len = getZpdArticles().length || 1;
          pState.zpdIndex = (pState.zpdIndex + 1) % len;
        } else {
          pState.nightTopicIdx = pState.nightTopicIdx + 1;
        }
        saveState();
        renderPractice();
      });
    }

    const jumpNightZpdBtn = document.getElementById('jumpNightZpdBtn');
    if (jumpNightZpdBtn) {
      jumpNightZpdBtn.addEventListener('click', () => {
        pState.subTab = 'zpd';
        saveState();
        renderPractice();
      });
    }

    const jumpNightStoryBtn = document.getElementById('jumpNightStoryBtn');
    if (jumpNightStoryBtn) {
      jumpNightStoryBtn.addEventListener('click', () => {
        const stories = getStories();
        const st = stories[pState.nightStoryIdx % stories.length];
        if (st && window.openHistoryStory) window.openHistoryStory(st.id);
      });
    }

    const toggleNightDurBtn = document.getElementById('toggleNightDurBtn');
    if (toggleNightDurBtn) {
      toggleNightDurBtn.addEventListener('click', () => {
        if (nightTimer) clearInterval(nightTimer);
        nightTimer = null;
        nightRunning = false;
        nightDuration = nightDuration === 120 ? 180 : 120;
        nightRemain = nightDuration;
        renderPractice();
      });
    }

    const nightTimerBtn = document.getElementById('nightTimerBtn');
    if (nightTimerBtn) nightTimerBtn.addEventListener('click', toggleNightTimer);

    const nightResetBtn = document.getElementById('nightResetBtn');
    if (nightResetBtn) {
      nightResetBtn.addEventListener('click', () => {
        if (nightTimer) clearInterval(nightTimer);
        nightTimer = null;
        nightRunning = false;
        nightRemain = nightDuration;
        renderPractice();
      });
    }

    const recordBtn = document.getElementById('recordBtn');
    if (recordBtn) recordBtn.addEventListener('click', toggleRecorder);

    document.querySelectorAll('.night-check').forEach((cb) => {
      cb.addEventListener('change', () => {
        const today = getTodayKey();
        if (!pState.checks[today]) pState.checks[today] = [false, false, false];
        pState.checks[today][Number(cb.dataset.cidx)] = cb.checked;
        saveState();
      });
    });

    const checkinNightBtn = document.getElementById('checkinNightBtn');
    if (checkinNightBtn) {
      checkinNightBtn.addEventListener('click', () => {
        const today = getTodayKey();
        if (!pState.logs[today]) pState.logs[today] = { morning: false, night: false };
        pState.logs[today].night = !pState.logs[today].night;
        saveState();
        renderPractice();
      });
    }

    // ZPD Reader events
    const zpdArticleSelect = document.getElementById('zpdArticleSelect');
    if (zpdArticleSelect) {
      zpdArticleSelect.addEventListener('change', () => {
        pState.zpdIndex = Number(zpdArticleSelect.value);
        pState.zpdParaIndex = 0;
        saveState();
        renderPractice();
      });
    }

    const sendZpdToMorningBtn = document.getElementById('sendZpdToMorningBtn');
    if (sendZpdToMorningBtn) {
      sendZpdToMorningBtn.addEventListener('click', () => {
        pState.subTab = 'morning';
        pState.readMode = 'zpd';
        pState.zpdParaIndex = 0;
        saveState();
        renderPractice();
      });
    }

    document.querySelectorAll('.zpd-quiz-toggle').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.qkey;
        if (!pState.zpdQuizOpen) pState.zpdQuizOpen = {};
        pState.zpdQuizOpen[key] = !pState.zpdQuizOpen[key];
        saveState();
        renderPractice();
      });
    });

    // Kit events
    const addRepBtn = document.getElementById('addRepBtn');
    if (addRepBtn) {
      addRepBtn.addEventListener('click', () => {
        const hardEl = document.getElementById('repHardInput');
        const easyEl = document.getElementById('repEasyInput');
        const hard = (hardEl.value || '').trim();
        const easy = (easyEl.value || '').trim();
        if (!hard || !easy) return;
        pState.replacements.unshift({ hard, easy });
        saveState();
        renderPractice();
      });
    }

    document.querySelectorAll('.rep-del-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.ridx);
        pState.replacements.splice(idx, 1);
        saveState();
        renderPractice();
      });
    });
  }

  window.PracticeModule = {
    render: renderPractice,
    stopTimers: clearAllTimers
  };
})();
