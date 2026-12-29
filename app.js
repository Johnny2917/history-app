(function () {
  const stories = window.HISTORY_STORIES || [];
  const STORAGE_KEY = 'history_app_state_v1';

  const defaultState = {
    mainTab: 'history',
    era: '全部',
    query: '',
    dark: false,
    fontSize: 16,
    stacked: window.innerWidth < 560 ? false : false, // 默认左右对照，手机可一键切换上下
    bookmarks: [],
    readIds: [],
    notes: {}
  };

  let state = loadState();
  let currentStoryId = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? Object.assign({}, defaultState, JSON.parse(raw)) : Object.assign({}, defaultState);
    } catch (e) {
      return Object.assign({}, defaultState);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  // DOM Elements
  const mainNav = document.getElementById('mainNav');
  const listView = document.getElementById('listView');
  const readerView = document.getElementById('readerView');
  const practiceView = document.getElementById('practiceView');
  const storyGrid = document.getElementById('storyGrid');
  const readerContent = document.getElementById('readerContent');
  const searchInput = document.getElementById('searchInput');
  const eraTabs = document.getElementById('eraTabs');
  const backBtn = document.getElementById('backBtn');
  const homeBtn = document.getElementById('homeBtn');
  const themeBtn = document.getElementById('themeBtn');
  const fontDownBtn = document.getElementById('fontDownBtn');
  const fontUpBtn = document.getElementById('fontUpBtn');
  const layoutToggleBtn = document.getElementById('layoutToggleBtn');
  const bookmarkBtn = document.getElementById('bookmarkBtn');
  const readBtn = document.getElementById('readBtn');
  const offlineBadge = document.getElementById('offlineBadge');

  function applyPreferences() {
    document.body.classList.toggle('dark', !!state.dark);
    themeBtn.textContent = state.dark ? '日间' : '夜间';
    document.documentElement.style.setProperty('--font-size', state.fontSize + 'px');
    layoutToggleBtn.textContent = state.stacked ? '切换：左右对照' : '切换：上下对照';
  }

  function updateOnlineStatus() {
    offlineBadge.textContent = navigator.onLine ? '已就绪 · 可离线' : '当前离线阅读中';
  }

  function renderList() {
    const q = state.query.trim().toLowerCase();
    const filtered = stories.filter((s) => {
      if (state.era === '收藏') {
        if (!state.bookmarks.includes(s.id)) return false;
      } else if (state.era !== '全部' && s.era !== state.era) {
        return false;
      }
      if (!q) return true;
      const hay = [s.title, s.figure, s.era, s.eraTag, s.summary, ...s.tags].join(' ').toLowerCase();
      return hay.includes(q);
    });

    if (filtered.length === 0) {
      storyGrid.innerHTML = '<div class="empty-state">没有找到匹配的故事，换个关键词或分类试试吧。</div>';
      return;
    }

    storyGrid.innerHTML = filtered
      .map((s) => {
        const isBookmarked = state.bookmarks.includes(s.id);
        const isRead = state.readIds.includes(s.id);
        return `
          <div class="story-card" data-id="${s.id}">
            <div class="card-meta">
              <span class="era-pill">${s.eraTag}</span>
              <span class="status-icons">
                ${isBookmarked ? '<span title="已收藏">★</span>' : ''}
                ${isRead ? '<span title="已读">✓ 已读</span>' : ''}
              </span>
            </div>
            <h2 class="card-title">${s.title}</h2>
            <p class="card-summary">${s.summary}</p>
            <div class="card-tags">
              ${s.tags.map((t) => `<span class="tag">#${t}</span>`).join('')}
            </div>
          </div>
        `;
      })
      .join('');
  }

  function switchMainTab(tab) {
    state.mainTab = tab;
    saveState();
    if (mainNav) {
      mainNav.querySelectorAll('.main-nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.main === tab));
    }
    currentStoryId = null;
    readerView.classList.remove('active');
    if (tab === 'practice') {
      listView.classList.add('hidden');
      if (practiceView) {
        practiceView.classList.add('active');
        if (window.PracticeModule) window.PracticeModule.render();
      }
    } else {
      if (practiceView) {
        practiceView.classList.remove('active');
        if (window.PracticeModule) window.PracticeModule.stopTimers();
      }
      listView.classList.remove('hidden');
      renderList();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function openStory(id) {
    const story = stories.find((s) => s.id === id);
    if (!story) return;
    currentStoryId = id;

    listView.classList.add('hidden');
    if (practiceView) {
      practiceView.classList.remove('active');
      if (window.PracticeModule) window.PracticeModule.stopTimers();
    }
    readerView.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'instant' });

    updateReaderButtons();
    renderReaderContent(story);
  }

  window.openHistoryStory = openStory;

  function updateReaderButtons() {
    if (!currentStoryId) return;
    const isBookmarked = state.bookmarks.includes(currentStoryId);
    const isRead = state.readIds.includes(currentStoryId);

    bookmarkBtn.textContent = isBookmarked ? '★ 已收藏' : '☆ 收藏';
    bookmarkBtn.classList.toggle('active', isBookmarked);

    readBtn.textContent = isRead ? '✓ 已读' : '○ 标记已读';
    readBtn.classList.toggle('active', isRead);
  }

  function renderReaderContent(story) {
    const stackedClass = state.stacked ? 'stacked' : '';
    const savedNote = state.notes[story.id] || '';

    readerContent.innerHTML = `
      <div class="story-header">
        <span class="era-pill">${story.eraTag} · ${story.figure}</span>
        <h1>${story.title}</h1>
        <div class="story-source">史料出处：${story.source}</div>
      </div>

      <div class="compare-header ${stackedClass}">
        <div>📜 文言原文</div>
        <div>💬 现代大白话</div>
      </div>

      <div class="paragraphs">
        ${story.paragraphs
          .map(
            (p) => `
          <div class="para-pair ${stackedClass}">
            <div class="para-classical">
              <div class="para-label">📜 文言原文</div>
              <div>${p.classical}</div>
            </div>
            <div class="para-modern">
              <div class="para-label">💬 现代大白话</div>
              <div>${p.modern}</div>
            </div>
          </div>
        `
          )
          .join('')}
      </div>

      <div class="insight-card">
        <h3>💡 以史为鉴 · ${story.insight.title}</h3>
        <ul>
          ${story.insight.points.map((pt) => `<li>${pt}</li>`).join('')}
        </ul>
      </div>

      <div class="notes-card">
        <h3>✍️ 我的思考笔记（离线自动保存）</h3>
        <textarea class="notes-textarea" id="noteInput" placeholder="写下这段历史给你的启发，或联想到现实生活中的哪件事...">${savedNote}</textarea>
        <div class="notes-status" id="noteStatus">已保存在本地设备</div>
      </div>
    `;

    const noteInput = document.getElementById('noteInput');
    const noteStatus = document.getElementById('noteStatus');
    noteInput.addEventListener('input', () => {
      state.notes[story.id] = noteInput.value;
      saveState();
      noteStatus.textContent = '已自动保存 ✓';
    });
  }

  function closeStory() {
    currentStoryId = null;
    readerView.classList.remove('active');
    if (state.mainTab === 'practice' && practiceView) {
      practiceView.classList.add('active');
      if (window.PracticeModule) window.PracticeModule.render();
    } else {
      listView.classList.remove('hidden');
      renderList();
    }
  }

  // Events
  if (mainNav) {
    mainNav.addEventListener('click', (e) => {
      const btn = e.target.closest('.main-nav-btn');
      if (!btn) return;
      switchMainTab(btn.dataset.main);
    });
  }
  storyGrid.addEventListener('click', (e) => {
    const card = e.target.closest('.story-card');
    if (card) openStory(card.dataset.id);
  });

  eraTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    state.era = btn.dataset.era;
    eraTabs.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
    saveState();
    renderList();
  });

  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    renderList();
  });

  backBtn.addEventListener('click', closeStory);
  homeBtn.addEventListener('click', () => switchMainTab('history'));

  themeBtn.addEventListener('click', () => {
    state.dark = !state.dark;
    saveState();
    applyPreferences();
  });

  fontDownBtn.addEventListener('click', () => {
    state.fontSize = Math.max(13, state.fontSize - 1);
    saveState();
    applyPreferences();
  });

  fontUpBtn.addEventListener('click', () => {
    state.fontSize = Math.min(22, state.fontSize + 1);
    saveState();
    applyPreferences();
  });

  layoutToggleBtn.addEventListener('click', () => {
    state.stacked = !state.stacked;
    saveState();
    applyPreferences();
    if (currentStoryId) {
      const story = stories.find((s) => s.id === currentStoryId);
      if (story) renderReaderContent(story);
    }
  });

  bookmarkBtn.addEventListener('click', () => {
    if (!currentStoryId) return;
    const idx = state.bookmarks.indexOf(currentStoryId);
    if (idx >= 0) state.bookmarks.splice(idx, 1);
    else state.bookmarks.push(currentStoryId);
    saveState();
    updateReaderButtons();
  });

  readBtn.addEventListener('click', () => {
    if (!currentStoryId) return;
    const idx = state.readIds.indexOf(currentStoryId);
    if (idx >= 0) state.readIds.splice(idx, 1);
    else state.readIds.push(currentStoryId);
    saveState();
    updateReaderButtons();
  });

  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);

  // Init
  applyPreferences();
  updateOnlineStatus();
  if (state.mainTab === 'practice') {
    switchMainTab('practice');
  } else {
    renderList();
  }
})();
