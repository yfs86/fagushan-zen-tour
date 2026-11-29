// 十一大站點現場參學員互動與禪修靜心活動渲染器

(function () {
  class StopActivities {
    constructor(opts) {
      this.getState = opts.getState;
      this.onStampEarned = opts.onStampEarned;
      this.onUpdateState = opts.onUpdateState;
      this.activeIntervals = [];
    }

    cleanup() {
      this.activeIntervals.forEach((id) => {
        window.clearInterval(id);
        window.clearTimeout(id);
      });
      this.activeIntervals = [];
    }

    // 渲染彈窗內「隨身參學員・小蓮 現場導覽互動」
    renderSpotGuide(stop, container) {
      if (!container) return;
      const questions = stop.spotQuestions || [];
      container.innerHTML = `
        <div class="spot-guide-top">
          <img class="spot-guide-avatar" src="assets/guide-avatar.png" alt="參學員小蓮" />
          <div style="flex:1;">
            <div style="font-weight:700;color:var(--earth-deep);font-size:0.9rem;">🌿 參學員「小蓮」現場陪伴解說</div>
            <div style="font-size:0.86rem;color:var(--ink-main);margin-top:2px;">${stop.guideIntro}</div>
          </div>
        </div>
        ${
          questions.length
            ? `<div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${questions
                  .map(
                    (item, idx) =>
                      `<button type="button" class="guide-chip spot-q-btn" data-qidx="${idx}">💬 ${item.q}</button>`
                  )
                  .join('')}
               </div>
               <div id="spotGuideReply" class="spot-guide-reply hidden"></div>`
            : ''
        }
      `;

      const replyBox = container.querySelector('#spotGuideReply');
      container.querySelectorAll('.spot-q-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = questions[Number(btn.dataset.qidx)];
          if (!item || !replyBox) return;
          window.ZenAudio.playWaterDrop(740);
          replyBox.classList.remove('hidden');
          replyBox.innerHTML = `<strong>小蓮回答：</strong>${item.a}`;
        });
      });
    }

    render(stop, container) {
      this.cleanup();
      const state = this.getState();
      const isEarned = (state.visitedStops || []).includes(stop.id);

      container.innerHTML = `
        <div class="activity-header">
          <h3 class="activity-heading">${stop.icon} ${stop.activityTitle}</h3>
          <span id="stopStampBadge" class="stamp-status ${isEarned ? 'earned' : ''}">
            ${isEarned ? `✓ 已獲得「${stop.stampName}」` : `完成互動可獲「${stop.stampName}」`}
          </span>
        </div>
        <div id="activityBody"></div>
      `;

      const body = container.querySelector('#activityBody');
      switch (stop.activityType) {
        case 'wenxun':
          this.renderWenxun(stop, body, false);
          break;
        case 'wenxun_guanyin':
          this.renderWenxun(stop, body, true);
          break;
        case 'breathe':
          this.renderBreathe(stop, body);
          break;
        case 'soundscape':
          this.renderSoundscape(stop, body);
          break;
        case 'bell':
          this.renderBell(stop, body);
          break;
        case 'worship':
          this.renderWorship(stop, body);
          break;
        case 'wish':
          this.renderWish(stop, body);
          break;
        case 'prayer':
          this.renderPrayer(stop, body);
          break;
        case 'meditate':
          this.renderMeditate(stop, body);
          break;
        case 'walk':
          this.renderWalk(stop, body);
          break;
        case 'cards':
          this.renderCards(stop, body);
          break;
        default:
          body.textContent = '請靜心感受當下。';
      }
    }

    markEarned(stop, detail) {
      const badge = document.getElementById('stopStampBadge');
      if (badge) {
        badge.classList.add('earned');
        badge.textContent = `✓ 已獲得「${stop.stampName}」`;
      }
      if (this.onStampEarned) this.onStampEarned(stop, detail);
    }

    // 1 & 3. 合掌問訊互動（山徽石 / 來迎觀音公園）
    renderWenxun(stop, body, isGuanyin) {
      let step = 0;
      const steps = isGuanyin
        ? [
            '雙手合掌於胸前，仰望來迎觀音慈祥微笑',
            '緩緩彎腰九十度問訊，心念：感恩菩薩接引',
            '緩緩直身微笑，願今天也成為別人身邊的觀音'
          ]
        : [
            '雙手十指併攏合掌，感受掌心相貼的穩定',
            '緩緩彎腰問訊，把山下的煩擾輕輕卸下',
            '緩緩直身，以清淨歡喜心踏入法鼓山園區'
          ];

      body.innerHTML = `
        <div style="text-align:center;">
          <div class="bow-steps">
            ${steps.map((s, i) => `<div id="wxStep${i}" class="bow-step-card">步驟 ${i + 1}：${s}</div>`).join('')}
          </div>
          <p id="wxFeedback" style="margin:0 0 12px;font-size:0.9rem;color:var(--ink-muted);">
            點擊下方按鈕，依序完成「合掌 → 問訊 → 圓滿」三步驟。
          </p>
          <button id="wxBtn" type="button" class="zen-btn">🙏 開始合掌問訊（0/3）</button>
        </div>
      `;

      const btn = body.querySelector('#wxBtn');
      const fb = body.querySelector('#wxFeedback');
      btn.addEventListener('click', () => {
        if (step >= 3) return;
        window.ZenAudio.playQing(620 + step * 70);
        const card = body.querySelector(`#wxStep${step}`);
        if (card) card.classList.add('done');
        fb.textContent = steps[step];
        step += 1;

        if (step < 3) {
          btn.textContent = `🙏 下一步問訊（${step}/3）`;
        } else {
          btn.textContent = '✨ 問訊禮成';
          btn.disabled = true;
          this.markEarned(
            stop,
            isGuanyin ? '已向來迎觀音合掌問訊，接受慈悲接引！' : '已在山徽石前合掌問訊，正式入山參學！'
          );
        }
      });
    }

    // 2. 靈山勝境石：入山微笑調息
    renderBreathe(stop, body) {
      body.innerHTML = `
        <div class="breathe-stage">
          <div id="breatheRing" class="breathe-ring">準備調息</div>
          <p id="breatheCue" style="margin:0;color:var(--ink-muted);font-size:0.92rem;">
            站在「靈山勝境石」旁，跟著光圈進行 3 次溫柔深呼吸（吸氣微笑，吐氣放鬆）。
          </p>
          <button id="breatheStartBtn" type="button" class="zen-btn">開始 3 次微笑調息</button>
        </div>
      `;
      const ring = body.querySelector('#breatheRing');
      const cue = body.querySelector('#breatheCue');
      const btn = body.querySelector('#breatheStartBtn');

      btn.addEventListener('click', () => {
        btn.disabled = true;
        window.ZenAudio.playQing(660);
        let cycle = 0;

        const runCycle = () => {
          if (cycle >= 3) {
            ring.className = 'breathe-ring';
            ring.textContent = '心淨即靈山';
            cue.textContent = '調息圓滿！帶上一抹微笑，往來迎觀音公園出發吧。';
            btn.disabled = false;
            btn.textContent = '再次調息';
            window.ZenAudio.playQing(792);
            this.markEarned(stop, '已完成靈山勝境三次微笑調息！');
            return;
          }
          cycle += 1;
          ring.className = 'breathe-ring inhale';
          ring.textContent = `第 ${cycle} 口・吸氣`;
          cue.textContent = '輕輕吸氣，感受金山微涼的森林空氣⋯⋯';

          const t1 = window.setTimeout(() => {
            ring.className = 'breathe-ring exhale';
            ring.textContent = `第 ${cycle} 口・吐氣`;
            cue.textContent = '緩緩吐氣，把肩膀的重量與焦躁一起放下⋯⋯';
            window.ZenAudio.playWaterDrop(640);
          }, 3800);

          const t2 = window.setTimeout(runCycle, 7800);
          this.activeIntervals.push(t1, t2);
        };

        runCycle();
      });
    }

    // 4. 耳根圓通觀照：聽風・聽水・聽溪・聽鳥
    renderSoundscape(stop, body) {
      const levels = window.ZenAudio.ambientLevels;
      const stages = window.EAR_CONTEMPLATION_STAGES || [];
      let currentStageIdx = 0;

      body.innerHTML = `
        <div class="ear-stage-tabs">
          ${stages
            .map(
              (st, idx) => `
              <button type="button" class="ear-stage-btn ${idx === 0 ? 'active' : ''}" data-sidx="${idx}">
                <div style="font-weight:700;color:var(--earth-deep);font-size:0.86rem;">${st.title}</div>
                <div style="font-size:0.76rem;color:var(--ink-muted);">${st.subtitle}</div>
              </button>
            `
            )
            .join('')}
        </div>

        <div id="earQuoteBox" class="ear-quote-box">
          ${stages[0] ? stages[0].quote : ''}
        </div>

        <div class="sound-grid">
          <div class="sound-card">
            <label><span>🌊 聽溪（曹源溪水）</span><span id="val-creek">${Math.round(levels.creek * 100)}%</span></label>
            <input type="range" min="0" max="100" value="${Math.round(levels.creek * 100)}" data-layer="creek" />
          </div>
          <div class="sound-card">
            <label><span>🍃 聽風（山谷竹風）</span><span id="val-wind">${Math.round(levels.wind * 100)}%</span></label>
            <input type="range" min="0" max="100" value="${Math.round(levels.wind * 100)}" data-layer="wind" />
          </div>
          <div class="sound-card">
            <label><span>💧 聽水（石澗水滴）</span><span id="val-water">${Math.round(levels.water * 100)}%</span></label>
            <input type="range" min="0" max="100" value="${Math.round(levels.water * 100)}" data-layer="water" />
          </div>
          <div class="sound-card">
            <label><span>🐦 聽鳥（林間晨鳥）</span><span id="val-birds">${Math.round(levels.birds * 100)}%</span></label>
            <input type="range" min="0" max="100" value="${Math.round(levels.birds * 100)}" data-layer="birds" />
          </div>
        </div>

        <div class="listen-timer-box">
          <div style="flex:1;min-width:220px;">
            <strong style="color:var(--earth-deep);">👂 耳根觀照引導（20 秒靜聽）</strong>
            <div id="listenStatus" style="font-size:0.86rem;color:var(--ink-main);margin-top:3px;">
              ${stages[0] ? stages[0].cues[0] : '開啟自然聲景，練習單純聆聽。'}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="presetNatureBtn" type="button" class="zen-btn secondary">🌿 一鍵開啟曹源溪聲景</button>
            <button id="listenStartBtn" type="button" class="zen-btn">開始耳根觀照 20 秒</button>
          </div>
        </div>
      `;

      const quoteBox = body.querySelector('#earQuoteBox');
      const statusEl = body.querySelector('#listenStatus');

      body.querySelectorAll('.ear-stage-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          currentStageIdx = Number(btn.dataset.sidx);
          body.querySelectorAll('.ear-stage-btn').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          const st = stages[currentStageIdx];
          if (st) {
            quoteBox.textContent = st.quote;
            statusEl.textContent = st.cues[0];
          }
          window.ZenAudio.playWaterDrop(700);
        });
      });

      body.querySelectorAll('input[data-layer]').forEach((input) => {
        input.addEventListener('input', (e) => {
          const layer = e.target.dataset.layer;
          const pct = Number(e.target.value);
          body.querySelector(`#val-${layer}`).textContent = `${pct}%`;
          window.ZenAudio.setAmbientLayer(layer, pct / 100);
        });
      });

      body.querySelector('#presetNatureBtn').addEventListener('click', () => {
        const preset = { creek: 55, wind: 42, water: 36, birds: 50 };
        Object.keys(preset).forEach((k) => {
          const inp = body.querySelector(`input[data-layer="${k}"]`);
          if (inp) {
            inp.value = preset[k];
            body.querySelector(`#val-${k}`).textContent = `${preset[k]}%`;
          }
          window.ZenAudio.setAmbientLayer(k, preset[k] / 100);
        });
      });

      const listenBtn = body.querySelector('#listenStartBtn');
      listenBtn.addEventListener('click', () => {
        if (window.ZenAudio.getActiveAmbientCount() === 0) {
          body.querySelector('#presetNatureBtn').click();
        }
        listenBtn.disabled = true;
        window.ZenAudio.playQing(660);
        let remain = 20;

        const updateCue = () => {
          const st = stages[currentStageIdx];
          if (!st) return;
          const cueIdx = Math.min(2, Math.floor((20 - remain) / 7));
          statusEl.textContent = `${st.cues[cueIdx]}（剩餘 ${remain} 秒）`;
        };
        updateCue();

        const iv = window.setInterval(() => {
          remain -= 1;
          if (remain <= 0) {
            window.clearInterval(iv);
            window.ZenAudio.playQing(792);
            statusEl.textContent = '耳根觀照圓滿！聲音可留作背景陪伴您繼續參訪園區。';
            listenBtn.disabled = false;
            listenBtn.textContent = '再次靜聽觀照';
            this.markEarned(stop, '已完成曹源溪畔「耳根圓通」靜心觀照！');
          } else {
            updateCue();
          }
        }, 1000);
        this.activeIntervals.push(iv);
      });
    }

    // 5. 法華公園・法華鐘樓撞鐘祈福
    renderBell(stop, body) {
      const state = this.getState();
      const totalBells = state.bellCount || 0;
      let sessionCount = 0;

      body.innerHTML = `
        <div class="bell-stage">
          <div class="bell-visual-wrap">
            <div id="bellWave1" class="bell-wave"></div>
            <div id="bellWave2" class="bell-wave"></div>
            <svg id="bellSvg" class="bell-svg" viewBox="0 0 120 145" aria-hidden="true">
              <rect x="18" y="6" width="84" height="10" rx="4" fill="#6b4e33"/>
              <path d="M52 16 L68 16 L66 28 L54 28 Z" fill="#4f493e"/>
              <path d="M35 34 C35 24, 85 24, 85 34 L98 112 C100 122, 20 122, 22 112 Z" fill="#4f564c" stroke="#2f352d" stroke-width="2"/>
              <line x1="30" y1="62" x2="90" y2="62" stroke="#c89b54" stroke-width="2" opacity="0.7"/>
              <line x1="26" y1="88" x2="94" y2="88" stroke="#c89b54" stroke-width="2" opacity="0.7"/>
              <circle cx="60" cy="75" r="7" fill="#c89b54" opacity="0.85"/>
            </svg>
          </div>
          <div>
            <div class="bell-verse">
              「願此鐘聲超法界，鐵圍幽暗悉皆聞；聞塵清淨證圓通，一切眾生成正覺。」
            </div>
            <input id="bellWishInput" class="zen-input" type="text" maxlength="40" placeholder="可選填一句撞鐘祝願（例：願世界和平、家人平安健康）" style="margin-bottom:12px;" />
            <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;">
              <button id="strikeBellBtn" type="button" class="zen-btn gold">🔔 拉動撞木・撞鐘祈福</button>
              <span id="bellCountText" style="font-size:0.88rem;color:var(--ink-muted);">
                本次已敲 <strong>0</strong> / 3 聲（累計 ${totalBells} 聲）
              </span>
            </div>
          </div>
        </div>
      `;

      const bellSvg = body.querySelector('#bellSvg');
      const w1 = body.querySelector('#bellWave1');
      const w2 = body.querySelector('#bellWave2');
      const strikeBtn = body.querySelector('#strikeBellBtn');
      const wishInput = body.querySelector('#bellWishInput');
      const countText = body.querySelector('#bellCountText');

      strikeBtn.addEventListener('click', () => {
        window.ZenAudio.playTempleBell();
        sessionCount += 1;

        bellSvg.classList.remove('swaying');
        w1.classList.remove('ringing');
        w2.classList.remove('ringing');
        void bellSvg.offsetWidth;
        bellSvg.classList.add('swaying');
        w1.classList.add('ringing');
        const t = window.setTimeout(() => w2.classList.add('ringing'), 280);
        this.activeIntervals.push(t);

        const nextTotal = (this.getState().bellCount || 0) + 1;
        const wishes = [...(this.getState().wishes || [])];
        const wishVal = wishInput.value.trim();
        if (wishVal && sessionCount === 1) {
          wishes.unshift(`【法華鐘祈福】${wishVal}`);
        }
        this.onUpdateState({ bellCount: nextTotal, wishes: wishes.slice(0, 20) });

        countText.innerHTML = `本次已敲 <strong>${sessionCount}</strong> / 3 聲（累計 ${nextTotal} 聲）`;
        if (sessionCount === 3) {
          this.markEarned(stop, '已敲響三聲法華平安鐘，願鐘聲廣傳十方！');
        } else if (sessionCount < 3 && !(this.getState().visitedStops || []).includes(stop.id)) {
          countText.innerHTML += ' ・再敲可滿三聲圓滿';
        }
      });
    }

    // 6. 第一大樓・大殿問訊禮佛三拜＋點光明心燈
    renderWorship(stop, body) {
      let bows = 0;
      const bowNames = ['問訊・仰望本來面目', '一拜・感恩父母眾緣', '二拜・放下昨日掛礙', '三拜・祝福十方平安'];
      const state = this.getState();

      body.innerHTML = `
        <div>
          <p style="margin:0 0 10px;font-size:0.9rem;color:var(--ink-muted);">
            在六樓大殿「本來面目」匾額下依序完成問訊與禮佛三拜，並可於心燈牆點亮專屬光明心燈。
          </p>
          <div class="bow-steps">
            ${bowNames.map((n, i) => `<div id="bowStep${i}" class="bow-step-card">${n}</div>`).join('')}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:16px;">
            <button id="bowBtn" type="button" class="zen-btn">🙇 問訊・禮佛（0/4）</button>
          </div>

          <div style="padding-top:14px;border-top:1px dashed var(--border-warm);">
            <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
              <input id="lampNameInput" class="zen-input" style="flex:1;min-width:180px;" type="text" maxlength="20" placeholder="心燈祈願對象（例：全家平安、自心光明）" />
              <button id="lightLampBtn" type="button" class="zen-btn gold">🕯️ 點亮光明心燈</button>
            </div>
            <div id="lampWall" class="lamp-wall"></div>
          </div>
        </div>
      `;

      const bowBtn = body.querySelector('#bowBtn');
      const lampWall = body.querySelector('#lampWall');
      const lampInput = body.querySelector('#lampNameInput');

      const renderLamps = (lamps) => {
        lampWall.innerHTML = (lamps || [])
          .map((l) => `<span class="lamp-item">🕯️ ${this.escapeHtml(l)}</span>`)
          .join('');
      };
      renderLamps(state.litLamps || []);

      bowBtn.addEventListener('click', () => {
        if (bows >= 4) return;
        window.ZenAudio.playQing(600 + bows * 55);
        const card = body.querySelector(`#bowStep${bows}`);
        if (card) card.classList.add('done');
        bows += 1;

        if (bows < 4) {
          bowBtn.textContent = `🙇 問訊・禮佛（${bows}/4）`;
        } else {
          bowBtn.textContent = '✨ 問訊禮佛三拜圓滿';
          bowBtn.disabled = true;
          this.markEarned(stop, '已於大殿「本來面目」前完成問訊與禮佛三拜！');
        }
      });

      body.querySelector('#lightLampBtn').addEventListener('click', () => {
        window.ZenAudio.playWaterDrop(900);
        const label = lampInput.value.trim() || '自心光明・平安自在';
        const lamps = [label, ...(this.getState().litLamps || [])].slice(0, 12);
        this.onUpdateState({ litLamps: lamps });
        lampInput.value = '';
        renderLamps(lamps);
        if (!(this.getState().visitedStops || []).includes(stop.id)) {
          this.markEarned(stop, `已在大殿點亮「${label}」光明心燈！`);
        }
      });
    }

    // 7. 第二大樓・祈願觀音殿祈禱獻花 × 抽《聖嚴法師自在語》 × 行願奉茶
    renderWish(stop, body) {
      body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <label style="font-size:0.9rem;color:var(--earth-deep);font-weight:600;">
            一、於三樓祈願觀音殿靜水池前寫下祈禱心願（可不填，直接獻花亦同）：
          </label>
          <input id="guanyinWishInput" class="zen-input" type="text" maxlength="60" placeholder="例：願我與身邊的人都能心安平安、自在歡喜⋯⋯" />
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <button id="offerLotusBtn" type="button" class="zen-btn">🪷 合掌獻花祈禱</button>
            <button id="drawZizaiBtn" type="button" class="zen-btn gold">📜 抽一支「聖嚴法師自在語」</button>
            <button id="drinkTeaBtn" type="button" class="zen-btn secondary">🍵 喝一杯行願館好茶</button>
          </div>
          <div id="lotusMsg" style="font-size:0.86rem;color:var(--bamboo-green);min-height:20px;"></div>
          <div id="zizaiResultArea"></div>
        </div>
      `;

      const wishInput = body.querySelector('#guanyinWishInput');
      const lotusMsg = body.querySelector('#lotusMsg');
      const resultArea = body.querySelector('#zizaiResultArea');

      body.querySelector('#offerLotusBtn').addEventListener('click', () => {
        window.ZenAudio.playWaterDrop(820);
        const w = wishInput.value.trim();
        if (w) {
          const wishes = [`【祈願觀音殿】${w}`, ...(this.getState().wishes || [])].slice(0, 20);
          this.onUpdateState({ wishes });
          lotusMsg.textContent = `✨ 已將您的祈禱「${w}」化作清蓮，供奉於靜水池畔。`;
        } else {
          lotusMsg.textContent = '✨ 心蓮已在靜水池中緩緩綻放，觀音菩薩慈悲照見您的善願。';
        }
      });

      body.querySelector('#drinkTeaBtn').addEventListener('click', () => {
        window.ZenAudio.playWaterDrop(640);
        lotusMsg.textContent = '🍵 在二樓輕食區與行願館捧起一杯熱茶，八分滿恰恰好，感恩歇腳再出發！';
      });

      body.querySelector('#drawZizaiBtn').addEventListener('click', () => {
        window.ZenAudio.playQing(784);
        const drawnIds = this.getState().drawnQuotes || [];
        const picked = window.drawNextZizaiQuote
          ? window.drawNextZizaiQuote(drawnIds)
          : window.ZIZAI_QUOTES[Math.floor(Math.random() * window.ZIZAI_QUOTES.length)];
        const currentDrawn = new Set(drawnIds);
        currentDrawn.add(picked.id);
        this.onUpdateState({ drawnQuotes: Array.from(currentDrawn) });

        resultArea.innerHTML = `
          <div class="quote-card-result">
            <span class="quote-cat">聖嚴法師《108自在語》第 ${picked.id} 則・${picked.category}</span>
            <p class="quote-main">「${picked.quote}」</p>
            <p style="margin:0 0 8px;font-size:0.9rem;color:var(--ink-main);">${picked.reflection}</p>
            <p style="margin:0;font-size:0.84rem;color:var(--bamboo-green);"><strong>💡 今日微修行：</strong>${picked.practice}</p>
          </div>
        `;
        this.markEarned(stop, `抽到第 ${picked.id} 則自在語：「${picked.quote}」`);
      });
    }

    // 8. 開山觀音公園：登高祈禱迴向
    renderPrayer(stop, body) {
      const targets = ['自己與家人平安健康', '正在經歷困難的朋友', '法鼓山與所有生靈大地', '世界和平・人心安寧'];
      let selected = targets[0];

      body.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:12px;">
          <p style="margin:0;font-size:0.9rem;color:var(--ink-muted);">
            站在法鼓山正中心「蓮心」高台，選一個您想祝福的對象，向開山觀音合掌祈禱並將功德迴向遠方山海：
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${targets
              .map(
                (t, idx) =>
                  `<button type="button" class="guide-chip prayer-target-btn" data-t="${t}" style="${idx === 0 ? 'border-color:#5b7b62;font-weight:700;' : ''}">${t}</button>`
              )
              .join('')}
          </div>
          <div>
            <button id="sendPrayerBtn" type="button" class="zen-btn gold">🙏 合掌祈禱・慈悲迴向</button>
          </div>
          <div id="prayerDoneMsg" style="font-size:0.88rem;color:var(--bamboo-green);min-height:22px;"></div>
        </div>
      `;

      body.querySelectorAll('.prayer-target-btn').forEach((b) => {
        b.addEventListener('click', () => {
          selected = b.dataset.t;
          body.querySelectorAll('.prayer-target-btn').forEach((x) => {
            x.style.borderColor = '';
            x.style.fontWeight = '';
          });
          b.style.borderColor = '#5b7b62';
          b.style.fontWeight = '700';
        });
      });

      body.querySelector('#sendPrayerBtn').addEventListener('click', () => {
        window.ZenAudio.playQing(720);
        const wishes = [`【開山觀音迴向】願將清淨心意迴向：${selected}`, ...(this.getState().wishes || [])].slice(0, 20);
        this.onUpdateState({ wishes });
        body.querySelector('#prayerDoneMsg').textContent = `✨ 「願以此功德，普及於一切」——已將祝福獻給「${selected}」。`;
        this.markEarned(stop, `已在開山觀音公園完成祝福迴向（${selected}）！`);
      });
    }

    // 9. 禪堂：打坐體驗（數息法 / 默照全身放鬆）
    renderMeditate(stop, body) {
      let duration = 60;
      let mode = 'count';
      let breathNum = 1;
      let running = false;

      body.innerHTML = `
        <div class="meditate-stage">
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
            <button type="button" class="guide-chip mode-btn" data-mode="count" style="font-weight:700;border-color:#5b7b62;">數息法（1～10 呼吸）</button>
            <button type="button" class="guide-chip mode-btn" data-mode="mozhao">默照禪（全身放鬆觀照）</button>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
            <button type="button" class="guide-chip dur-btn" data-sec="60" style="font-weight:700;border-color:#5b7b62;">1 分鐘體驗</button>
            <button type="button" class="guide-chip dur-btn" data-sec="180">3 分鐘靜坐</button>
            <button type="button" class="guide-chip dur-btn" data-sec="300">5 分鐘深坐</button>
          </div>
          <div class="meditate-circle">
            <div id="medTime" class="meditate-time">01:00</div>
            <div id="medBreathCue" style="font-size:0.82rem;color:var(--bamboo-green);padding:0 10px;">清楚・放鬆</div>
          </div>
          <p id="medGuideText" style="margin:0;font-size:0.9rem;color:var(--ink-muted);">
            坐姿端正、放鬆雙肩、眼睛微垂。按下「起香靜坐」後，只需覺察當下。
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
            <button id="medStartBtn" type="button" class="zen-btn">🔔 起香靜坐</button>
            <button id="medCountBtn" type="button" class="zen-btn secondary hidden">數息 +1（第 1 息）</button>
          </div>
        </div>
      `;

      const timeEl = body.querySelector('#medTime');
      const cueEl = body.querySelector('#medBreathCue');
      const guideEl = body.querySelector('#medGuideText');
      const startBtn = body.querySelector('#medStartBtn');
      const countBtn = body.querySelector('#medCountBtn');
      const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

      const mozhaoCues = [
        '放鬆額頭與眼皮⋯⋯',
        '放鬆下巴與雙肩的重量⋯⋯',
        '感受雙手放在腿上的溫度⋯⋯',
        '清楚地坐著，對念頭不迎不拒⋯⋯'
      ];

      body.querySelectorAll('.mode-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (running) return;
          mode = btn.dataset.mode;
          body.querySelectorAll('.mode-btn').forEach((b) => {
            b.style.borderColor = '';
            b.style.fontWeight = '';
          });
          btn.style.borderColor = '#5b7b62';
          btn.style.fontWeight = '700';
          cueEl.textContent = mode === 'count' ? '數息法：1～10' : '默照：全身放鬆';
        });
      });

      body.querySelectorAll('.dur-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (running) return;
          duration = Number(btn.dataset.sec);
          timeEl.textContent = fmt(duration);
          body.querySelectorAll('.dur-btn').forEach((b) => {
            b.style.borderColor = '';
            b.style.fontWeight = '';
          });
          btn.style.borderColor = '#5b7b62';
          btn.style.fontWeight = '700';
        });
      });

      countBtn.addEventListener('click', () => {
        breathNum = breathNum >= 10 ? 1 : breathNum + 1;
        window.ZenAudio.playWaterDrop(520 + breathNum * 25);
        countBtn.textContent = `數息 +1（第 ${breathNum} 息）`;
        cueEl.textContent = `第 ${breathNum} 息・身在哪裡心在哪裡`;
      });

      startBtn.addEventListener('click', () => {
        if (running) return;
        running = true;
        let remain = duration;
        window.ZenAudio.playQing(660);
        startBtn.disabled = true;
        startBtn.textContent = '靜坐進行中⋯';

        if (mode === 'count') {
          countBtn.classList.remove('hidden');
          guideEl.textContent = '吸氣知吸、吐氣從 1 數到 10，念頭跑走時微笑拉回來就好。';
        } else {
          countBtn.classList.add('hidden');
          guideEl.textContent = '默照放鬆：只管清清楚楚地坐著，全身重量交給大地與蒲團。';
        }

        const iv = window.setInterval(() => {
          remain -= 1;
          timeEl.textContent = fmt(Math.max(0, remain));
          if (mode === 'mozhao' && remain > 0 && remain % 12 === 0) {
            cueEl.textContent = mozhaoCues[Math.floor((duration - remain) / 12) % mozhaoCues.length];
          }
          if (remain <= 0) {
            window.clearInterval(iv);
            running = false;
            window.ZenAudio.playQing(792);
            cueEl.textContent = '出定收功・緩緩張眼';
            guideEl.textContent = '圓滿這段清淨時光！雙手搓熱輕敷雙眼，再慢慢起身。';
            startBtn.disabled = false;
            startBtn.textContent = '再次靜坐';
            countBtn.classList.add('hidden');
            this.markEarned(stop, '已完成禪堂打坐靜心練習！');
          }
        }, 1000);
        this.activeIntervals.push(iv);
      });
    }

    // 10. 藥師古佛・迴環步道：林間七步經行 + 藥師祈願
    renderWalk(stop, body) {
      let steps = 0;
      const cues = [
        '左腳踏實：感覺腳掌穩穩接觸大地',
        '右腳輕提：覺察身體重心自然轉移',
        '左腳向前：不急不徐，竹風迎面',
        '右腳踏定：聽見林間蟬鳴與鳥語',
        '左腳邁步：祈願自己與家人身心康泰',
        '右腳安住：身在哪裡、心就在哪裡',
        '雙足立定：瞻仰藥師古佛，圓滿安康'
      ];

      body.innerHTML = `
        <div style="text-align:center;">
          <p style="margin:0 0 8px;font-size:0.9rem;color:var(--ink-muted);">
            跟隨木魚節奏點擊「踏出正念一步」，在藥師古佛竹林間完成七步經行祈福：
          </p>
          <div class="footprint-row">
            ${cues.map((_, i) => `<div id="fp${i}" class="footprint-step">${i % 2 === 0 ? '👣' : '🌿'}</div>`).join('')}
          </div>
          <p id="walkCueText" style="min-height:24px;font-weight:600;color:var(--earth-deep);margin:6px 0 14px;">
            準備好就踏出第一步吧。
          </p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button id="walkStepBtn" type="button" class="zen-btn">🪵 踏出正念一步（0/7）</button>
          </div>
        </div>
      `;

      const stepBtn = body.querySelector('#walkStepBtn');
      const cueText = body.querySelector('#walkCueText');

      stepBtn.addEventListener('click', () => {
        if (steps >= 7) return;
        window.ZenAudio.playWoodenFish();
        const fp = body.querySelector(`#fp${steps}`);
        if (fp) fp.classList.add('stepped');
        cueText.textContent = cues[steps];
        steps += 1;

        if (steps < 7) {
          stepBtn.textContent = `🪵 踏出正念一步（${steps}/7）`;
        } else {
          window.ZenAudio.playQing(880);
          stepBtn.textContent = '✨ 林間經行圓滿';
          stepBtn.disabled = true;
          this.markEarned(stop, '已完成藥師古佛林間七步經行與安康祈願！');
        }
      });
    }

    // 11. 第三大樓：三大教育與四種環保 / 四它四安翻牌
    renderCards(stop, body) {
      const opened = new Set();
      body.innerHTML = `
        <p style="margin:0 0 12px;font-size:0.9rem;color:var(--ink-muted);">
          望向東北側法印溪畔的第三大樓（教育行政區），點擊翻開法鼓山最重要的四大理念卡片：
        </p>
        <div class="formula-grid">
          ${window.FOUR_FORMULAS.map(
            (f) => `
            <button type="button" class="formula-card" data-fid="${f.id}">
              <div style="font-family:var(--font-serif);font-size:1.15rem;font-weight:700;color:var(--earth-deep);">${f.title}</div>
              <div style="font-size:0.8rem;color:var(--ink-muted);margin:4px 0 8px;">${f.subtitle}</div>
              <div class="formula-front" style="font-size:0.84rem;color:var(--bamboo-green);font-weight:600;">👉 點擊翻開智慧心法</div>
              <div class="formula-back hidden" style="font-size:0.84rem;">
                <div style="color:var(--seal-red);font-weight:700;margin-bottom:5px;">${f.items.join('・')}</div>
                <div style="color:var(--ink-main);line-height:1.5;">${f.meaning}</div>
              </div>
            </button>
          `
          ).join('')}
        </div>
        <div style="text-align:center;margin-top:16px;">
          <button id="openSummaryFromCardsBtn" type="button" class="zen-btn gold hidden">📖 打開參學圓滿手札</button>
        </div>
      `;

      const sumBtn = body.querySelector('#openSummaryFromCardsBtn');
      body.querySelectorAll('.formula-card').forEach((card) => {
        card.addEventListener('click', () => {
          window.ZenAudio.playWoodenFish();
          card.classList.add('flipped');
          card.querySelector('.formula-front').classList.add('hidden');
          card.querySelector('.formula-back').classList.remove('hidden');
          opened.add(card.dataset.fid);
          if (opened.size >= 2) {
            sumBtn.classList.remove('hidden');
            this.markEarned(stop, '已收錄法鼓山三大教育與四種環保智慧心法！');
          }
        });
      });

      sumBtn.addEventListener('click', () => {
        const journalBtn = document.getElementById('openJournalBtn');
        if (journalBtn) journalBtn.click();
      });
    }

    escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    }
  }

  window.StopActivities = StopActivities;
})();
