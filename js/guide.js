// 隨身參學員「小蓮」：整合《法鼓全集》即時網路檢索、法鼓山共識與理念、官網 37 題 FAQ，以及《問問聖嚴師父》一鍵請法

(function () {
  class CompanionGuide {
    constructor(opts) {
      this.drawerEl = document.getElementById('guideDrawer');
      this.messagesEl = document.getElementById('guideMessages');
      this.previewEl = document.getElementById('guideBubblePreview');
      this.avatarBtn = document.getElementById('guideAvatarBtn');
      this.closeBtn = document.getElementById('guideDrawerClose');
      this.quickEl = document.getElementById('guideQuickActions');
      this.formEl = document.getElementById('guideForm');
      this.inputEl = document.getElementById('guideInput');

      this.getState = opts.getState;
      this.onNavigateStop = opts.onNavigateStop;
      this.onOpenSoundPanel = opts.onOpenSoundPanel;
      this.isOpen = false;
      this.idleTimer = null;

      this.bindEvents();
      this.renderQuickActions();
      this.pushMessage(
        'bot',
        '阿彌陀佛！我是法鼓山隨身參學員「小蓮」。除了法鼓山共識理念、官網 37 題常見問題與《法鼓全集》精選開示，遇到任何延伸佛法提問時，我還會自動即時檢索《法鼓全集 2020 紀念版》108 冊原典為您解答！'
      );
      this.resetIdleTimer();
    }

    bindEvents() {
      const toggle = () => {
        this.isOpen = !this.isOpen;
        this.drawerEl.classList.toggle('hidden', !this.isOpen);
        this.resetIdleTimer();
      };
      if (this.avatarBtn) this.avatarBtn.addEventListener('click', toggle);
      if (this.previewEl) this.previewEl.addEventListener('click', toggle);
      if (this.closeBtn) {
        this.closeBtn.addEventListener('click', () => {
          this.isOpen = false;
          this.drawerEl.classList.add('hidden');
        });
      }
      if (this.formEl) {
        this.formEl.addEventListener('submit', (e) => {
          e.preventDefault();
          const q = (this.inputEl.value || '').trim();
          if (!q) return;
          this.inputEl.value = '';
          this.handleUserQuestion(q);
        });
      }
    }

    copyTextSafe(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).catch(() => {});
      }
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        // ignore clipboard fallback error
      }
      return Promise.resolve();
    }

    async fetchDdcLive(userQuery) {
      if (!window.location.protocol.startsWith('http')) return null;
      try {
        const resp = await fetch(`/api/ddc-search?q=${encodeURIComponent(userQuery)}`);
        if (!resp.ok) return null;
        return await resp.json();
      } catch {
        return null;
      }
    }

    async searchDdcAndShow(userQuery) {
      const loadingEl = this.pushMessage('bot', `🔍 正在為您即時檢索《法鼓全集 2020 紀念版》108 冊資料庫（「${userQuery}」）⋯`);
      const data = await this.fetchDdcLive(userQuery);

      if (data && data.ok && Array.isArray(data.results) && data.results.length > 0) {
        if (loadingEl && loadingEl.parentNode) loadingEl.parentNode.removeChild(loadingEl);
        this.pushDdcResultsMessage(data, userQuery);
        return;
      }

      if (loadingEl && loadingEl.parentNode) loadingEl.parentNode.removeChild(loadingEl);

      const isFileProtocol = !window.location.protocol.startsWith('http');
      const fallbackMsg = isFileProtocol
        ? `目前為本機檔案直接開啟模式（file://），瀏覽器安全限制無法直接跨網域抓取《法鼓全集》。若希望小蓮在對話框即時顯示原典檢索，請雙擊資料夾內的「啟動法鼓山導覽（含法鼓全集即時檢索）.bat」，或直接點下方按鈕前往官網查詢！`
        : `在《法鼓全集》暫未找到與「${userQuery}」完全相符的詞條，建議縮短關鍵字再試一次，或直接向《問問聖嚴師父》AI 請法！`;

      this.pushMessage('bot', fallbackMsg, {
        source: '《法鼓全集》與《問問聖嚴師父》指引',
        userQuery,
        allowLiveBtn: false
      });
    }

    pushDdcResultsMessage(data, userQuery) {
      if (!this.messagesEl) return;
      const previewSummary = `已在《法鼓全集》為您找到 ${data.totalHits} 篇與「${data.usedQuery}」相關的開示！`;
      if (this.previewEl) this.previewEl.textContent = previewSummary;

      const div = document.createElement('div');
      div.className = 'guide-msg bot';

      const srcTag = document.createElement('div');
      srcTag.style.cssText = 'font-size:0.72rem;color:#5b7b62;font-weight:700;margin-bottom:4px;';
      srcTag.textContent = `📖 《法鼓全集 2020 紀念版》即時檢索（「${data.usedQuery}」，共 ${data.totalHits} 篇符合）`;
      div.appendChild(srcTag);

      data.results.forEach((r) => {
        const card = document.createElement('div');
        card.style.cssText = 'margin-top:6px;padding:7px 9px;border-radius:8px;background:#fffdf8;border:1px solid rgba(140,109,79,0.22);';

        const titleLink = document.createElement('a');
        titleLink.href = r.url;
        titleLink.target = '_blank';
        titleLink.rel = 'noopener noreferrer';
        titleLink.style.cssText = 'display:block;font-weight:700;font-size:0.8rem;color:#5e4732;text-decoration:underline;margin-bottom:3px;';
        titleLink.textContent = `📕 ${r.book}｜${r.chapter}`;
        card.appendChild(titleLink);

        (r.snippets || []).forEach((s) => {
          const p = document.createElement('div');
          p.style.cssText = 'font-size:0.78rem;color:#3e3a35;line-height:1.48;margin-top:2px;';
          p.textContent = `「${s}」`;
          card.appendChild(p);
        });
        div.appendChild(card);
      });

      const linksWrap = document.createElement('div');
      linksWrap.className = 'guide-external-actions';

      const ddcMore = document.createElement('a');
      ddcMore.href = data.searchUrl || 'https://ddc.shengyen.org/';
      ddcMore.target = '_blank';
      ddcMore.rel = 'noopener noreferrer';
      ddcMore.className = 'guide-ext-btn';
      ddcMore.textContent = '📚 檢視完整《法鼓全集》結果';

      const askBtn = document.createElement('button');
      askBtn.type = 'button';
      askBtn.className = 'guide-ext-btn';
      askBtn.textContent = '🤖 複製問題・前往《問問聖嚴師父》';
      askBtn.addEventListener('click', () => {
        this.copyTextSafe(userQuery).then(() => {
          askBtn.textContent = '✓ 已複製！已開啟問問聖嚴師父';
          window.open('https://ask.shengyen.org/?chatHistoryOpen=true', '_blank', 'noopener,noreferrer');
        });
      });

      linksWrap.appendChild(ddcMore);
      linksWrap.appendChild(askBtn);
      div.appendChild(linksWrap);

      this.messagesEl.appendChild(div);
      while (this.messagesEl.children.length > 24) {
        this.messagesEl.removeChild(this.messagesEl.firstChild);
      }
      this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
    }

    pushMessage(role, text, opts = {}) {
      const { nextStopId = null, source = null, userQuery = null, allowLiveBtn = true } = opts;

      if (role === 'bot' && this.previewEl) {
        this.previewEl.textContent = text;
      }
      if (!this.messagesEl) return null;

      const div = document.createElement('div');
      div.className = `guide-msg ${role}`;

      if (source) {
        const srcTag = document.createElement('div');
        srcTag.style.cssText = 'font-size:0.72rem;color:#5b7b62;font-weight:700;margin-bottom:3px;';
        srcTag.textContent = `📚 ${source}`;
        div.appendChild(srcTag);
      }

      const bodySpan = document.createElement('div');
      bodySpan.textContent = text;
      div.appendChild(bodySpan);

      if (nextStopId) {
        const stop = window.CAMPUS_STOPS.find((s) => s.id === nextStopId);
        if (stop) {
          const btnWrap = document.createElement('div');
          btnWrap.style.marginTop = '8px';
          const goBtn = document.createElement('button');
          goBtn.type = 'button';
          goBtn.className = 'guide-chip';
          goBtn.style.borderColor = '#5b7b62';
          goBtn.style.fontWeight = '600';
          goBtn.textContent = `👉 前往第 ${stop.order} 站：${stop.name.split('（')[0]}`;
          goBtn.addEventListener('click', () => {
            if (this.onNavigateStop) this.onNavigateStop(stop.id);
          });
          btnWrap.appendChild(goBtn);
          div.appendChild(btnWrap);
        }
      }

      if (userQuery) {
        const linksWrap = document.createElement('div');
        linksWrap.className = 'guide-external-actions';

        if (allowLiveBtn && window.location.protocol.startsWith('http')) {
          const liveBtn = document.createElement('button');
          liveBtn.type = 'button';
          liveBtn.className = 'guide-ext-btn';
          liveBtn.textContent = '📖 即時查閱《法鼓全集》原文';
          liveBtn.addEventListener('click', () => {
            liveBtn.disabled = true;
            this.searchDdcAndShow(userQuery);
          });
          linksWrap.appendChild(liveBtn);
        }

        const ddcLink = document.createElement('a');
        ddcLink.href = `https://ddc.shengyen.org/search.php?q=${encodeURIComponent(this.stripStopWords(userQuery) || userQuery)}`;
        ddcLink.target = '_blank';
        ddcLink.rel = 'noopener noreferrer';
        ddcLink.className = 'guide-ext-btn';
        ddcLink.textContent = '📚 前往《法鼓全集》搜尋';

        const askBtn = document.createElement('button');
        askBtn.type = 'button';
        askBtn.className = 'guide-ext-btn';
        askBtn.textContent = '🤖 複製問題・前往《問問聖嚴師父》';
        askBtn.addEventListener('click', () => {
          this.copyTextSafe(userQuery).then(() => {
            askBtn.textContent = '✓ 已複製！已開啟問問聖嚴師父';
            window.open('https://ask.shengyen.org/?chatHistoryOpen=true', '_blank', 'noopener,noreferrer');
          });
        });

        linksWrap.appendChild(ddcLink);
        linksWrap.appendChild(askBtn);
        div.appendChild(linksWrap);
      }

      this.messagesEl.appendChild(div);
      while (this.messagesEl.children.length > 24) {
        this.messagesEl.removeChild(this.messagesEl.firstChild);
      }
      this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
      return div;
    }

    renderQuickActions() {
      if (!this.quickEl) return;
      this.quickEl.innerHTML = '';
      window.GUIDE_QA.forEach((qa) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'guide-chip';
        btn.textContent = qa.label;
        btn.addEventListener('click', () => {
          if (qa.type === 'recommend') {
            this.pushMessage('user', qa.label);
            this.recommendNext();
          } else if (qa.type === 'openSound') {
            this.pushMessage('user', qa.label);
            this.pushMessage('bot', '已為您打開耳根聲景混音器，可自由搭配聽溪、聽風、聽水與鳥鳴喔！');
            if (this.onOpenSoundPanel) this.onOpenSoundPanel();
          } else if (qa.query) {
            this.handleUserQuestion(qa.label, qa.query);
          }
          this.resetIdleTimer();
        });
        this.quickEl.appendChild(btn);
      });
    }

    stripStopWords(str) {
      return str
        .toLowerCase()
        .replace(/什麼是|甚麼是|請問|法鼓山的|法鼓山|聖嚴法師在|聖嚴法師|的故事|怎麼辦|怎麼樣|怎麼|如何|為什麼|為何|可以嗎|嗎|呢|的|[？?！!。，,\s、：「」『』（）()]/g, '');
    }

    scoreTextOverlap(query, text) {
      const cleanQ = this.stripStopWords(query);
      const cleanT = text.toLowerCase();
      if (!cleanQ) return 0;
      let score = 0;
      if (cleanT.includes(cleanQ)) score += 12;
      for (let i = 0; i < cleanQ.length - 1; i++) {
        const bg = cleanQ.slice(i, i + 2);
        if (cleanT.includes(bg)) score += 2.5;
      }
      return score;
    }

    handleUserQuestion(displayText, overrideSearchText = null) {
      this.resetIdleTimer();
      this.pushMessage('user', displayText);
      const rawQuery = (overrideSearchText || displayText).toLowerCase();
      const coreQuery = this.stripStopWords(rawQuery) || rawQuery;

      let bestMatch = null;
      let bestScore = 0;

      // 1. 搜尋《法鼓全集》與理念知識庫 (window.DHARMA_KB)
      (window.DHARMA_KB || []).forEach((item) => {
        let score = 0;
        (item.keywords || []).forEach((kw) => {
          const lkw = kw.toLowerCase();
          if (rawQuery.includes(lkw) || coreQuery.includes(lkw)) {
            score += kw.length >= 4 ? 10 : kw.length >= 3 ? 7 : 5;
          }
        });
        score += this.scoreTextOverlap(rawQuery, `${item.topic} ${item.answer}`) * 0.55;
        if (score > bestScore) {
          bestScore = score;
          bestMatch = {
            answer: item.answer,
            source: `${item.source}｜${item.topic}`
          };
        }
      });

      // 2. 搜尋園區基礎知識庫 (window.GUIDE_KB)
      (window.GUIDE_KB || []).forEach((item) => {
        let score = 0;
        (item.keywords || []).forEach((kw) => {
          const lkw = kw.toLowerCase();
          if (rawQuery.includes(lkw) || coreQuery.includes(lkw)) {
            score += kw.length >= 3 ? 6 : 4;
          }
        });
        if (score > bestScore) {
          bestScore = score;
          bestMatch = {
            answer: item.answer,
            source: '法鼓山園區參學導覽'
          };
        }
      });

      // 3. 搜尋官網全部 37 題常見問題 (window.OFFICIAL_FAQS)
      (window.OFFICIAL_FAQS || []).forEach((faq) => {
        const score = this.scoreTextOverlap(rawQuery, `${faq.q} ${faq.a}`);
        if (score > bestScore && score >= 5) {
          bestScore = score;
          bestMatch = {
            answer: `【${faq.q}】${faq.a}`,
            source: `官網常見問題・${faq.cat || '園區須知'}`
          };
        }
      });

      // 4. 搜尋 11 處景點名稱與現場問答 (window.CAMPUS_STOPS)
      (window.CAMPUS_STOPS || []).forEach((stop) => {
        let score = this.scoreTextOverlap(rawQuery, `${stop.name} ${stop.description}`);
        (stop.spotQuestions || []).forEach((sq) => {
          const sqScore = this.scoreTextOverlap(rawQuery, `${sq.q} ${sq.a}`);
          if (sqScore > score && sqScore >= 5) {
            score = sqScore;
            if (score > bestScore) {
              bestScore = score;
              bestMatch = {
                answer: sq.a,
                source: `第 ${stop.order} 站・${stop.name}`,
                nextStopId: stop.id
              };
            }
          }
        });
        if (score > bestScore && score >= 7) {
          bestScore = score;
          bestMatch = {
            answer: `關於第 ${stop.order} 站「${stop.name}」：${stop.description}`,
            source: '園區景點導覽',
            nextStopId: stop.id
          };
        }
      });

      const qForLinks = overrideSearchText ? displayText.replace(/^[^\u4e00-\u9fff]+/, '').trim() : displayText;

      if (bestMatch && bestScore >= 4.5) {
        this.pushMessage('bot', bestMatch.answer, {
          source: bestMatch.source,
          nextStopId: bestMatch.nextStopId || null,
          userQuery: qForLinks
        });
        return;
      }

      // 若本機知識庫無精確對應，自動即時向《法鼓全集 2020 紀念版》檢索原典回答！
      this.searchDdcAndShow(qForLinks);
    }

    onArrive(stop) {
      this.resetIdleTimer();
      this.pushMessage('bot', `【第 ${stop.order} 站｜${stop.name}】${stop.guideIntro}`);
    }

    onComplete(stop, detail) {
      this.resetIdleTimer();
      const idx = window.CAMPUS_STOPS.findIndex((s) => s.id === stop.id);
      const next = idx >= 0 && idx + 1 < window.CAMPUS_STOPS.length ? window.CAMPUS_STOPS[idx + 1] : null;
      const prefix = detail ? `${detail} ` : '';
      this.pushMessage('bot', `${prefix}${stop.guideComplete}`, { nextStopId: next ? next.id : null });
    }

    onTabChange(tabId) {
      this.resetIdleTimer();
      const greetings = {
        intro: '回到 2D 手繪園區地圖囉！可點擊地圖任意處自由移動，或點擊景點完整鑑賞每張水彩畫作。',
        origin: '這裡記錄了聖嚴法師 1989 年覓地金山至 2005 年開山的歷程，也可以點我問問「什麼是法鼓山的共識？」喔！',
        traffic: '不論搭乘國光客運 1815A 或開車停放山下轉免費接駁車都很方便，冬季請留意 15:30 最後入園時間。',
        reservation: '個人散客免預約即可自由入園；團體參訪記得於 45～7 天前線上申請，出發前也可用下方清單自我檢查！',
        faq: '這裡已收錄官網「園區簡介 → 常見問題」全部 37 筆問答（含自動整合去重），可利用分類或關鍵字搜尋喔！'
      };
      if (greetings[tabId] && this.previewEl) {
        this.previewEl.textContent = greetings[tabId];
      }
    }

    recommendNext() {
      const state = this.getState ? this.getState() : { visitedStops: [] };
      const visited = new Set(state.visitedStops || []);
      const next = window.CAMPUS_STOPS.find((s) => !visited.has(s.id));
      if (next) {
        this.pushMessage(
          'bot',
          `建議您前往第 ${next.order} 站「${next.name}」，可體驗「${next.activityTitle}」。`,
          { nextStopId: next.id }
        );
      } else {
        this.pushMessage(
          'bot',
          '隨喜功德！您已集滿全部 11 站心靈印記。不妨打開「參學功課」匯出備份碼，或再聽一會兒曹源溪聲喔！'
        );
      }
    }

    resetIdleTimer() {
      if (this.idleTimer) window.clearTimeout(this.idleTimer);
      this.idleTimer = window.setTimeout(() => {
        const reminders = [
          '小蓮輕聲提醒：現在悄悄放下雙肩、把耳朵當作吸音板，感覺身邊此刻的聲音吧。',
          '小蓮陪您參學：輸入任何佛法詞彙（例如「十牛圖」、「東初禪寺」），我會即時幫您查閱《法鼓全集》喔！',
          '聖嚴法師說：「提昇人的品質，建設人間淨土。」心安就有平安。'
        ];
        const msg = reminders[Math.floor(Math.random() * reminders.length)];
        if (this.previewEl) this.previewEl.textContent = msg;
      }, 45000);
    }
  }

  window.CompanionGuide = CompanionGuide;
})();
