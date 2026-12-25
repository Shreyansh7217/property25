/* ============================================================================
   PROPERTY25 — RECOMMENDED PROTOTYPE INTERACTIVE CONTROLLER
   Adjusts relative asset paths for /recommended/ subfolder (`../` prefix).
   Zero production API writes — 100% isolated interactive visual contract.
   ============================================================================ */

import {
  LOCATIONS,
  PROPERTIES as RAW_PROPS,
  PROJECTS as RAW_PROJS,
  CATEGORIES as RAW_CATS,
  CITIES as RAW_CITIES,
  TOOLS,
  FOOTER_COLUMNS,
} from "../shared-fixtures.js";

// Prefix relative paths cleanly because recommended/ sits one level deeper
const fixPath = (p) => (p ? "../" + p : null);
const PROPERTIES = RAW_PROPS.map((p) => ({ ...p, images: p.images.map(fixPath) }));
const PROJECTS = RAW_PROJS.map((pr) => ({ ...pr, image: fixPath(pr.image) }));
const CATEGORIES = RAW_CATS.map((c) => ({ ...c, image: fixPath(c.image) }));
const CITIES = RAW_CITIES.map((c) => ({ ...c, image: fixPath(c.image) }));

const state = {
  screen: "home",
  city: "All India",
  savedIds: new Set(["sample-01"]),
  heroIntent: "buy",
  heroLocs: [],
  heroMaxBudget: 700,
  heroAcIdx: -1,
  homeCat: "ALL",
  homeState: "ready",
  srpMode: "list",
  srpCat: "ALL",
  srpBhk: null,
  srpFurn: null,
  srpMinL: 0,
  srpMaxL: 700,
  srpRera: false,
  srpSort: "rel",
  sidebarVisible: true,
  galState: "photos",
  lbIdx: 0,
  accTab: "saved",
};

const cardSlides = {};
PROPERTIES.forEach((p) => (cardSlides[p.id] = 0));

/* ---- Screen Switching & Navigation ---- */
function setScreen(name, scrollSel = null) {
  state.screen = name;
  ["home", "srp", "pdp", "auth", "account"].forEach((s) => {
    document.getElementById("screen-" + s).hidden = s !== name;
  });
  document.body.classList.toggle("on-pdp", name === "pdp");
  document.querySelectorAll("[data-screen]").forEach((b) => {
    b.classList.toggle("active", b.dataset.screen === name);
  });
  closeAllOverlays();
  if (name === "srp") renderSrp();
  if (name === "account") renderAccountTab();
  if (scrollSel) {
    setTimeout(() => document.querySelector(scrollSel)?.scrollIntoView({ behavior: "smooth" }), 40);
  } else {
    window.scrollTo({ top: 0, behavior: "instant" });
  }
}

function closeAllOverlays() {
  document.getElementById("megaBuyPanel").hidden = true;
  document.getElementById("megaBuyTrigger").setAttribute("aria-expanded", "false");
  document.getElementById("cityPopover").hidden = true;
  document.getElementById("cityPickerBtn").setAttribute("aria-expanded", "false");
  document.getElementById("mobNavSheet").hidden = true;
  document.getElementById("mobFilterSheet").hidden = true;
  document.getElementById("heroAcList").hidden = true;
  document.getElementById("heroBudgetPopover").hidden = true;
}

document.querySelectorAll("[data-screen]").forEach((b) =>
  b.addEventListener("click", () => setScreen(b.dataset.screen))
);

function bindGoLinks() {
  document.querySelectorAll("[data-go]").forEach((el) => {
    el.onclick = (e) => {
      e.preventDefault();
      if (el.dataset.presetCat) state.srpCat = el.dataset.presetCat;
      setScreen(el.dataset.go, el.dataset.scroll || null);
    };
  });
}

/* ---- Saved Heart Counter Sync ---- */
function syncSavedUI() {
  const n = state.savedIds.size;
  document.getElementById("headerSavedCount").textContent = String(n);
  document.getElementById("accSavedBadge").textContent = String(n);
  document.querySelectorAll("[data-save-prop]").forEach((btn) => {
    const on = state.savedIds.has(btn.dataset.saveProp);
    btn.setAttribute("aria-pressed", String(on));
  });
  const pdpSave = document.getElementById("pdpSaveBtn");
  const pdpOn = state.savedIds.has("sample-01");
  pdpSave.setAttribute("aria-pressed", String(pdpOn));
  pdpSave.textContent = pdpOn ? "♥ Saved" : "♡ Save";
}

function toggleSave(id) {
  if (state.savedIds.has(id)) state.savedIds.delete(id);
  else state.savedIds.add(id);
  syncSavedUI();
  if (state.screen === "account") renderAccountTab();
}

/* ---- Header Mega Menu, City Popover, Mobile Drawer ---- */
const megaBtn = document.getElementById("megaBuyTrigger");
const megaPanel = document.getElementById("megaBuyPanel");
megaBtn.addEventListener("click", () => {
  const willOpen = megaPanel.hidden;
  closeAllOverlays();
  megaPanel.hidden = !willOpen;
  megaBtn.setAttribute("aria-expanded", String(willOpen));
});

const cityBtn = document.getElementById("cityPickerBtn");
const cityPop = document.getElementById("cityPopover");
const cityNames = ["All India", "Bengaluru", "Mumbai", "Gurugram", "Noida", "Hyderabad", "Pune", "Chennai"];
document.getElementById("cityPopOptions").innerHTML = cityNames
  .map((c) => `<button type="button" class="city-pop-opt ${c === state.city ? "active" : ""}" data-pick-city="${c}">${c}</button>`)
  .join("");
cityPop.querySelectorAll("[data-pick-city]").forEach((b) =>
  b.addEventListener("click", () => {
    state.city = b.dataset.pickCity;
    document.getElementById("activeCityText").textContent = state.city;
    cityPop.querySelectorAll("[data-pick-city]").forEach((x) => x.classList.toggle("active", x === b));
    cityPop.hidden = true;
    cityBtn.setAttribute("aria-expanded", "false");
  })
);
cityBtn.addEventListener("click", () => {
  const willOpen = cityPop.hidden;
  closeAllOverlays();
  cityPop.hidden = !willOpen;
  cityBtn.setAttribute("aria-expanded", String(willOpen));
});

let lastFocusedBeforeModal = null;
document.getElementById("openMobNavBtn").addEventListener("click", () => {
  lastFocusedBeforeModal = document.activeElement;
  document.getElementById("mobNavSheet").hidden = false;
  document.getElementById("closeMobNavBtn").focus();
});
document.getElementById("closeMobNavBtn").addEventListener("click", () => {
  document.getElementById("mobNavSheet").hidden = true;
  lastFocusedBeforeModal?.focus();
});

