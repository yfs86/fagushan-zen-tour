// 手繪 2D 平面園區互動地圖：支援自由點擊漫步、鍵盤 WASD / 方向鍵移動、靠近自動感應與五大分類篩選

(function () {
  class CampusMap {
    constructor(opts) {
      this.viewportEl = document.getElementById('mapViewport');
      this.pinsEl = document.getElementById('mapPins');
      this.svgEl = document.getElementById('mapPathsSvg');
      this.stripEl = document.getElementById('stopStrip');
      this.pilgrimEl = document.getElementById('pilgrimMarker');
      this.pilgrimChipEl = document.getElementById('pilgrimChip');
      this.pilgrimAuraEl = document.getElementById('pilgrimAura');
      this.categoryBarEl = document.getElementById('categoryFilterBar');
      this.proximityEl = document.getElementById('mapProximityBanner');

      this.onSelectStop = opts.onSelectStop;
      this.onSelectCategory = opts.onSelectCategory;
      this.isMovementBlocked = opts.isMovementBlocked || (() => false);

      this.currentStopId = opts.currentStopId || 'emblem';
      this.activeCategory = '全部';

      const startStop = window.CAMPUS_STOPS.find((s) => s.id === this.currentStopId) || window.CAMPUS_STOPS[0];
      this.pos = { x: startStop.mapPos.x, y: startStop.mapPos.y };
      this.target = null;
      this.keys = {};
      this.nearbyStop = null;
      this.auraTimer = null;
      this.rafId = null;

      this.bindMovementEvents();
      this.startLoop();
    }

    bindMovementEvents() {
      if (this.viewportEl) {
        this.viewportEl.addEventListener('click', (e) => {
          if (e.target.closest('.map-pin') || e.target.closest('#mapProximityBanner')) return;
          const rect = this.viewportEl.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const x = Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100));
          const y = Math.max(6, Math.min(95, ((e.clientY - rect.top) / rect.height) * 100));
          this.target = { x, y };
          this.spawnRipple(x, y);
        });
      }

      document.addEventListener('keydown', (e) => {
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (this.isMovementBlocked()) return;

        if (e.key === 'Enter' && this.nearbyStop) {
          e.preventDefault();
          if (this.onSelectStop) this.onSelectStop(this.nearbyStop.id);
          return;
        }

        const k = e.key.toLowerCase();
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'shift'].includes(k)) {
          if (k.startsWith('arrow')) e.preventDefault();
          this.keys[k] = true;
          if (k !== 'shift') this.target = null;
        }
      });

      document.addEventListener('keyup', (e) => {
        const k = e.key.toLowerCase();
        delete this.keys[k];
      });

      window.addEventListener('blur', () => {
        this.keys = {};
      });
    }

    spawnRipple(x, y) {
      if (!this.viewportEl) return;
      const dot = document.createElement('div');
      dot.className = 'map-click-ripple';
      dot.style.left = `${x}%`;
      dot.style.top = `${y}%`;
      this.viewportEl.appendChild(dot);
      window.setTimeout(() => {
        if (dot.parentNode) dot.parentNode.removeChild(dot);
      }, 750);
    }

    startLoop() {
      let lastTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;

        if (!this.isMovementBlocked()) {
          let moved = false;
          const speed = this.keys.shift ? 26 : 15; // % per sec
          let dx = 0;
          let dy = 0;

          if (this.keys.arrowleft || this.keys.a) dx -= 1;
          if (this.keys.arrowright || this.keys.d) dx += 1;
          if (this.keys.arrowup || this.keys.w) dy -= 1;
          if (this.keys.arrowdown || this.keys.s) dy += 1;

          if (dx !== 0 || dy !== 0) {
            const len = Math.hypot(dx, dy);
            this.pos.x = Math.max(4, Math.min(96, this.pos.x + (dx / len) * speed * dt));
            this.pos.y = Math.max(6, Math.min(95, this.pos.y + (dy / len) * speed * dt));
            moved = true;
          } else if (this.target) {
            const tx = this.target.x - this.pos.x;
            const ty = this.target.y - this.pos.y;
            const dist = Math.hypot(tx, ty);
            if (dist < 0.8) {
              this.pos.x = this.target.x;
              this.pos.y = this.target.y;
              this.target = null;
            } else {
              const step = Math.min(dist, 22 * dt);
              this.pos.x += (tx / dist) * step;
              this.pos.y += (ty / dist) * step;
            }
            moved = true;
          }

          if (moved) {
            this.updatePilgrimDOM();
            this.checkProximity();
          }
        }

        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }

    updatePilgrimDOM() {
      if (!this.pilgrimEl) return;
      this.pilgrimEl.style.left = `${this.pos.x}%`;
      this.pilgrimEl.style.top = `${this.pos.y}%`;
    }

    checkProximity() {
      let closest = null;
      let minDist = 7.8;
      window.CAMPUS_STOPS.forEach((s) => {
        const d = Math.hypot(s.mapPos.x - this.pos.x, s.mapPos.y - this.pos.y);
        if (d < minDist) {
          minDist = d;
          closest = s;
        }
      });

      this.nearbyStop = closest;
      if (!this.proximityEl) return;

      if (!closest) {
        this.proximityEl.classList.add('hidden');
        return;
      }

      this.proximityEl.classList.remove('hidden');
      this.proximityEl.innerHTML = `
        <span>📍 抵達附近：<strong>${closest.order}. ${closest.name}</strong></span>
        <button type="button" id="enterNearbyBtn" class="zen-btn gold" style="padding:5px 13px;font-size:0.8rem;">
          進入參學（Enter）
        </button>
      `;
      const btn = this.proximityEl.querySelector('#enterNearbyBtn');
      if (btn) {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (this.onSelectStop) this.onSelectStop(closest.id);
        });
      }
    }

    showPilgrimAura(text) {
      if (!this.pilgrimAuraEl) return;
      this.pilgrimAuraEl.textContent = text;
      this.pilgrimAuraEl.classList.remove('hidden');
      if (this.auraTimer) window.clearTimeout(this.auraTimer);
      this.auraTimer = window.setTimeout(() => {
        this.pilgrimAuraEl.classList.add('hidden');
      }, 2400);
    }

    render(state) {
      this.currentStopId = state.currentStopId || this.currentStopId;
      this.activeCategory = state.activeCategory || '全部';

      if (this.pilgrimChipEl) {
        const roleObj = (window.PILGRIM_ROLES || []).find((r) => r.id === state.pilgrimRole) || {
          icon: '🚶',
          label: '小行者'
        };
        const nick = (state.pilgrimName || '').trim();
        this.pilgrimChipEl.textContent = `${roleObj.icon} ${nick || roleObj.label}`;
      }

      this.renderCategories();
      this.renderPaths();
      this.renderPins(state);
      this.renderStrip(state);
      this.updatePilgrimDOM();
      this.checkProximity();
    }

    renderCategories() {
      if (!this.categoryBarEl || !window.STOP_CATEGORIES) return;
      this.categoryBarEl.innerHTML = '';

      const labelSpan = document.createElement('span');
      labelSpan.style.cssText = 'font-size:0.84rem;color:var(--ink-muted);font-weight:600;margin-right:4px;';
      labelSpan.textContent = '園區分類篩選：';
      this.categoryBarEl.appendChild(labelSpan);

      window.STOP_CATEGORIES.forEach((cat) => {
        const count =
          cat === '全部'
            ? window.CAMPUS_STOPS.length
            : window.CAMPUS_STOPS.filter((s) => (s.categories || []).includes(cat)).length;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `cat-chip${this.activeCategory === cat ? ' active' : ''}`;
        btn.textContent = `${cat} (${count})`;
        btn.addEventListener('click', () => {
          if (this.onSelectCategory) this.onSelectCategory(cat);
        });
        this.categoryBarEl.appendChild(btn);
      });
    }

    matchesCategory(stop) {
      if (this.activeCategory === '全部') return true;
      return (stop.categories || []).includes(this.activeCategory);
    }

    renderPaths() {
      if (!this.svgEl) return;
      const stops = window.CAMPUS_STOPS;
      let d = '';
      stops.forEach((s, idx) => {
        const cmd = idx === 0 ? 'M' : 'L';
        d += `${cmd} ${s.mapPos.x} ${s.mapPos.y} `;
      });
      this.svgEl.innerHTML = `
        <path class="trail-line-shadow" d="${d}" />
        <path class="trail-line" d="${d}" />
      `;
    }

    renderPins(state) {
      if (!this.pinsEl) return;
      const visitedSet = new Set(state.visitedStops || []);
      this.pinsEl.innerHTML = '';

      window.CAMPUS_STOPS.forEach((stop) => {
        const isVisited = visitedSet.has(stop.id);
        const isCurrent = this.currentStopId === stop.id;
        const isMatch = this.matchesCategory(stop);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `map-pin${isVisited ? ' visited' : ''}${isCurrent ? ' current' : ''}${!isMatch ? ' dimmed' : ''}`;
        btn.style.left = `${stop.mapPos.x}%`;
        btn.style.top = `${stop.mapPos.y}%`;
        btn.setAttribute('aria-label', `${stop.order}. ${stop.name}`);
        btn.innerHTML = `
          <span class="pin-bubble">
            <span class="pin-order">${stop.order}</span>
            <span aria-hidden="true">${stop.icon}</span>
            ${isVisited ? '<span class="pin-stamp" title="已集印">印</span>' : ''}
          </span>
          <span class="pin-label">${stop.name.split('・')[0]}</span>
        `;
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          this.movePilgrimTo(stop.id);
          if (this.onSelectStop) this.onSelectStop(stop.id);
        });
        this.pinsEl.appendChild(btn);
      });
    }

    renderStrip(state) {
      if (!this.stripEl) return;
      const visitedSet = new Set(state.visitedStops || []);
      this.stripEl.innerHTML = '';

      window.CAMPUS_STOPS.filter((s) => this.matchesCategory(s)).forEach((stop) => {
        const isVisited = visitedSet.has(stop.id);
        const isCurrent = this.currentStopId === stop.id;
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `stop-pill${isVisited ? ' visited' : ''}${isCurrent ? ' current' : ''}`;
        pill.innerHTML = `
          <span>${stop.icon}</span>
          <span><strong>${stop.order}.</strong> ${stop.name}</span>
          ${isVisited ? '<span style="color:#b6493a;font-weight:700;">✓</span>' : ''}
        `;
        pill.addEventListener('click', () => {
          this.movePilgrimTo(stop.id);
          if (this.onSelectStop) this.onSelectStop(stop.id);
        });
        this.stripEl.appendChild(pill);
      });
    }

    movePilgrimTo(stopId) {
      const stop = window.CAMPUS_STOPS.find((s) => s.id === stopId);
      if (!stop) return;
      this.currentStopId = stopId;
      this.target = { x: stop.mapPos.x, y: stop.mapPos.y };
      this.nearbyStop = stop;
      this.checkProximity();
    }
  }

  window.CampusMap = CampusMap;
})();
