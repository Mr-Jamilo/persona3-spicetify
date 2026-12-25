// Dark Hour: clock with moon phase, midnight palette, song-change sweep.
(function darkHour() {
  const S = window.Spicetify;
  if (!(S?.Player?.addEventListener && S?.LocalStorage && document.querySelector(".main-globalNav-contentRight"))) {
    setTimeout(darkHour, 300);
    return;
  }

  const SYNODIC = 29.530588853;
  const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
  const HOUR_VARS = {
    button: "b8f06a", "button-active": "d6ff9a", "selected-row": "b8f06a",
    subtext: "b9d8a8", main: "04170f", player: "04170f", sidebar: "03100a",
  };
  const KEY = "darkhour:mode"; // auto | on | off
  const root = document.documentElement;
  const saved = {};

  const moonAge = (d) => ((((d - NEW_MOON) / 864e5) % SYNODIC) + SYNODIC) % SYNODIC;

  function moonName(age) {
    const p = age / SYNODIC;
    if (p < 0.034 || p > 0.966) return "New moon";
    if (Math.abs(p - 0.5) < 0.034) return "Full moon";
    const days = Math.ceil((((SYNODIC / 2 - age) % SYNODIC) + SYNODIC) % SYNODIC);
    return `${days} ${days === 1 ? "day" : "days"} to full`;
  }

  function moonSvg(age) {
    const p = age / SYNODIC;
    const rx = Math.abs(Math.cos(2 * Math.PI * p)) * 14;
    const waxing = p < 0.5;
    const gibbous = p > 0.25 && p < 0.75;
    const outer = waxing ? 1 : 0;
    const inner = gibbous ? outer : 1 - outer;
    return `<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#030824"/>` +
      `<path fill="#ffe96b" d="M16 2A14 14 0 0 ${outer} 16 30A${rx} 14 0 0 ${inner} 16 2Z"/></svg>`;
  }

  function period(h) {
    if (h === 0) return "Dark Hour";
    if (h < 5) return "Late night";
    if (h < 11) return "Morning";
    if (h < 14) return "Lunchtime";
    if (h < 17) return "Afternoon";
    if (h < 21) return "Evening";
    return "Night";
  }

  function setHour(active) {
    if (active === document.body.classList.contains("dh-hour")) return;
    document.body.classList.toggle("dh-hour", active);
    for (const [role, hex] of Object.entries(HOUR_VARS)) {
      const rgb = hex.match(/../g).map((x) => parseInt(x, 16)).join(",");
      for (const [name, value] of [[`--spice-${role}`, `#${hex}`], [`--spice-rgb-${role}`, rgb]]) {
        if (active) {
          saved[name] = root.style.getPropertyValue(name);
          root.style.setProperty(name, value);
        } else if (saved[name]) root.style.setProperty(name, saved[name]);
        else root.style.removeProperty(name);
      }
    }
  }

  const clock = document.createElement("button");
  clock.id = "dh-clock";
  clock.title = "Dark Hour: click to switch auto, on, off";
  let lastClock = "";

  function tick() {
    const now = new Date();
    const mode = S.LocalStorage.get(KEY) || "auto";
    const active = mode === "on" || (mode === "auto" && now.getHours() === 0);
    setHour(active);
    const age = moonAge(now);
    const day = now.toLocaleDateString("en-GB", { weekday: "short" });
    const html = `<b>${now.getDate()}/${now.getMonth() + 1}</b>` +
      `<span>${day}, ${active ? "Dark Hour" : period(now.getHours())}<br>${moonName(age)}</span>${moonSvg(age)}`;
    if (html !== lastClock) {
      clock.innerHTML = html;
      lastClock = html;
    }
    const host = document.querySelector(".main-globalNav-contentRight");
    if (host && clock.parentElement !== host) host.prepend(clock);
  }

  clock.addEventListener("click", () => {
    const order = ["auto", "on", "off"];
    const next = order[(order.indexOf(S.LocalStorage.get(KEY) || "auto") + 1) % 3];
    S.LocalStorage.set(KEY, next);
    S.showNotification(`Dark Hour: ${next}`);
    tick();
  });

  const sweep = document.createElement("div");
  sweep.id = "dh-sweep";
  sweep.setAttribute("aria-hidden", "true");
  document.body.append(sweep);

  S.Player.addEventListener("songchange", () => {
    const meta = S.Player.data?.item?.metadata;
    if (!meta) return;
    const artist = document.createElement("small");
    artist.textContent = meta.artist_name || "";
    sweep.replaceChildren(artist, meta.title || "");
    sweep.classList.remove("dh-run");
    void sweep.offsetWidth;
    sweep.classList.add("dh-run");
  });

  tick();
  setInterval(tick, 5000);
})();