/* ---- Hero Intelligent Search & Grouped Autocomplete ---- */
const heroInput = document.getElementById("heroLocInput");
const heroAc = document.getElementById("heroAcList");
const heroChipsWrap = document.getElementById("heroChipsWrap");
const heroQueryOut = document.getElementById("heroQueryPreview");
const heroResetBtn = document.getElementById("heroResetBtn");

let acMatches = [];
function updateHeroQuery() {
  const p = new URLSearchParams();
  p.set("intent", state.heroIntent);
  state.heroLocs.forEach((l) => p.append(l.param, l.val));
  if (state.heroMaxBudget < 700) p.set("maxPrice", String(state.heroMaxBudget * 100000));
  heroQueryOut.textContent = "/search?" + p.toString();
  heroResetBtn.hidden = state.heroLocs.length === 0 && state.heroMaxBudget === 700;
}

function renderHeroChips() {
  heroChipsWrap.querySelectorAll(".loc-chip").forEach((c) => c.remove());
  state.heroLocs.forEach((loc) => {
    const chip = document.createElement("span");
    chip.className = "loc-chip";
    chip.innerHTML = `<span>${loc.label}</span><button type="button" aria-label="Remove ${loc.label}">×</button>`;
    chip.querySelector("button").addEventListener("click", () => {
      state.heroLocs = state.heroLocs.filter((x) => x.id !== loc.id);
      renderHeroChips();
      updateHeroQuery();
    });
    heroChipsWrap.insertBefore(chip, heroInput);
  });
}

function renderAutocomplete(query, loading = false) {
  if (loading) {
    heroAc.innerHTML = `<div style="padding:12px;display:flex;flex-direction:column;gap:8px;"><div class="skel" style="height:18px;width:35%;"></div><div class="skel" style="height:40px;"></div><div class="skel" style="height:40px;"></div></div>`;
    heroAc.hidden = false;
    heroInput.setAttribute("aria-expanded", "true");
    return;
  }
  const q = query.trim().toLowerCase();
  const groupTitles = { CITY: "Cities", LOCALITY: "Localities", PROJECT: "Projects" };
  acMatches = q ? LOCATIONS.filter((l) => l.label.toLowerCase().includes(q) || l.sub.toLowerCase().includes(q)) : LOCATIONS.slice(0, 6);
  if (acMatches.length === 0) {
    heroAc.innerHTML = `<div style="padding:16px;text-align:center;font-size:13px;color:var(--muted-ink);">No locations match "<strong>${query.replace(/</g, "&lt;")}</strong>". Try Whitefield, Worli, Bengaluru, or Gachibowli.</div>`;
  } else {
    const groups = ["CITY", "LOCALITY", "PROJECT"]
      .map((k) => ({ kind: k, items: acMatches.filter((m) => m.kind === k) }))
      .filter((g) => g.items.length > 0);
    let idx = 0;
    heroAc.innerHTML = groups
      .map((g) => {
        const rows = g.items
          .map((item) => {
            const i = idx++;
            return `<button type="button" role="option" class="ac-opt" aria-selected="${i === state.heroAcIdx}" data-loc-id="${item.id}"><span><strong>${item.label}</strong><br/><small>${item.sub}</small></span><span class="ac-kind">${item.kind}</span></button>`;
          })
          .join("");
        return `<div class="ac-group-head">${groupTitles[g.kind]}</div>${rows}`;
      })
      .join("");
    acMatches = groups.flatMap((g) => g.items);
  }
  heroAc.hidden = false;
  heroInput.setAttribute("aria-expanded", "true");
  heroAc.querySelectorAll("[data-loc-id]").forEach((btn) =>
    btn.addEventListener("click", () => pickLocation(LOCATIONS.find((x) => x.id === btn.dataset.locId)))
  );
}

function pickLocation(loc) {
  if (!loc) return;
  if (!state.heroLocs.some((x) => x.id === loc.id) && state.heroLocs.length < 3) state.heroLocs.push(loc);
  heroInput.value = "";
  state.heroAcIdx = -1;
  heroAc.hidden = true;
  heroInput.setAttribute("aria-expanded", "false");
  renderHeroChips();
  updateHeroQuery();
  heroInput.focus();
}

heroInput.addEventListener("focus", () => renderAutocomplete(heroInput.value));
heroInput.addEventListener("input", () => {
  state.heroAcIdx = 0;
  renderAutocomplete(heroInput.value);
});
heroInput.addEventListener("keydown", (e) => {
  if (e.key === "ArrowDown") {
    e.preventDefault();
    state.heroAcIdx = Math.min(state.heroAcIdx + 1, acMatches.length - 1);
    renderAutocomplete(heroInput.value);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    state.heroAcIdx = Math.max(state.heroAcIdx - 1, 0);
    renderAutocomplete(heroInput.value);
  } else if (e.key === "Enter" && !heroAc.hidden && acMatches[state.heroAcIdx]) {
    e.preventDefault();
    pickLocation(acMatches[state.heroAcIdx]);
  } else if (e.key === "Escape") {
    heroAc.hidden = true;
    heroInput.setAttribute("aria-expanded", "false");
  } else if (e.key === "Backspace" && !heroInput.value && state.heroLocs.length) {
    state.heroLocs.pop();
    renderHeroChips();
    updateHeroQuery();
  }
});

document.querySelectorAll("#heroIntentRail .intent-tab").forEach((tab) =>
  tab.addEventListener("click", () => {
    state.heroIntent = tab.dataset.intent;
    document.querySelectorAll("#heroIntentRail .intent-tab").forEach((t) => t.setAttribute("aria-selected", String(t === tab)));
    updateHeroQuery();
  })
);
document.getElementById("heroPopBudget").addEventListener("click", () => {
  const pop = document.getElementById("heroBudgetPopover");
  pop.hidden = !pop.hidden;
});
document.querySelectorAll("[data-hbudget]").forEach((btn) =>
  btn.addEventListener("click", () => {
    state.heroMaxBudget = Number(btn.dataset.hbudget);
    document.getElementById("heroPopBudget").textContent = state.heroMaxBudget < 700 ? `Up to ₹${(state.heroMaxBudget / 100).toFixed(1)} Cr ▾` : "Budget (₹) ▾";
    document.getElementById("heroPopBudget").classList.toggle("active", state.heroMaxBudget < 700);
    document.getElementById("heroBudgetPopover").hidden = true;
    updateHeroQuery();
  })
);
document.getElementById("heroSimLoadBtn").addEventListener("click", () => renderAutocomplete("", true));
heroResetBtn.addEventListener("click", () => {
  state.heroLocs = [];
  state.heroMaxBudget = 700;
  document.getElementById("heroPopBudget").textContent = "Budget (₹) ▾";
  document.getElementById("heroPopBudget").classList.remove("active");
  renderHeroChips();
  updateHeroQuery();
});
document.getElementById("heroSearchGo").addEventListener("click", () => setScreen("srp"));
document.getElementById("heroMapGo").addEventListener("click", () => {
  state.srpMode = "map";
  setScreen("srp");
});

