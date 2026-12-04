"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var pad_mode_exports = {};
__export(pad_mode_exports, {
  default: () => pad_mode_default,
  padMode: () => padMode
});
module.exports = __toCommonJS(pad_mode_exports);
const HASH_PREFIX = "#rev/";
const parseRevFromHash = /* @__PURE__ */ __name((hash) => {
  if (!hash || hash.length < 2) return null;
  if (hash.startsWith(HASH_PREFIX)) {
    const rest = hash.slice(HASH_PREFIX.length);
    if (rest === "latest") return -1;
    const n = Number(rest);
    return Number.isInteger(n) && n >= 0 ? n : null;
  }
  if (/^#\d+$/.test(hash)) return Number(hash.slice(1));
  return null;
}, "parseRevFromHash");
const buildOuterHash = /* @__PURE__ */ __name((rev) => rev == null || rev < 0 ? `${HASH_PREFIX}latest` : `${HASH_PREFIX}${rev}`, "buildOuterHash");
class PadModeController {
  static {
    __name(this, "PadModeController");
  }
  mode = "live";
  iframe = null;
  banner;
  mount;
  revLabel;
  dateLabel;
  padId;
  innerHashChangeHandler = null;
  revObserver = null;
  // Watches the embedded slider's #ui-slider-bar so saved revisions added live
  // (NEW_SAVEDREV from a collaborator while we're in history mode) get mirrored
  // onto the outer slider — clientVars only carries the entry-time snapshot.
  savedRevObserver = null;
  syncingHash = false;
  // History-mode bridges — populated on enter, torn down on exit.
  exportSnapshot = null;
  usersSnapshot = null;
  chatHeaderSnapshot = null;
  chatHeaderEl = null;
  // Every listener we attach to an outer Settings / history control is
  // tracked here so teardownBridges() can remove them all in one pass.
  outerControlListeners = [];
  constructor() {
    this.banner = document.getElementById("history-banner");
    this.mount = document.getElementById("history-frame-mount");
    this.revLabel = document.getElementById("history-banner-rev");
    this.dateLabel = document.getElementById("history-banner-date");
    const parts = window.location.pathname.split("/").filter(Boolean);
    this.padId = decodeURIComponent(parts[parts.length - 1] || "");
    document.getElementById("history-banner-return").addEventListener("click", () => {
      this.exitHistory();
    });
    window.addEventListener("hashchange", () => {
      this.onOuterHashChange();
    });
    window.addEventListener("popstate", () => {
      this.onOuterHashChange();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && this.mode === "history") this.exitHistory();
    });
  }
  // Called once after pad.init() so an initial #rev/N (or legacy #NN) on
  // page load enters history mode without an extra round-trip.
  bootstrapFromHash() {
    this.localizeControls();
    const rev = parseRevFromHash(window.location.hash);
    if (rev != null) this.enterHistory(rev);
  }
  // The icon buttons have no text content; we set their `title` (hover
  // tooltip) and `aria-label` (screen reader name) from html10n once it
  // has loaded. Re-runs on the html10n `localized` event so language
  // switches at runtime stay in sync.
  localizeControls() {
    const html10n = window.html10n;
    if (!html10n || typeof html10n.get !== "function") return;
    const apply = /* @__PURE__ */ __name(() => {
      const setLabel = /* @__PURE__ */ __name((id, key) => {
        const el = document.getElementById(id);
        if (!el) return;
        const txt = html10n.get(key);
        if (!txt) return;
        el.setAttribute("title", txt);
        el.setAttribute("aria-label", txt);
      }, "setLabel");
      setLabel("history-playpause", "timeslider.playPause");
      setLabel("history-leftstep", "timeslider.backRevision");
      setLabel("history-rightstep", "timeslider.forwardRevision");
      setLabel("history-slider-input", "pad.historyMode.sliderLabel");
      const ctrl = document.getElementById("history-controls");
      const ctrlLabel = html10n.get("pad.historyMode.controlsLabel");
      if (ctrl && ctrlLabel) ctrl.setAttribute("aria-label", ctrlLabel);
      const followInput = document.getElementById("history-options-followContents");
      const followLabel = document.querySelector(".history-follow-toggle");
      const updateFollowLabel = /* @__PURE__ */ __name(() => {
        if (!followLabel) return;
        const key = followInput && followInput.checked ? "pad.historyMode.followOn" : "pad.historyMode.followOff";
        const txt = html10n.get(key);
        if (!txt) return;
        followLabel.setAttribute("title", txt);
        followLabel.setAttribute("aria-label", txt);
      }, "updateFollowLabel");
      updateFollowLabel();
      if (followInput && !followInput._padModeFollowBound) {
        followInput.addEventListener("change", updateFollowLabel);
        followInput._padModeFollowBound = true;
      }
    }, "apply");
    apply();
    if (typeof html10n.bind === "function") {
      html10n.bind("localized", apply);
    }
  }
  getMode() {
    return this.mode;
  }
  enterHistory(rev = null) {
    if (this.mode === "history") {
      if (rev != null && this.iframe) this.setInnerRevision(rev);
      return;
    }
    this.mode = "history";
    document.body.classList.add("history-mode");
    this.banner.removeAttribute("hidden");
    this.mount.removeAttribute("hidden");
    const ctrl = document.getElementById("history-controls");
    if (ctrl) ctrl.removeAttribute("hidden");
    const desiredHash = buildOuterHash(rev);
    if (window.location.hash !== desiredHash) {
      this.syncingHash = true;
      try {
        history.pushState(null, "", `${window.location.pathname}${desiredHash}`);
      } finally {
        this.syncingHash = false;
      }
    }
    this.mountIframe(rev);
  }
  exitHistory() {
    if (this.mode === "live") return;
    this.mode = "live";
    this.teardownBridges();
    this.unmountIframe();
    this.banner.setAttribute("hidden", "");
    this.mount.setAttribute("hidden", "");
    const ctrl = document.getElementById("history-controls");
    if (ctrl) ctrl.setAttribute("hidden", "");
    document.body.classList.remove("history-mode");
    if (window.location.hash) {
      this.syncingHash = true;
      try {
        history.replaceState(null, "", window.location.pathname);
      } finally {
        this.syncingHash = false;
      }
    }
    this.revLabel.textContent = "";
    this.dateLabel.textContent = "";
    const stars = document.getElementById("history-slider-stars");
    if (stars) {
      stars.replaceChildren();
      stars.dataset.sig = "";
    }
  }
  // Restore everything entry-time we stashed: chat message visibility, the
  // chat replay header, the live users-panel HTML, original export hrefs,
  // and any DOM listeners we attached to outer Settings controls.
  teardownBridges() {
    document.querySelectorAll("#chattext > p[data-timestamp]").forEach((p) => {
      p.style.display = "";
    });
    if (this.chatHeaderEl) this.chatHeaderEl.remove();
    this.chatHeaderEl = null;
    this.chatHeaderSnapshot = null;
    if (this.usersSnapshot != null) {
      const tbl = document.getElementById("otheruserstable");
      if (tbl) tbl.innerHTML = this.usersSnapshot;
      this.usersSnapshot = null;
    }
    if (this.exportSnapshot) {
      this.exportSnapshot.forEach((href, anchor) => {
        anchor.setAttribute("href", href);
      });
      this.exportSnapshot = null;
    }
    this.outerControlListeners.forEach(({ el, type, fn }) => el.removeEventListener(type, fn));
    this.outerControlListeners = [];
  }
  // Attach a listener to an outer control and register it for teardown on
  // exit. No-ops if the element is missing so callers can stay terse.
  bindOuter(el, type, fn) {
    if (!el) return;
    el.addEventListener(type, fn);
    this.outerControlListeners.push({ el, type, fn });
  }
  mountIframe(rev) {
    const innerHash = rev == null || rev < 0 ? "" : `#${rev}`;
    const src = `${encodeURIComponent(this.padId)}/timeslider?embed=1${innerHash}`;
    const iframe = document.createElement("iframe");
    iframe.id = "history-frame";
    iframe.title = "Pad history viewer";
    iframe.src = src;
    iframe.addEventListener("load", () => {
      this.attachInnerBridges(iframe);
    });
    this.mount.appendChild(iframe);
    this.iframe = iframe;
  }
  unmountIframe() {
    if (this.revObserver) {
      this.revObserver.disconnect();
      this.revObserver = null;
    }
    if (this.savedRevObserver) {
      this.savedRevObserver.disconnect();
      this.savedRevObserver = null;
    }
    if (this.iframe) {
      try {
        if (this.innerHashChangeHandler && this.iframe.contentWindow) {
          this.iframe.contentWindow.removeEventListener(
            "hashchange",
            this.innerHashChangeHandler
          );
        }
      } catch (_e) {
      }
      this.iframe.remove();
      this.iframe = null;
    }
    this.innerHashChangeHandler = null;
  }
  attachInnerBridges(iframe) {
    const win = iframe.contentWindow;
    const doc = iframe.contentDocument;
    if (!win || !doc) return;
    this.innerHashChangeHandler = () => {
      if (this.syncingHash) return;
      const innerHash = win.location.hash;
      const rev = innerHash.startsWith("#") ? Number(innerHash.slice(1)) : NaN;
      if (Number.isFinite(rev)) this.setOuterRev(rev);
    };
    win.addEventListener("hashchange", this.innerHashChangeHandler);
    const innerLabel = doc.getElementById("revision_label");
    const innerDate = doc.getElementById("revision_date");
    if (innerLabel || innerDate) {
      const sync = /* @__PURE__ */ __name(() => {
        if (innerLabel) this.revLabel.textContent = innerLabel.textContent || "";
        if (innerDate) this.dateLabel.textContent = innerDate.textContent || "";
      }, "sync");
      sync();
      this.revObserver = new MutationObserver(sync);
      if (innerLabel) {
        this.revObserver.observe(innerLabel, { childList: true, subtree: true, characterData: true });
      }
      if (innerDate) {
        this.revObserver.observe(innerDate, { childList: true, subtree: true, characterData: true });
      }
    }
    const inner = win;
    const registerHook = /* @__PURE__ */ __name(() => {
      const BS = inner.BroadcastSlider;
      if (!BS || typeof BS.onSlider !== "function") {
        win.requestAnimationFrame(registerHook);
        return;
      }
      BS.onSlider((revno) => {
        this.onRevChange(revno, win);
      });
      this.onRevChange(BS.getSliderPosition?.() ?? 0, win);
    }, "registerHook");
    registerHook();
    this.snapshotForHistory();
    this.wireSettingsBridges(win);
    this.wireHistoryControls(win);
  }
  // Bind the outer #history-controls (slider input + play/pause/step
  // buttons) as a remote control for the embedded timeslider's
  // BroadcastSlider. The inner slider DOM stays present (the embed CSS
  // hides it) so its existing drag/click handlers continue to work — the
  // outer controls just push state into the same BroadcastSlider via its
  // public methods.
  wireHistoryControls(innerWin) {
    const inner = innerWin;
    const sliderInput = document.getElementById("history-slider-input");
    const playBtn = document.getElementById("history-playpause");
    const leftStep = document.getElementById("history-leftstep");
    const rightStep = document.getElementById("history-rightstep");
    const timer = document.getElementById("history-timer");
    this.bindOuter(sliderInput, "input", () => {
      if (!sliderInput) return;
      const target = Math.max(0, Math.floor(Number(sliderInput.value) || 0));
      try {
        inner.BroadcastSlider?.setSliderPosition?.(target);
      } catch (_e) {
      }
    });
    this.bindOuter(playBtn, "click", () => {
      try {
        inner.BroadcastSlider?.playpause?.();
      } catch (_e) {
      }
    });
    this.bindOuter(leftStep, "click", () => {
      try {
        innerWin.document.getElementById("leftstep")?.click();
      } catch (_e) {
      }
    });
    this.bindOuter(rightStep, "click", () => {
      try {
        innerWin.document.getElementById("rightstep")?.click();
      } catch (_e) {
      }
    });
    const sync = /* @__PURE__ */ __name((revno) => {
      const max = inner.BroadcastSlider?.getSliderLength?.();
      if (sliderInput && typeof max === "number" && Number(sliderInput.max) !== max) {
        sliderInput.max = String(max);
      }
      if (sliderInput && Number(sliderInput.value) !== revno) {
        sliderInput.value = String(revno);
      }
      if (timer) {
        const innerTimer = innerWin.document.getElementById("timer");
        if (innerTimer) timer.textContent = innerTimer.textContent || "";
      }
      if (playBtn) {
        const innerPlay = innerWin.document.getElementById("playpause_button_icon");
        const playing = !!innerPlay && innerPlay.classList.contains("pause");
        playBtn.classList.toggle("pause", playing);
        playBtn.setAttribute("aria-pressed", playing ? "true" : "false");
      }
      this.renderSavedRevisionStars(innerWin);
    }, "sync");
    const registerSync = /* @__PURE__ */ __name(() => {
      const BS = inner.BroadcastSlider;
      if (!BS || typeof BS.onSlider !== "function") {
        innerWin.requestAnimationFrame(registerSync);
        return;
      }
      BS.onSlider(sync);
      sync(BS.getSliderPosition?.() ?? 0);
      this.observeInnerSavedRevisions(innerWin);
    }, "registerSync");
    registerSync();
  }
  // Mirror the embedded timeslider's saved revisions onto the outer slider as
  // clickable star markers (issue #7946). The inner slider draws its own stars
  // on #ui-slider-bar, but that DOM is hidden in embed mode, so users only see
  // the outer #history-slider-input — which had no markers.
  //
  // The inner #ui-slider-bar .star elements are the live source of truth: the
  // timeslider keeps them current as NEW_SAVEDREV messages arrive (each carries
  // a `pos` attribute = revNum), whereas clientVars.savedRevisions is only the
  // entry-time snapshot. We read positions from those stars and pull labels
  // from the snapshot where available. A signature guard keeps this cheap when
  // sync() fires on every scrub; positions are percentage-based so they reflow
  // on resize for free.
  renderSavedRevisionStars(innerWin) {
    const inner = innerWin;
    const layer = document.getElementById("history-slider-stars");
    const sliderInput = document.getElementById("history-slider-input");
    if (!layer || !sliderInput || !innerWin.document) return;
    const max = Number(sliderInput.max) || 0;
    const revNums = Array.from(innerWin.document.querySelectorAll("#ui-slider-bar .star")).map((el) => Number(el.getAttribute("pos"))).filter((n) => Number.isFinite(n) && n >= 0 && (max === 0 ? n === 0 : n <= max));
    if (revNums.length === 0 || max < 0) {
      if (layer.childElementCount) layer.replaceChildren();
      layer.dataset.sig = "";
      return;
    }
    const labels = /* @__PURE__ */ new Map();
    const snapshot = inner.clientVars?.savedRevisions;
    if (Array.isArray(snapshot)) {
      for (const r of snapshot) {
        const n = Number(r && r.revNum);
        if (Number.isFinite(n) && r && typeof r.label === "string" && r.label) labels.set(n, r.label);
      }
    }
    const sig = `${max}:${[...revNums].sort((a, b) => a - b).join(",")}`;
    if (layer.dataset.sig === sig) return;
    layer.dataset.sig = sig;
    layer.replaceChildren();
    for (const revNum of revNums) {
      const frac = max === 0 ? 0 : revNum / max;
      const star = document.createElement("span");
      star.className = "history-star";
      star.style.left = `${(frac * 100).toFixed(4)}%`;
      star.title = labels.get(revNum) || `Revision ${revNum}`;
      star.addEventListener("click", () => {
        try {
          inner.BroadcastSlider?.setSliderPosition?.(revNum);
        } catch (_e) {
        }
      });
      layer.appendChild(star);
    }
  }
  // Re-render the outer markers whenever the embedded slider adds a star
  // (NEW_SAVEDREV). Observing the inner #ui-slider-bar covers saved revisions
  // created live while history mode is open, which sync()'s scrub-driven
  // callback would otherwise miss until the next slider move.
  observeInnerSavedRevisions(innerWin) {
    if (this.savedRevObserver) return;
    const bar = innerWin.document && innerWin.document.getElementById("ui-slider-bar");
    if (!bar) return;
    this.savedRevObserver = new MutationObserver(() => {
      this.renderSavedRevisionStars(innerWin);
    });
    this.savedRevObserver.observe(bar, { childList: true });
  }
  // Capture the live state we'll restore on exit: live chat message
  // visibility (just the timestamps — actual messages stay), live users
  // panel HTML, and current Export hrefs.
  snapshotForHistory() {
    if (this.usersSnapshot == null) {
      const tbl = document.getElementById("otheruserstable");
      if (tbl) this.usersSnapshot = tbl.innerHTML;
    }
    if (this.exportSnapshot == null) {
      this.exportSnapshot = /* @__PURE__ */ new Map();
      document.querySelectorAll(
        "#exportColumn a.exportlink, #export a.exportlink"
      ).forEach((a) => {
        if (a.hasAttribute("href")) this.exportSnapshot.set(a, a.getAttribute("href") || "");
      });
    }
    if (!this.chatHeaderEl) {
      const chattext = document.getElementById("chattext");
      if (chattext && chattext.parentNode) {
        const header = document.createElement("div");
        header.id = "history-chat-header";
        header.className = "history-chat-header";
        header.setAttribute("data-l10n-id", "pad.historyMode.chat.replayHeader");
        header.textContent = "Chat as of \u2014";
        this.chatHeaderSnapshot = {
          parent: chattext.parentNode,
          sibling: chattext
        };
        chattext.parentNode.insertBefore(header, chattext);
        this.chatHeaderEl = header;
      }
    }
  }
  // Called on every revision change while in history mode. Drives:
  //   - chat replay (filter rendered messages by timestamp)
  //   - authors-at-this-revision panel (mirrors inner #authorsList)
  //   - outer Export hrefs (point at /p/PAD/<rev>/export/<type>)
  onRevChange(revno, innerWin) {
    const inner = innerWin;
    const ts = inner.padContents?.currentTime;
    if (typeof ts === "number") {
      this.filterChatByTimestamp(ts);
      this.updateChatHeader(ts);
    }
    this.syncAuthorsPanel(innerWin);
    this.syncExportHrefs(revno);
  }
  filterChatByTimestamp(asOf) {
    document.querySelectorAll("#chattext > p[data-timestamp]").forEach((p) => {
      const t = Number(p.getAttribute("data-timestamp"));
      p.style.display = Number.isFinite(t) && t > asOf ? "none" : "";
    });
  }
  updateChatHeader(asOf) {
    if (!this.chatHeaderEl) return;
    const d = new Date(asOf);
    const z = /* @__PURE__ */ __name((n) => String(n).padStart(2, "0"), "z");
    const time = `${z(d.getHours())}:${z(d.getMinutes())}`;
    const html10n = window.html10n;
    const label = html10n && typeof html10n.get === "function" ? html10n.get("pad.historyMode.chat.replayHeader", { time }) : `Chat as of ${time}`;
    this.chatHeaderEl.textContent = label;
  }
  // Mirror the inner timeslider's #authorsList (rendered by broadcast.ts)
  // into the outer users panel. We replace the live user table while in
  // history mode and restore it on exit.
  syncAuthorsPanel(innerWin) {
    const innerAuthors = innerWin.document.getElementById("authorsList");
    const tbl = document.getElementById("otheruserstable");
    if (!innerAuthors || !tbl) return;
    const text = innerAuthors.textContent || "";
    tbl.innerHTML = "";
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.className = "history-authors-row";
    td.textContent = text;
    tr.appendChild(td);
    tbl.appendChild(tr);
  }
  // Rewrite outer export anchors so a click downloads the historical
  // revision instead of the live document. Etherpad already supports
  // /p/:pad/<rev>/export/<type>.
  syncExportHrefs(revno) {
    if (!this.exportSnapshot) return;
    this.exportSnapshot.forEach((origHref, anchor) => {
      const m = origHref.match(/^(.*\/p\/[^/]+)\/export\/([^/?#]+)/);
      if (!m) return;
      anchor.setAttribute("href", `${m[1]}/${revno}/export/${m[2]}`);
    });
  }
  // Outer Settings popup grew a "History playback" section. Drive the inner
  // BroadcastSlider state from those controls so the user sees one set of
  // controls regardless of mode.
  wireSettingsBridges(innerWin) {
    const inner = innerWin;
    const speedSel = document.getElementById("history-playbackspeed");
    const followCb = document.getElementById("history-options-followContents");
    if (speedSel) {
      const innerSpeed = inner.document.getElementById("playbackspeed");
      if (innerSpeed && innerSpeed.value) speedSel.value = innerSpeed.value;
      this.bindOuter(speedSel, "change", () => {
        const v = speedSel.value || "100";
        try {
          inner.BroadcastSlider?.setPlaybackSpeed?.(v);
          if (innerSpeed) {
            innerSpeed.value = v;
            innerSpeed.dispatchEvent(new Event("change"));
          }
        } catch (_e) {
        }
      });
    }
    if (followCb) {
      const innerFollow = inner.document.getElementById("options-followContents");
      if (innerFollow) followCb.checked = !!innerFollow.checked;
      this.bindOuter(followCb, "change", () => {
        if (!innerFollow) return;
        innerFollow.checked = followCb.checked;
        innerFollow.dispatchEvent(new Event("change"));
      });
    }
    const bridgeView = /* @__PURE__ */ __name((ids, apply) => ids.forEach((id) => {
      const el = document.getElementById(id);
      this.bindOuter(el, "change", () => {
        try {
          apply(el);
        } catch (_e) {
        }
      });
    }), "bridgeView");
    bridgeView(
      ["options-colorscheck", "padsettings-options-colorscheck"],
      (cb) => inner.BroadcastSlider?.setShowAuthorColors?.(cb.checked)
    );
    bridgeView(
      ["viewfontmenu", "padsettings-viewfontmenu"],
      (sel) => inner.BroadcastSlider?.setPadFontFamily?.(sel.value)
    );
    bridgeView(
      ["options-linenoscheck", "padsettings-options-linenoscheck"],
      (cb) => inner.BroadcastSlider?.setShowLineNumbers?.(cb.checked)
    );
  }
  setInnerRevision(rev) {
    if (!this.iframe || !this.iframe.contentWindow) return;
    try {
      if (rev < 0) {
        const inner = this.iframe.contentWindow;
        const upper = inner?.BroadcastSlider?.getSliderLength?.();
        if (typeof upper === "number") {
          this.iframe.contentWindow.location.hash = `#${upper}`;
        }
        return;
      }
      this.iframe.contentWindow.location.hash = `#${rev}`;
    } catch (_e) {
    }
  }
  setOuterRev(rev) {
    const desired = buildOuterHash(rev);
    if (window.location.hash === desired) return;
    this.syncingHash = true;
    try {
      history.replaceState(null, "", `${window.location.pathname}${desired}`);
    } finally {
      this.syncingHash = false;
    }
  }
  onOuterHashChange() {
    if (this.syncingHash) return;
    const rev = parseRevFromHash(window.location.hash);
    if (rev == null) {
      if (this.mode === "history") this.exitHistory();
      return;
    }
    if (this.mode === "live") {
      this.enterHistory(rev);
    } else {
      this.setInnerRevision(rev);
    }
  }
}
let singleton = null;
const padMode = {
  init() {
    if (singleton) return;
    singleton = new PadModeController();
    singleton.bootstrapFromHash();
  },
  enterHistory(rev = null) {
    singleton?.enterHistory(rev);
  },
  exitHistory() {
    singleton?.exitHistory();
  },
  getMode() {
    return singleton ? singleton.getMode() : "live";
  }
};
var pad_mode_default = padMode;