// Circle transition in the main view: grows from the click, shrinks back on "back".
(function circleTransition() {
  const history = window.Spicetify?.Platform?.History;
  if (!history || !document.body) return setTimeout(circleTransition, 300);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const timing = { duration: 650, easing: "cubic-bezier(.45,0,.2,1)" };
  const origins = new Map(); // history entry -> click that opened it
  const keyOf = (l) => l?.key || l?.pathname;
  let last = history.location?.pathname;
  let click = null;
  let goingBack = false;

  addEventListener("pointerdown", (e) => {
    if (e.button === 0) click = { x: e.clientX, y: e.clientY, at: Date.now() };
  }, true);

  const findView = () => document.querySelector(".Root__main-view .main-view-container") ||
    document.querySelector(".Root__main-view");

  function circle(target, box, point, shrink) {
    const x = point ? point.x - box.left : box.width / 2;
    const y = point ? point.y - box.top : box.height / 2;
    const r = Math.ceil(Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)));
    const order = (frames) => (shrink ? frames.reverse() : frames);
    const options = { ...timing, fill: shrink ? "forwards" : "none" };

    document.getElementById("dh-reveal")?.remove();
    const frame = document.createElement("div");
    frame.id = "dh-reveal";
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`;
    const ring = document.createElement("i");
    ring.style.cssText = `left:${x}px;top:${y}px`;
    frame.append(ring);
    document.body.append(frame);
    ring.animate(order([{ width: "0px", height: "0px" }, { width: `${2 * r}px`, height: `${2 * r}px` }]), options)
      .finished.then(() => frame.remove(), () => frame.remove());
    return target.animate(order([
      { clipPath: `circle(0px at ${x}px ${y}px)` },
      { clipPath: `circle(${r}px at ${x}px ${y}px)` },
    ]), options);
  }

  // Copy the page being left, so it can shrink away over the one underneath.
  function shrinkOldPage() {
    const view = findView();
    if (calm.matches || !view) return;
    document.getElementById("dh-ghost")?.remove();
    const box = view.getBoundingClientRect();
    const ghost = document.createElement("div");
    ghost.id = "dh-ghost";
    ghost.className = "Root__main-view";
    ghost.setAttribute("aria-hidden", "true");
    ghost.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`;
    const copy = view.cloneNode(true);
    ghost.append(copy);
    document.body.append(ghost);
    const originals = view.querySelectorAll("*");
    const copies = copy.querySelectorAll("*");
    originals.forEach((el, i) => { if (el.scrollTop) copies[i].scrollTop = el.scrollTop; });
    circle(ghost, box, origins.get(keyOf(history.location)), true)
      .finished.then(() => ghost.remove(), () => ghost.remove());
  }

  // "Back" has to be caught before Spotify swaps the page.
  for (const name of ["goBack", "go"]) {
    const original = history[name];
    if (typeof original !== "function") continue;
    history[name] = function (...args) {
      const back = name === "goBack" || args[0] < 0;
      if (back && !goingBack && (history.canGo?.(-1) ?? true)) {
        goingBack = true;
        shrinkOldPage();
      }
      return original.apply(this, args);
    };
  }

  history.listen((location) => {
    const moved = location.pathname !== last;
    last = location.pathname;
    if (goingBack) { goingBack = false; return; }
    if (!moved) return;
    const point = click && Date.now() - click.at < 1500 ? click : null;
    origins.set(keyOf(location), point);
    const view = findView();
    if (calm.matches || !view) return;
    circle(view, view.getBoundingClientRect(), point, false);
  });
})();

