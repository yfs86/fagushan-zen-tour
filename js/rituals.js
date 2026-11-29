// 雲端佛堂啟發之法器共修工具列：合掌問訊、禮佛一拜、108 念珠、四事供養與靜心提示

(function () {
  class ZenRitualsController {
    constructor(opts) {
      this.getState = opts.getState;
      this.onUpdateState = opts.onUpdateState;
      this.onMapAura = opts.onMapAura;

      this.dockEl = document.getElementById('ritualDock');
      this.foldBtn = document.getElementById('ritualFoldBtn');
      this.toastContainer = document.getElementById('zenToastContainer');
      this.malaModal = document.getElementById('malaModal');
      this.offeringModal = document.getElementById('offeringModal');

      this.malaOpen = false;
      this.bindEvents();
    }

    bindEvents() {
      if (this.foldBtn && this.dockEl) {
        this.foldBtn.addEventListener('click', () => {
          const folded = this.dockEl.classList.toggle('folded');
          this.foldBtn.setAttribute('aria-expanded', String(!folded));
          this.foldBtn.title = folded ? '展開法具共修列' : '收合法具共修列';
        });
      }

      const btnWenxun = document.getElementById('dockWenxunBtn');
      const btnBow = document.getElementById('dockBowBtn');
      const btnMala = document.getElementById('dockMalaBtn');
      const btnOffer = document.getElementById('dockOfferBtn');

      if (btnWenxun) {
        btnWenxun.addEventListener('click', () => {
          window.ZenAudio.playQing(680);
          const next = (this.getState().wenxunCount || 0) + 1;
          this.onUpdateState({ wenxunCount: next });
          if (this.onMapAura) this.onMapAura('🙏 阿彌陀佛・合掌問訊');
          this.showToast('🙏 合掌問訊', `心存恭敬與微笑（今日已問訊 ${next} 次）`);
        });
      }

      if (btnBow) {
        btnBow.addEventListener('click', () => {
          window.ZenAudio.playQing(580);
          const next = (this.getState().bowCount || 0) + 1;
          this.onUpdateState({ bowCount: next });
          if (this.onMapAura) this.onMapAura('🙇 禮佛一拜・身安心安');
          this.showToast('🛐 禮佛一拜', `折伏我慢、感恩眾緣（今日已禮拜 ${next} 拜）`);
        });
      }

      if (btnMala) {
        btnMala.addEventListener('click', () => this.openMalaModal());
      }

      if (btnOffer) {
        btnOffer.addEventListener('click', () => this.openOfferingModal());
      }

      // 念珠視窗空白鍵撥珠（僅在念珠視窗開啟且焦點不在輸入框時）
      document.addEventListener('keydown', (e) => {
        if (!this.malaOpen) return;
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (e.code === 'Space') {
          e.preventDefault();
          this.advanceMalaBead();
        }
      });
    }

    showToast(title, subtitle = '') {
      if (!this.toastContainer) return;
      const toast = document.createElement('div');
      toast.className = 'zen-toast';
      toast.innerHTML = `
        <div class="zen-toast-title">${this.escapeHtml(title)}</div>
        ${subtitle ? `<div class="zen-toast-sub">${this.escapeHtml(subtitle)}</div>` : ''}
      `;
      this.toastContainer.appendChild(toast);

      // 最多同時顯示 2 則提示
      while (this.toastContainer.children.length > 2) {
        this.toastContainer.removeChild(this.toastContainer.firstChild);
      }

      window.setTimeout(() => {
        toast.classList.add('leaving');
        window.setTimeout(() => {
          if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 320);
      }, 2800);
    }

    // 108 顆電子念珠視窗
    openMalaModal() {
      if (!this.malaModal) return;
      this.malaOpen = true;
      this.renderMalaModal();
      this.malaModal.classList.remove('hidden');
    }

    closeMalaModal() {
      if (!this.malaModal) return;
      this.malaOpen = false;
      this.malaModal.classList.add('hidden');
    }

    advanceMalaBead() {
      const state = this.getState();
      const prevBead = state.malaBead || 0;
      const nextBead = prevBead + 1;
      const totalToday = (state.malaToday || 0) + 1;
      let rounds = state.malaRounds || 0;

      if (nextBead >= 108) {
        rounds += 1;
        window.ZenAudio.playQing(792);
        this.onUpdateState({
          malaBead: 0,
          malaToday: totalToday,
          malaRounds: rounds
        });
        this.showToast('📿 圓滿一串 108 念珠！', `已累計圓滿 ${rounds} 串，願以此功德迴向十方`);
      } else {
        window.ZenAudio.playWoodenFish();
        this.onUpdateState({
          malaBead: nextBead,
          malaToday: totalToday
        });
      }

      if (this.malaOpen) {
        this.updateMalaUI();
      }
    }

    renderMalaModal() {
      const state = this.getState();
      const mantras = window.MALA_MANTRAS || ['南無觀世音菩薩', '南無阿彌陀佛', '清楚・放鬆・微笑'];
      const activeMantra = state.activeMantra || mantras[0];

      // 繪製 36 顆可視珠代表 108 珠（外圈精緻視覺，內圈即時顯示 X / 108）
      const visualCount = 36;
      const cx = 130;
      const cy = 130;
      const r = 102;
      let beadsSvg = '';

      for (let i = 0; i < visualCount; i++) {
        const angle = ((i / visualCount) * Math.PI * 2) - Math.PI / 2;
        const bx = cx + r * Math.cos(angle);
        const by = cy + r * Math.sin(angle);
        const isMother = i === 0;
        beadsSvg += `<circle class="mala-bead ${isMother ? 'mother' : ''}" data-vidx="${i}" cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${isMother ? 8.5 : 5.5}" />`;
      }

      this.malaModal.innerHTML = `
        <div class="modal-card" style="width:min(520px,100%);background:linear-gradient(180deg,#2a1d14 0%,#1f150f 100%);color:#f6ecd9;border-color:rgba(224,184,90,0.45);">
          <button id="malaCloseBtn" type="button" class="modal-close" aria-label="關閉念珠視窗">✕</button>
          <div class="modal-body" style="text-align:center;">
            <span class="welcome-badge" style="background:rgba(224,184,90,0.18);color:#f3d78f;border:1px solid rgba(224,184,90,0.35);">
              📿 雲端隨身念珠（108 顆）
            </span>
            <h2 style="margin:6px 0 8px;font-family:var(--font-serif);color:#f3d78f;">念茲在茲・攝心一處</h2>

            <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-bottom:14px;">
              ${mantras
                .map(
                  (m) =>
                    `<button type="button" class="mala-mantra-chip ${m === activeMantra ? 'active' : ''}" data-mantra="${this.escapeHtml(m)}">${this.escapeHtml(m)}</button>`
                )
                .join('')}
            </div>

            <div id="malaRingWrap" class="mala-ring-wrap" role="button" tabindex="0" aria-label="點擊撥動念珠">
              <svg viewBox="0 0 260 260" class="mala-svg" aria-hidden="true">
                <circle cx="130" cy="130" r="102" fill="none" stroke="rgba(224,184,90,0.22)" stroke-width="2" />
                <!-- 母珠垂墜紅穗 -->
                <path d="M130 20 L130 6 M125 6 Q130 0 135 6" stroke="#c84b31" stroke-width="2.5" fill="none" />
                ${beadsSvg}
              </svg>
              <div class="mala-center-info">
                <div id="malaActiveMantra" style="font-size:0.82rem;color:#e0b85a;margin-bottom:2px;">${this.escapeHtml(activeMantra)}</div>
                <div id="malaBeadCount" style="font-family:var(--font-serif);font-size:2rem;font-weight:700;color:#fff7e6;line-height:1.1;">0 / 108</div>
                <div style="font-size:0.74rem;color:#c9b48f;margin-top:4px;">點擊念珠或按空白鍵撥珠</div>
              </div>
            </div>

            <div style="display:flex;justify-content:center;gap:14px;flex-wrap:wrap;margin:14px 0 16px;font-size:0.86rem;color:#e6d5b8;">
              <span>今日念佛：<strong id="malaTodayStat" style="color:#f3d78f;">0</strong> 聲</span>
              <span>・</span>
              <span>圓滿念珠：<strong id="malaRoundsStat" style="color:#f3d78f;">0</strong> 串</span>
            </div>

            <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
              <button id="malaStepBtn" type="button" class="zen-btn gold">📿 撥動一珠（+1）</button>
              <button id="malaResetBtn" type="button" class="zen-btn secondary" style="background:rgba(255,255,255,0.08);color:#e6d5b8;border-color:rgba(224,184,90,0.3);">歸零本串</button>
            </div>
          </div>
        </div>
      `;

      this.malaModal.querySelector('#malaCloseBtn').addEventListener('click', () => this.closeMalaModal());
      this.malaModal.addEventListener('click', (e) => {
        if (e.target === this.malaModal) this.closeMalaModal();
      });

      this.malaModal.querySelectorAll('.mala-mantra-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          const m = btn.dataset.mantra;
          this.onUpdateState({ activeMantra: m });
          this.malaModal.querySelectorAll('.mala-mantra-chip').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          this.malaModal.querySelector('#malaActiveMantra').textContent = m;
        });
      });

      this.malaModal.querySelector('#malaRingWrap').addEventListener('click', () => this.advanceMalaBead());
      this.malaModal.querySelector('#malaStepBtn').addEventListener('click', () => this.advanceMalaBead());
      this.malaModal.querySelector('#malaResetBtn').addEventListener('click', () => {
        this.onUpdateState({ malaBead: 0 });
        this.updateMalaUI();
      });

      this.updateMalaUI();
    }

    updateMalaUI() {
      if (!this.malaModal) return;
      const state = this.getState();
      const bead = state.malaBead || 0;
      const today = state.malaToday || 0;
      const rounds = state.malaRounds || 0;

      const countEl = this.malaModal.querySelector('#malaBeadCount');
      const todayEl = this.malaModal.querySelector('#malaTodayStat');
      const roundsEl = this.malaModal.querySelector('#malaRoundsStat');
      if (countEl) countEl.textContent = `${bead} / 108`;
      if (todayEl) todayEl.textContent = String(today);
      if (roundsEl) roundsEl.textContent = String(rounds);

      const litVisual = Math.floor((bead / 108) * 36);
      this.malaModal.querySelectorAll('.mala-bead').forEach((circle) => {
        const idx = Number(circle.dataset.vidx);
        circle.classList.toggle('lit', idx > 0 && idx <= litVisual);
      });
    }

    // 四事供養視窗（上心香 / 獻鮮花 / 供光明燈 / 奉禪茶）
    openOfferingModal() {
      if (!this.offeringModal) return;
      const state = this.getState();
      const offerings = [
        {
          id: 'incense',
          icon: '🕯️',
          name: '上心香',
          meaning: '一炷戒定真香，祈願身心清淨、無諸煩惱。'
        },
        {
          id: 'flower',
          icon: '🪷',
          name: '獻鮮花',
          meaning: '以莊嚴心蓮供養三寶，願言行柔軟芬芳、利人利己。'
        },
        {
          id: 'lamp',
          icon: '🏮',
          name: '供光明燈',
          meaning: '點亮內在智慧心燈，照破愚癡黑暗，彼此平安吉祥。'
        },
        {
          id: 'tea',
          icon: '🍵',
          name: '奉清茶',
          meaning: '八分滿知足禪茶，學習清涼淡泊、隨順當下因緣。'
        }
      ];

      const counts = state.offerings || { incense: 0, flower: 0, lamp: 0, tea: 0 };

      this.offeringModal.innerHTML = `
        <div class="modal-card" style="width:min(600px,100%);background:linear-gradient(180deg,#2a1d14 0%,#1f150f 100%);color:#f6ecd9;border-color:rgba(224,184,90,0.45);">
          <button id="offerCloseBtn" type="button" class="modal-close" aria-label="關閉供養視窗">✕</button>
          <div class="modal-body">
            <span class="welcome-badge" style="background:rgba(224,184,90,0.18);color:#f3d78f;border:1px solid rgba(224,184,90,0.35);">
              🪷 雲端心靈供養
            </span>
            <h2 style="margin:6px 0 8px;font-family:var(--font-serif);color:#f3d78f;">四事供養・廣種福田</h2>
            <p style="margin:0 0 16px;font-size:0.9rem;color:#d8c4a3;">
              法鼓山提倡環保心香與清淨供養：不需要繁複形式，一念真誠歡喜便是最圓滿的供品。
            </p>
            <div class="offering-grid">
              ${offerings
                .map(
                  (o) => `
                <button type="button" class="offering-card" data-oid="${o.id}">
                  <div style="font-size:1.75rem;margin-bottom:4px;">${o.icon}</div>
                  <div style="font-family:var(--font-serif);font-size:1.05rem;font-weight:700;color:#f3d78f;">${o.name}</div>
                  <div style="font-size:0.81rem;color:#d8c4a3;margin:5px 0 8px;">${o.meaning}</div>
                  <div class="offering-count" id="offCount-${o.id}">已供養 ${counts[o.id] || 0} 次</div>
                </button>
              `
                )
                .join('')}
            </div>
            <div id="offeringEffectMsg" style="margin-top:14px;min-height:24px;text-align:center;color:#f3d78f;font-size:0.9rem;"></div>
          </div>
        </div>
      `;

      const close = () => this.offeringModal.classList.add('hidden');
      this.offeringModal.querySelector('#offerCloseBtn').addEventListener('click', close);
      this.offeringModal.addEventListener('click', (e) => {
        if (e.target === this.offeringModal) close();
      });

      this.offeringModal.querySelectorAll('.offering-card').forEach((card) => {
        card.addEventListener('click', () => {
          const oid = card.dataset.oid;
          const obj = offerings.find((x) => x.id === oid);
          const cur = { ...(this.getState().offerings || { incense: 0, flower: 0, lamp: 0, tea: 0 }) };
          cur[oid] = (cur[oid] || 0) + 1;
          this.onUpdateState({ offerings: cur });
          window.ZenAudio.playWaterDrop(760);
          window.ZenAudio.playQing(720);

          const countEl = this.offeringModal.querySelector(`#offCount-${oid}`);
          if (countEl) countEl.textContent = `已供養 ${cur[oid]} 次`;
          const msgEl = this.offeringModal.querySelector('#offeringEffectMsg');
          if (msgEl && obj) msgEl.textContent = `✨ 已敬獻「${obj.name}」：${obj.meaning}`;
          if (this.onMapAura && obj) this.onMapAura(`${obj.icon} 敬獻${obj.name}`);
          if (obj) this.showToast(`${obj.icon} 敬獻${obj.name}`, obj.meaning);
        });
      });

      this.offeringModal.classList.remove('hidden');
    }

    escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  }

  window.ZenRituals = ZenRitualsController;
})();
