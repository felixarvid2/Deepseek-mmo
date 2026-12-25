// AETHERFALL Online - DOM interface, HUD, creation screen, chat, modals
import * as G from '/shared/game-data.js';
import * as Q from '/shared/quests.js';
import * as A from '/shared/activities.js';
import * as Gear from '/shared/gear.js';
import { RIFT, RIFT_CACHE, HEROIC, PARTY } from '/shared/endgame.js';

const ROMAN = G.TIER_ROMAN;
const TIER_LABEL = ['BASE CLASS', 'EVOLVED CLASS', 'ASCENDED CLASS', 'SUPER CLASS'];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (v) => (Math.max(0, Math.min(1, v)) * 100).toFixed(2) + '%';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const $ = (id) => document.getElementById(id);

function fmtTime(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
const icon = (name) => `<svg class="ico"><use href="#i-${name}"/></svg>`;

export class UI {
  constructor(state, audio, renderer) {
    this.state = state; this.audio = audio; this.renderer = renderer;
    this.heroImg = renderer.assets.heroes;
    this.cb = {};
    this.sprites = [];
    this._cache = {}; this._slotState = []; this._tgtSig = null; this._bossSig = null;
    this._zoneId = null; this._deadShown = false; this._miniAt = 0; this._ascAt = 0; this._ascSig = null;
    this.ascendState = { allMet: false, near: false, canAscend: false, tier: 1 };
    this.selectedCreateClass = G.CLASSES[0].id;
    this.previewTier = 1;
    this.createPending = false;
    this.spritesSinceGc = 0;
    this.el = {
      loading: $('loading-screen'), loadingFill: $('loading-fill'), loadingText: $('loading-text'),
      create: $('create-screen'), classGrid: $('class-grid'), preview: $('create-preview'),
      previewCanvas: $('preview-canvas'), previewHalo: $('preview-halo'), previewTierLabel: $('preview-tier-label'),
      previewName: $('preview-name'), previewTitle: $('preview-title'), previewLore: $('preview-lore'),
      previewChain: $('preview-chain'), previewStats: $('preview-stats'), previewSkills: $('preview-skills'),
      previewTiers: $('preview-tiers'), createName: $('create-name'), createSubmit: $('create-submit'), createError: $('create-error'),
      hud: $('hud'), playerCard: $('player-card'), mePortrait: $('me-portrait'), meLevelBadge: $('me-level-badge'),
      meName: $('me-name'), meJob: $('me-job'), meTitle: $('me-title'), hpFill: $('hp-fill'), hpText: $('hp-text'),
      spFill: $('sp-fill'), spText: $('sp-text'), xpFill: $('xp-fill'), jxpFill: $('jxp-fill'),
      meCredits: $('me-credits'), meFlasks: $('me-flasks'), meShards: $('me-shards'), ascend: $('ascend-panel'), ascendCount: $('ascend-count'),
      ascendChain: $('ascend-chain'), ascendReqs: $('ascend-reqs'), ascendBtn: $('ascend-btn'),
      bossBar: $('boss-bar'), bossName: $('boss-name'), bossSub: $('boss-sub'), bossFill: $('boss-fill'), bossText: $('boss-text'),
      targetFrame: $('target-frame'), targetName: $('target-name'), targetLevel: $('target-level'),
      targetFill: $('target-fill'), targetSub: $('target-sub'), targetText: $('target-text'), targetClear: $('target-clear'),
      zonePill: document.querySelector('.zone-pill'), zoneDot: $('zone-dot'), zoneName: $('zone-name'), zoneSub: $('zone-sub'),
      onlineCount: $('online-count'), minimap: $('minimap'), mapCoords: $('map-coords'),
      btnSound: $('btn-sound'), btnChat: $('btn-chat'), btnHelp: $('btn-help'), btnGear: $('btn-gear'), btnForge: $('btn-forge'),
      zoneBanner: $('zone-banner'), zoneBannerTitle: $('zone-banner-title'), zoneBannerSub: $('zone-banner-sub'),
      toasts: $('toasts'), chatPanel: $('chat-panel'), chatMessages: $('chat-messages'), chatForm: $('chat-form'), chatInput: $('chat-input'),
      contextHint: $('context-hint'), fishingBar: $('fishing-bar'), hotbar: $('hotbar'), slotBasic: $('slot-basic'), slotFlask: $('slot-flask'),
      skillSlots: $('skill-slots'), flaskCount: $('flask-count'), flaskCd: $('flask-cd'),
      deathOverlay: $('death-overlay'), respawnCount: $('respawn-count'),
      evolveModal: $('evolve-modal'), evolveBody: $('evolve-body'), evolveActions: $('evolve-actions'),
      helpModal: $('help-modal'), reconnect: $('reconnect-screen'), reconnectSub: $('reconnect-sub'),
      tooltip: $('tooltip'), hurt: $('hurt-vignette'), flash: $('flash-layer'),
      questPanel: $('quest-panel'), questList: $('quest-list'), questCount: $('quest-count'), btnJournal: $('btn-journal'),
      questModal: $('quest-modal'), questEyebrow: $('quest-eyebrow'), questTitle: $('quest-title'), questBody: $('quest-body'), questActions: $('quest-actions'),
      choiceModal: $('choice-modal'), choiceEyebrow: $('choice-eyebrow'), choiceTitle: $('choice-title'), choiceBody: $('choice-body'), choiceOptions: $('choice-options'),
      journalModal: $('journal-modal'), journalBody: $('journal-body'),
      gearModal: $('gear-modal'), gearBody: $('gear-body'),
      forgeModal: $('forge-modal'), forgeBody: $('forge-body'),
      bountyModal: $('bounty-modal'), bountyBody: $('bounty-body'),
      meHeroic: $('me-heroic'), btnParty: $('btn-party'), btnTouch: $('btn-touch'),
      partyPanel: $('party-panel'), partyList: $('party-list'), partyCount: $('party-count'),
      partyInvite: $('party-invite'), partyInviteText: $('party-invite-text'), partyInviteAccept: $('party-invite-accept'), partyInviteDecline: $('party-invite-decline'),
      partyModal: $('party-modal'), partyBody: $('party-body'),
      riftModal: $('rift-modal'), riftBody: $('rift-body'), riftBar: $('rift-bar'), riftWave: $('rift-wave'), riftSub: $('rift-sub'),
      touchUi: $('touch-ui'), joyBase: $('joy-base'), joyKnob: $('joy-knob'), tbtnUse: $('tbtn-use'), tbtnTarget: $('tbtn-target'), tbtnAttack: $('tbtn-attack'),
    };
    this._questSig = ''; this._choiceSig = null; this._questTargets = [];
    this._partyInput = ''; this._partySig = null; this._riftSig = null; this._riftNpc = null; this._rosterSig = null; this._invSig = null; this._riftBarSig = null;
    this.buildClassCards();
    this.bindEvents();
  }

  // ------------------------------------------------------------------ sprite animation
  registerCanvas(canvas, form, mode = 'walk', fps = 5, phase = Math.random() * 4) {
    const ctx = canvas.getContext('2d'); ctx.imageSmoothingEnabled = false;
    const s = { canvas, ctx, form, mode, fps, phase };
    this.sprites.push(s); this.drawSprite(s, performance.now());
    return s;
  }
  drawSprite(s, now) {
    const seq = s.mode === 'walk' ? [1, 0, 2, 0] : [0];
    const frame = seq[Math.floor(now / 1000 * s.fps + s.phase) % seq.length];
    s.ctx.clearRect(0, 0, 100, 100);
    if (this.heroImg) s.ctx.drawImage(this.heroImg, s.form * 100, frame * 100, 100, 100, 0, 0, 100, 100);
  }
  tickSprites(now) {
    for (const s of this.sprites) {
      if (!s.canvas.isConnected || s.canvas.offsetParent === null) continue;
      this.drawSprite(s, now);
    }
    if (++this.spritesSinceGc > 240) {
      this.spritesSinceGc = 0;
      this.sprites = this.sprites.filter((s) => s.canvas.isConnected || s === this.previewSprite || s === this.portraitSprite);
    }
  }

  // ------------------------------------------------------------------ character creation
  buildClassCards() {
    this.el.classGrid.innerHTML = G.CLASSES.map((cls, i) => {
      const dots = Array.from({ length: 3 }, (_, k) => `<i class="${k < cls.difficulty ? '' : 'off'}"></i>`).join('');
      const diffWord = ['', 'Forgiving', 'Balanced', 'Demanding'][cls.difficulty];
      return `<button type="button" class="class-card" data-class="${cls.id}" style="--accent:${cls.color}" aria-label="${esc(cls.name)} — ${esc(cls.role)}">
        <div class="cc-top">
          <canvas class="cc-sprite" width="100" height="100" data-cc-form="${G.classFormStart(cls.id)}"></canvas>
          <div class="cc-head">
            <div class="cc-name">${esc(cls.name)}</div>
            <div class="cc-role">${esc(cls.role)}</div>
            <div class="cc-diff">${dots}<span>${diffWord}</span></div>
          </div>
        </div>
        <p class="cc-blurb">${esc(cls.blurb)}</p>
        <div class="cc-chain">${cls.tiers.map((t, k) => `${k ? '<span class="evo-arrow">→</span>' : ''}${k === 0 ? `<b>${esc(t.name)}</b>` : esc(t.name)}`).join('')}</div>
      </button>`;
    }).join('');
    this.el.classGrid.querySelectorAll('canvas[data-cc-form]').forEach((c, i) => {
      this.registerCanvas(c, Number(c.dataset.ccForm), 'walk', 4.5, i * 0.65);
    });
    this.previewSprite = this.registerCanvas(this.el.previewCanvas, 0, 'walk', 4.5, 0.3);
    this.portraitSprite = this.registerCanvas(this.el.mePortrait, 0, 'idle', 1, 0);
    this.tickSprites(performance.now());
  }

  bindEvents() {
    this.el.classGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.class-card'); if (!card) return;
      this.selectCreateClass(card.dataset.class);
    });
    this.el.previewTiers.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-tier]'); if (!b) return;
      this.previewTier = Number(b.dataset.tier); this.audio.uiClick(); this.refreshPreview();
    });
    const submit = () => this.submitCreate();
    this.el.createSubmit.addEventListener('click', submit);
    this.el.createName.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    this.el.createName.addEventListener('input', () => { this.el.createError.textContent = ''; });

    this.el.ascendBtn.addEventListener('click', () => { this.audio.uiClick(); this.openEvolve(); });
    this.el.targetClear.addEventListener('click', () => this.cb.onClearTarget && this.cb.onClearTarget());
    this.el.slotBasic.addEventListener('click', () => this.cb.onBasic && this.cb.onBasic());
    this.el.slotFlask.addEventListener('click', () => this.cb.onFlask && this.cb.onFlask());
    this.el.slotBasic.addEventListener('mouseenter', () => this.showSlotTooltip('basic', this.el.slotBasic));
    this.el.slotBasic.addEventListener('mouseleave', () => this.hideTooltip());
    this.el.slotFlask.addEventListener('mouseenter', () => this.showSlotTooltip('flask', this.el.slotFlask));
    this.el.slotFlask.addEventListener('mouseleave', () => this.hideTooltip());

    this.el.chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.el.chatInput.value.trim();
      if (!text) { this.el.chatInput.blur(); return; }
      if (this.cb.onChat) this.cb.onChat(text);
      this.el.chatInput.value = ''; this.el.chatInput.blur();
    });
    this.el.chatInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); this.el.chatInput.value = ''; this.el.chatInput.blur(); if (this.cb.onChatBlur) this.cb.onChatBlur(); }
      e.stopPropagation();
    });
    this.el.btnChat.addEventListener('click', () => {
      this.el.chatPanel.classList.toggle('collapsed');
      if (!this.el.chatPanel.classList.contains('collapsed') && window.innerWidth < 900) this.el.chatInput.focus();
    });
    this.el.btnHelp.addEventListener('click', () => { this.audio.uiClick(); this.toggleHelp(); });
    this.el.btnSound.addEventListener('click', () => this.cb.onToggleSound && this.cb.onToggleSound());
    this.el.btnJournal.addEventListener('click', () => { this.audio.uiClick(); this.toggleJournal(); });
    this.el.btnGear.addEventListener('click', () => { this.audio.uiClick(); this.toggleGear(); });
    this.el.gearModal.addEventListener('click', (e) => {
      if (e.target === this.el.gearModal || e.target.closest('[data-close]')) { this.closeModals(); return; }
      const act = e.target.closest('[data-action]'); if (!act) return;
      this.audio.uiClick();
      const action = act.dataset.action;
      if (action === 'equip' && this.cb.onGearEquip) this.cb.onGearEquip(act.dataset.id);
      else if (action === 'unequip' && this.cb.onGearUnequip) this.cb.onGearUnequip(act.dataset.slot);
      else if (action === 'salvage' && this.cb.onGearSalvage) this.cb.onGearSalvage(act.dataset.id);
    });
    this.el.btnForge.addEventListener('click', () => { this.audio.uiClick(); this.toggleForge(); });
    this.el.forgeModal.addEventListener('click', (e) => {
      if (e.target === this.el.forgeModal || e.target.closest('[data-close]')) { this.closeModals(); return; }
      const act = e.target.closest('[data-action]'); if (!act || act.disabled) return;
      this.audio.uiClick();
      if (act.dataset.action === 'forge' && this.cb.onForge) this.cb.onForge(act.dataset.slot);
    });
    this.el.bountyModal.addEventListener('click', (e) => {
      if (e.target === this.el.bountyModal || e.target.closest('[data-close]')) { this.closeModals(); return; }
      const act = e.target.closest('[data-action]'); if (!act) return;
      this.audio.uiClick();
      if (act.dataset.action === 'claim' && this.cb.onBountyClaim) this.cb.onBountyClaim(act.dataset.id);
    });
    this.el.btnParty.addEventListener('click', () => { this.audio.uiClick(); this.togglePartyModal(); });
    this.el.btnTouch.addEventListener('click', () => { this.audio.uiClick(); if (this.cb.onToggleTouch) this.cb.onToggleTouch(); });
    this.el.partyModal.addEventListener('click', (e) => {
      if (e.target === this.el.partyModal || e.target.closest('[data-close]')) { this.closeModals(); return; }
      const act = e.target.closest('[data-action]'); if (!act || act.disabled) return;
      this.audio.uiClick();
      const action = act.dataset.action;
      if (action === 'invite') {
        const v = String(this._partyInput || '').trim(); if (!v) return;
        if (this.cb.onPartyInvite) this.cb.onPartyInvite(v);
        this._partyInput = ''; this.renderPartyModal(true);
      } else if (action === 'leave') { if (this.cb.onPartyLeave) this.cb.onPartyLeave(); }
      else if (action === 'kick') { if (this.cb.onPartyKick) this.cb.onPartyKick(act.dataset.id); }
      else if (action === 'accept') { if (this.cb.onPartyAccept) this.cb.onPartyAccept(); }
      else if (action === 'decline') { if (this.cb.onPartyDecline) this.cb.onPartyDecline(); }
    });
    this.el.partyBody.addEventListener('input', (e) => { if (e.target && e.target.id === 'party-invite-name') this._partyInput = e.target.value; });
    this.el.partyBody.addEventListener('keydown', (e) => {
      if (e.target && e.target.id === 'party-invite-name' && e.key === 'Enter') {
        e.preventDefault(); const v = String(this._partyInput || '').trim(); if (!v) return;
        if (this.cb.onPartyInvite) this.cb.onPartyInvite(v);
        this._partyInput = ''; this.renderPartyModal(true);
      }
    });
    this.el.partyInviteAccept.addEventListener('click', () => { this.audio.uiClick(); if (this.cb.onPartyAccept) this.cb.onPartyAccept(); });
    this.el.partyInviteDecline.addEventListener('click', () => { this.audio.uiClick(); if (this.cb.onPartyDecline) this.cb.onPartyDecline(); });
    this.el.riftModal.addEventListener('click', (e) => {
      if (e.target === this.el.riftModal || e.target.closest('[data-close]')) { this.closeModals(); return; }
      const act = e.target.closest('[data-action]'); if (!act || act.disabled) return;
      this.audio.uiClick();
      if (this.cb.onRift) this.cb.onRift(act.dataset.action);
    });
    this.el.questModal.addEventListener('click', (e) => {
      if (e.target === this.el.questModal || e.target.closest('[data-close]')) { this.closeModals(); return; }
      const act = e.target.closest('[data-action]'); if (!act) return;
      const action = act.dataset.action; this.audio.uiClick();
      if (action === 'accept') { if (this.cb.onQuestAccept) this.cb.onQuestAccept(act.dataset.id); this.closeModals(); }
      else if (action === 'talk') { const npc = act.dataset.npc; if (this.cb.onQuestTalk) this.cb.onQuestTalk(npc); this.closeModals(); }
      else if (action === 'ascend') { this.openEvolve(); }
      else if (action === 'journal') { this.toggleJournal(); }
    });
    this.el.choiceModal.addEventListener('click', (e) => {
      const act = e.target.closest('[data-choice]'); if (!act) return;
      if (act.dataset.busy) return; act.dataset.busy = '1'; act.disabled = true;
      this.audio.choice();
      if (this.cb.onQuestChoose) this.cb.onQuestChoose(act.dataset.qid, act.dataset.choice);
    });
    this.el.journalModal.addEventListener('click', (e) => {
      if (e.target === this.el.journalModal || e.target.closest('[data-close]')) this.closeModals();
    });

    this.el.evolveModal.addEventListener('click', (e) => {
      if (e.target === this.el.evolveModal) { this.closeModals(); return; }
      const closer = e.target.closest('[data-close]'); if (closer) { this.closeModals(); return; }
      const act = e.target.closest('[data-action]'); if (!act) return;
      const action = act.dataset.action;
      if (action === 'evolve') {
        if (act.dataset.busy) return; act.dataset.busy = '1'; act.disabled = true;
        this.audio.uiClick();
        if (this.cb.onEvolve) this.cb.onEvolve();
        setTimeout(() => { if (act.isConnected) { delete act.dataset.busy; act.disabled = false; } }, 800);
      } else if (action === 'travel') {
        this.audio.uiClick(); this.closeModals(); if (this.cb.onTravel) this.cb.onTravel();
      }
    });
    this.el.helpModal.addEventListener('click', (e) => {
      if (e.target === this.el.helpModal || e.target.closest('[data-close]')) this.closeModals();
    });
  }

  selectCreateClass(id) {
    if (!G.CLASS_BY_ID[id] || this.createPending) return;
    this.selectedCreateClass = id; this.audio.uiClick();
    this.refreshPreview();
  }

  refreshPreview() {
    const cls = G.CLASS_BY_ID[this.selectedCreateClass] || G.CLASSES[0];
    const maxT = cls.tiers.length;
    const tier = clamp(this.previewTier, 1, maxT);
    this.previewTier = tier;
    const ti = cls.tiers[tier - 1];
    const accent = cls.color;
    this.el.preview.style.setProperty('--accent', accent);
    const form = G.heroForm(cls.id, tier);
    if (this.previewSprite) { this.previewSprite.form = form; this.previewSprite.fps = tier === maxT ? 5.5 : 4.5; }
    this.el.classGrid.querySelectorAll('.class-card').forEach((c) => c.classList.toggle('selected', c.dataset.class === cls.id));
    // Tier buttons follow the class: the Novice has four forms.
    if (this._tierBtnsFor !== cls.id) {
      this._tierBtnsFor = cls.id;
      this.el.previewTiers.innerHTML = cls.tiers.map((t, i) => `<button type="button" data-tier="${i + 1}">${ROMAN[i]} · ${i === 0 ? 'Base' : i === 1 ? 'Evolved' : i === 2 ? 'Ascended' : 'Super'}</button>`).join('');
    }
    this.el.previewTiers.querySelectorAll('button[data-tier]').forEach((b) => b.classList.toggle('active', Number(b.dataset.tier) === tier));
    this.el.previewTierLabel.textContent = `TIER ${ROMAN[tier - 1]} · ${TIER_LABEL[tier - 1]}`;
    this.el.previewName.textContent = ti.name;
    this.el.previewTitle.textContent = ti.title;
    this.el.previewLore.textContent = `“${ti.lore}”`;
    // chain
    this.el.previewChain.innerHTML = cls.tiers.map((t, i) => {
      const state = i < tier - 1 ? 'done' : i === tier - 1 ? 'active' : '';
      const req = G.PROGRESSION.evolveReqs[i];
      const tag = i === 0 ? 'Base' : `Lv ${req.level} · Job ${req.job} · ${req.credits}c`;
      return `<div class="chain-step ${state}"><span class="roman">${ROMAN[i]}</span><span class="cs-name">${esc(t.name)}</span><span class="cs-tag">${i < tier - 1 ? 'Passed' : i === tier - 1 ? 'Viewing' : tag}</span></div>`;
    }).join('');
    // stats
    const statRows = [['maxHp', 'HP'], ['maxSp', 'SP'], ['atk', 'ATK'], ['def', 'DEF']];
    const all = G.CLASSES.map((c) => G.deriveStats(c.id, tier, 1));
    const maxOf = (key) => Math.max(...all.map((s) => s[key]));
    const mine = G.deriveStats(cls.id, tier, 1);
    this.el.previewStats.innerHTML = statRows.map(([key, label]) => {
      const v = mine[key], mx = maxOf(key);
      return `<div class="stat-row"><span>${label}</span><div class="stat-track"><div style="width:${clamp(v / mx, 0.15, 1) * 100}%"></div></div><b>${Math.round(v)}</b></div>`;
    }).join('');
    // skills
    this.el.previewSkills.innerHTML = cls.skills.map((sk) => {
      const locked = sk.unlockTier > tier - 1;
      return `<div class="mini-skill ${locked ? 'locked' : ''}" title="${esc(sk.name)} — ${esc(sk.desc)}"><span class="ms-ico">${icon(sk.glyph)}</span><span class="ms-name">${esc(sk.name)}</span></div>`;
    }).join('');
  }

  submitCreate() {
    if (this.createPending) return;
    const name = this.el.createName.value.trim();
    const cls = this.selectedCreateClass;
    if (!/^[A-Za-z0-9_]{2,14}$/.test(name)) {
      this.el.createError.textContent = 'Names need 2–14 letters, numbers or underscores.'; this.audio.uiError(); this.el.createName.focus(); return;
    }
    this.createPending = true;
    this.el.createSubmit.disabled = true; this.el.createName.disabled = true;
    this.el.createSubmit.textContent = 'Forging your hero…';
    this.el.createError.textContent = '';
    this.audio.uiClick();
    if (this.cb.onCreate) this.cb.onCreate(name, cls);
  }
  setCreateError(msg) {
    this.createPending = false;
    this.el.createSubmit.disabled = false; this.el.createName.disabled = false;
    this.el.createSubmit.textContent = 'Enter Aetheria';
    this.el.createError.textContent = msg || 'Something went wrong. Try again.';
    this.audio.uiError();
  }
  resetCreateForm() {
    this.createPending = false;
    this.el.createSubmit.disabled = false; this.el.createName.disabled = false;
    this.el.createSubmit.textContent = 'Enter Aetheria';
    this.el.createError.textContent = '';
  }

  showCreate() {
    this.el.loading.classList.add('hidden');
    this.el.reconnect.classList.add('hidden');
    this.el.hud.classList.add('hidden');
    this.el.create.classList.remove('hidden');
    this._zoneId = null; this._cache = {};
    this.refreshPreview(); this.tickSprites(performance.now());
    setTimeout(() => { if (this.el.create.offsetParent !== null && window.innerWidth > 900) this.el.createName.focus(); }, 80);
  }

  hideLoading() { this.el.loading.classList.add('hidden'); }
  setLoading(p, label) {
    this.el.loadingFill.style.width = Math.round(clamp(p, 0.03, 1) * 100) + '%';
    if (label) this.el.loadingText.textContent = label;
  }
  setReconnect(on, sub) {
    this.el.reconnect.classList.toggle('hidden', !on);
    if (sub) this.el.reconnectSub.textContent = sub;
  }

  // ------------------------------------------------------------------ entering the world
  enterGame(you) {
    this.el.loading.classList.add('hidden'); this.el.create.classList.add('hidden'); this.el.reconnect.classList.add('hidden');
    this.el.hud.classList.remove('hidden');
    this.resetCreateForm();
    this._cache = {}; this._tgtSig = null; this._bossSig = null; this._slotState = []; this._ascSig = null;
    this._deadShown = false; this.el.deathOverlay.classList.add('hidden');
    this.el.evolveModal.classList.add('hidden'); this.el.helpModal.classList.add('hidden'); this.el.tooltip.classList.add('hidden');
    this.el.questModal.classList.add('hidden'); this.el.choiceModal.classList.add('hidden'); this.el.journalModal.classList.add('hidden'); this.el.gearModal.classList.add('hidden');
    this.el.forgeModal.classList.add('hidden'); this.el.bountyModal.classList.add('hidden');
    this.el.partyModal.classList.add('hidden'); this.el.riftModal.classList.add('hidden');
    this.el.partyPanel.classList.add('hidden'); this.el.partyInvite.classList.add('hidden'); this.el.riftBar.classList.add('hidden'); this.el.meHeroic.classList.add('hidden');
    this._partyInput = ''; this._partySig = null; this._riftSig = null; this._rosterSig = null; this._invSig = null; this._riftBarSig = null;
    this.el.questList.innerHTML = ''; this.el.questPanel.classList.add('hidden'); this._questSig = ''; this._choiceSig = null;
    this.state.modal = null;
    this.setupHero(you);
    this.buildSkillSlots(you.cls);
    this.applyZone(you.zone || 'hub', false);
    setTimeout(() => this.showZoneBanner(you.zone || 'hub'), 420);
    this._zoneId = you.zone || 'hub';
    this.refreshAscend();
    this.tickSprites(performance.now());
  }

  setupHero(you) {
    const cls = G.CLASS_BY_ID[you.cls] || G.CLASSES[0];
    const form = G.heroForm(you.cls, you.tier);
    this.el.playerCard.style.setProperty('--accent', cls.color);
    if (this.portraitSprite) { this.portraitSprite.form = form; this.portraitSprite.mode = 'idle'; }
    this.el.portraitRing && this.el.portraitRing.style.setProperty('--accent', cls.color);
  }

  buildSkillSlots(clsId) {
    const cls = G.CLASS_BY_ID[clsId] || G.CLASSES[0];
    this.el.skillSlots.innerHTML = '';
    this.slotEls = cls.skills.map((sk, idx) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'slot skill-slot'; b.dataset.slot = String(idx + 1);
      b.style.setProperty('--slot-color', idx === 2 ? cls.color2 : cls.color);
      b.setAttribute('aria-label', sk.name);
      b.innerHTML = `<span class="slot-key">${idx + 1}</span><span class="slot-ico">${icon(sk.glyph)}</span><span class="slot-name">${esc(sk.name)}</span><span class="slot-cost">${sk.mana}</span><span class="slot-cd"></span><span class="lock-note"></span>`;
      b.addEventListener('click', () => this.cb.onSlot && this.cb.onSlot(idx + 1));
      b.addEventListener('mouseenter', () => this.showSlotTooltip(idx + 1, b));
      b.addEventListener('mouseleave', () => this.hideTooltip());
      b.addEventListener('focus', () => this.showSlotTooltip(idx + 1, b));
      b.addEventListener('blur', () => this.hideTooltip());
      this.el.skillSlots.appendChild(b);
      return b;
    });
  }

  // ------------------------------------------------------------------ tooltips
  hideTooltip() { this.el.tooltip.classList.add('hidden'); }
  showSlotTooltip(which, anchor) {
    const st = this.state, me = st.me; if (!me) return;
    const cls = G.CLASS_BY_ID[me.cls] || G.CLASSES[0];
    let html = '', name = '';
    if (which === 'basic') {
      name = cls.basicName;
      html = `<b>${esc(cls.basicName)}</b><span class="tip-sub">Basic attack · Space / Left click a foe</span>Free, steady damage. Your hero walks into range and keeps attacking.${cls.basicStyle === 'slash' ? ' Melee range.' : ' Ranged.'}<span class="tip-stat">Range ${cls.range} tiles · Cooldown 0.82s</span>`;
    } else if (which === 'flask') {
      name = 'Aether Flask';
      html = `<b>Aether Flask</b><span class="tip-sub">R · ${me.flasks} in pack</span>Restores 40% HP and 15% SP. When your pack is empty, drinking buys a refill for 30 credits.<span class="tip-stat">Cooldown 10s · Refill 30 credits</span>`;
    } else {
      const sk = cls.skills[which - 1]; if (!sk) return;
      const locked = sk.unlockTier > me.tier - 1;
      name = sk.name;
      html = `<b>${esc(sk.name)}</b><span class="tip-sub">${locked ? 'Locked' : 'Skill'} · ${ROMAN[sk.unlockTier]} ${esc(cls.tiers[sk.unlockTier].name)}</span>${esc(sk.desc)}<span class="tip-stat">Aether ${sk.mana} · Cooldown ${sk.cooldown}s${sk.range ? ' · Range ' + sk.range : ''}${sk.radius && sk.style !== 'dash' ? ' · Area ' + sk.radius : ''}${sk.shieldPct ? ' · Shield ' + Math.round(sk.shieldPct * 100) + '%' : ''}${sk.healPct ? ' · Heal ' + Math.round(sk.healPct * 100) + '%' : ''}${sk.stunMs ? ' · Stun ' + (sk.stunMs / 1000) + 's' : ''}${sk.leechPct ? ' · Leech ' + Math.round(sk.leechPct * 100) + '%' : ''}${sk.spPct ? ' · Restore ' + Math.round(sk.spPct * 100) + '% SP' : ''}</span>`;
      if (locked) html += `<span class="tip-stat tip-warn">Unlocks as ${esc(cls.tiers[sk.unlockTier].name)} (Tier ${ROMAN[sk.unlockTier]}).</span>`;
    }
    const tip = this.el.tooltip;
    tip.innerHTML = html; tip.classList.remove('hidden');
    const r = anchor.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
    let left = clamp(r.left + r.width / 2 - tw / 2, 8, window.innerWidth - tw - 8);
    let top = r.top - th - 10;
    if (top < 8) top = r.bottom + 10;
    tip.style.left = left + 'px'; tip.style.top = top + 'px';
  }

  // ------------------------------------------------------------------ canvas hover tooltips
  positionTooltip(cx, cy) {
    const tip = this.el.tooltip, tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = cx + 18, y = cy + 16;
    if (x + tw > window.innerWidth - 8) x = cx - tw - 16;
    if (y + th > window.innerHeight - 8) y = cy - th - 14;
    tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, y) + 'px';
  }
  moveTooltip(cx, cy) { const tip = this.el.tooltip; if (!tip.classList.contains('hidden')) this.positionTooltip(cx, cy); }
  showMonsterTooltip(m, cx, cy) {
    const def = G.MONSTERS[m.k]; if (!def) return;
    const zone = G.ZONE_BY_ID[G.zoneAt(m.x, m.y)];
    const tip = this.el.tooltip;
    const pctHp = Math.max(0, Math.round(m.h / Math.max(1, m.m) * 100));
    const elite = !!m.e && !def.boss;
    const title = m.n ? m.n : elite ? `${G.ELITE.label} ${def.name}` : def.name;
    const kind = m.rf ? `Rift creature · Wave ${m.rw || 1}` : m.n ? (m.w ? 'Event champion · shield warded' : 'Event champion') : def.boss ? 'World Boss' : elite ? 'Elite Monster · 2.4× HP · 2.6× rewards' : 'Monster';
    tip.innerHTML = `<b>${esc(title)}</b><span class="tip-sub">${kind} · Lv ${m.rl || def.level}${zone ? ' · ' + esc(zone.name) : ''}${this.state.me && this.state.me.rift && this.state.me.rift.heroic && (elite || def.boss) && !m.rf && !m.n ? ' · Heroic' : ''}</span>${esc(m.n && m.w ? 'A ward shields this foe. Break the wards around it first, then strike.' : def.desc)}<span class="tip-stat">HP ${m.h} / ${m.m} (${pctHp}%)${m.tid && this.state.me && m.tid === this.state.me.id ? ' · Attacking you' : ''}</span><span class="tip-stat">Click to attack</span>`;
    tip.classList.remove('hidden'); this.positionTooltip(cx, cy);
  }
  showNpcTooltip(n, cx, cy) {
    const tip = this.el.tooltip;
    let extra = '';
    const me = this.state.me;
    const qs = me ? Q.npcQuestState(n.id, me) : null;
    if (qs) {
      extra = qs.kind === 'turnin' ? `<span class="tip-stat tip-warn">Quest ready to turn in: ${esc(qs.quest.name)}</span>`
        : qs.kind === 'available' ? `<span class="tip-stat tip-warn">New quest: ${esc(qs.quest.name)} — click or press F</span>`
          : `<span class="tip-stat">Quest in progress: ${esc(qs.quest.name)}</span>`;
      if (n.role === 'evolve') extra += '<span class="tip-stat">Ascension: press E or open the dialog</span>';
    } else if (n.role === 'evolve') {
      const local = this.localPos();
      const near = Math.hypot(local.x - n.x, local.y - n.y) <= 5.2;
      extra = me && me.tier >= G.maxTierOf(me.cls) ? '<span class="tip-stat">You have reached your final form.</span>' : near ? '<span class="tip-stat tip-warn">Click or press E to talk about ascension</span>' : '<span class="tip-stat tip-warn">Click to walk over and talk</span>';
    } else if (n.role === 'rift') extra = '<span class="tip-stat tip-warn">Click or press F — Endless Rift, Heroic Mode and Rift Cache</span>';
    else extra = '<span class="tip-stat tip-warn">Click to talk</span>';
    tip.innerHTML = `<b>${esc(n.name)}</b><span class="tip-sub" style="color:${n.color}">${esc(n.title)}</span>${esc(n.line)}${extra}`;
    tip.classList.remove('hidden'); this.positionTooltip(cx, cy);
  }
  showEventTooltip(ev, cx, cy) {
    const tip = this.el.tooltip;
    const isSpot = ev.t === 'spot';
    const kind = isSpot
      ? (ev.k === 'fish' ? 'Fishing spot' : ev.k === 'chest' ? 'Tide Chest' : ev.k === 'dig' ? 'Relic Mound · holds a trinket' : ev.k === 'shrine' ? 'Zone shrine · 5-minute blessing' : 'Forage patch')
      : ev.t === 'spirit' ? (ev.r === 'echo' ? 'Rift Echo · fleeing event spirit' : 'Event spirit · escort') : 'Event object';
    const hint = isSpot
      ? (ev.k === 'fish' ? 'Stand on the bank and press F to cast. Press F or Space when you see Bite!' : ev.k === 'chest' ? 'Click or press F to open' : ev.k === 'dig' ? 'Click or press F to dig: credits, XP and a trinket you do not own yet' : ev.k === 'shrine' ? 'Click or press F to make an offering (25 + 2 × level credits) for a 5-minute blessing' : 'Click or press F to gather')
      : 'Click or press F to interact';
    tip.innerHTML = `<b>${esc(ev.n || 'Objective')}</b><span class="tip-sub">${kind}${ev.lit ? ' · Awake' : ''}</span><span class="tip-stat tip-warn">${hint}</span>`;
    tip.classList.remove('hidden'); this.positionTooltip(cx, cy);
  }

  // ------------------------------------------------------------------ toasts, banner, flashes
  celebrate(title, sub) {
    clearTimeout(this._zbTimer); clearTimeout(this._zbShowTimer);
    this.el.zoneBannerTitle.textContent = title;
    this.el.zoneBannerSub.textContent = sub || 'ASCENSION COMPLETE';
    this.el.zoneBanner.classList.add('show');
    this._zbTimer = setTimeout(() => this.el.zoneBanner.classList.remove('show'), 3900);
  }
  toast(text, kind = 'info', dur = 3800) {
    const t = document.createElement('div');
    t.className = 'toast ' + kind; t.textContent = text;
    this.el.toasts.appendChild(t);
    while (this.el.toasts.children.length > 5) this.el.toasts.removeChild(this.el.toasts.firstChild);
    this.audio.toast(kind);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, kind === 'levelup' ? Math.max(dur, 5200) : dur);
  }
  applyZone(zid, show = true) {
    const z = G.ZONE_BY_ID[zid] || G.ZONES[0];
    this.el.zonePill.style.setProperty('--zone-color', z.color);
    this.el.zoneName.textContent = z.name;
    this.el.zoneSub.textContent = z.level === 'Safe' ? z.subtitle : `${z.subtitle} · ${z.level}`;
    if (show) this.showZoneBanner(zid);
  }
  showZoneBanner(zid, delay = 0) {
    const z = G.ZONE_BY_ID[zid] || G.ZONES[0];
    clearTimeout(this._zbTimer); clearTimeout(this._zbShowTimer);
    this._zbShowTimer = setTimeout(() => {
      this.el.zoneBannerTitle.textContent = z.name;
      this.el.zoneBannerSub.textContent = z.level === 'Safe' ? z.subtitle : `${z.subtitle} · ${z.level}`;
      this.el.zoneBanner.classList.add('show');
      this._zbTimer = setTimeout(() => this.el.zoneBanner.classList.remove('show'), 2800);
    }, delay);
  }
  hurt(intensity = 1) {
    const v = clamp(0.35 + intensity * 0.03, 0.3, 0.85);
    this.el.hurt.style.opacity = String(v);
    clearTimeout(this._hurtTimer);
    this._hurtTimer = setTimeout(() => { this.el.hurt.style.opacity = '0'; }, 90);
  }
  flash(color = 'rgba(255,245,210,0.65)') {
    const f = this.el.flash; f.style.transition = 'none';
    f.style.background = `radial-gradient(circle at center, ${color}, transparent 65%)`;
    f.style.opacity = '1';
    requestAnimationFrame(() => { f.style.transition = 'opacity 0.55s ease'; f.style.opacity = '0'; });
  }

  // ------------------------------------------------------------------ chat
  addChat(msg, scroll = true) {
    const box = this.el.chatMessages;
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 70;
    const div = document.createElement('div');
    if (msg.system) {
      div.className = 'chat-msg system';
      div.innerHTML = `<span class="sys-mark">✦</span>${esc(msg.text)}`;
    } else {
      const cls = G.CLASS_BY_ID[msg.cls] || G.CLASSES[0];
      const mine = this.state.me && msg.from === this.state.me.id;
      div.className = 'chat-msg' + (mine ? ' self' : '');
      div.innerHTML = `<span class="who" style="color:${cls.color}">${esc(msg.name)}</span><span>${esc(msg.text)}</span>`;
    }
    box.appendChild(div);
    while (box.children.length > 70) box.removeChild(box.firstChild);
    if (scroll && (nearBottom || (msg.from && this.state.me && msg.from === this.state.me.id))) box.scrollTop = box.scrollHeight;
  }
  renderChatHistory(list) {
    const box = this.el.chatMessages; box.innerHTML = '';
    for (const m of list || []) this.addChat(m, false);
    box.scrollTop = box.scrollHeight;
  }
  toggleChat(open) {
    const panel = this.el.chatPanel;
    const collapsed = panel.classList.contains('collapsed');
    const shouldOpen = open === undefined ? collapsed : open;
    panel.classList.toggle('collapsed', !shouldOpen);
    if (shouldOpen) { this.el.chatInput.focus(); return true; }
    this.el.chatInput.blur(); return false;
  }
  setSound(on) {
    this.el.btnSound.querySelector('use').setAttribute('href', on ? '#i-sound' : '#i-mute');
    this.el.btnSound.classList.toggle('off', !on);
  }

  // ------------------------------------------------------------------ modals
  openModal(name) {
    this.closeModals(false);
    this.state.modal = name;
    if (name === 'evolve') this.el.evolveModal.classList.remove('hidden');
    else if (name === 'help') this.el.helpModal.classList.remove('hidden');
    else if (name === 'journal') this.el.journalModal.classList.remove('hidden');
    else if (name === 'gear') this.el.gearModal.classList.remove('hidden');
    else if (name === 'forge') this.el.forgeModal.classList.remove('hidden');
    else if (name === 'bounty') this.el.bountyModal.classList.remove('hidden');
    else if (name === 'party') { this.el.partyModal.classList.remove('hidden'); this.renderPartyModal(true); }
    else if (name === 'rift') { this.el.riftModal.classList.remove('hidden'); this.renderRiftModal(); }
    else if (name === 'quest') this.el.questModal.classList.remove('hidden');
    else if (name === 'choice') this.el.choiceModal.classList.remove('hidden');
  }
  closeModals(clearState = true) {
    this.el.evolveModal.classList.add('hidden'); this.el.helpModal.classList.add('hidden');
    this.el.journalModal.classList.add('hidden'); this.el.questModal.classList.add('hidden'); this.el.choiceModal.classList.add('hidden'); this.el.gearModal.classList.add('hidden');
    this.el.forgeModal.classList.add('hidden'); this.el.bountyModal.classList.add('hidden');
    this.el.partyModal.classList.add('hidden'); this.el.riftModal.classList.add('hidden');
    if (clearState) this.state.modal = null;
    this.hideTooltip();
  }
  toggleHelp() { if (this.state.modal === 'help') this.closeModals(); else this.openModal('help'); }

  // ------------------------------------------------------------------ weapons & armor UI
  toggleGear() {
    if (this.state.modal === 'gear') { this.closeModals(); return; }
    const me = this.state.me; if (!me || me.dead) return;
    this.openModal('gear'); this.renderGear();
  }
  gearSig() {
    const me = this.state.me; if (!me || !me.gear) return '';
    return JSON.stringify(me.gear) + '|' + me.credits + '|' + me.level + '|' + me.tier + '|' + me.atk + '|' + me.def + '|' + me.maxHp;
  }
  renderGear() {
    const me = this.state.me, body = this.el.gearBody; if (!me || !body) return;
    this._gearSig = this.gearSig();
    const gear = me.gear || { equipped: { weapon: null, armor: null, trinket: null }, inventory: [] };
    const base = G.deriveStats(me.cls, me.tier, me.level);
    const bonus = Gear.gearBonus(gear.equipped);
    const fmtStats = (it, short) => {
      const st = it.stats || {};
      if (it.slot === 'trinket') {
        const out = [];
        if (st.atk) out.push(`+${st.atk} ${short ? 'ATK' : 'Attack'}`);
        if (st.def) out.push(`+${st.def} ${short ? 'DEF' : 'Defense'}`);
        if (st.hp) out.push(`+${st.hp} ${short ? 'HP' : 'Health'}`);
        if (st.sp) out.push(`+${st.sp} ${short ? 'SP' : 'Aether'}`);
        return out.length ? out.join(' · ') : 'Passive trinket';
      }
      return it.slot === 'weapon'
        ? `+${st.atk} ${short ? 'ATK' : 'Attack'}`
        : `+${st.def} ${short ? 'DEF' : 'Defense'} · +${st.hp} ${short ? 'HP' : 'Health'}`;
    };
    const fxLine = (it, short) => it.proc
      ? `<b>${esc(it.proc.name)}</b> — ${short ? esc(it.proc.brief) + ' · ' : ''}${esc(it.proc.desc)}`
      : `<b>${esc(it.passive.name)}</b> — ${short ? esc(it.passive.brief) + ' · ' : ''}${esc(it.passive.desc)}`;
    const slotCard = (slot) => {
      const label = Gear.SLOT_LABEL[slot];
      const it = gear.equipped && gear.equipped[slot] ? Gear.ITEM_BY_ID[gear.equipped[slot]] : null;
      if (!it) {
        const where = slot === 'trinket' ? 'Dig a Relic Mound in any wild zone to find one.' : 'Defeat monsters to find one.';
        return `<div class="gear-slot empty"><div class="gs-top"><span class="gs-label">${label}</span></div><div class="gs-empty">Empty ${label.toLowerCase()} slot. ${where}</div></div>`;
      }
      const r = Gear.RARITY[it.rarity] || Gear.RARITY.common;
      const stats = fmtStats(it, false);
      return `<div class="gear-slot" style="--rar:${r.color}"><div class="gs-top"><span class="gs-label">${label}</span><span class="gs-rar" style="color:${r.color}">${r.name} · Lv ${it.ilvl}</span></div><div class="gs-name">${esc(it.name)}</div><div class="gs-stats">${stats}</div><div class="gs-proc">${fxLine(it, false)}</div><button type="button" class="btn ghost gear-btn" data-action="unequip" data-slot="${slot}">Unequip</button></div>`;
    };
    const inv = gear.inventory || [];
    const rows = inv.map((id) => {
      const it = Gear.ITEM_BY_ID[id]; if (!it) return '';
      const r = Gear.RARITY[it.rarity] || Gear.RARITY.common;
      const stats = fmtStats(it, true);
      return `<div class="gear-item" style="--rar:${r.color}"><div class="gi-main"><div class="gi-top"><span class="gi-name">${esc(it.name)}</span><span class="gi-rar" style="color:${r.color}">${r.name}</span><span class="gi-meta">${Gear.SLOT_LABEL[it.slot]} · Lv ${it.ilvl} · ${stats}</span></div><div class="gi-proc">${fxLine(it, true)}</div></div><div class="gi-actions"><button type="button" class="btn cyan gear-btn" data-action="equip" data-id="${esc(id)}">Equip</button><button type="button" class="btn ghost gear-btn" data-action="salvage" data-id="${esc(id)}">Salvage +${Gear.sellValue(it)}</button></div></div>`;
    }).filter(Boolean).join('');
    const invHtml = inv.length
      ? `<div class="gear-list">${rows}</div>`
      : `<div class="journal-empty">Your pack is empty. Defeat wild monsters for weapons and armor. Alphas always drop a piece, and the Aether Leviathan drops a legendary. Dig Relic Mounds for trinkets.</div>`;
    body.innerHTML = `<div class="gear-totals"><span class="rw">Attack ${me.atk} <i>(${base.atk}${bonus.atk ? ' + ' + bonus.atk : ''}${bonus.atk && me.atk !== base.atk + bonus.atk ? ' × trinket/blessing' : ''})</i></span><span class="rw jp">Defense ${me.def} <i>(${base.def}${bonus.def ? ' + ' + bonus.def : ''})</i></span><span class="rw cr">Health ${me.maxHp} <i>(${base.maxHp}${bonus.hp ? ' + ' + bonus.hp : ''})</i></span><span class="rw">Aether ${me.maxSp} <i>(${base.maxSp}${bonus.sp ? ' + ' + bonus.sp : ''})</i></span></div>` +
      `<div class="gear-slots">${slotCard('weapon')}${slotCard('armor')}${slotCard('trinket')}</div>` +
      `<div class="journal-section"><h3>Pack <span>${inv.length} / ${Gear.INV_MAX}</span></h3>${invHtml}</div>`;
  }

  // ------------------------------------------------------------------ the Runeforge UI
  toggleForge() {
    if (this.state.modal === 'forge') { this.closeModals(); return; }
    const me = this.state.me; if (!me || me.dead) return;
    this.openModal('forge'); this.renderForge();
  }
  forgeSig() {
    const me = this.state.me; if (!me) return '';
    const gear = me.gear || {};
    return [me.credits, me.shards || 0, me.level, (gear.inventory || []).length, (gear.equipped && gear.equipped.trinket) || ''].join('|');
  }
  renderForge() {
    const me = this.state.me, body = this.el.forgeBody; if (!me || !body) return;
    this._forgeSig = this.forgeSig();
    const shards = me.shards || 0;
    const cards = Gear.FORGE_SLOTS.map((slot) => {
      const cost = Gear.forgeCost(slot, me.level);
      const can = shards >= cost.shards && me.credits >= cost.credits;
      const title = slot === 'weapon' ? 'Forge a Weapon' : slot === 'armor' ? 'Forge Armor' : 'Forge a Trinket';
      const sub = slot === 'trinket'
        ? 'A trinket you do not own yet. It equips if that slot is empty, otherwise it goes to your pack.'
        : `A ${slot} near level ${me.level}. Forged weapons and armor are Rare, Epic or Legendary, never Common.`;
      return `<div class="gear-slot ${can ? '' : 'empty'}" style="--rar:#ffb25e">
        <div class="gs-top"><span class="gs-label">${esc(Gear.SLOT_LABEL[slot])}</span><span class="gs-rar" style="color:#ffb25e">${cost.shards} shards · ${cost.credits} credits</span></div>
        <div class="gs-name">${title}</div>
        <div class="gs-empty">${esc(sub)}</div>
        <button type="button" class="btn ${can ? 'gold' : 'ghost'} gear-btn" data-action="forge" data-slot="${slot}" ${can ? '' : 'disabled'}>${can ? 'Forge' : 'Not enough shards or credits'}</button>
      </div>`;
    }).join('');
    body.innerHTML = `<div class="gear-totals"><span class="rw">${shards} Aether Shards</span><span class="rw cr">${me.credits} credits</span><span class="rw jp">Level ${me.level}</span></div>` +
      `<div class="journal-empty">The Runeforge turns <b>Aether Shards</b> into gear. Wild monsters, Alphas, the world boss, Tide Chests, Relic Mounds and finished bounties give shards. A forged piece equips at once if its slot is empty; otherwise it goes to your pack.</div>` +
      `<div class="gear-slots">${cards}</div>`;
  }

  // ------------------------------------------------------------------ bounty board UI
  bountySig() {
    const me = this.state.me; if (!me) return '';
    return JSON.stringify(me.bounties || []) + '|' + (me.credits || 0) + '|' + (me.shards || 0) + '|' + me.level;
  }
  openBountyDialog(npc) {
    const me = this.state.me; if (!me || me.dead) return;
    this._bountySig = this.bountySig();
    this.openModal('bounty');
    const list = me.bounties || [];
    const card = this.el.bountyModal.querySelector('.modal-card');
    if (card) card.style.setProperty('--accent', (npc && npc.color) || '#ffb25e');
    const ready = list.filter((b) => b.done).length;
    const rows = list.map((b) => {
      const r = b.reward || {};
      return `<div class="qd-quest ${b.done ? 'turnin' : ''}">
        <div class="qd-row"><span class="jq-ico">${icon('mark')}</span><span class="qd-qname">${esc(b.name)}</span><span class="qd-status ${b.done ? 'ready' : ''}">${b.done ? 'Ready to claim' : 'In progress'}</span></div>
        <div class="qd-text">Slay <b>${b.need}</b> ${esc(b.name)} in <b>${esc(b.zoneName)}</b>. Progress: ${b.have} / ${b.need}.</div>
        <div class="jq-rewards"><span class="rw">${r.xp} XP</span><span class="rw jp">${r.jobXp} Job XP</span><span class="rw cr">${r.credits} credits</span><span class="rw">${r.shards} shard${r.shards > 1 ? 's' : ''}</span></div>
        <div class="qi-bar"><div style="width:${pct(b.have / Math.max(1, b.need))}"></div></div>
        ${b.done ? `<div class="qd-actions"><button type="button" class="btn gold" data-action="claim" data-id="${esc(b.id)}">Claim bounty</button></div>` : ''}
      </div>`;
    }).join('');
    this.el.bountyBody.innerHTML = `<div class="qd-head"><div class="qd-portrait"><canvas width="100" height="100" data-npc-form="${npc && npc.form != null ? npc.form : 26}"></canvas></div><div class="qd-intro">“${esc((npc && npc.line) || '')}”</div></div>` +
      `<div class="journal-empty">Contracts ready to claim: <b>${ready}</b> of ${list.length}. Each claim pays out and a fresh contract takes its place.</div>` +
      (rows || `<div class="journal-empty">No contracts on the board right now.</div>`);
    this.el.bountyBody.querySelectorAll('canvas[data-npc-form]').forEach((c) => this.registerCanvas(c, Number(c.dataset.npcForm), 'idle', 1, 0));
  }

  // ------------------------------------------------------------------ party window
  togglePartyModal() {
    if (this.state.modal === 'party') { this.closeModals(); return; }
    const me = this.state.me; if (!me || me.dead) return;
    this.openModal('party');
  }
  partyRosterView(me) {
    const party = me && me.party; if (!party) return null;
    return party.members.map((m) => {
      const lp = this.state.players && this.state.players.get(m.id);
      return { ...m, hp: lp ? lp.h : 0, maxHp: lp ? lp.m : 0, zone: lp ? G.zoneAt(lp.x, lp.y) : '' };
    });
  }
  partyModalSig() {
    const me = this.state.me; if (!me) return '';
    return JSON.stringify({
      p: me.party ? me.party.members.map((m) => m.id + (m.leader ? '*' : '')) : null,
      inv: me.partyInvite ? me.partyInvite.fromName : null, lv: me.level,
      eq: me.gear ? Object.keys(me.gear.equipped || {}).length : 0,
    });
  }
  renderPartyModal(force) {
    const me = this.state.me, body = this.el.partyBody; if (!me || !body) return;
    const sig = this.partyModalSig();
    if (!force && sig === this._partySig && body.querySelector('#party-invite-name')) return;
    this._partySig = sig;
    const party = me.party;
    const list = this.partyRosterView(me) || [];
    let html = '';
    if (me.partyInvite) {
      html += `<div class="qd-quest turnin"><div class="qd-row"><span class="jq-ico">${icon('users')}</span><span class="qd-qname">Party invite from ${esc(me.partyInvite.fromName)}</span><span class="qd-status ready">Invite</span></div><div class="qd-text">${esc(me.partyInvite.fromName)} wants you in their party.</div><div class="qd-actions"><button type="button" class="btn gold" data-action="accept">Accept</button><button type="button" class="btn ghost" data-action="decline">Decline</button></div></div>`;
    }
    if (party) {
      const rows = list.map((m) => {
        const cls = G.CLASS_BY_ID[m.cls] || G.CLASSES[0];
        const z = G.ZONE_BY_ID[m.zone];
        return `<div class="party-row ${m.id === me.id ? 'self' : ''}"><span class="party-dot" style="background:${cls.color}"></span><div class="party-row-main"><div class="party-row-top"><b>${esc(m.name)}</b>${m.leader ? '<span class="party-leader">Leader</span>' : ''}<span class="party-row-meta">Lv ${m.level} ${esc(cls.name)}${z ? ' · ' + esc(z.name) : ''}${m.dead ? ' · fallen' : ''}</span></div><div class="party-hp"><div style="width:${pct(m.maxHp ? m.hp / m.maxHp : 0)}"></div></div></div>${party.leader === me.id && m.id !== me.id ? `<button type="button" class="btn ghost tiny-btn" data-action="kick" data-id="${esc(m.id)}">Remove</button>` : ''}</div>`;
      }).join('');
      html += `<div class="journal-section"><h3>Members <span>${list.length} / ${party.max}</span></h3><div class="party-rows">${rows}</div></div>`;
    } else {
      html += `<div class="journal-empty">You are not in a party. Invite another online hero by name to start one. A party holds up to ${PARTY.max} heroes.</div>`;
    }
    const full = !!(party && list.length >= party.max);
    html += `<div class="party-invite-row"><input id="party-invite-name" maxlength="14" autocomplete="off" spellcheck="false" placeholder="Hero name" value="${esc(this._partyInput || '')}" /><button type="button" class="btn gold" data-action="invite" ${full ? 'disabled' : ''}>Invite</button>${party ? '<button type="button" class="btn ghost" data-action="leave">Leave party</button>' : ''}</div>`;
    html += `<div class="journal-empty">Party members within ${PARTY.shareRange} tiles share 50% XP and Job XP and 30% credits from each other's kills, even without a hit. Everyone who damages the same monster shares its full reward with a 20% bonus. Members show a green ring on the minimap.</div>`;
    body.innerHTML = html;
  }

  // ------------------------------------------------------------------ Endless Rift window
  openRiftDialog(npc) {
    const me = this.state.me; if (!me || me.dead) return;
    this._riftNpc = npc; this._riftSig = null;
    this.openModal('rift');
  }
  riftSig() {
    const me = this.state.me; if (!me) return '';
    const r = me.rift || {};
    return [me.level, r.essence, r.best, r.runs || 0, r.active ? 1 : 0, r.wave, r.left || 0, r.heroic ? 1 : 0].join('|');
  }
  renderRiftModal() {
    const me = this.state.me, body = this.el.riftBody; if (!me || !body) return;
    this._riftSig = this.riftSig();
    const r = me.rift || { essence: 0, best: 0, runs: 0, active: false, wave: 0, heroic: false };
    const npc = this._riftNpc || G.NPCS.find((n) => n.id === 'rift');
    const unlocked = me.level >= RIFT.unlockLevel;
    const head = `<div class="qd-head"><div class="qd-portrait"><canvas width="100" height="100" data-npc-form="${npc && npc.form != null ? npc.form : 29}"></canvas></div><div class="qd-intro">“${esc((npc && npc.line) || '')}”</div></div>`;
    const stats = `<div class="gear-totals"><span class="rw">Best wave ${r.best || 0}</span><span class="rw jp">Rift Essence ${r.essence || 0}</span><span class="rw cr">Runs ${r.runs || 0}</span><span class="rw">Heroic ${r.heroic ? 'ON' : 'OFF'}</span></div>`;
    let riftBlock = '';
    if (r.active) {
      riftBlock = `<div class="qd-quest turnin"><div class="qd-row"><span class="jq-ico">${icon('rift')}</span><span class="qd-qname">Endless Rift · Wave ${r.wave}</span><span class="qd-status ready">In progress</span></div><div class="qd-text">${r.left || 0} creature${(r.left || 0) === 1 ? '' : 's'} remain in this wave. Each wave is harder than the last, and the waves never end.</div><div class="qd-actions"><button type="button" class="btn ghost" data-action="leave">Leave the Rift</button></div></div>`;
    } else if (unlocked) {
      riftBlock = `<div class="qd-quest"><div class="qd-row"><span class="jq-ico">${icon('rift')}</span><span class="qd-qname">Enter the Endless Rift</span><span class="qd-status ready">Level ${RIFT.unlockLevel}+</span></div><div class="qd-text">Sera opens a way to the pocket arena. Waves of rift creatures rise around you and grow stronger without end. Clear a wave for XP, Job XP, credits and <b>Rift Essence</b>; every fifth wave pays bonus Essence and Aether Shards, and every tenth wave sends the <b>Rift Devourer</b>. Falling, leaving the arena or logging out ends the run.</div><div class="qd-actions"><button type="button" class="btn gold" data-action="start">Enter the Endless Rift</button></div></div>`;
    } else {
      riftBlock = `<div class="journal-empty">The Endless Rift opens at <b>level ${RIFT.unlockLevel}</b>. You are level ${me.level}.</div>`;
    }
    let heroicBlock = `<div class="qd-locked"><b>Heroic Mode</b> — unlocks at level ${HEROIC.unlockLevel}.</div>`;
    if (unlocked) {
      heroicBlock = `<div class="qd-quest ${r.heroic ? 'turnin' : ''}"><div class="qd-row"><span class="jq-ico">${icon('crown')}</span><span class="qd-qname">Heroic Mode: ${r.heroic ? 'ON' : 'OFF'}</span><span class="qd-status ready">Hard mode</span></div><div class="qd-text">Alphas and the <b>Aether Leviathan</b> hit you ${Math.round((HEROIC.dmgTakenMult - 1) * 100)}% harder and take ${Math.round((1 - HEROIC.dmgDealtMult) * 100)}% less damage from you. In return they pay ${Math.round((HEROIC.rewardMult - 1) * 100)}% more XP, Job XP and credits, extra Aether Shards and <b>Rift Essence</b> (Alpha +${HEROIC.essenceAlpha}, Leviathan +${HEROIC.essenceBoss}).</div><div class="qd-actions"><button type="button" class="btn ${r.heroic ? 'ghost' : 'gold'}" data-action="heroic">Turn Heroic Mode ${r.heroic ? 'OFF' : 'ON'}</button></div></div>`;
    }
    const canCache = unlocked && (r.essence || 0) >= RIFT.cacheCost;
    const cacheBlock = `<div class="qd-quest"><div class="qd-row"><span class="jq-ico">${icon('crystal')}</span><span class="qd-qname">Rift Cache</span><span class="qd-status ready">${RIFT.cacheCost} Rift Essence</span></div><div class="qd-text">Open a cache for +${RIFT_CACHE.credits} credits, +${RIFT_CACHE.shards} Aether Shards and a Rare-or-better weapon or armor piece near level ${RIFT_CACHE.ilvl}.</div><div class="qd-actions"><button type="button" class="btn ${canCache ? 'gold' : 'ghost'}" data-action="cache" ${canCache ? '' : 'disabled'}>${canCache ? `Open a Rift Cache (${RIFT.cacheCost} Rift Essence)` : `Needs ${RIFT.cacheCost} Rift Essence`}</button></div></div>`;
    body.innerHTML = head + stats + riftBlock + heroicBlock + cacheBlock + `<div class="journal-empty">Sera must be near you to enter the Rift, change Heroic Mode or open a Cache. Your best wave, Rift Essence and runs save with your hero.</div>`;
    body.querySelectorAll('canvas[data-npc-form]').forEach((c) => this.registerCanvas(c, Number(c.dataset.npcForm), 'idle', 1, 0));
  }
  setTouch(on) {
    this.el.btnTouch.classList.toggle('on', !!on);
    this.el.btnTouch.title = on ? 'Touch controls: on' : 'Touch controls: off';
    document.body.classList.toggle('touch-on', !!on);
  }

  // ------------------------------------------------------------------ event quests UI
  rewardsHtml(q) {
    const r = q.rewards || {};
    return `<div class="jq-rewards"><span class="rw">${r.xp || 0} XP</span><span class="rw jp">${r.jobXp || 0} Job XP</span><span class="rw cr">${r.credits || 0} credits</span></div>`;
  }
  toggleJournal() {
    if (this.state.modal === 'journal') { this.closeModals(); return; }
    this.openModal('journal'); this.renderJournal();
  }
  renderJournal() {
    const me = this.state.me; const body = this.el.journalBody; if (!me || !body) return;
    const active = Q.activeQuests(me), done = [], locked = [];
    for (const q of Q.QUESTS) {
      const st = Q.questStatus(q, me);
      if (st === 'done') done.push(q);
      else if (st === 'locked-level') locked.push({ q, why: `Requires level ${q.minLevel}` });
      else if (st === 'locked-quest') locked.push({ q, why: 'Complete ' + q.requires.map((r) => (Q.QUEST_BY_ID[r] ? Q.QUEST_BY_ID[r].name : r)).join(', ') + ' first' });
    }
    const activeHtml = active.length ? `<div class="journal-grid">${active.map(({ quest, run }) => {
      const step = quest.steps[run.step]; const stt = Q.stepStatus(step, run);
      const prog = stt.progress != null ? `<div class="qi-bar"><div style="width:${pct(stt.progress)}"></div></div>` : '';
      return `<div class="jq active"><div class="jq-top"><span class="jq-ico">${esc(quest.icon || '✦')}</span><span class="jq-name">${esc(quest.name)}</span><span class="jq-badge active">Stage ${run.step + 1}/${quest.steps.length}</span></div><div class="jq-chapter">${esc(quest.chapter)} · ${esc(Q.NPC_BY_ID[quest.giver] || '')}</div><div class="jq-obj">${esc(stt.text)}</div>${stt.sub ? `<div class="jq-clue">${esc(stt.sub)}</div>` : ''}${prog}<div class="jq-sum">${esc(quest.summary)}</div>${this.rewardsHtml(quest)}</div>`;
    }).join('')}</div>` : `<div class="journal-empty">No event in progress. Look for a gold <b>!</b> over Gatekeeper Orin, Fate Weaver Lyra, Frostwarden Sela, Sunwarden Kael, Sporekeeper Mael or Tidekeeper Neris.</div>`;
    const avail = Q.availableQuests(me);
    const availHtml = avail.length ? `<p class="journal-empty">Ready to start: ${avail.map((q) => `<b>${esc(q.name)}</b> (${esc(Q.NPC_BY_ID[q.giver] || '')})`).join(' · ')}. Talk to the quest giver to accept.</p>` : '';
    const doneHtml = done.length ? `<div class="journal-section"><h3>Completed <span>${done.length}</span></h3><div class="journal-grid">${done.map((q) => `<div class="jq done"><div class="jq-top"><span class="jq-ico">✓</span><span class="jq-name">${esc(q.name)}</span><span class="jq-badge done">Done</span></div><div class="jq-chapter">${esc(q.chapter)}</div><div class="jq-sum">${esc(q.summary)}</div>${this.rewardsHtml(q)}</div>`).join('')}</div></div>` : '';
    const lockedHtml = locked.length ? `<div class="journal-section"><h3>Locked <span>${locked.length}</span></h3><div class="journal-grid">${locked.map(({ q, why }) => `<div class="jq locked"><div class="jq-top"><span class="jq-ico">${esc(q.icon || '✦')}</span><span class="jq-name">${esc(q.name)}</span><span class="jq-badge">Locked</span></div><div class="jq-chapter">${esc(q.chapter)} · Lv ${q.minLevel}+</div><div class="jq-sum">${esc(why)}</div></div>`).join('')}</div></div>` : '';
    const bounties = me.bounties || [];
    const ready = bounties.filter((b) => b.done).length;
    const bountyHtml = bounties.length ? `<div class="journal-section"><h3>Bounties <span>${bounties.length} contracts${ready ? ' · ' + ready + ' ready' : ''} · Bounty Master Rook</span></h3><div class="journal-grid">${bounties.map((b) => {
      const r = b.reward || {};
      return `<div class="jq ${b.done ? 'active' : ''}"><div class="jq-top"><span class="jq-ico">!</span><span class="jq-name">${esc(b.name)}</span><span class="jq-badge ${b.done ? 'active' : ''}">${b.done ? 'Claim at Rook' : b.have + ' / ' + b.need}</span></div><div class="jq-chapter">${esc(b.zoneName)}</div><div class="jq-obj">Slay ${b.need} ${esc(b.name)} in ${esc(b.zoneName)}.</div><div class="qi-bar"><div style="width:${pct(b.have / Math.max(1, b.need))}"></div></div><div class="jq-rewards"><span class="rw">${r.xp} XP</span><span class="rw jp">${r.jobXp} Job XP</span><span class="rw cr">${r.credits} credits</span><span class="rw">${r.shards} shard${r.shards > 1 ? 's' : ''}</span></div></div>`;
    }).join('')}</div></div>` : '';
    body.innerHTML = `<div class="journal-section"><h3>In progress <span>${active.length}</span></h3>${activeHtml}${availHtml}</div>${bountyHtml}${doneHtml}${lockedHtml}${this.fieldNotesHtml(me)}`;
  }
  fieldNotesHtml(me) {
    const f = (me && me.field) || { fish: {}, herbs: {}, chests: 0, digs: 0, shrines: 0, records: {} };
    const nowMs = this.state.now ? this.state.now() : Date.now();
    const fishRows = Object.entries(f.fish || {}).map(([id, n]) => {
      const d = A.FISH[id]; if (!d) return '';
      const best = f.records && f.records[id] ? ` · best ${f.records[id]} kg` : '';
      return `<span class="fnote"><b style="color:${A.RARITY_COLOR[d.rarity] || '#cfe3ff'}">${esc(d.name)}</b><i>×${n} · ${esc(d.rarity)}${best}</i></span>`;
    }).filter(Boolean);
    const herbRows = Object.entries(f.herbs || {}).map(([id, n]) => {
      const d = Object.values(A.FORAGE).find((x) => x.id === id); if (!d) return '';
      return `<span class="fnote"><b style="color:${d.color}">${esc(d.name)}</b><i>×${n}</i></span>`;
    }).filter(Boolean);
    const totalFish = Object.values(f.fish || {}).reduce((a, b) => a + b, 0);
    const totalHerbs = Object.values(f.herbs || {}).reduce((a, b) => a + b, 0);
    const bl = me && me.blessing;
    const blessLine = bl
      ? `<div class="fn-title">Blessing</div><div class="fn-list"><span class="fnote"><b style="color:#ffd36e">${esc(bl.name)}</b><i>${esc(bl.desc)} · ${Math.max(1, Math.ceil((bl.until - nowMs) / 60000))} min left</i></span></div>`
      : '';
    return `<div class="journal-section"><h3>Field notes <span>${totalFish} fish · ${totalHerbs} herbs · ${f.chests || 0} chests · ${f.digs || 0} relics · ${f.shrines || 0} offerings · ${f.bounties || 0} bounties</span></h3>` +
      `<div class="field-notes">` +
      (fishRows.length
        ? `<div class="fn-title">Catch log</div><div class="fn-list">${fishRows.join('')}</div>`
        : `<div class="journal-empty">No fish yet. Find a shimmering pool in Glasswater Marsh, Gloamcap Hollow, Tideglass Shore, the Verdant pond, Thornmoor, Emberleaf Wilds, the geode pools of Prism Basin, the brine pools of the Bonereach, the high tarns of Galewatch Heights or the black pools of Whisperfen, then press <b>F</b> to cast and <b>F</b> again when you see <b>Bite!</b></div>`) +
      (herbRows.length ? `<div class="fn-title">Satchel</div><div class="fn-list">${herbRows.join('')}</div>` : '') +
      blessLine +
      `<div class="journal-empty">Gather glowing patches for herbs, open golden <b>Tide Chests</b>, dig <b>Relic Mounds</b> for trinkets and leave an offering at a zone <b>shrine</b> for a 5-minute blessing. New fish species and new size records pay a bonus.</div>` +
      `</div></div>`;
  }
  openQuestDialog(npc) {
    const me = this.state.me; if (!me || me.dead) return;
    this.openModal('quest');
    const active = Q.activeQuests(me).filter(({ quest }) => quest.giver === npc.id);
    const avail = Q.availableQuests(me).filter((q) => q.giver === npc.id);
    const locked = Q.QUESTS.filter((q) => q.giver === npc.id && ['locked-level', 'locked-quest'].includes(Q.questStatus(q, me)));
    const card = this.el.questModal.querySelector('.modal-card');
    if (card) card.style.setProperty('--accent', npc.color || '#ffd67e');
    this.el.questEyebrow.textContent = npc.title || 'WAYFARER';
    this.el.questTitle.textContent = npc.name;
    let html = `<div class="qd-head"><div class="qd-portrait"><canvas width="100" height="100" data-npc-form="${npc.form}"></canvas></div><div class="qd-intro">“${esc(npc.line)}”</div></div>`;
    for (const { quest, run } of active) {
      const step = quest.steps[run.step]; const stt = Q.stepStatus(step, run);
      const canTurn = step.type === 'talk' && step.npc === npc.id;
      html += `<div class="qd-quest ${canTurn ? 'turnin' : ''}"><div class="qd-row"><span class="jq-ico">${esc(quest.icon || '✦')}</span><span class="qd-qname">${esc(quest.name)}</span><span class="qd-status ${canTurn ? 'ready' : ''}">${canTurn ? 'Ready to turn in' : `Stage ${run.step + 1}/${quest.steps.length}`}</span></div><div class="qd-text">${esc(canTurn ? quest.turnInLine : quest.progressLine)}</div><div class="qd-text" style="color:#fff0cc"><b>Objective:</b> ${esc(stt.text)}${stt.sub ? ` — <span style="color:#ffd48a">${esc(stt.sub)}</span>` : ''}</div>${this.rewardsHtml(quest)}${canTurn ? `<div class="qd-actions"><button type="button" class="btn gold" data-action="talk" data-npc="${esc(npc.id)}">Complete “${esc(quest.name)}”</button></div>` : ''}</div>`;
    }
    for (const q of avail) {
      html += `<div class="qd-quest"><div class="qd-row"><span class="jq-ico">${esc(q.icon || '✦')}</span><span class="qd-qname">${esc(q.name)}</span><span class="qd-status ready">New event</span></div><div class="qd-text">${esc(q.intro)}</div>${this.rewardsHtml(q)}<div class="qd-actions"><button type="button" class="btn gold" data-action="accept" data-id="${esc(q.id)}">Accept quest</button></div></div>`;
    }
    for (const q of locked) {
      const why = q.minLevel > me.level ? `Requires level ${q.minLevel}` : 'Finish ' + q.requires.map((r) => (Q.QUEST_BY_ID[r] ? Q.QUEST_BY_ID[r].name : r)).join(', ') + ' first';
      html += `<div class="qd-locked"><b>${esc(q.name)}</b> — ${esc(why)}</div>`;
    }
    let actions = '';
    if (npc.role === 'evolve') actions += `<button type="button" class="btn ghost" data-action="ascend">${icon('crown')} Ascension</button>`;
    actions += `<button type="button" class="btn ghost" data-close="quest">Close</button>`;
    this.el.questBody.innerHTML = html;
    this.el.questActions.innerHTML = actions;
    this.el.questBody.querySelectorAll('canvas[data-npc-form]').forEach((c) => this.registerCanvas(c, Number(c.dataset.npcForm), 'idle', 1, 0));
  }
  maybeOpenChoice() {
    const st = this.state, me = st.me; if (!me || !st.joined || me.dead) return;
    const pick = Q.activeQuests(me).find(({ quest, run }) => { const s = quest.steps[run.step]; return s && s.type === 'choice'; });
    if (pick) {
      const sig = `${pick.quest.id}|${pick.run.step}|${pick.run.startedAt}`;
      if (st.modal !== 'choice' || this._choiceSig !== sig) this.openChoiceModal(pick.quest, pick.run, sig);
    } else if (st.modal === 'choice') { this.closeModals(); }
  }
  openChoiceModal(quest, run, sig) {
    this.openModal('choice'); this._choiceSig = sig;
    const step = quest.steps[run.step];
    this.el.choiceTitle.textContent = quest.name;
    this.el.choiceEyebrow.textContent = `${String(quest.chapter || '').toUpperCase()} · DECISION`;
    this.el.choiceBody.textContent = step.prompt || 'Choose your path.';
    this.el.choiceOptions.innerHTML = (step.choices || []).map((c, i) => {
      const b = c.bonus || {}, parts = [];
      if (b.xp) parts.push(`+${b.xp} XP`); if (b.jobXp) parts.push(`+${b.jobXp} Job XP`); if (b.credits) parts.push(`+${b.credits} credits`);
      return `<button type="button" class="choice-btn" data-qid="${esc(quest.id)}" data-choice="${esc(c.id)}"><span class="cb-mark">${String.fromCharCode(65 + i)}</span><span class="cb-main"><span class="cb-label">${esc(c.label)}</span>${parts.length ? `<span class="cb-bonus">Bonus: ${esc(parts.join(' · '))}</span>` : ''}</span></button>`;
    }).join('');
  }
  renderQuestTracker(me) {
    const list = Q.activeQuests(me);
    const panel = this.el.questPanel;
    if (!list.length) {
      if (this._questSig !== '') { this._questSig = ''; this.el.questList.innerHTML = ''; panel.classList.add('hidden'); this.el.questCount.textContent = '0 active'; }
      return;
    }
    let sig = '';
    const html = list.map(({ quest, run }) => {
      const step = quest.steps[run.step]; const stt = Q.stepStatus(step, run);
      sig += `${quest.id}:${run.step}:${(run.lit || []).join(',')}:${stt.sub}:${run.wards || 0}:${run.active || 0}|`;
      const prog = stt.progress != null ? `<div class="qi-bar"><div style="width:${pct(stt.progress)}"></div></div>` : '';
      return `<div class="quest-item"><div class="qi-top"><span class="qi-icon">${esc(quest.icon || '✦')}</span><span class="qi-name">${esc(quest.name)}</span><span class="qi-chapter">${esc(quest.chapter)}</span></div><div class="qi-obj">${esc(stt.text)}</div>${stt.sub ? `<div class="qi-sub">${esc(stt.sub)}</div>` : ''}${prog}</div>`;
    }).join('');
    if (sig !== this._questSig) {
      this._questSig = sig;
      this.el.questList.innerHTML = html;
      this.el.questCount.textContent = `${list.length} active`;
      panel.classList.remove('hidden');
    }
  }

  openEvolve() {
    const me = this.state.me; if (!me || me.dead) return;
    this.openModal('evolve');
    this.renderEvolveModal();
  }

  localPos() {
    const st = this.state, me = st.me; if (!me) return { x: 0, y: 0 };
    const p = st.players && st.players.get(me.id);
    return p ? { x: p.x, y: p.y } : { x: me.x, y: me.y };
  }
  ascendInfo() {
    const me = this.state.me; if (!me) return null;
    const cls = G.CLASS_BY_ID[me.cls] || G.CLASSES[0];
    const maxTier = cls.tiers.length;
    const tier = me.tier, pos = this.localPos();
    const near = Math.hypot(pos.x - G.EVOLVE_NPC.x, pos.y - G.EVOLVE_NPC.y) <= 5.2;
    if (tier >= maxTier) return { me, cls, tier, maxTier, near, allMet: true, canAscend: false, req: null, next: null };
    const req = G.PROGRESSION.evolveReqs[tier];
    const allMet = me.level >= req.level && me.jobLevel >= req.job && me.credits >= req.credits;
    return { me, cls, tier, maxTier, near, allMet, canAscend: allMet && near, req, next: cls.tiers[tier] };
  }

  refreshAscend() {
    const info = this.ascendInfo(); if (!info) return;
    const { me, cls, tier, maxTier, near, allMet, req, next } = info;
    this.ascendState = { allMet, near, canAscend: allMet && near, tier, maxTier };
    this.el.ascendCount.textContent = `${ROMAN[tier - 1]} / ${ROMAN[maxTier - 1]}`;
    this.el.ascendChain.innerHTML = cls.tiers.map((t, i) =>
      `<span class="ac-step ${i < tier - 1 ? 'done' : i === tier - 1 ? 'active' : ''}">${ROMAN[i]} · ${esc(t.name)}</span>`
    ).join('<span class="ac-arrow">→</span>');
    if (tier >= maxTier) {
      this.el.ascendReqs.innerHTML = `<div class="req-row met"><span class="req-mark">✓</span>Final form achieved<span class="req-val req-sub">Ascended</span></div>`;
      this.el.ascendBtn.classList.remove('ready'); this.el.ascendBtn.disabled = true;
      this.el.ascendBtn.innerHTML = `${icon('crown')}<span>Ascended — Final Form</span>`;
      return;
    }
    const row = (label, met, val) => `<div class="req-row ${met ? 'met' : ''}"><span class="req-mark">${met ? '✓' : ''}</span>${label}<span class="req-val">${val}</span></div>`;
    this.el.ascendReqs.innerHTML =
      row('Level', me.level >= req.level, `${me.level} / ${req.level}`) +
      row('Job level', me.jobLevel >= req.job, `${me.jobLevel} / ${req.job}`) +
      row('Credits', me.credits >= req.credits, `${me.credits} / ${req.credits}`) +
      `<div class="req-row ${near ? 'met' : ''}"><span class="req-mark">${near ? '✓' : ''}</span>Fate Weaver Lyra<span class="req-val req-sub">${near ? 'Beside you' : 'Nexus Haven'}</span></div>`;
    this.el.ascendBtn.disabled = false;
    if (allMet && near) {
      this.el.ascendBtn.classList.add('ready');
      this.el.ascendBtn.innerHTML = `${icon('crown')}<span>Ascend to ${esc(next.name)}</span><kbd>E</kbd>`;
    } else if (allMet) {
      this.el.ascendBtn.classList.remove('ready');
      this.el.ascendBtn.innerHTML = `${icon('crown')}<span>Meet Lyra in Nexus Haven</span><kbd>E</kbd>`;
    } else {
      this.el.ascendBtn.classList.remove('ready');
      this.el.ascendBtn.innerHTML = `${icon('crown')}<span>Ascend to ${esc(next.name)}</span><kbd>E</kbd>`;
    }
  }

  renderEvolveModal() {
    const st = this.state, me = st.me; if (!me) return;
    const info = this.ascendInfo(); if (!info) return;
    const { cls, tier, near, allMet, req, next, maxTier } = info;
    const cur = cls.tiers[tier - 1];
    const card = this.el.evolveModal.querySelector('.modal-card');
    card.style.setProperty('--accent', cls.color);
    const formHtml = (ti, t, clsName, form, extraClass, former) => `<div class="evo-form ${extraClass}" style="--accent:${cls.color}">
        <div class="ef-former">${former}</div>
        <canvas width="100" height="100" data-evo-form="${form}"></canvas>
        <div class="ef-tier">Tier ${ROMAN[t - 1]} · ${esc(clsName)}</div>
        <div class="ef-name">${esc(ti.name)}</div>
        <div class="ef-title">${esc(ti.title)}</div>
      </div>`;
    const chain = cls.tiers.map((t, i) => {
      const cls2 = i < tier - 1 ? 'done' : i === tier - 1 ? 'active' : (i === tier ? 'next' : '');
      return `<span class="ec-step ${cls2}">${ROMAN[i]} · ${esc(t.name)}</span>`;
    }).join('<span class="ec-arrow">›</span>');

    if (tier >= maxTier) {
      this.el.evolveBody.innerHTML = `
        <div class="evo-duel" style="grid-template-columns:1fr">
          ${formHtml(cur, maxTier, tier === 3 ? 'Ascended' : 'Super', G.heroForm(cls.id, maxTier), 'final', 'Final form')}
        </div>
        <div class="evo-chain">${chain}</div>
        <div class="evo-new" style="--accent:${cls.color}">${icon('crown')}<div><b>You stand at the summit of your path.</b> ${esc(me.name)} has become ${esc(cur.name)}, ${esc(cur.title)}. Fate Weaver Lyra smiles: “There are other stories to write, wayfarer.”</div></div>`;
      this.el.evolveActions.innerHTML = `<span class="evo-note ok">No further ascension exists for this class.</span><button class="btn gold" data-close="evolve">Keep playing</button>`;
    } else {
      const curOkClass = 'current';
      const nextSkills = cls.skills.filter((s) => s.unlockTier === tier);
      if (!nextSkills.length) nextSkills.push(cls.skills[cls.skills.length - 1]);
      const reqCard = (label, met, val, sub) => `<div class="evo-req ${met ? 'met' : ''}"><span class="er-label">${label}</span><span class="er-val">${val}</span>${sub || ''}</div>`;
      this.el.evolveBody.innerHTML = `
        <div class="evo-duel">
          ${formHtml(cur, tier, tier === 1 ? 'Base' : tier === 2 ? 'Evolved' : 'Ascended', G.heroForm(cls.id, tier), curOkClass, 'Current form')}
          <div class="evo-arrow">⟶</div>
          ${formHtml(next, tier + 1, 'Evolution', G.heroForm(cls.id, tier + 1), 'next', 'Next form')}
        </div>
        <div class="evo-chain">${chain}</div>
        <div class="evo-section-label">Requirements for ascension</div>
        <div class="evo-reqs">
          ${reqCard('Hero level', me.level >= req.level, `${me.level} <small>/ ${req.level}</small>`)}
          ${reqCard('Job level', me.jobLevel >= req.job, `${me.jobLevel} <small>/ ${req.job}</small>`)}
          ${reqCard('Credits', me.credits >= req.credits, `${me.credits} <small>/ ${req.credits}</small>`)}
        </div>
        ${nextSkills.map((nextSkill) => `<div class="evo-new" style="--accent:${cls.color}">${icon(nextSkill.glyph)}<div><b>${esc(nextSkill.name)}</b> unlocks with this form — ${esc(nextSkill.desc)} <span style="color:#8fe6ff">(Aether ${nextSkill.mana}, cooldown ${nextSkill.cooldown}s)</span></div></div>`).join('')}`;
      let note = '', actions = '';
      if (!allMet) {
        note = `<span class="evo-note">${esc(me.name)}, you are not ready yet. Grow stronger and return to Lyra.</span>`;
        actions = `${note}<button class="btn ghost" data-close="evolve">Close</button>`;
      } else if (!near) {
        note = `<span class="evo-note ok">You meet every requirement. Go to Fate Weaver Lyra in Nexus Haven (gold ✦ on your map).</span>`;
        actions = `${note}<button class="btn ghost" data-close="evolve">Not yet</button><button class="btn gold" data-action="travel">Walk to Lyra</button>`;
      } else {
        note = `<span class="evo-note ok">Lyra holds out her hand: “Ready to become ${esc(next.name)}?”</span>`;
        actions = `${note}<button class="btn ghost" data-close="evolve">Not yet</button><button class="btn gold" data-action="evolve">${icon('crown')} Ascend to ${esc(next.name)}</button>`;
      }
      this.el.evolveActions.innerHTML = actions;
    }
    this.el.evolveBody.querySelectorAll('canvas[data-evo-form]').forEach((c, i) => {
      this.registerCanvas(c, Number(c.dataset.evoForm), 'walk', 5, i * 0.9);
    });
  }

  // ------------------------------------------------------------------ per-frame HUD
  set(key, val, fn) { if (this._cache[key] !== val) { this._cache[key] = val; fn(val); } }

  tick(now, renderer) {
    this.tickSprites(now);
    const st = this.state, me = st.me;
    if (!st.joined || !me) return;
    this.tickHud(now, st.now());
    if (renderer && now - this._miniAt > 100) { this._miniAt = now; renderer.drawMinimap(this.el.minimap, st); }
  }

  tickHud(now, serverNow) {
    const st = this.state, me = st.me, el = this.el;
    const cls = G.CLASS_BY_ID[me.cls] || G.CLASSES[0];
    // portrait / identity
    const form = G.heroForm(me.cls, me.tier);
    if (this.portraitSprite && this.portraitSprite.form !== form) {
      this.portraitSprite.form = form; this.el.playerCard.style.setProperty('--accent', cls.color);
    }
    this.set('name', me.name, (v) => { el.meName.textContent = v; });
    this.set('lvl', String(me.level), (v) => { el.meLevelBadge.textContent = v; });
    this.set('job', 'JOB ' + me.jobLevel + '/' + G.PROGRESSION.maxJob, (v) => { el.meJob.textContent = v; });
    this.set('class', me.tierName + '|' + me.tierTitle, () => { el.meTitle.textContent = `${me.tierName} · ${me.tierTitle}`; });
    // bars
    this.set('hp', me.hp + '/' + me.maxHp, () => {
      el.hpFill.style.width = pct(me.hp / Math.max(1, me.maxHp));
      el.hpText.textContent = `${Math.round(me.hp)} / ${me.maxHp}`;
    });
    this.set('sp', me.sp + '/' + me.maxSp, () => {
      el.spFill.style.width = pct(me.sp / Math.max(1, me.maxSp));
      el.spText.textContent = `${Math.round(me.sp)} / ${me.maxSp}`;
    });
    const xpP = me.xpNext > 0 ? me.xp / me.xpNext : 1;
    this.set('xp', me.xp + '/' + me.xpNext, () => { el.xpFill.style.width = pct(xpP); el.xpFill.title = `Experience ${me.xp} / ${me.xpNext || 'MAX'}`; });
    const jpP = me.jobXpNext > 0 ? me.jobXp / me.jobXpNext : 1;
    this.set('jxp', me.jobXp + '/' + me.jobXpNext, () => { el.jxpFill.style.width = pct(jpP); el.jxpFill.title = `Job experience ${me.jobXp} / ${me.jobXpNext || 'MAX'}`; });
    this.set('credits', String(me.credits), (v) => { el.meCredits.textContent = v; });
    this.set('flasks', String(me.flasks), (v) => { el.meFlasks.textContent = v; el.flaskCount.textContent = v; });
    this.set('shards', String(me.shards || 0), (v) => { if (el.meShards) el.meShards.textContent = v; });
    this.set('online', String(st.online || 1), (v) => { el.onlineCount.textContent = v; });

    // hotbar
    const pending = st.pendingSkill;
    for (let i = 0; i < 4; i++) {
      const btn = this.slotEls && this.slotEls[i]; if (!btn) continue;
      const sk = cls.skills[i]; if (!sk) continue;
      const s = this._slotState[i] || (this._slotState[i] = {});
      const locked = sk.unlockTier > me.tier - 1;
      const rem = Math.max(0, (me.cd[i + 1] || 0) - serverNow);
      const cooling = !locked && rem > 0;
      const cdText = cooling ? String(Math.ceil(rem / 1000)) : '';
      const isPending = !locked && pending && pending.slot === i + 1 && pending.targetId === st.targetId;
      const noSp = me.sp < sk.mana;
      const lockText = `Tier ${ROMAN[sk.unlockTier]}`;
      if (s.locked !== locked) { s.locked = locked; btn.classList.toggle('locked', locked); }
      if (s.cooling !== cooling) { s.cooling = cooling; btn.classList.toggle('cooling', cooling); }
      if (s.cd !== cdText) { s.cd = cdText; const c = btn.querySelector('.slot-cd'); if (c) c.textContent = cdText; }
      if (s.pending !== isPending) { s.pending = isPending; btn.classList.toggle('pending', isPending); }
      if (s.noSp !== noSp) { s.noSp = noSp; btn.classList.toggle('no-sp', noSp); }
      if (s.lockText !== lockText) { s.lockText = lockText; const n = btn.querySelector('.lock-note'); if (n) n.textContent = lockText; }
    }
    // basic + flask
    const remBasic = Math.max(0, (me.cd[0] || 0) - serverNow);
    this.set('basicCool', remBasic > 0 ? '1' : '0', () => el.slotBasic.classList.toggle('cooling', remBasic > 0));
    const remFlask = Math.max(0, (me.flaskReadyAt || 0) - serverNow);
    const flaskCooling = remFlask > 0;
    const flaskText = flaskCooling ? (remFlask >= 10000 ? String(Math.ceil(remFlask / 1000)) : (remFlask / 1000).toFixed(1)) : '';
    this.set('flaskCool', flaskCooling ? flaskText : '', () => {
      el.slotFlask.classList.toggle('cooling', flaskCooling);
      el.flaskCd.textContent = flaskText;
    });

    // target frame
    const id = st.targetId;
    const m = id && st.monsters ? st.monsters.get(id) : null;
    if (!m) {
      if (!el.targetFrame.classList.contains('hidden')) el.targetFrame.classList.add('hidden');
      this._tgtSig = null;
    } else {
      el.targetFrame.classList.remove('hidden');
      const def = G.MONSTERS[m.k] || {};
      const zone = G.ZONE_BY_ID[G.zoneAt(m.x, m.y)];
      const sig = `${id}|${m.h}|${m.m}|${m.n || ''}|${m.w || 0}|${m.rf || 0}|${m.rw || 0}|${m.rl || 0}`;
      if (this._tgtSig !== sig) {
        this._tgtSig = sig;
        el.targetName.textContent = m.n || def.name || m.k;
        el.targetLevel.textContent = `Lv ${m.rl || def.level || '?'}${def.boss ? ' · Boss' : m.rf ? ` · Rift W${m.rw || 1}` : m.e ? ' · Champion' : ''}${m.w ? ' · Warded' : ''}`;
        el.targetFill.style.width = pct(m.h / Math.max(1, m.m));
        el.targetText.textContent = `${m.h} / ${m.m}`;
        el.targetSub.textContent = zone ? zone.name : '';
      }
    }

    // boss bar
    const b = st.boss;
    if (!b) { if (!el.bossBar.classList.contains('hidden')) el.bossBar.classList.add('hidden'); }
    else {
      el.bossBar.classList.remove('hidden');
      let sig, fillP, label;
      if (!b.alive) {
        const rem = Math.max(0, (b.respawnAt || 0) - serverNow);
        sig = 'd' + Math.ceil(rem / 1000);
        fillP = pct(1 - rem / G.BOSS.respawnMs);
        label = `Returns in ${fmtTime(rem)}`;
      } else {
        sig = 'a' + b.hp + '/' + b.maxHp;
        fillP = pct(b.hp / Math.max(1, b.maxHp));
        label = `${Math.round(b.hp)} / ${b.maxHp}  ·  ${Math.round(b.hp / Math.max(1, b.maxHp) * 100)}%`;
      }
      if (this._bossSig !== sig) {
        this._bossSig = sig;
        el.bossBar.classList.toggle('dead', !b.alive);
        el.bossFill.style.width = fillP;
        el.bossText.textContent = label;
      }
      const sub = `Umbral Chasm · Lv ${G.MONSTERS[G.BOSS.type].level}${me.rift && me.rift.heroic ? ' · Heroic' : ''}`;
      if (el.bossSub.textContent !== sub) el.bossSub.textContent = sub;
    }

    // zone + minimap caption + ascension + context hints (throttled)
    const local = st.players && st.players.get(me.id);
    if (local) {
      const zid = G.zoneAt(local.x, local.y);
      if (zid !== this._zoneId) { this._zoneId = zid; this.applyZone(zid, true); this.audio.tone(660, 0.18, 'sine', 0.06, 880); }
      if (now - this._ascAt > 160) {
        this._ascAt = now;
        const cx = Math.round(local.x), cy = Math.round(local.y);
        const coordSig = cx + ',' + cy;
        if (this._coordSig !== coordSig) { this._coordSig = coordSig; el.mapCoords.textContent = `${cx}, ${cy}`; }
        // ascension refresh
        const info = this.ascendInfo();
        if (info) {
          const sig = `${info.tier}|${me.level}|${me.jobLevel}|${me.credits}|${info.near ? 1 : 0}`;
          if (sig !== this._ascSig) { this._ascSig = sig; this.refreshAscend(); if (st.modal === 'evolve') this.renderEvolveModal(); }
        }
      }
    }
    const nearEvolve = this.ascendState.near, canAsc = this.ascendState.canAscend, tier = me.tier;
    let ctxHtml = '';
    if (!me.dead) {
      if (pending && !canAsc) ctxHtml = '';
      if (nearEvolve && tier < (this.ascendState.maxTier || 3)) {
        ctxHtml = canAsc
          ? `${icon('crown')}<b>E</b> — Ascend with Fate Weaver Lyra`
          : `${icon('mark')}<b>E</b> — Speak with Fate Weaver Lyra`;
      } else if (st.hoverNpc) {
        const hn = G.NPCS.find((n) => n.id === st.hoverNpc);
        if (hn) {
          const qs = Q.npcQuestState(hn.id, me);
          const readyBounties = (me.bounties || []).filter((b) => b.done).length;
          const topic = hn.id === 'gate' ? 'the roads' : hn.id === 'frostwarden' ? 'Frostspire Reach' : hn.id === 'sunwarden' ? 'Solstice Wastes' : null;
          if (qs && qs.kind === 'turnin') ctxHtml = `${icon('quest')}Click or <b>F</b> — Turn in “${esc(qs.quest.name)}”`;
          else if (qs && qs.kind === 'available') ctxHtml = `${icon('quest')}Click or <b>F</b> — New quest: “${esc(qs.quest.name)}”`;
          else if (qs && qs.kind === 'active') ctxHtml = `${icon('quest')}Click or <b>F</b> — Talk about “${esc(qs.quest.name)}”`;
          else if (hn.role === 'bounty') ctxHtml = `${icon('quest')}Click or <b>F</b> — Bounty board${readyBounties ? ` (${readyBounties} ready)` : ''}`;
          else if (hn.role === 'rift') ctxHtml = `${icon('rift')}Click or <b>F</b> — Endless Rift, Heroic Mode & Rift Cache`;
          else ctxHtml = `${icon('mark')}Click — Ask ${esc(hn.name)}${topic ? ' about ' + topic : ''}`;
        }
      }
    }
    // fishing prompt (cast or bite)
    const fishState = me.fishing ? me.fishing.state : '';
    if (this._fishState !== fishState) {
      this._fishState = fishState;
      el.fishingBar.classList.toggle('hidden', !fishState);
      el.fishingBar.classList.toggle('bite', fishState === 'bite');
      el.fishingBar.innerHTML = fishState === 'bite'
        ? `${icon('mark')}<b>Bite!</b> Press <kbd>F</kbd> or <kbd>Space</kbd> to reel it in!`
        : fishState === 'cast' ? `${icon('quest')}Fishing… wait for the bite. Move or press <kbd>Esc</kbd> to stop.` : '';
    }
    if (st.modal === 'gear') { const gs = this.gearSig(); if (gs !== this._gearSig) this.renderGear(); }
    if (st.modal === 'forge') { const fs = this.forgeSig(); if (fs !== this._forgeSig) this.renderForge(); }
    if (st.modal === 'bounty') {
      const bs = this.bountySig();
      if (bs !== this._bountySig) { const rook = G.NPCS.find((n) => n.id === 'bounty'); if (rook) this.openBountyDialog(rook); }
    }
    if (st.modal === 'rift') { const rs = this.riftSig(); if (rs !== this._riftSig) this.renderRiftModal(); }
    if (st.modal === 'party') { const ps = this.partyModalSig(); if (ps !== this._partySig) this.renderPartyModal(); }
    // event quests: tracker panel, choice window, context hint for nearby interactables
    this.maybeOpenChoice();
    this.renderQuestTracker(me);
    if (!me.dead && !ctxHtml) {
      const loc = this.localPos();
      const near = (st.events || []).filter((e) => e.act && e.i && Math.hypot(loc.x - e.x, loc.y - e.y) <= 3.2).sort((a, b) => Math.hypot(loc.x - a.x, loc.y - a.y) - Math.hypot(loc.x - b.x, loc.y - b.y))[0];
      if (near) {
        const lbl = near.act === 'collect'
          ? (near.k === 'fish' ? 'Fish here' : near.k === 'chest' ? 'Open Tide Chest' : near.k === 'dig' ? 'Dig: ' + (near.n || 'Relic Mound') : near.k === 'shrine' ? 'Offering: ' + (near.n || 'Shrine') : 'Gather: ' + (near.n || 'patch'))
          : 'Interact: ' + (near.n || 'Objective');
        ctxHtml = `${icon('quest')}<b>F</b> — ${esc(lbl)}`;
      }
    }
    this.set('ctx', ctxHtml, (v) => {
      el.contextHint.innerHTML = v;
      el.contextHint.classList.toggle('hidden', !v);
    });

    // party roster, invite prompt, Rift bar and Heroic chip
    const pr = me.party;
    const rv = pr ? (this.partyRosterView(me) || []) : [];
    let rosterSig = pr ? 'p' : '';
    if (pr) {
      for (const m of rv) rosterSig += `${m.id}|${m.name}|${m.cls}|${m.level}|${m.leader ? 1 : 0}|${Math.round(m.hp)}/${m.maxHp}|${m.zone}|`;
    }
    this.set('roster', rosterSig, () => {
      el.partyPanel.classList.toggle('hidden', !pr);
      if (!pr) { el.partyList.innerHTML = ''; return; }
      el.partyCount.textContent = `${rv.length} / ${pr.max}`;
      el.partyList.innerHTML = rv.map((m) => {
        const pcls = G.CLASS_BY_ID[m.cls] || G.CLASSES[0];
        const z = G.ZONE_BY_ID[m.zone];
        return `<div class="party-mini ${m.id === me.id ? 'self' : ''}"><span class="party-dot" style="background:${pcls.color}"></span><div class="pm-main"><div class="pm-top"><b>${esc(m.name)}</b>${m.leader ? '<span class="pm-leader">★</span>' : ''}<span>Lv ${m.level}${z ? ' · ' + esc(z.name) : ''}${m.dead ? ' · fallen' : ''}</span></div><div class="party-hp"><div style="width:${pct(m.maxHp ? m.hp / m.maxHp : 0)}"></div></div></div></div>`;
      }).join('');
    });
    const inv = me.partyInvite;
    this.set('pinv', inv ? inv.fromName : '', (v) => {
      el.partyInvite.classList.toggle('hidden', !v);
      if (v) el.partyInviteText.textContent = `${v} invites you to a party.`;
    });
    const rf = me.rift || {};
    let rbarSig = '', rWaveTxt = '', rSubTxt = '';
    if (rf.active) {
      rbarSig = `a${rf.wave}:${rf.left || 0}:${rf.best || 0}`;
      rWaveTxt = `Wave ${rf.wave}`;
      rSubTxt = `${rf.left || 0} creature${(rf.left || 0) === 1 ? '' : 's'} left · Best wave ${rf.best || 0}`;
    } else if (rf.nextAt && rf.nextAt > serverNow - 600) {
      const secs = Math.max(0, Math.ceil((rf.nextAt - serverNow) / 1000));
      rbarSig = `w${rf.wave}:${secs}:${rf.best || 0}`;
      rWaveTxt = `Wave ${(rf.wave || 0) + 1}`;
      rSubTxt = `Next wave in ${secs}s · Best wave ${rf.best || 0}`;
    }
    this.set('riftbar', rbarSig, () => {
      el.riftBar.classList.toggle('hidden', !rbarSig);
      if (rbarSig) { el.riftWave.textContent = rWaveTxt; el.riftSub.textContent = rSubTxt; }
    });
    this.set('heroic', rf.heroic ? '1' : '0', () => el.meHeroic.classList.toggle('hidden', !rf.heroic));

    // death overlay
    const dead = !!me.dead;
    if (dead !== this._deadShown) {
      this._deadShown = dead;
      el.deathOverlay.classList.toggle('hidden', !dead);
      if (dead) { el.contextHint.classList.add('hidden'); this.hideTooltip(); }
    }
    if (dead) {
      const rem = Math.max(0, (me.respawnAt || 0) - serverNow);
      const sec = Math.ceil(rem / 1000);
      this.set('respawn', String(sec), (v) => { el.respawnCount.textContent = v; });
    }
  }
}