/* ---- Reusable Standard Card Renderer ---- */
function standardCardHtml(p) {
  const saved = state.savedIds.has(p.id);
  return `
    <article class="p-card">
      <div class="p-media">
        <img src="${p.images[0]}" alt="${p.title}" />
        <span class="trust-pill ${p.rera ? "" : "slate"}">${p.badge}</span>
        <button type="button" class="heart-btn" data-save-prop="${p.id}" aria-label="Save ${p.title}" aria-pressed="${saved}">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
        </button>
        <span class="media-count tnum">1 / ${p.images.length} · Sample</span>
      </div>
      <div class="p-body">
        <div class="p-meta"><span>${p.category} · ${p.subType}</span><span style="color:var(--muted-ink);text-transform:none;">${p.possession}</span></div>
        <div class="p-price-row"><span class="p-price tnum">${p.priceDisplay}</span><span class="p-rate tnum">${p.rateDisplay}</span></div>
        <h3 class="p-title">${p.title}</h3>
        <p class="p-loc">${p.location}</p>
        <div class="p-specs-line">${p.specs4.slice(0, 3).map((s) => `<span>${s.val}</span>`).join("<span>·</span>")}</div>
      </div>
      <div class="p-foot">
        <div class="lister-chip">
          <div class="lister-av">${p.listerInitials}</div>
          <div style="font-size:12px;"><strong style="display:block;">${p.listerType}</strong><span style="color:var(--muted-ink);">${p.city}</span></div>
        </div>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-sm btn-outline-slate" data-go="pdp">Contact</button>
          <button type="button" class="btn btn-sm btn-primary" data-go="pdp">Details</button>
        </div>
      </div>
    </article>
  `;
}

/* ---- Render Homepage Sections ---- */
function renderHomeFeatured() {
  const grid = document.getElementById("homeFeaturedGrid");
  if (state.homeState === "loading") {
    grid.innerHTML = [1, 2, 3]
      .map(
        () => `<div class="p-card" aria-busy="true"><div class="skel" style="aspect-ratio:16/10;border-radius:0;"></div><div class="p-body"><div class="skel" style="height:14px;width:45%;"></div><div class="skel" style="height:24px;width:55%;"></div><div class="skel" style="height:18px;width:90%;"></div><div class="skel" style="height:14px;width:70%;"></div></div></div>`
      )
      .join("");
    return;
  }
  if (state.homeState === "empty") {
    grid.innerHTML = `<div style="grid-column:1/-1;background:var(--ivory);border:1px solid var(--soft-gray);border-radius:16px;padding:36px;text-align:center;"><strong style="font-family:var(--font-display);font-size:18px;display:block;margin-bottom:6px;">No matching properties in this filter view</strong><p style="font-size:13.5px;color:var(--muted-ink);margin-bottom:14px;">Try expanding your budget, switching asset categories, or browsing all India listings.</p><button type="button" class="btn btn-sm btn-primary" id="homeEmptyReset">Restore Featured Properties</button></div>`;
    document.getElementById("homeEmptyReset").addEventListener("click", () => {
      state.homeState = "ready";
      state.homeCat = "ALL";
      renderHomeFeatured();
    });
    return;
  }
  const items = PROPERTIES.filter((p) => state.homeCat === "ALL" || p.category === state.homeCat);
  grid.innerHTML = items.map(standardCardHtml).join("");
  bindCardActions();
}

document.querySelectorAll("[data-home-filter]").forEach((btn) =>
  btn.addEventListener("click", () => {
    state.homeCat = btn.dataset.homeFilter;
    document.querySelectorAll("[data-home-filter]").forEach((b) => b.classList.toggle("active", b === btn));
    renderHomeFeatured();
  })
);
document.querySelectorAll("[data-home-state]").forEach((btn) =>
  btn.addEventListener("click", () => {
    state.homeState = btn.dataset.homeState;
    document.querySelectorAll("[data-home-state]").forEach((b) => {
      b.className = b === btn ? "btn btn-sm btn-primary" : "btn btn-sm";
    });
    renderHomeFeatured();
  })
);

document.getElementById("homeProjectsGrid").innerHTML = PROJECTS.map(
  (pr) => `
  <article class="p-card">
    <div class="p-media">
      <img src="${pr.image}" alt="${pr.name}" />
      <span class="trust-pill slate">${pr.badge}</span>
      <span class="media-count">Project Sample</span>
    </div>
    <div class="p-body">
      <div class="p-meta"><span>New Project</span><span style="color:var(--muted-ink);text-transform:none;">${pr.status}</span></div>
      <div class="p-price tnum">${pr.priceRange}</div>
      <h3 class="p-title">${pr.name}</h3>
      <p class="p-loc">${pr.location} · ${pr.builder}</p>
      <div class="p-specs-line"><span>${pr.configs}</span><span>·</span><span>${pr.scale}</span></div>
    </div>
    <div class="p-foot">
      <span style="font-size:12px;color:var(--muted-ink);font-weight:600;">RERA Disclosed</span>
      <button type="button" class="btn btn-sm btn-primary" data-go="pdp">Explore Project →</button>
    </div>
  </article>
`
).join("");

document.getElementById("homeCategoriesGrid").innerHTML = CATEGORIES.map(
  (c) => `
  <a href="#screen-srp" class="cat-card" data-go="srp" data-preset-cat="${c.id === "commercial" ? "Commercial" : c.id === "plots" ? "Plots & Land" : "Residential"}">
    <img src="${c.image}" alt="${c.label}" />
    <strong>${c.label}</strong>
    <span>${c.sub}</span>
  </a>
`
).join("");

document.getElementById("homeCitiesGrid").innerHTML = CITIES.map(
  (c) => `
  <a href="#screen-srp" class="city-card" data-go="srp">
    ${
      c.image
        ? `<img class="city-thumb" src="${c.image}" alt="${c.name}" />`
        : `<div class="city-thumb-fallback" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>`
    }
    <div>
      <strong style="display:block;font-family:var(--font-display);font-size:15px;">${c.name}</strong>
      <span style="font-size:12px;color:var(--muted-ink);">${c.state}</span>
    </div>
  </a>
`
).join("");