// Our own Arcana card for the album art, independent of Spotify's markup.
(function arcanaCard() {
  const player = window.Spicetify?.Player;
  if (!player?.addEventListener || !document.body) return setTimeout(arcanaCard, 300);
  const deck = ["Fool", "Magician", "Priestess", "Empress", "Emperor", "Hierophant", "Lovers",
    "Chariot", "Justice", "Hermit", "Fortune", "Strength", "Hanged Man", "Death", "Temperance",
    "Devil", "Tower", "Star", "Moon", "Sun", "Judgement", "World"];
  const numerals = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII",
    "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];

  const card = document.createElement("button");
  card.id = "dh-arcana";
  card.hidden = true;
  card.innerHTML = "<b></b><i></i><span></span>";
  document.body.append(card);
  let original = null; // Spotify's cover, hidden but still used for clicks

  let lastArt = "";
  const hiCache = new Map(); // hi-res URL -> "loading" | "ok" | "failed"

  const ALBUM_ART = /(\/image\/ab67616d)0000[0-9a-f]{4}(?=[0-9a-f]{24})/i;
  const normalizeArt = (url) => url ? url.replace("spotify:image:", "https://i.scdn.co/image/") : "";
  const masterArt = (url) => ALBUM_ART.test(url) ? url.replace(ALBUM_ART, "$1000082c1") : url;
  const fallbackArt = (url) => ALBUM_ART.test(url) ? url.replace(ALBUM_ART, "$10000b273") : url;

  function largestImgSrc(img) {
    if (!img) return "";
    let best = img.currentSrc || img.src || "";
    let bestWidth = 0;
    for (const part of (img.getAttribute("srcset") || "").split(",")) {
      const [url, size] = part.trim().split(/\s+/);
      const width = parseFloat(size) || 0;
      if (url && width > bestWidth) { best = url; bestWidth = width; }
    }
    return best;
  }

  function paintArt(face, art, fallback) {
    // Show the 640px cover immediately; upgrade to the master once it loads.
    if (face.dataset.art === art) return;
    face.dataset.art = art;
    if (art === fallback) {
      face.style.backgroundImage = `url("${art}")`;
      return;
    }
    const state = hiCache.get(art);
    if (state === "ok") {
      face.style.backgroundImage = `url("${art}")`;
      return;
    }
    face.style.backgroundImage = `url("${fallback}")`;
    if (state) return;
    hiCache.set(art, "loading");
    const probe = new Image();
    probe.onload = () => {
      hiCache.set(art, "ok");
      if (face.dataset.art === art) face.style.backgroundImage = `url("${art}")`;
    };
    probe.onerror = () => hiCache.set(art, "failed");
    probe.src = art;
  }

  function deal() {
    const img = document.querySelector(".Root__now-playing-bar img, [data-testid='now-playing-widget'] img");
    // Spotify's player data is optional: the cover image alone is enough.
    const item = player.data?.item || player.data?.track;
    const meta = item?.metadata || {};
    // Largest cover first; the bar's own image is only a small thumbnail.
    const source = normalizeArt(
      meta.image_xlarge_url || meta.image_large_url || largestImgSrc(img) || meta.image_url || ""
    );
    if (!source) return;
    const art = masterArt(source);
    const fallback = fallbackArt(source);
    if (!card.isConnected) document.body.append(card);

    const key = item?.uri || art;
    const n = [...key].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % deck.length;
    const [num, face, name] = card.children;
    num.textContent = numerals[n];
    paintArt(face, art, fallback);
    name.textContent = deck[n];
    card.title = `${deck[n]}: open Now Playing`;
    card.hidden = false;
    if (lastArt && lastArt !== art) {
      card.classList.remove("dh-flip");
      void card.offsetWidth;
      card.classList.add("dh-flip");
    }
    lastArt = art;

    // Hide Spotify's cover only once the card is really on screen.
    if (!img || img.closest(".dh-old-cover")) return;
    const r = card.getBoundingClientRect();
    if (!card.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) return;
    let box = img.closest("button, a") || img.parentElement;
    const limit = box.offsetWidth + 8;
    while (limit > 8 && box.parentElement.offsetWidth <= limit) box = box.parentElement;
    box.classList.add("dh-old-cover");
    original = box;
  }

  card.addEventListener("click", () => {
    const target = original?.matches("button, a") ? original : original?.querySelector("button, a");
    target?.click();
  });
  card.addEventListener("animationend", () => card.classList.remove("dh-flip"));
  player.addEventListener("songchange", () => setTimeout(deal, 300));
  setInterval(deal, 1000);
  deal();
})();
