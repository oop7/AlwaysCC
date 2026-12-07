/**
 * AlwaysCC - enables YouTube captions via the player API (no menu clicking).
 *
 * Preferences (browser.storage.sync):
 *   languages    : ordered array of language codes, e.g. ["en", "de"]
 *   preferManual : prefer human-made tracks over auto-generated ones
 *   translateTo  : fallback auto-translate target code ("" = off)
 *
 * Selection: if the video's spoken language (from its auto-generated track)
 * is in `languages`, use it; otherwise use languages[0].
 */

const DEFAULTS = { languages: ["en"], preferManual: true, translateTo: "" };
let prefs = { ...DEFAULTS };
let runToken = 0;

const base = (code) => (code || "").toLowerCase().split(/[-_]/)[0];

function getPlayer() {
  const el = document.querySelector("#movie_player") || document.querySelector(".html5-video-player");
  return el ? el.wrappedJSObject || el : null;
}

function clone(obj) {
  return typeof cloneInto === "function" ? cloneInto(obj, window) : obj;
}

function getTracks(player) {
  // Module must be loaded or tracklist comes back empty
  try { player.loadModule("captions"); } catch (e) {}
  try {
    const list = player.getOption("captions", "tracklist");
    const parsed = list ? JSON.parse(JSON.stringify(list)) : [];
    if (parsed.length) return parsed;
  } catch (e) {
    console.debug("AlwaysCC: getOption failed", e);
  }
  // Fallback: read tracks straight from the player response
  try {
    const pr = typeof player.getPlayerResponse === "function" ? player.getPlayerResponse() : null;
    const ct = pr && pr.captions && pr.captions.playerCaptionsTracklistRenderer
      && pr.captions.playerCaptionsTracklistRenderer.captionTracks;
    if (ct) {
      return JSON.parse(JSON.stringify(ct)).map((t) => ({
        languageCode: t.languageCode,
        kind: t.kind || "",
        isTranslatable: !!t.isTranslatable,
      }));
    }
  } catch (e) {
    console.debug("AlwaysCC: getPlayerResponse failed", e);
  }
  return [];
}

function pickTrack(tracks) {
  const isAsr = (t) => t.kind === "asr";
  const asr = tracks.find(isAsr);
  const spoken = base(asr && asr.languageCode);
  const langs = prefs.languages.map(base).filter(Boolean);
  if (!langs.length) return null;

  const target = spoken && langs.includes(spoken) ? spoken : langs[0];
  const matches = tracks.filter((t) => base(t.languageCode) === target);
  const manual = matches.find((t) => !isAsr(t));
  const auto = matches.find(isAsr);
  const direct = prefs.preferManual ? manual || auto : auto || manual;
  if (direct) return { track: { languageCode: direct.languageCode, ...(isAsr(direct) ? { kind: "asr" } : {}) } };

  // Target language not available: fall back to later preferences, then translation
  for (const l of langs) {
    const m = tracks.filter((t) => base(t.languageCode) === l);
    const t = prefs.preferManual ? m.find((x) => !isAsr(x)) || m[0] : m.find(isAsr) || m[0];
    if (t) return { track: { languageCode: t.languageCode, ...(isAsr(t) ? { kind: "asr" } : {}) } };
  }
  const tgt = base(prefs.translateTo) || target;
  const src = asr || tracks.find((t) => t.isTranslatable) || tracks[0];
  if (src && (src.isTranslatable || src === asr)) {
    return {
      track: {
        languageCode: src.languageCode,
        ...(isAsr(src) ? { kind: "asr" } : {}),
        translationLanguage: { languageCode: tgt },
      },
    };
  }
  return null;
}

function apply(token, attempt = 0) {
  if (token !== runToken) return; // superseded by newer navigation
  if (!location.pathname.startsWith("/watch")) return;

  const player = getPlayer();
  const tracks = player && typeof player.getOption === "function" ? getTracks(player) : [];
  if (attempt === 0) console.log("AlwaysCC: running, player:", !!player, "prefs:", prefs);

  if (!tracks.length) {
    if (attempt < 20) setTimeout(() => apply(token, attempt + 1), 500);
    return;
  }

  const choice = pickTrack(tracks);
  console.log("AlwaysCC: tracks", tracks.map((t) => t.languageCode + (t.kind ? ":" + t.kind : "")), "->", choice && choice.track);
  if (!choice) return;

  try {
    player.setOption("captions", "track", clone(choice.track));
  } catch (e) {
    console.error("AlwaysCC: setOption failed", e);
  }
  // Make sure captions are actually visible
  setTimeout(() => {
    const btn = document.querySelector(".ytp-subtitles-button");
    if (btn && btn.getAttribute("aria-pressed") !== "true") btn.click();
  }, 300);
}

function run() {
  runToken++;
  apply(runToken);
}

function loadPrefs() {
  return browser.storage.sync.get(Object.keys(DEFAULTS)).then((r) => {
    prefs = { ...DEFAULTS, ...r };
    if (!Array.isArray(prefs.languages)) prefs.languages = DEFAULTS.languages;
  }).catch((e) => console.error("AlwaysCC: error loading prefs", e));
}

browser.storage.onChanged.addListener((changes, area) => {
  if (area !== "sync") return;
  loadPrefs().then(run);
});

// YouTube SPA navigation
window.addEventListener("yt-navigate-finish", run);
document.addEventListener("yt-navigate-finish", run);

loadPrefs().then(run);