document.getElementById("homeToolsGrid").innerHTML = TOOLS.map(
  (t) => `
  <a href="#screen-pdp" class="tool-card" data-go="pdp">
    <span class="tool-badge">${t.metric}</span>
    <strong style="font-family:var(--font-display);font-size:15px;line-height:1.3;">${t.title}</strong>
    <p style="font-size:12.5px;color:var(--muted-ink);flex:1;">${t.desc}</p>
    <span style="font-size:12.5px;font-weight:700;color:var(--burgundy);">Open Tool →</span>
  </a>
`
).join("");

const FAQS = [
  ["How does Property25's ₹25 Broker and ₹99 Self Owner pricing work?", "Brokers can list from ₹25 per property (5–100 property pack, 30-day validity), while Self Owners can list their own property for ₹99 for 30 days. During Early Access waitlist mode, zero payment is collected upfront."],
  ["How are Carpet Area and RERA disclosures handled?", "Every residential listing separates Carpet Area from Super Built-Up Area and surfaces recorded RERA disclosure status cleanly so buyers can compare homes apples-to-apples."],
  ["Does Property25 support Commercial Offices and Land / Plots?", "Yes. Commercial spaces prioritize Carpet Area, Workstation Seating, and Fit-out Status; Land & Plot cards prioritize Plot Area in sq.yd./dimensions, Approach Road Width, and Freehold/Approval status."],
];
document.getElementById("homeFaqList").innerHTML = FAQS.map(
  ([q, a], idx) => `
  <div class="faq-item">
    <button type="button" class="faq-btn" aria-expanded="${idx === 0}" aria-controls="faq-p-${idx}" data-faq-toggle="${idx}">
      <span>${q}</span><span>▾</span>
    </button>
    <div class="faq-panel" id="faq-p-${idx}" ${idx === 0 ? "" : "hidden"}>${a}</div>
  </div>
`
).join("");
document.querySelectorAll("[data-faq-toggle]").forEach((btn) =>
  btn.addEventListener("click", () => {
    const panel = document.getElementById("faq-p-" + btn.dataset.faqToggle);
    const open = panel.hidden;
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
  })
);

/* ---- Screen 2: Live Filter Engine + Horizontal Carousel Cards + Split Map ---- */
function getFilteredProps() {
  let list = PROPERTIES.filter((p) => {
    if (state.srpCat !== "ALL" && p.category !== state.srpCat) return false;
    if (state.srpBhk && p.bhk !== state.srpBhk) return false;
    if (state.srpFurn && p.furnishing !== state.srpFurn) return false;
    if (state.srpRera && !p.rera) return false;
    if (p.priceLakhs < state.srpMinL || p.priceLakhs > state.srpMaxL) return false;
    return true;
  });
  if (state.srpSort === "asc") list = [...list].sort((a, b) => a.priceLakhs - b.priceLakhs);
  if (state.srpSort === "desc") list = [...list].sort((a, b) => b.priceLakhs - a.priceLakhs);
  return list;
}

