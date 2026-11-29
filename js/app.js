// 主應用程式控制器：五大官網分頁、2D 平面漫步、法具共修、備份碼與本機儲存

(function () {
  const STORAGE_KEY = 'fagushan_zen_tour_v3';

  const DEFAULT_STATE = {
    visitedStops: [],
    currentStopId: 'emblem',
    activeCategory: '全部',
    activeTab: 'intro',
    pilgrimRole: 'lay',
    pilgrimName: '',
    drawnQuotes: [],
    bellCount: 0,
    wenxunCount: 0,
    bowCount: 0,
    malaBead: 0,
    malaToday: 0,
    malaRounds: 0,
    activeMantra: '南無觀世音菩薩',
    offerings: { incense: 0, flower: 0, lamp: 0, tea: 0 },
    wishes: [],
    litLamps: [],
    checklist: [],
    seenWelcome: false
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_STATE };
      return { ...DEFAULT_STATE, ...JSON.parse(raw) };
    } catch {
      return { ...DEFAULT_STATE };
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }

  function encodeBackup(obj) {
    const json = JSON.stringify(obj);
    return btoa(unescape(encodeURIComponent(json)));
  }

  function decodeBackup(code) {
    const json = decodeURIComponent(escape(atob(code.trim())));
    return JSON.parse(json);
  }

  document.addEventListener('DOMContentLoaded', () => {
    let state = loadState();

    const progressPill = document.getElementById('progressPill');
    const muteBtn = document.getElementById('muteBtn');
    const welcomeOverlay = document.getElementById('welcomeOverlay');
    const startTourBtn = document.getElementById('startTourBtn');
    const roleChooser = document.getElementById('welcomeRoleChooser');
    const nickInput = document.getElementById('welcomeNickname');

    // Stop Modal
    const stopModal = document.getElementById('stopModal');
    const stopModalClose = document.getElementById('stopModalClose');
    const stopHeroImg = document.getElementById('stopHeroImg');
    const stopImageSwitcher = document.getElementById('stopImageSwitcher');
    const stopCategoryTags = document.getElementById('stopCategoryTags');
    const stopTitle = document.getElementById('stopTitle');
    const stopSubtitle = document.getElementById('stopSubtitle');
    const stopDesc = document.getElementById('stopDesc');
    const stopHighlights = document.getElementById('stopHighlights');
    const spotGuideBox = document.getElementById('spotGuideBox');
    const stopActivityBox = document.getElementById('stopActivityBox');

    // Utility Modal
    const utilityModal = document.getElementById('utilityModal');
    const utilityModalTitle = document.getElementById('utilityModalTitle');
    const utilityModalBody = document.getElementById('utilityModalBody');
    const utilityModalClose = document.getElementById('utilityModalClose');

    const updateProgressUI = () => {
      const count = (state.visitedStops || []).length;
      const total = window.CAMPUS_STOPS.length;
      if (progressPill) {
        progressPill.textContent = `🪷 已收集 ${count} / ${total} 心靈印記`;
      }
    };

    const setState = (patch) => {
      state = { ...state, ...patch };
      saveState(state);
      updateProgressUI();
      map.render(state);
    };

    const isAnyModalOpen = () => {
      const malaEl = document.getElementById('malaModal');
      const offerEl = document.getElementById('offeringModal');
      const lightboxEl = document.getElementById('imageLightbox');
      return (
        !stopModal.classList.contains('hidden') ||
        !utilityModal.classList.contains('hidden') ||
        !welcomeOverlay.classList.contains('hidden') ||
        (malaEl && !malaEl.classList.contains('hidden')) ||
        (offerEl && !offerEl.classList.contains('hidden')) ||
        (lightboxEl && !lightboxEl.classList.contains('hidden'))
      );
    };

    const guide = new window.CompanionGuide({
      getState: () => state,
      onNavigateStop: (stopId) => {
        switchTab('intro', false);
        map.movePilgrimTo(stopId);
        openStop(stopId);
      },
      onOpenSoundPanel: () => openSoundModal()
    });

    const map = new window.CampusMap({
      currentStopId: state.currentStopId,
      onSelectStop: (stopId) => openStop(stopId),
      onSelectCategory: (cat) => setState({ activeCategory: cat }),
      isMovementBlocked: () => state.activeTab !== 'intro' || isAnyModalOpen()
    });

    const rituals = new window.ZenRituals({
      getState: () => state,
      onUpdateState: (patch) => setState(patch),
      onMapAura: (text) => map.showPilgrimAura(text)
    });

    const activities = new window.StopActivities({
      getState: () => state,
      onUpdateState: (patch) => setState(patch),
      onStampEarned: (stop, detail) => {
        const visited = new Set(state.visitedStops || []);
        const isNew = !visited.has(stop.id);
        visited.add(stop.id);
        setState({ visitedStops: Array.from(visited), currentStopId: stop.id });
        if (isNew) {
          guide.onComplete(stop, detail);
          rituals.showToast(`🪷 獲得「${stop.stampName}」`, `${stop.order}. ${stop.name}`);
        }
      }
    });

    function openStop(stopId) {
      const stop = window.CAMPUS_STOPS.find((s) => s.id === stopId);
      if (!stop) return;

      setState({ currentStopId: stop.id });
      stopHeroImg.src = stop.image;
      stopHeroImg.alt = stop.imageLabel || stop.name;

      if (stop.extraImage && stopImageSwitcher) {
        stopImageSwitcher.classList.remove('hidden');
        stopImageSwitcher.innerHTML = `
          <button type="button" class="scene-switch-btn active" data-src="${stop.image}">${stop.imageLabel || '主景'}</button>
          <button type="button" class="scene-switch-btn" data-src="${stop.extraImage}">${stop.extraImageLabel || '實景二'}</button>
        `;
        stopImageSwitcher.querySelectorAll('.scene-switch-btn').forEach((b) => {
          b.addEventListener('click', () => {
            stopHeroImg.src = b.dataset.src;
            stopHeroImg.alt = b.textContent;
            stopImageSwitcher.querySelectorAll('.scene-switch-btn').forEach((x) => x.classList.remove('active'));
            b.classList.add('active');
          });
        });
      } else if (stopImageSwitcher) {
        stopImageSwitcher.classList.add('hidden');
        stopImageSwitcher.innerHTML = '';
      }

      stopCategoryTags.innerHTML = [
        `<span class="scene-zone-tag">第 ${stop.order} 站 ・ ${stop.zone}</span>`,
        ...(stop.categories || []).map((c) => `<span class="scene-zone-tag"># ${c}</span>`)
      ].join('');
      stopTitle.textContent = stop.name;
      stopSubtitle.textContent = stop.subtitle;
      stopDesc.textContent = stop.description;
      stopHighlights.innerHTML = stop.highlights.map((h) => `<li>${h}</li>`).join('');

      activities.renderSpotGuide(stop, spotGuideBox);
      activities.render(stop, stopActivityBox);
      stopModal.classList.remove('hidden');
      guide.onArrive(stop);
    }

    function closeStopModal() {
      activities.cleanup();
      stopModal.classList.add('hidden');
    }

    function switchTab(tabId, notifyGuide = true) {
      document.querySelectorAll('.main-tab').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.tab === tabId);
      });
      document.querySelectorAll('.tab-panel').forEach((panel) => {
        panel.classList.toggle('hidden', panel.id !== `tab-${tabId}`);
      });
      setState({ activeTab: tabId });
      if (notifyGuide) guide.onTabChange(tabId);
    }

    function renderWelcomeRoles() {
      if (!roleChooser) return;
      const roles = window.PILGRIM_ROLES || [];
      roleChooser.innerHTML = roles
        .map(
          (r) => `
        <button type="button" class="role-card ${state.pilgrimRole === r.id ? 'active' : ''}" data-role="${r.id}">
          <div style="font-size:1.35rem;">${r.icon}</div>
          <div style="font-weight:700;font-size:0.86rem;color:var(--earth-deep);">${r.label}</div>
          <div style="font-size:0.74rem;color:var(--ink-muted);line-height:1.3;">${r.desc}</div>
        </button>
      `
        )
        .join('');

      roleChooser.querySelectorAll('.role-card').forEach((btn) => {
        btn.addEventListener('click', () => {
          setState({ pilgrimRole: btn.dataset.role });
          renderWelcomeRoles();
        });
      });

      if (nickInput && state.pilgrimName) {
        nickInput.value = state.pilgrimName;
      }
    }

    function renderOriginTab() {
      const el = document.getElementById('tab-origin');
      const data = window.FOUNDING_ORIGIN;
      el.innerHTML = `
        <div class="section-sheet">
          <h2 class="section-heading">📜 開山因緣｜法鼓聲起，心靈環保的誕生</h2>
          <p class="section-lead">${data.lead}</p>
          <div class="timeline-grid">
            ${data.timeline
              .map(
                (t) => `
              <div class="info-card">
                <span class="info-card-year">${t.year}</span>
                <h3>${t.title}</h3>
                <p>${t.desc}</p>
              </div>
            `
              )
              .join('')}
          </div>
          <h3 style="font-family:var(--font-serif);color:var(--earth-deep);margin:0 0 10px;">🌿 山水格局、生態與建築哲學</h3>
          <div class="timeline-grid" style="margin-bottom:18px;">
            ${data.symbols
              .map(
                (s) => `
              <div class="info-card">
                <h3>${s.icon} ${s.title}</h3>
                <p>${s.text}</p>
              </div>
            `
              )
              .join('')}
          </div>
          <div class="timeline-grid" style="margin-bottom:0;">
            <div class="info-card" style="padding:10px;">
              <img src="assets/hero-welcome.jpg" alt="雲霧法鼓山與法華鐘樓手繪水彩" style="width:100%;height:175px;object-fit:cover;border-radius:10px;display:block;margin-bottom:8px;" />
              <div style="font-size:0.84rem;color:var(--earth-deep);font-weight:600;">雲霧法華鐘樓・朝山山水意境</div>
            </div>
            <div class="info-card" style="padding:10px;">
              <img src="assets/scene-lily.jpg" alt="法鼓山園區原生台灣野百合水彩" style="width:100%;height:175px;object-fit:cover;border-radius:10px;display:block;margin-bottom:8px;" />
              <div style="font-size:0.84rem;color:var(--earth-deep);font-weight:600;">自然環保生態・山林綻放的台灣野百合</div>
            </div>
          </div>
        </div>
      `;
    }

    function renderTrafficTab() {
      const el = document.getElementById('tab-traffic');
      const info = window.TRAFFIC_INFO;
      let activeSub = 'bus';

      const renderRoutes = () => {
        const current = info.routes.find((r) => r.id === activeSub) || info.routes[0];
        el.querySelector('#trafficRouteBox').innerHTML = `
          <ul class="highlights-list" style="margin:0;">
            ${current.items.map((item) => `<li>${item}</li>`).join('')}
          </ul>
        `;
      };

      el.innerHTML = `
        <div class="section-sheet">
          <h2 class="section-heading">🚌 交通資訊｜入山路線、開放時間與免費接駁</h2>
          <p class="section-lead"><strong>📍 園區地址：</strong>${info.address}</p>
          <div class="timeline-grid">
            ${info.hours
              .map(
                (h) => `
              <div class="info-card">
                <h3>${h.label}</h3>
                <p>${h.value}</p>
              </div>
            `
              )
              .join('')}
          </div>
          <div class="subtabs-row">
            ${info.routes
              .map(
                (r, idx) =>
                  `<button type="button" class="cat-chip traffic-sub-btn ${idx === 0 ? 'active' : ''}" data-rid="${r.id}">${r.label}</button>`
              )
              .join('')}
          </div>
          <div id="trafficRouteBox"></div>
        </div>
      `;

      renderRoutes();
      el.querySelectorAll('.traffic-sub-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeSub = btn.dataset.rid;
          el.querySelectorAll('.traffic-sub-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          renderRoutes();
        });
      });
    }

    function renderReservationTab() {
      const el = document.getElementById('tab-reservation');
      const info = window.RESERVATION_INFO;
      const checked = new Set(state.checklist || []);

      el.innerHTML = `
        <div class="section-sheet">
          <h2 class="section-heading">📅 預約參訪｜散客自由行與團體線上預約</h2>
          <div class="timeline-grid">
            <div class="info-card">
              <h3>🚶 個人・家庭小眾散客</h3>
              <p>${info.individualNote}</p>
            </div>
            <div class="info-card">
              <h3>👥 團體參訪預約規範</h3>
              <p>須於 45～7 天前線上申請預約，由館方參學室導覽員全程引導。</p>
              <div style="margin-top:10px;">
                <a href="${info.officialUrl}" target="_blank" rel="noopener noreferrer" class="zen-btn" style="text-decoration:none;font-size:0.84rem;padding:7px 14px;">
                  🔗 前往官方線上預約頁面
                </a>
              </div>
            </div>
          </div>

          <h3 style="font-family:var(--font-serif);color:var(--earth-deep);margin:0 0 8px;">📌 參學室重要須知</h3>
          <ul class="highlights-list">
            ${info.groupRules.map((r) => `<li>${r}</li>`).join('')}
          </ul>

          <h3 style="font-family:var(--font-serif);color:var(--earth-deep);margin:14px 0 8px;">🎒 出發前靜心裝備自我檢查</h3>
          <div id="prepChecklist">
            ${info.checklist
              .map(
                (c) => `
              <label class="checklist-item">
                <input type="checkbox" data-cid="${c.id}" ${checked.has(c.id) ? 'checked' : ''} />
                <span>${c.label}</span>
              </label>
            `
              )
              .join('')}
          </div>
        </div>
      `;

      el.querySelectorAll('#prepChecklist input[type="checkbox"]').forEach((cb) => {
        cb.addEventListener('change', () => {
          const next = new Set(state.checklist || []);
          if (cb.checked) next.add(cb.dataset.cid);
          else next.delete(cb.dataset.cid);
          setState({ checklist: Array.from(next) });
        });
      });
    }

    function renderFaqTab() {
      const el = document.getElementById('tab-faq');
      const cats = ['全部', '參訪與設施', '禮佛與佛事', '環保與生態', '交通與義工'];
      let activeCat = '全部';
      let keyword = '';

      el.innerHTML = `
        <div class="section-sheet">
          <h2 class="section-heading">❓ 常見問題｜官網園區簡介完整收錄（共 ${window.OFFICIAL_FAQS.length} 題）</h2>
          <p class="section-lead">完整彙整法鼓山官方「園區簡介 → 常見問題」（已自動整合重複題目），可依分類篩選或輸入關鍵字搜尋；也可直接問右下角隨身參學員「小蓮」！</p>
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px;">
            <input id="faqSearchInput" class="zen-input" style="flex:1;min-width:220px;" type="text" placeholder="🔍 搜尋常見問題（如：野餐、環保杯、光明燈、施食台、魚梆、義工⋯）" />
          </div>
          <div id="faqCatBar" class="category-bar" style="margin-bottom:14px;"></div>
          <div id="faqList"></div>
        </div>
      `;

      const catBar = el.querySelector('#faqCatBar');
      const listEl = el.querySelector('#faqList');
      const searchInput = el.querySelector('#faqSearchInput');

      const drawCats = () => {
        catBar.innerHTML = cats
          .map((c) => {
            const cnt =
              c === '全部'
                ? window.OFFICIAL_FAQS.length
                : window.OFFICIAL_FAQS.filter((f) => f.cat === c).length;
            return `<button type="button" class="cat-chip ${activeCat === c ? 'active' : ''}" data-fcat="${c}">${c} (${cnt})</button>`;
          })
          .join('');

        catBar.querySelectorAll('.cat-chip').forEach((btn) => {
          btn.addEventListener('click', () => {
            activeCat = btn.dataset.fcat;
            drawCats();
            drawList();
          });
        });
      };

      const drawList = () => {
        const kw = keyword.trim().toLowerCase();
        const filtered = window.OFFICIAL_FAQS.filter((f) => {
          if (activeCat !== '全部' && f.cat !== activeCat) return false;
          if (kw && !`${f.q} ${f.a} ${f.cat}`.toLowerCase().includes(kw)) return false;
          return true;
        });

        if (!filtered.length) {
          listEl.innerHTML = `<p style="color:var(--ink-muted);">找不到符合「${keyword.replace(/</g, '&lt;')}」的題目，建議直接向右下角「小蓮」提問喔！</p>`;
          return;
        }

        listEl.innerHTML = filtered
          .map(
            (f, idx) => `
            <div class="faq-item">
              <button type="button" class="faq-btn">
                <span><span class="quote-cat" style="margin-right:8px;">${f.cat}</span>${idx + 1}. ${f.q}</span>
                <span>${idx === 0 ? '－' : '＋'}</span>
              </button>
              <div class="faq-ans ${idx === 0 ? '' : 'hidden'}">${f.a}</div>
            </div>
          `
          )
          .join('');

        listEl.querySelectorAll('.faq-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const ans = btn.nextElementSibling;
            const isHidden = ans.classList.toggle('hidden');
            btn.querySelector('span:last-child').textContent = isHidden ? '＋' : '－';
          });
        });
      };

      searchInput.addEventListener('input', (e) => {
        keyword = e.target.value;
        drawList();
      });

      drawCats();
      drawList();
    }

    function openUtilityModal(title, renderFn) {
      utilityModalTitle.textContent = title;
      utilityModalBody.innerHTML = '';
      renderFn(utilityModalBody);
      utilityModal.classList.remove('hidden');
    }

    function openQuotesModal(latestPickId = null) {
      openUtilityModal('📜 聖嚴法師《108自在語》珍藏籤匣', (container) => {
        const drawnIds = state.drawnQuotes || [];
        const drawnList = window.ZIZAI_QUOTES.filter((q) => drawnIds.includes(q.id)).sort((a, b) => {
          if (a.id === latestPickId) return -1;
          if (b.id === latestPickId) return 1;
          return a.id - b.id;
        });

        const topBar = document.createElement('div');
        topBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:14px;';
        topBar.innerHTML = `
          <span style="font-size:0.9rem;color:var(--ink-muted);">已收集 <strong>${drawnList.length} / ${window.ZIZAI_QUOTES.length}</strong> 則自在語（不重複抽取）</span>
          <button id="quickDrawBtn" type="button" class="zen-btn gold">✨ 立刻再抽一支</button>
        `;
        container.appendChild(topBar);

        topBar.querySelector('#quickDrawBtn').addEventListener('click', () => {
          window.ZenAudio.playQing(784);
          const pick = window.drawNextZizaiQuote
            ? window.drawNextZizaiQuote(state.drawnQuotes || [])
            : window.ZIZAI_QUOTES[Math.floor(Math.random() * window.ZIZAI_QUOTES.length)];
          const nextIds = Array.from(new Set([...(state.drawnQuotes || []), pick.id]));
          setState({ drawnQuotes: nextIds });
          openQuotesModal(pick.id);
        });

        if (drawnList.length === 0) {
          const empty = document.createElement('p');
          empty.style.color = 'var(--ink-muted)';
          empty.textContent = '目前尚未抽過自在語，您可以前往「第 7 站 第二大樓祈願觀音殿」誠心抽取，或直接點擊右上角按鈕抽一支！';
          container.appendChild(empty);
          return;
        }

        const grid = document.createElement('div');
        grid.className = 'collection-grid';
        drawnList.forEach((q) => {
          const card = document.createElement('div');
          card.className = 'quote-card-result';
          card.style.marginTop = '0';
          if (q.id === latestPickId) {
            card.style.boxShadow = '0 0 0 2px #c89b54, 0 8px 24px rgba(169, 123, 54, 0.22)';
          }
          card.innerHTML = `
            <span class="quote-cat">第 ${q.id} 則・${q.category}</span>
            <p class="quote-main" style="font-size:1.06rem;">「${q.quote}」</p>
            <p style="margin:0;font-size:0.84rem;color:var(--ink-muted);">${q.practice}</p>
          `;
          grid.appendChild(card);
        });
        container.appendChild(grid);
      });
    }

    function openSoundModal() {
      openUtilityModal('🌊 耳根圓通自然聲景（可伴遊全園區）', (container) => {
        const levels = window.ZenAudio.ambientLevels;
        container.innerHTML = `
          <p style="margin:0 0 12px;font-size:0.9rem;color:var(--ink-muted);">
            把耳朵當作「吸音板」，自由搭配曹源溪水、山谷竹風與晨鳥聲，關閉視窗後依然會在背景輕聲伴隨您瀏覽地圖或念佛靜心。
          </p>
          <div class="sound-grid">
            <div class="sound-card">
              <label><span>🌊 聽溪（曹源溪水）</span><span id="u-creek">${Math.round(levels.creek * 100)}%</span></label>
              <input type="range" min="0" max="100" value="${Math.round(levels.creek * 100)}" data-ulayer="creek" />
            </div>
            <div class="sound-card">
              <label><span>🍃 聽風（山谷竹風）</span><span id="u-wind">${Math.round(levels.wind * 100)}%</span></label>
              <input type="range" min="0" max="100" value="${Math.round(levels.wind * 100)}" data-ulayer="wind" />
            </div>
            <div class="sound-card">
              <label><span>💧 聽水（石澗水滴）</span><span id="u-water">${Math.round(levels.water * 100)}%</span></label>
              <input type="range" min="0" max="100" value="${Math.round(levels.water * 100)}" data-ulayer="water" />
            </div>
            <div class="sound-card">
              <label><span>🐦 聽鳥（林間晨鳥）</span><span id="u-birds">${Math.round(levels.birds * 100)}%</span></label>
              <input type="range" min="0" max="100" value="${Math.round(levels.birds * 100)}" data-ulayer="birds" />
            </div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button id="uPresetBtn" type="button" class="zen-btn">🌿 一鍵開啟耳根觀照自然聲</button>
            <button id="uStopAllBtn" type="button" class="zen-btn secondary">🔇 暫停全部自然音</button>
          </div>
        `;

        container.querySelectorAll('input[data-ulayer]').forEach((inp) => {
          inp.addEventListener('input', (e) => {
            const k = e.target.dataset.ulayer;
            const v = Number(e.target.value);
            container.querySelector(`#u-${k}`).textContent = `${v}%`;
            window.ZenAudio.setAmbientLayer(k, v / 100);
          });
        });

        container.querySelector('#uPresetBtn').addEventListener('click', () => {
          const preset = { creek: 52, wind: 42, water: 34, birds: 46 };
          Object.keys(preset).forEach((k) => {
            const inp = container.querySelector(`input[data-ulayer="${k}"]`);
            inp.value = preset[k];
            container.querySelector(`#u-${k}`).textContent = `${preset[k]}%`;
            window.ZenAudio.setAmbientLayer(k, preset[k] / 100);
          });
        });

        container.querySelector('#uStopAllBtn').addEventListener('click', () => {
          window.ZenAudio.stopAllAmbient();
          container.querySelectorAll('input[data-ulayer]').forEach((inp) => {
            inp.value = 0;
            container.querySelector(`#u-${inp.dataset.ulayer}`).textContent = '0%';
          });
        });
      });
    }

    function openJournalModal() {
      openUtilityModal('📖 我的法鼓山參學功課手札', (container) => {
        const visited = new Set(state.visitedStops || []);
        const offerTotal = Object.values(state.offerings || {}).reduce((a, b) => a + b, 0);
        const stampsHtml = window.CAMPUS_STOPS.map((s) => {
          const ok = visited.has(s.id);
          return `
            <div class="stamp-cell ${ok ? 'collected' : ''}">
              <div style="font-size:1.25rem;">${s.icon}</div>
              <div>${s.order}. ${s.stampName}</div>
              <div style="font-size:0.74rem;opacity:0.8;">${ok ? '✓ 已圓滿' : '尚未參訪'}</div>
            </div>
          `;
        }).join('');

        container.innerHTML = `
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
            <span class="progress-pill">🪷 朝山印記：${visited.size} / ${window.CAMPUS_STOPS.length}</span>
            <span class="progress-pill">🙏 問訊：${state.wenxunCount || 0} 次</span>
            <span class="progress-pill">🛐 禮佛：${state.bowCount || 0} 拜</span>
            <span class="progress-pill">📿 念佛：${state.malaToday || 0} 聲（${state.malaRounds || 0} 串）</span>
            <span class="progress-pill">🪷 四事供養：${offerTotal} 次</span>
            <span class="progress-pill">🔔 法華鐘：${state.bellCount || 0} 聲</span>
            <span class="progress-pill">🕯️ 心燈：${(state.litLamps || []).length} 盞</span>
            <span class="progress-pill">📜 自在語：${(state.drawnQuotes || []).length} 則</span>
          </div>
          <h4 style="margin:8px 0;font-family:var(--font-serif);color:var(--earth-deep);">十一大站點朝山印譜</h4>
          <div class="stamp-grid">${stampsHtml}</div>
          ${
            (state.wishes || []).length
              ? `<h4 style="margin:12px 0 8px;font-family:var(--font-serif);color:var(--earth-deep);">今日發願與迴向紀錄</h4>
                 <ul class="highlights-list">${state.wishes.map((w) => `<li>${w.replace(/</g, '&lt;')}</li>`).join('')}</ul>`
              : ''
          }
          <div style="margin-top:16px;padding:14px;border-radius:12px;background:var(--bg-paper);border:1px solid var(--border-warm);">
            <div style="font-weight:700;color:var(--earth-deep);font-size:0.9rem;margin-bottom:6px;">🔑 功課本機備份碼（無需帳號登入即可跨裝置保存）</div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
              <button id="exportBackupBtn" type="button" class="zen-btn secondary" style="font-size:0.82rem;padding:6px 12px;">📤 產生備份碼</button>
              <input id="backupCodeInput" class="zen-input" style="flex:1;min-width:180px;font-size:0.8rem;" type="text" placeholder="在此貼上備份碼以還原功課⋯" />
              <button id="importBackupBtn" type="button" class="zen-btn" style="font-size:0.82rem;padding:6px 12px;">📥 匯入還原</button>
            </div>
            <div id="backupStatusMsg" style="font-size:0.8rem;color:var(--bamboo-green);margin-top:6px;"></div>
          </div>
          <div style="display:flex;justify-content:flex-end;margin-top:14px;">
            <button id="resetProgressBtn" type="button" class="zen-btn secondary" style="font-size:0.82rem;">🔄 重新開始參訪</button>
          </div>
        `;

        const codeInput = container.querySelector('#backupCodeInput');
        const statusMsg = container.querySelector('#backupStatusMsg');

        container.querySelector('#exportBackupBtn').addEventListener('click', () => {
          codeInput.value = encodeBackup(state);
          codeInput.select();
          statusMsg.textContent = '已產生本機參學功課備份碼，請複製保存！';
        });

        container.querySelector('#importBackupBtn').addEventListener('click', () => {
          try {
            const parsed = decodeBackup(codeInput.value);
            if (!parsed || !Array.isArray(parsed.visitedStops)) throw new Error('invalid');
            setState(parsed);
            openJournalModal();
            rituals.showToast('📥 功課紀錄已還原', '歡迎回到您的法鼓山參學進度');
          } catch {
            statusMsg.style.color = '#b6493a';
            statusMsg.textContent = '備份碼格式不正確，請確認是否完整貼上。';
          }
        });

        container.querySelector('#resetProgressBtn').addEventListener('click', () => {
          state = { ...DEFAULT_STATE, seenWelcome: true };
          saveState(state);
          updateProgressUI();
          map.render(state);
          openJournalModal();
        });
      });
    }

    // Bind Lightbox (點擊手繪景點圖放大鑑賞全圖)
    const imageLightbox = document.getElementById('imageLightbox');
    const lightboxImg = document.getElementById('lightboxImg');
    const lightboxCaption = document.getElementById('lightboxCaption');
    const lightboxClose = document.getElementById('lightboxClose');
    const zoomStopImgBtn = document.getElementById('zoomStopImgBtn');

    function openLightbox(src, caption) {
      if (!imageLightbox || !lightboxImg) return;
      lightboxImg.src = src;
      lightboxImg.alt = caption || '手繪景點全圖';
      if (lightboxCaption) lightboxCaption.textContent = caption || '';
      imageLightbox.classList.remove('hidden');
    }

    if (stopHeroImg) {
      stopHeroImg.addEventListener('click', () => openLightbox(stopHeroImg.src, stopHeroImg.alt || stopTitle.textContent));
    }
    if (zoomStopImgBtn) {
      zoomStopImgBtn.addEventListener('click', () => openLightbox(stopHeroImg.src, stopHeroImg.alt || stopTitle.textContent));
    }
    if (lightboxClose) {
      lightboxClose.addEventListener('click', () => imageLightbox.classList.add('hidden'));
    }
    if (imageLightbox) {
      imageLightbox.addEventListener('click', (e) => {
        if (e.target === imageLightbox) imageLightbox.classList.add('hidden');
      });
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && imageLightbox && !imageLightbox.classList.contains('hidden')) {
        imageLightbox.classList.add('hidden');
      }
    });

    // Bind main tabs
    document.querySelectorAll('.main-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab, true));
    });

    // Bind HUD & Modals
    stopModalClose.addEventListener('click', closeStopModal);
    stopModal.addEventListener('click', (e) => {
      if (e.target === stopModal) closeStopModal();
    });

    utilityModalClose.addEventListener('click', () => utilityModal.classList.add('hidden'));
    utilityModal.addEventListener('click', (e) => {
      if (e.target === utilityModal) utilityModal.classList.add('hidden');
    });

    document.getElementById('openQuotesBtn').addEventListener('click', () => openQuotesModal());
    document.getElementById('openSoundBtn').addEventListener('click', openSoundModal);
    document.getElementById('openJournalBtn').addEventListener('click', openJournalModal);

    muteBtn.addEventListener('click', () => {
      const muted = window.ZenAudio.toggleMute();
      muteBtn.textContent = muted ? '🔇 已靜音' : '🔊 音效開啟';
      muteBtn.classList.toggle('active', !muted);
    });

    startTourBtn.addEventListener('click', () => {
      window.ZenAudio.ensureContext();
      window.ZenAudio.playQing(660);
      const nick = nickInput ? nickInput.value.trim() : '';
      welcomeOverlay.classList.add('hidden');
      setState({ seenWelcome: true, pilgrimName: nick });
      rituals.showToast('🪷 合掌入山', '點擊 2D 手繪地圖任意處或用 WASD 開始朝山漫步');
    });

    if (state.seenWelcome) {
      welcomeOverlay.classList.add('hidden');
    }

    renderWelcomeRoles();
    renderOriginTab();
    renderTrafficTab();
    renderReservationTab();
    renderFaqTab();
    switchTab(state.activeTab || 'intro', false);
    updateProgressUI();
    map.render(state);
  });
})();