function horizCardHtml(p) {
  const slide = cardSlides[p.id] || 0;
  const saved = state.savedIds.has(p.id);
  return `
    <article class="p-card p-card-horiz" data-hover-id="${p.id}">
      <div class="p-media">
        <img src="${p.images[slide]}" alt="${p.title}" data-slide-img="${p.id}" />
        <span class="trust-pill ${p.rera ? "" : "slate"}">${p.badge}</span>
        <button type="button" class="heart-btn" data-save-prop="${p.id}" aria-label="Save ${p.title}" aria-pressed="${saved}">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
        </button>
        <button type="button" class="carousel-btn prev" data-slide-prev="${p.id}" aria-label="Previous photo">‹</button>
        <button type="button" class="carousel-btn next" data-slide-next="${p.id}" aria-label="Next photo">›</button>
        <span class="media-count tnum" data-slide-count="${p.id}">${slide + 1} / ${p.images.length}</span>
      </div>
      <div style="display:flex;flex-direction:column;justify-content:space-between;">
        <div class="p-body">
          <div class="p-meta"><span>${p.category} · ${p.subType}</span><span style="color:var(--muted-ink);text-transform:none;">Listed ${p.postedAgo} · ${p.ref}</span></div>
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:10px;">
            <div>
              <h3 class="p-title" style="font-size:17.5px;">${p.title}</h3>
              <p class="p-loc">${p.location}</p>
            </div>
            <div class="price-align">
              <div class="p-price tnum" style="font-size:23px;">${p.priceDisplay}</div>
              <div class="p-rate tnum">${p.rateDisplay}</div>
            </div>
          </div>
          <div class="p-specs-grid">
            ${p.specs4.map((s) => `<div><span>${s.label}</span><strong>${s.val}</strong></div>`).join("")}
            <div><span>Furnishing</span><strong>${p.furnishing}</strong></div>
            <div><span>Parking / Access</span><strong>${p.parking}</strong></div>
          </div>
        </div>
        <div class="p-foot">
          <div class="lister-chip">
            <div class="lister-av">${p.listerInitials}</div>
            <div style="font-size:12px;"><strong style="display:block;">${p.listerType}</strong><span style="color:var(--muted-ink);">Privacy-protected contact</span></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-sm btn-outline-slate" data-go="pdp">Enquire</button>
            <button type="button" class="btn btn-sm btn-primary" data-go="pdp">View Details →</button>
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderSrp() {
  const list = getFilteredProps();
  const chips = [];
  if (state.srpCat !== "ALL") chips.push({ k: "cat", label: state.srpCat });
  if (state.srpBhk) chips.push({ k: "bhk", label: `${state.srpBhk} BHK` });
  if (state.srpFurn) chips.push({ k: "furn", label: state.srpFurn });
  if (state.srpRera) chips.push({ k: "rera", label: "RERA Recorded" });
  if (state.srpMaxL < 700) chips.push({ k: "max", label: `Up to ₹${(state.srpMaxL / 100).toFixed(2)} Cr` });

  document.getElementById("srpActiveCount").textContent = String(chips.length);
  document.getElementById("srpTotalLabel").textContent = `${list.length} illustrative ${list.length === 1 ? "listing" : "listings"}`;
  document.getElementById("srpChipsRow").innerHTML = chips
    .map((c) => `<button type="button" class="active-tag" data-rm-chip="${c.k}">${c.label} ×</button>`)
    .join("");
  document.querySelectorAll("[data-rm-chip]").forEach((b) =>
    b.addEventListener("click", () => {
      const k = b.dataset.rmChip;
      if (k === "cat") state.srpCat = "ALL";
      if (k === "bhk") state.srpBhk = null;
      if (k === "furn") state.srpFurn = null;
      if (k === "rera") state.srpRera = false;
      if (k === "max") state.srpMaxL = 700;
      syncFilterControlsUI();
      renderSrp();
    })
  );

  document.querySelectorAll("[data-srp-mode]").forEach((b) => {
    const cls = b.dataset.srpMode === "grid" ? " srp-grid-only-desktop" : "";
    b.className = (b.dataset.srpMode === state.srpMode ? "btn btn-sm btn-primary" : "btn btn-sm") + cls;
  });
  // Auto-collapse desktop sidebar in Split Map mode for Zillow/Redfin-class 2-col + Map proportions
  if (window.innerWidth > 1024) {
    const showSidebar = state.srpMode === "map" ? false : state.sidebarVisible;
    document.getElementById("srpLayout").classList.toggle("no-sidebar", !showSidebar);
    document.querySelector(".srp-sidebar").hidden = !showSidebar;
  }

  const mount = document.getElementById("srpResultsMount");
  if (list.length === 0) {
    mount.innerHTML = `<div style="background:var(--ivory);border:1px solid var(--soft-gray);border-radius:16px;padding:40px;text-align:center;"><strong style="font-family:var(--font-display);font-size:19px;display:block;margin-bottom:6px;">No matching illustrative properties</strong><p style="font-size:14px;color:var(--muted-ink);margin-bottom:16px;">Try removing a filter chip or expanding your INR budget slider.</p><button type="button" class="btn btn-primary" id="srpEmptyReset">Reset All Filters</button></div>`;
    document.getElementById("srpEmptyReset").addEventListener("click", resetSrpFilters);
    return;
  }

  if (state.srpMode === "grid") {
    mount.innerHTML = `<div class="grid-3">${list.map(standardCardHtml).join("")}</div>`;
  } else if (state.srpMode === "map") {
    mount.innerHTML = `
      <div class="split-grid">
        <div class="split-cards-2">${list.map(standardCardHtml).join("")}</div>
        <div class="map-canvas" id="srpMapCanvas" aria-label="Interactive Split Map">
          <div style="position:absolute;top:12px;left:12px;background:rgba(255,255,255,0.95);border:1px solid var(--soft-gray);padding:6px 12px;border-radius:8px;font-size:12px;font-weight:700;color:var(--slate-blue);">Leaflet Split-Map Sync · Hover cards ↔ pins</div>
        </div>
      </div>
    `;
    const canvas = document.getElementById("srpMapCanvas");
    list.forEach((p) => {
      const pin = document.createElement("button");
      pin.type = "button";
      pin.className = "map-pin tnum";
      pin.style.left = p.pinX + "%";
      pin.style.top = p.pinY + "%";
      pin.textContent = p.priceDisplay;
      pin.dataset.pinId = p.id;
      pin.addEventListener("click", () => setScreen("pdp"));
      canvas.appendChild(pin);
    });
    mount.querySelectorAll(".p-card").forEach((card, i) => {
      const pid = list[i].id;
      card.addEventListener("mouseenter", () => {
        canvas.querySelectorAll(".map-pin").forEach((pin) => pin.classList.toggle("active", pin.dataset.pinId === pid));
      });
    });
  } else {
    mount.innerHTML = list.map(horizCardHtml).join("");
  }
  bindCardActions();
}

function syncFilterControlsUI() {
  document.querySelectorAll("#srpCatChips [data-fcat]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fcat === state.srpCat)));
  document.querySelectorAll("#srpBhkChips [data-fbhk]").forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.fbhk) === state.srpBhk)));
  document.querySelectorAll("#srpFurnChips [data-ffurn]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ffurn === state.srpFurn)));
  document.getElementById("srpReraCheck").checked = state.srpRera;
  document.getElementById("srpMinL").value = String(state.srpMinL);
  document.getElementById("srpMaxL").value = String(state.srpMaxL);
  document.getElementById("srpBudgetRange").value = String(state.srpMaxL);
  document.getElementById("srpBudgetText").textContent = `₹${state.srpMinL}L – ₹${(state.srpMaxL / 100).toFixed(2)} Cr`;
}

function resetSrpFilters() {
  state.srpCat = "ALL";
  state.srpBhk = null;
  state.srpFurn = null;
  state.srpMinL = 0;
  state.srpMaxL = 700;
  state.srpRera = false;
  syncFilterControlsUI();
  renderSrp();
}

document.querySelectorAll("#srpCatChips [data-fcat]").forEach((b) =>
  b.addEventListener("click", () => {
    state.srpCat = b.dataset.fcat;
    syncFilterControlsUI();
    renderSrp();
  })
);
document.querySelectorAll("#srpBhkChips [data-fbhk]").forEach((b) =>
  b.addEventListener("click", () => {
    const v = Number(b.dataset.fbhk);
    state.srpBhk = state.srpBhk === v ? null : v;
    syncFilterControlsUI();
    renderSrp();
  })
);
document.querySelectorAll("#srpFurnChips [data-ffurn]").forEach((b) =>
  b.addEventListener("click", () => {
    const v = b.dataset.ffurn;
    state.srpFurn = state.srpFurn === v ? null : v;
    syncFilterControlsUI();
    renderSrp();
  })
);
document.getElementById("srpReraCheck").addEventListener("change", (e) => {
  state.srpRera = e.target.checked;
  renderSrp();
});
document.getElementById("srpBudgetRange").addEventListener("input", (e) => {
  state.srpMaxL = Number(e.target.value);
  syncFilterControlsUI();
  renderSrp();
});
document.getElementById("srpMinL").addEventListener("change", (e) => {
  state.srpMinL = Math.max(0, Number(e.target.value) || 0);
  syncFilterControlsUI();
  renderSrp();
});
document.getElementById("srpMaxL").addEventListener("change", (e) => {
  state.srpMaxL = Math.min(700, Math.max(40, Number(e.target.value) || 700));
  syncFilterControlsUI();
  renderSrp();
});
document.getElementById("srpSort").addEventListener("change", (e) => {
  state.srpSort = e.target.value;
  renderSrp();
});
document.querySelectorAll("[data-srp-mode]").forEach((b) =>
  b.addEventListener("click", () => {
    state.srpMode = b.dataset.srpMode;
    renderSrp();
  })
);
document.getElementById("srpResetBtn").addEventListener("click", resetSrpFilters);

document.getElementById("toggleSidebarOrDrawerBtn").addEventListener("click", () => {
  if (window.innerWidth <= 1024) {
    lastFocusedBeforeModal = document.activeElement;
    document.getElementById("mobFilterMount").innerHTML = `
      <div><div class="srp-filter-h">Asset Category</div><div class="f-chip-wrap">
        ${["ALL", "Residential", "Commercial", "Plots & Land"]
          .map((c) => `<button type="button" class="f-chip" data-mfcat="${c}" aria-pressed="${state.srpCat === c}">${c === "ALL" ? "All" : c}</button>`)
          .join("")}
      </div></div>
      <div><div class="srp-filter-h">Max Budget (₹ Lakhs / Cr)</div>
        <input type="range" id="mobBudgetRange" min="40" max="700" step="10" value="${state.srpMaxL}" style="width:100%;accent-color:var(--burgundy);" aria-label="Mobile max budget" />
        <div id="mobBudgetOut" class="tnum" style="font-size:12.5px;font-weight:700;color:var(--slate-blue);margin-top:4px;">Up to ₹${(state.srpMaxL / 100).toFixed(2)} Cr</div>
      </div>
      <div><div class="srp-filter-h">BHK Configuration</div><div class="f-chip-wrap">
        ${[2, 3, 4]
          .map((n) => `<button type="button" class="f-chip" data-mfbhk="${n}" aria-pressed="${state.srpBhk === n}">${n} BHK</button>`)
          .join("")}
      </div></div>
      <div><div class="srp-filter-h">Furnishing</div><div class="f-chip-wrap">
        ${["Semi-Furnished", "Unfurnished", "Plug & Play"]
          .map((f) => `<button type="button" class="f-chip" data-mffurn="${f}" aria-pressed="${state.srpFurn === f}">${f}</button>`)
          .join("")}
      </div></div>
      <div><div class="srp-filter-h">Disclosure</div>
        <label style="display:flex;align-items:center;gap:8px;min-height:44px;font-size:13.5px;font-weight:600;cursor:pointer;">
          <input type="checkbox" id="mobReraChk" ${state.srpRera ? "checked" : ""} style="width:18px;height:18px;accent-color:var(--burgundy);" />
          <span>RERA Recorded Only</span>
        </label>
      </div>
    `;
    document.querySelectorAll("[data-mfcat]").forEach((b) =>
      b.addEventListener("click", () => {
        state.srpCat = b.dataset.mfcat;
        document.querySelectorAll("[data-mfcat]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      })
    );
    document.querySelectorAll("[data-mfbhk]").forEach((b) =>
      b.addEventListener("click", () => {
        const v = Number(b.dataset.mfbhk);
        state.srpBhk = state.srpBhk === v ? null : v;
        document.querySelectorAll("[data-mfbhk]").forEach((x) => x.setAttribute("aria-pressed", String(Number(x.dataset.mfbhk) === state.srpBhk)));
      })
    );
    document.querySelectorAll("[data-mffurn]").forEach((b) =>
      b.addEventListener("click", () => {
        const v = b.dataset.mffurn;
        state.srpFurn = state.srpFurn === v ? null : v;
        document.querySelectorAll("[data-mffurn]").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.mffurn === state.srpFurn)));
      })
    );
    document.getElementById("mobBudgetRange").addEventListener("input", (e) => {
      state.srpMaxL = Number(e.target.value);
      document.getElementById("mobBudgetOut").textContent = `Up to ₹${(state.srpMaxL / 100).toFixed(2)} Cr`;
    });
    document.getElementById("mobReraChk").addEventListener("change", (e) => {
      state.srpRera = e.target.checked;
    });
    document.getElementById("mobFilterSheet").hidden = false;
    document.getElementById("closeMobFilterBtn").focus();
  } else {
    state.sidebarVisible = !state.sidebarVisible;
    document.getElementById("srpLayout").classList.toggle("no-sidebar", !state.sidebarVisible);
    document.querySelector(".srp-sidebar").hidden = !state.sidebarVisible;
  }
});
document.getElementById("closeMobFilterBtn").addEventListener("click", () => {
  document.getElementById("mobFilterSheet").hidden = true;
  lastFocusedBeforeModal?.focus();
});
document.getElementById("mobFilterApplyBtn").addEventListener("click", () => {
  document.getElementById("mobFilterSheet").hidden = true;
  syncFilterControlsUI();
  renderSrp();
});
document.getElementById("mobFilterResetBtn").addEventListener("click", () => {
  resetSrpFilters();
  document.getElementById("mobFilterSheet").hidden = true;
});

/* ---- Screen 3: PDP Bento Gallery, Lightbox, Guest Gate & Enquiry Form ---- */
const pdpPhotos = PROPERTIES[0].images;
const pdpCaptions = [
  "Exterior Elevation — Whitefield Residence (1 / 4)",
  "Living Room & Balcony Terrace (2 / 4)",
  "Landscaped Township Grounds (3 / 4)",
  "Tower Architecture & Driveway (4 / 4)",
];

function renderPdpGallery() {
  const m = document.getElementById("pdpGalleryMount");
  if (state.galState === "missing") {
    m.innerHTML = `<div style="height:300px;border-radius:16px;background:var(--ivory);border:1px solid var(--soft-gray);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;margin-bottom:24px;color:var(--slate-blue);"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg><strong>Property Photographs Requested from Advertiser</strong><span style="font-size:13px;color:var(--muted-ink);">Clean fallback state — never broken image icons or unverified stock rooms.</span></div>`;
    return;
  }
  if (state.galState === "guest") {
    m.innerHTML = `
      <div class="bento-gallery">
        <div class="bento-main">
          <img src="${pdpPhotos[0]}" alt="Whitefield Cover Preview" />
          <span class="trust-pill">✓ RERA Recorded</span>
        </div>
        <div class="bento-side">
          <div class="bento-tile" style="background:var(--slate-blue);color:#FFFFFF;display:flex;flex-direction:column;justify-content:center;padding:22px;gap:8px;">
            <strong style="font-family:var(--font-display);font-size:17px;">3 Additional Interior Photos Protected</strong>
            <span style="font-size:13px;opacity:0.88;">Verify your mobile number once to unlock full interior galleries and floor plans.</span>
            <button type="button" class="btn btn-sm btn-ivory" style="align-self:flex-start;margin-top:4px;" data-go="auth">Verify Mobile to Unlock →</button>
          </div>
          <div class="bento-tile">
            <img src="${pdpPhotos[1]}" alt="Blurred interior preview" style="filter:blur(7px) scale(1.06);" />
          </div>
        </div>
      </div>
    `;
    bindGoLinks();
    return;
  }
  m.innerHTML = `
    <div class="bento-gallery">
      <div class="bento-main" data-open-lb="0">
        <img src="${pdpPhotos[0]}" alt="Whitefield Elevation" />
        <span class="trust-pill">✓ RERA Recorded</span>
      </div>
      <div class="bento-side">
        <div class="bento-tile" data-open-lb="1">
          <img src="${pdpPhotos[1]}" alt="Living Room Interior" />
        </div>
        <div class="bento-tile" data-open-lb="2">
          <img src="${pdpPhotos[2]}" alt="Township Grounds" />
          <button type="button" class="btn btn-sm bento-viewall-btn" style="position:absolute;bottom:12px;right:12px;background:rgba(30,41,54,0.9);color:#FFFFFF;" data-open-lb="0">View All 4 Photos</button>
        </div>
      </div>
    </div>
  `;
  m.querySelectorAll("[data-open-lb]").forEach((el) =>
    el.addEventListener("click", (e) => {
      e.stopPropagation();
      openLightbox(Number(el.dataset.openLb));
    })
  );
}

function openLightbox(idx) {
  lastFocusedBeforeModal = document.activeElement;
  state.lbIdx = idx;
  updateLightbox();
  document.getElementById("lightboxModal").hidden = false;
  document.getElementById("closeLbBtn").focus();
}
function updateLightbox() {
  document.getElementById("lbImg").src = pdpPhotos[state.lbIdx];
  document.getElementById("lbCaption").textContent = pdpCaptions[state.lbIdx];
}
document.getElementById("closeLbBtn").addEventListener("click", () => {
  document.getElementById("lightboxModal").hidden = true;
  lastFocusedBeforeModal?.focus();
});
document.getElementById("lbPrev").addEventListener("click", () => {
  state.lbIdx = (state.lbIdx - 1 + pdpPhotos.length) % pdpPhotos.length;
  updateLightbox();
});
document.getElementById("lbNext").addEventListener("click", () => {
  state.lbIdx = (state.lbIdx + 1) % pdpPhotos.length;
  updateLightbox();
});

document.querySelectorAll("[data-gal-state]").forEach((b) =>
  b.addEventListener("click", () => {
    state.galState = b.dataset.galState;
    document.querySelectorAll("[data-gal-state]").forEach((x) => {
      x.className = x === b ? "btn btn-sm btn-primary" : "btn btn-sm btn-outline";
    });
    renderPdpGallery();
  })
);
document.getElementById("pdpSaveBtn").addEventListener("click", () => toggleSave("sample-01"));
document.getElementById("pdpSpecAccBtn").addEventListener("click", () => {
  const p = document.getElementById("pdpSpecAccPanel");
  const open = p.hidden;
  p.hidden = !open;
  document.getElementById("pdpSpecAccBtn").setAttribute("aria-expanded", String(open));
});

/* Enquiry Form Validation & Modes */
document.querySelectorAll("[data-enq-tab]").forEach((tab) =>
  tab.addEventListener("click", () => {
    const isVisit = tab.dataset.enqTab === "visit";
    document.querySelectorAll("[data-enq-tab]").forEach((t) => {
      t.className = t === tab ? "btn btn-sm btn-primary" : "btn btn-sm";
    });
    document.getElementById("enqVisitDateWrap").hidden = !isVisit;
    document.getElementById("enqSubmitBtn").textContent = isVisit ? "Request Site Visit" : "Send Enquiry";
  })
);

document.getElementById("pdpEnquiryForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("enqName");
  const phone = document.getElementById("enqPhone");
  const consent = document.getElementById("enqConsent");
  const banner = document.getElementById("enqBanner");
  let ok = true;

  const setErr = (el, errId, msg) => {
    const node = document.getElementById(errId);
    if (msg) {
      el?.setAttribute("aria-invalid", "true");
      node.textContent = msg;
      node.hidden = false;
      ok = false;
    } else {
      el?.removeAttribute("aria-invalid");
      node.hidden = true;
    }
  };

  setErr(name, "enqNameErr", name.value.trim().length < 2 ? "Please enter your full name (at least 2 characters)." : "");
  setErr(phone, "enqPhoneErr", !/^[6-9]\d{9}$/.test(phone.value.trim()) ? "Enter a valid 10-digit Indian mobile number." : "");
  setErr(null, "enqConsentErr", !consent.checked ? "Please check explicit consent before submitting." : "");

  if (!ok) {
    banner.hidden = true;
    return;
  }
  banner.className = "status-msg ok";
  banner.textContent = "✓ Prototype enquiry validated cleanly. Zero production API calls made.";
  banner.hidden = false;
});
document.getElementById("enqSimErrBtn").addEventListener("click", () => {
  const b = document.getElementById("enqBanner");
  b.className = "status-msg err";
  b.textContent = "Simulated network timeout — retry safely without losing your inputs.";
  b.hidden = false;
});
document.getElementById("mobPdpEnqBtn").addEventListener("click", () =>
  document.getElementById("pdpContactFormBox").scrollIntoView({ behavior: "smooth" })
);
document.getElementById("mobPdpVisitBtn").addEventListener("click", () => {
  document.querySelector('[data-enq-tab="visit"]').click();
  document.getElementById("pdpContactFormBox").scrollIntoView({ behavior: "smooth" });
});

/* ---- Screen 4: Auth & OTP Tabs ---- */
function setAuthTab(t) {
  ["login", "register", "otp"].forEach((k) => {
    document.getElementById("authPanel" + k[0].toUpperCase() + k.slice(1)).hidden = k !== t;
  });
  document.querySelectorAll("[data-auth-tab]").forEach((b) => {
    b.className = b.dataset.authTab === t ? "btn btn-sm btn-primary" : "btn btn-sm btn-outline";
  });
}
document.querySelectorAll("[data-auth-tab]").forEach((b) => b.addEventListener("click", () => setAuthTab(b.dataset.authTab)));
document.querySelectorAll("#authRoleGrid .role-card").forEach((c) =>
  c.addEventListener("click", () => {
    document.querySelectorAll("#authRoleGrid .role-card").forEach((x) => x.classList.toggle("active", x === c));
  })
);
document.getElementById("authGoOtpBtn").addEventListener("click", () => setAuthTab("otp"));
document.getElementById("authDemoLoginBtn").addEventListener("click", () => setScreen("account"));
document.getElementById("authVerifyOtpBtn").addEventListener("click", () => setScreen("account"));

/* ---- Screen 5: Customer Account ---- */
function renderAccountTab() {
  document.querySelectorAll("[data-acc-tab]").forEach((b) => {
    b.className = b.dataset.accTab === state.accTab ? "btn btn-sm btn-primary" : "btn btn-sm btn-outline";
  });
  const out = document.getElementById("accTabContent");
  if (state.accTab === "saved") {
    const saved = PROPERTIES.filter((p) => state.savedIds.has(p.id));
    out.innerHTML = saved.length
      ? `<div class="grid-3">${saved.map(standardCardHtml).join("")}</div>`
      : `<div style="padding:36px;text-align:center;background:var(--ivory);border:1px solid var(--soft-gray);border-radius:14px;"><strong>Your shortlist is currently empty</strong><p style="font-size:13.5px;color:var(--muted-ink);margin:6px 0 14px;">Tap the heart icon on any listing to save and compare homes here.</p><button type="button" class="btn btn-sm btn-primary" data-go="srp">Browse Properties</button></div>`;
    bindCardActions();
  } else if (state.accTab === "searches") {
    out.innerHTML = `<div style="display:grid;gap:12px;">
      <div class="form-box" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div><strong>3 BHK Ready Homes in Whitefield · Under ₹2.6 Cr</strong><p style="font-size:12.5px;color:var(--muted-ink);">Saved search fixture · Instant email alerts off</p></div>
        <button type="button" class="btn btn-sm btn-primary" data-go="srp">Run Search →</button>
      </div>
      <div class="form-box" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
        <div><strong>Commercial Fitted Offices · Gachibowli, Hyderabad</strong><p style="font-size:12.5px;color:var(--muted-ink);">Saved search fixture</p></div>
        <button type="button" class="btn btn-sm btn-primary" data-go="srp" data-preset-cat="Commercial">Run Search →</button>
      </div>
    </div>`;
    bindGoLinks();
  } else if (state.accTab === "enquiries") {
    out.innerHTML = `<div class="form-box"><strong>3 BHK Lake-View Residence, Whitefield (SAMPLE-01)</strong><p style="font-size:13px;color:var(--muted-ink);margin-top:4px;">Sent to Direct Owner · Status: Illustrative Enquiry Logged</p></div>`;
  } else {
    out.innerHTML = `<div class="form-box" style="max-width:520px;"><div class="field-stack"><label>Display Name</label><input class="field-input" value="Aarav Sharma" /></div><div class="field-stack"><label>Preferred City</label><input class="field-input" value="${state.city}" /></div><button type="button" class="btn btn-primary">Save Preferences (Demo)</button></div>`;
  }
}
document.querySelectorAll("[data-acc-tab]").forEach((b) =>
  b.addEventListener("click", () => {
    state.accTab = b.dataset.accTab;
    renderAccountTab();
  })
);

/* ---- Offer Modal & Banner ---- */
function openOfferModal() {
  lastFocusedBeforeModal = document.activeElement;
  document.getElementById("offerModal").hidden = false;
  document.getElementById("closeOfferModalBtn").focus();
}
["openOfferModalTop", "headerPostBtn", "megaOfferBtn", "sellerPostCta", "sellerOfferCta", "accPostBtn", "mobDrawerPostBtn"].forEach((id) => {
  document.getElementById(id)?.addEventListener("click", () => {
    closeAllOverlays();
    openOfferModal();
  });
});
document.getElementById("dismissBannerBtn").addEventListener("click", () => {
  document.getElementById("earlyAccessBanner").hidden = true;
});
["closeOfferModalBtn", "cancelOfferBtn"].forEach((id) =>
  document.getElementById(id).addEventListener("click", () => {
    document.getElementById("offerModal").hidden = true;
    lastFocusedBeforeModal?.focus();
  })
);
document.getElementById("confirmOfferBtn").addEventListener("click", () => {
  if (!document.getElementById("offerConsentBox").checked) {
    document.getElementById("offerConsentBox").focus();
    return;
  }
  document.getElementById("offerFeedback").hidden = false;
});

/* ---- Global Escape & Lightbox Keyboard Handling ---- */
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeAllOverlays();
    if (!document.getElementById("lightboxModal").hidden) {
      document.getElementById("lightboxModal").hidden = true;
      lastFocusedBeforeModal?.focus();
    }
    if (!document.getElementById("offerModal").hidden) {
      document.getElementById("offerModal").hidden = true;
      lastFocusedBeforeModal?.focus();
    }
  } else if (!document.getElementById("lightboxModal").hidden) {
    if (e.key === "ArrowRight") document.getElementById("lbNext").click();
    if (e.key === "ArrowLeft") document.getElementById("lbPrev").click();
  }
});

/* ---- Bind Card Hearts & Carousel Controls ---- */
function bindCardActions() {
  document.querySelectorAll("[data-save-prop]").forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      toggleSave(btn.dataset.saveProp);
    };
  });
  document.querySelectorAll("[data-slide-next]").forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.slideNext;
      const p = PROPERTIES.find((x) => x.id === id);
      cardSlides[id] = (cardSlides[id] + 1) % p.images.length;
      document.querySelector(`[data-slide-img="${id}"]`).src = p.images[cardSlides[id]];
      document.querySelector(`[data-slide-count="${id}"]`).textContent = `${cardSlides[id] + 1} / ${p.images.length}`;
    };
  });
  document.querySelectorAll("[data-slide-prev]").forEach((btn) => {
    btn.onclick = () => {
      const id = btn.dataset.slidePrev;
      const p = PROPERTIES.find((x) => x.id === id);
      cardSlides[id] = (cardSlides[id] - 1 + p.images.length) % p.images.length;
      document.querySelector(`[data-slide-img="${id}"]`).src = p.images[cardSlides[id]];
      document.querySelector(`[data-slide-count="${id}"]`).textContent = `${cardSlides[id] + 1} / ${p.images.length}`;
    };
  });
  bindGoLinks();
}

/* ---- Render Exact Real Property25 Footer ---- */
document.getElementById("recFooterGrid").innerHTML = `
  <div class="footer-brand-col">
    <div class="p25-brand">
      <img src="../../../../../public/branding/property25-mark.png" alt="property25" />
      <span class="p25-wordmark inverse">property<span>25</span></span>
    </div>
    <p style="font-size:13px;margin-top:12px;color:rgba(255,255,255,0.78);max-width:290px;">Discover residential and commercial properties across India with property25. Compare structured specifications and connect directly with property advertisers.</p>
    <div style="margin-top:14px;padding:10px 12px;border:1px solid rgba(255,255,255,0.18);border-radius:8px;font-size:12px;color:rgba(255,255,255,0.82);">Listings display available RERA disclosures, verified location hierarchy, and structured area details.</div>
  </div>
  ${FOOTER_COLUMNS.map((col) => `<div class="footer-col"><h3>${col.title}</h3><ul>${col.links.map((l) => `<li><a href="#screen-srp" data-go="srp">${l}</a></li>`).join("")}</ul></div>`).join("")}
`;

/* ---- Initial Boot ---- */
renderHomeFeatured();
renderPdpGallery();
syncSavedUI();
updateHeroQuery();
bindGoLinks();

const params = new URLSearchParams(location.search);
const initScreen = params.get("screen");
if (["home", "srp", "pdp", "auth", "account"].includes(initScreen)) {
  if (params.get("mode")) state.srpMode = params.get("mode");
  setScreen(initScreen);
}
