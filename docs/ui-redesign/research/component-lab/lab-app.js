import { LAB_LOCATIONS, LAB_RECENT_SEARCHES, LAB_PROPERTIES } from "./lab-data.js";

// ============================================================================
// 0. WORKBENCH CONTROLS (Font A/B Switcher & Reduced Motion Toggle)
// ============================================================================
const fontSelect = document.getElementById("fontModeSelect");
fontSelect?.addEventListener("change", (e) => {
  document.body.dataset.fontMode = e.target.value;
});

const rmBtn = document.getElementById("toggleReducedMotion");
rmBtn?.addEventListener("click", () => {
  const next = rmBtn.getAttribute("aria-pressed") !== "true";
  rmBtn.setAttribute("aria-pressed", String(next));
  rmBtn.textContent = `Reduced Motion: ${next ? "On" : "Off"}`;
  document.body.classList.toggle("reduce-motion", next);
});

// Active lab jump highlight
document.querySelectorAll(".lab-jump").forEach((link) => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".lab-jump").forEach((l) => l.classList.remove("active"));
    link.classList.add("active");
  });
});

// ============================================================================
// 1. GLOBAL NAVIGATION: MEGA MENU, CITY SELECTOR & ACCESSIBLE MOBILE DRAWER
// ============================================================================
const MEGA_DATA = {
  buy: [
    { heading: "Popular Categories", links: ["Residential Apartments", "Independent Houses & Villas", "Builder Floors", "Residential Plots"] },
    { heading: "By Budget", links: ["Under ₹75 Lakh", "₹75 Lakh – ₹1.5 Cr", "₹1.5 Cr – ₹3 Cr", "Above ₹3 Cr"] },
    { heading: "Quick Shortcuts", links: ["Ready to Move Homes", "Direct Owner Listings", "RERA Recorded Only", "Compare Shortlist"] },
  ],
  rent: [
    { heading: "Rental Homes", links: ["Flats for Rent", "Independent Houses", "Furnished Apartments", "Builder Floors"] },
    { heading: "PG & Co-living", links: ["Private Single Rooms", "Twin Sharing PG", "Managed Co-living Suites", "With Meals Included"] },
    { heading: "Tenant Tools", links: ["Rental Yield Calculator", "Locality Compare", "Direct Owner Rentals"] },
  ],
  commercial: [
    { heading: "Workspaces", links: ["Grade-A Office Spaces", "Managed Coworking", "IT Park Suites"] },
    { heading: "Retail & Industrial", links: ["High-Street Retail Shops", "Showrooms", "Warehouses & Logistics"] },
    { heading: "Commercial Intent", links: ["Buy Commercial", "Lease Commercial", "Commercial Map Search"] },
  ],
  projects: [
    { heading: "New Developments", links: ["All New Residential Projects", "Under Construction Launches", "Ready Townships"] },
    { heading: "Builders & Cities", links: ["Verified Developers Directory", "Bengaluru Projects", "Mumbai MMR Projects", "Delhi NCR Projects"] },
    { heading: "Due Diligence", links: ["Stamp Duty Calculator", "Home Loan EMI Calculator", "Buying Cost Breakdown"] },
  ],
  tools: [
    { heading: "Financial Calculators", links: ["Home Loan EMI Calculator", "Affordability Calculator", "Down Payment Planner", "Stamp Duty Estimator"] },
    { heading: "Property Research", links: ["Indian Land Area Converter", "Rental Yield Calculator", "Property Comparison Matrix", "Locality Comparison"] },
    { heading: "Guides & Support", links: ["Buyer & Tenant Guides", "Help Center & FAQs", "Report an Inaccurate Listing"] },
  ],
};

const h1MegaPanel = document.getElementById("h1MegaPanel");
const h1CityBtn = document.getElementById("h1CityBtn");
const h1CityPopover = document.getElementById("h1CityPopover");
const h1CityLabel = document.getElementById("h1CityLabel");
let activeMegaKey = null;

function closeHeaderPanels() {
  activeMegaKey = null;
  h1MegaPanel.hidden = true;
  h1CityPopover.hidden = true;
  h1CityBtn?.setAttribute("aria-expanded", "false");
  document.querySelectorAll("[data-mega]").forEach((b) => b.setAttribute("aria-expanded", "false"));
}

document.querySelectorAll("[data-mega]").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const key = btn.dataset.mega;
    if (activeMegaKey === key) {
      closeHeaderPanels();
      return;
    }
    closeHeaderPanels();
    activeMegaKey = key;
    btn.setAttribute("aria-expanded", "true");
    const cols = MEGA_DATA[key] || [];
    h1MegaPanel.innerHTML = cols
      .map(
        (c) => `<div class="mega-col"><h4>${c.heading}</h4><ul>${c.links
          .map((lbl) => `<li><a href="#lab-filters">${lbl} <span aria-hidden="true">→</span></a></li>`)
          .join("")}</ul></div>`
      )
      .join("");
    h1MegaPanel.hidden = false;
  });
});

const CITIES_LIST = ["All India", "Bengaluru", "Mumbai", "Gurugram", "Noida", "Hyderabad", "Pune", "Chennai", "Delhi NCR"];
h1CityBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  const willOpen = h1CityPopover.hidden;
  closeHeaderPanels();
  if (!willOpen) return;
  h1CityBtn.setAttribute("aria-expanded", "true");
  h1CityPopover.innerHTML = CITIES_LIST.map(
    (c) =>
      `<button type="button" role="option" class="f-chip" aria-pressed="${h1CityLabel.textContent === c}" data-pick-city="${c}">${c}</button>`
  ).join("");
  h1CityPopover.hidden = false;
  h1CityPopover.querySelectorAll("[data-pick-city]").forEach((b) => {
    b.addEventListener("click", () => {
      h1CityLabel.textContent = b.dataset.pickCity;
      closeHeaderPanels();
    });
  });
});

document.addEventListener("click", (e) => {
  if (!document.getElementById("headerH1Frame")?.contains(e.target)) closeHeaderPanels();
});

// Accessible Mobile Nav Drawer with focus restoration
const mobileNavDrawer = document.getElementById("mobileNavDrawer");
const openMobileNavBtn = document.getElementById("openMobileNavBtn");
const closeMobileNavBtn = document.getElementById("closeMobileNavBtn");

function closeMobileDrawer() {
  if (mobileNavDrawer.hidden) return;
  mobileNavDrawer.hidden = true;
  openMobileNavBtn?.setAttribute("aria-expanded", "false");
  openMobileNavBtn?.focus();
}
openMobileNavBtn?.addEventListener("click", () => {
  mobileNavDrawer.hidden = false;
  openMobileNavBtn.setAttribute("aria-expanded", "true");
  closeMobileNavBtn?.focus();
});
closeMobileNavBtn?.addEventListener("click", closeMobileDrawer);
mobileNavDrawer?.addEventListener("click", (e) => {
  if (e.target === mobileNavDrawer) closeMobileDrawer();
});

// ============================================================================
// 2. HERO VARIANTS & LIVE KEYBOARD-ACCESSIBLE INTELLIGENT SEARCH PROTOTYPE
// ============================================================================
const heroShell = document.getElementById("heroShell");
const heroBgLayer = document.getElementById("heroBgLayer");
const heroCopyBlock = document.getElementById("heroCopyBlock");
const heroSplitImage = document.getElementById("heroSplitImage");

document.querySelectorAll("#heroVariantSwitcher [data-hero]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#heroVariantSwitcher [data-hero]").forEach((b) => {
      b.classList.remove("active");
      b.setAttribute("aria-selected", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    const mode = btn.dataset.hero;
    heroShell.className = mode === "a" ? "hero-utility" : mode === "c" ? "hero-split" : "hero-daylight";
    heroBgLayer.hidden = mode !== "b";
    heroSplitImage.hidden = mode !== "c";
    heroCopyBlock.style.textAlign = mode === "b" ? "center" : "left";
    heroCopyBlock.style.margin = mode === "b" ? "0 auto" : "0";
  });
});

// Intelligent Search State
const searchState = {
  intent: "buy",
  locations: [],
  propertyType: null,
  budget: null,
  bhk: [],
  status: null,
  activeIndex: -1,
  openPopover: null,
};

const searchInput = document.getElementById("labSearchInput");
const acList = document.getElementById("labAutocompleteList");
const chipsWrap = document.getElementById("selectedLocationChips");
const popPanel = document.getElementById("heroPopoverPanel");
const mappedUrlOut = document.getElementById("mappedUrlOut");
const searchFeedbackOut = document.getElementById("searchFeedbackOut");
const resetHeroSearchBtn = document.getElementById("resetHeroSearchBtn");
const heroAppliedCount = document.getElementById("heroAppliedCount");

function updateHeroUrlAndBadges() {
  const qs = new URLSearchParams();
  qs.set("intent", searchState.intent);
  if (searchState.locations.length) qs.set("locality", searchState.locations.map((l) => l.label).join(","));
  if (searchState.propertyType) qs.set("propertyType", searchState.propertyType);
  if (searchState.budget) qs.set("maxPrice", searchState.budget.value);
  if (searchState.bhk.length) qs.set("bhk", searchState.bhk.join(","));
  if (searchState.status) qs.set("status", searchState.status);
  mappedUrlOut.textContent = `/search?${qs.toString()}`;

  const count =
    searchState.locations.length +
    (searchState.propertyType ? 1 : 0) +
    (searchState.budget ? 1 : 0) +
    searchState.bhk.length +
    (searchState.status ? 1 : 0);
  heroAppliedCount.textContent = String(count);
  resetHeroSearchBtn.hidden = count === 0;

  const btnType = document.getElementById("popBtnType");
  const btnBudget = document.getElementById("popBtnBudget");
  const btnBhk = document.getElementById("popBtnBhk");
  const btnStatus = document.getElementById("popBtnStatus");

  btnType.textContent = searchState.propertyType ? `${searchState.propertyType} ▾` : "Property Type ▾";
  btnType.classList.toggle("has-val", Boolean(searchState.propertyType));

  btnBudget.textContent = searchState.budget ? `${searchState.budget.label} ▾` : "Budget (₹) ▾";
  btnBudget.classList.toggle("has-val", Boolean(searchState.budget));

  btnBhk.hidden = !["buy", "rent", "projects"].includes(searchState.intent);
  btnBhk.textContent = searchState.bhk.length ? `${searchState.bhk.join(", ")} BHK ▾` : "BHK ▾";
  btnBhk.classList.toggle("has-val", searchState.bhk.length > 0);

  btnStatus.hidden = ["rent", "pg", "plots"].includes(searchState.intent);
  btnStatus.textContent = searchState.status ? `${searchState.status.replace(/_/g, " ")} ▾` : "Possession ▾";
  btnStatus.classList.toggle("has-val", Boolean(searchState.status));
}

function renderLocationChips() {
  chipsWrap.querySelectorAll(".loc-chip").forEach((c) => c.remove());
  for (const loc of searchState.locations) {
    const chip = document.createElement("span");
    chip.className = "loc-chip";
    chip.innerHTML = `<span>${loc.label}</span><button type="button" aria-label="Remove ${loc.label}">×</button>`;
    chip.querySelector("button").addEventListener("click", () => {
      searchState.locations = searchState.locations.filter((x) => x.id !== loc.id);
      renderLocationChips();
      updateHeroUrlAndBadges();
    });
    chipsWrap.insertBefore(chip, searchInput);
  }
}

let currentMatches = [];
function renderAutocomplete(query, forceLoading = false) {
  if (forceLoading) {
    acList.innerHTML = `<div style="padding:12px;display:flex;flex-direction:column;gap:8px;"><div class="skel" style="height:20px;width:40%;"></div><div class="skel" style="height:38px;width:100%;"></div><div class="skel" style="height:38px;width:100%;"></div></div>`;
    acList.hidden = false;
    searchInput.setAttribute("aria-expanded", "true");
    return;
  }
  const q = query.trim().toLowerCase();
  if (!q) {
    currentMatches = LAB_LOCATIONS.slice(0, 6);
    acList.innerHTML =
      `<div class="ac-group-title">Recent Searches</div>` +
      LAB_RECENT_SEARCHES.map(
        (r) => `<button type="button" class="ac-option" data-recent="${r}"><span><strong>${r}</strong></span><span class="ac-kind">Recent</span></button>`
      ).join("") +
      `<div class="ac-group-title">Popular Cities &amp; Corridors</div>` +
      currentMatches
        .map(
          (item, i) =>
            `<button type="button" role="option" id="ac-opt-${i}" class="ac-option" aria-selected="${i === searchState.activeIndex}" data-loc-id="${item.id}"><span><strong>${item.label}</strong><br/><small>${item.sub}</small></span><span class="ac-kind">${item.kind}</span></button>`
        )
        .join("");
  } else {
    currentMatches = LAB_LOCATIONS.filter(
      (x) => x.label.toLowerCase().includes(q) || x.sub.toLowerCase().includes(q)
    );
    if (currentMatches.length === 0) {
      acList.innerHTML = `<div style="padding:16px;text-align:center;font-size:13px;color:var(--muted-ink);">No locations match "<strong>${query.replace(/</g, "&lt;")}</strong>". Try Bengaluru, Whitefield, Powai, or Sector 43.</div>`;
    } else {
      const grouped = ["CITY", "LOCALITY", "PROJECT"]
        .map((k) => ({ kind: k, items: currentMatches.filter((m) => m.kind === k) }))
        .filter((g) => g.items.length > 0);
      let flatIdx = 0;
      acList.innerHTML = grouped
        .map((g) => {
          const rows = g.items
            .map((item) => {
              const i = flatIdx++;
              return `<button type="button" role="option" id="ac-opt-${i}" class="ac-option" aria-selected="${i === searchState.activeIndex}" data-loc-id="${item.id}"><span><strong>${item.label}</strong><br/><small>${item.sub}</small></span><span class="ac-kind">${item.kind}</span></button>`;
            })
            .join("");
          const groupTitles = { CITY: "Cities", LOCALITY: "Localities", PROJECT: "Projects" };
          return `<div class="ac-group-title">${groupTitles[g.kind] || g.kind}</div>${rows}`;
        })
        .join("");
      // Keep currentMatches in flat rendered order for keyboard selection
      currentMatches = grouped.flatMap((g) => g.items);
    }
  }
  acList.hidden = false;
  searchInput.setAttribute("aria-expanded", "true");

  acList.querySelectorAll("[data-loc-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const picked = LAB_LOCATIONS.find((x) => x.id === btn.dataset.locId);
      selectLocation(picked);
    });
  });
  acList.querySelectorAll("[data-recent]").forEach((btn) => {
    btn.addEventListener("click", () => {
      searchInput.value = btn.dataset.recent.split(" · ")[0];
      closeAutocomplete();
      searchFeedbackOut.textContent = `Applied recent search: ${btn.dataset.recent}`;
    });
  });
}

function selectLocation(loc) {
  if (!loc) return;
  if (!searchState.locations.some((x) => x.id === loc.id) && searchState.locations.length < 3) {
    searchState.locations.push(loc);
  }
  searchInput.value = "";
  renderLocationChips();
  updateHeroUrlAndBadges();
  closeAutocomplete();
  searchInput.focus();
  searchFeedbackOut.textContent = `Selected ${loc.label} (${loc.kind})`;
}

function closeAutocomplete() {
  acList.hidden = true;
  searchInput.setAttribute("aria-expanded", "false");
  searchState.activeIndex = -1;
}

searchInput?.addEventListener("focus", () => renderAutocomplete(searchInput.value));
searchInput?.addEventListener("input", () => {
  searchState.activeIndex = -1;
  renderAutocomplete(searchInput.value);
});
searchInput?.addEventListener("keydown", (e) => {
  if (acList.hidden && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
    renderAutocomplete(searchInput.value);
    return;
  }
  if (e.key === "ArrowDown") {
    e.preventDefault();
    if (currentMatches.length) {
      searchState.activeIndex = (searchState.activeIndex + 1) % currentMatches.length;
      renderAutocomplete(searchInput.value);
    }
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    if (currentMatches.length) {
      searchState.activeIndex = (searchState.activeIndex - 1 + currentMatches.length) % currentMatches.length;
      renderAutocomplete(searchInput.value);
    }
  } else if (e.key === "Enter" && !acList.hidden && searchState.activeIndex >= 0) {
    e.preventDefault();
    selectLocation(currentMatches[searchState.activeIndex]);
  } else if (e.key === "Escape") {
    closeAutocomplete();
  }
});

// Intent tabs
document.querySelectorAll("#searchIntentTabs [data-intent]").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll("#searchIntentTabs [data-intent]").forEach((t) => t.setAttribute("aria-selected", "false"));
    tab.setAttribute("aria-selected", "true");
    searchState.intent = tab.dataset.intent;
    searchState.propertyType = null;
    searchState.budget = null;
    searchState.bhk = [];
    searchState.status = null;
    popPanel.hidden = true;
    searchState.openPopover = null;
    updateHeroUrlAndBadges();
  });
});

// Popover Filter Triggers
const POP_OPTIONS = {
  type: () =>
    searchState.intent === "commercial"
      ? ["Office Space", "Retail Shop", "Coworking", "Warehouse"]
      : searchState.intent === "plots"
      ? ["Residential Plot", "Commercial Land", "Farm Plot"]
      : ["Apartment", "Independent House", "Villa", "Builder Floor"],
  budget: () =>
    searchState.intent === "rent" || searchState.intent === "pg"
      ? [
          { label: "Up to ₹25k/mo", value: "25000" },
          { label: "Up to ₹50k/mo", value: "50000" },
          { label: "Up to ₹1L/mo", value: "100000" },
        ]
      : [
          { label: "Up to ₹75 Lakh", value: "7500000" },
          { label: "Up to ₹1.5 Cr", value: "15000000" },
          { label: "Up to ₹3 Cr", value: "30000000" },
          { label: "Up to ₹5 Cr", value: "50000000" },
        ],
  bhk: () => [1, 2, 3, 4, 5],
  status: () => ["READY_TO_MOVE", "UNDER_CONSTRUCTION", "NEW_LAUNCH"],
};

document.querySelectorAll("[data-pop]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.pop;
    if (searchState.openPopover === key) {
      popPanel.hidden = true;
      searchState.openPopover = null;
      btn.setAttribute("aria-expanded", "false");
      return;
    }
    document.querySelectorAll("[data-pop]").forEach((b) => b.setAttribute("aria-expanded", "false"));
    btn.setAttribute("aria-expanded", "true");
    searchState.openPopover = key;
    const opts = POP_OPTIONS[key]();
    popPanel.innerHTML = opts
      .map((opt) => {
        if (key === "budget") {
          const sel = searchState.budget?.value === opt.value;
          return `<button type="button" class="f-chip" aria-pressed="${sel}" data-pick-val="${opt.value}" data-pick-lbl="${opt.label}">${opt.label}</button>`;
        }
        if (key === "bhk") {
          const sel = searchState.bhk.includes(opt);
          return `<button type="button" class="f-chip" aria-pressed="${sel}" data-pick-val="${opt}">${opt === 5 ? "5+ BHK" : `${opt} BHK`}</button>`;
        }
        const val = String(opt);
        const sel = key === "type" ? searchState.propertyType === val : searchState.status === val;
        return `<button type="button" class="f-chip" aria-pressed="${sel}" data-pick-val="${val}">${val.replace(/_/g, " ")}</button>`;
      })
      .join("");
    popPanel.hidden = false;
    popPanel.querySelectorAll("[data-pick-val]").forEach((item) => {
      item.addEventListener("click", () => {
        const v = item.dataset.pickVal;
        if (key === "type") searchState.propertyType = searchState.propertyType === v ? null : v;
        if (key === "status") searchState.status = searchState.status === v ? null : v;
        if (key === "budget") {
          searchState.budget = searchState.budget?.value === v ? null : { value: v, label: item.dataset.pickLbl };
        }
        if (key === "bhk") {
          const n = Number(v);
          searchState.bhk = searchState.bhk.includes(n) ? searchState.bhk.filter((x) => x !== n) : [...searchState.bhk, n].sort();
        }
        updateHeroUrlAndBadges();
        // Refresh pressed states
        popPanel.hidden = key !== "bhk";
        if (key !== "bhk") searchState.openPopover = null;
        else btn.click();
      });
    });
  });
});

document.getElementById("simSearchLoadingBtn")?.addEventListener("click", () => {
  renderAutocomplete("", true);
  searchFeedbackOut.textContent = "Loading suggestions (simulated 600ms debounce)...";
  setTimeout(() => {
    renderAutocomplete(searchInput.value, false);
    searchFeedbackOut.textContent = "Loaded Pan-India location fixtures";
  }, 600);
});

resetHeroSearchBtn?.addEventListener("click", () => {
  searchState.locations = [];
  searchState.propertyType = null;
  searchState.budget = null;
  searchState.bhk = [];
  searchState.status = null;
  popPanel.hidden = true;
  renderLocationChips();
  updateHeroUrlAndBadges();
  searchFeedbackOut.textContent = "All hero refinements cleared";
});

document.getElementById("labSearchSubmit")?.addEventListener("click", () => {
  closeAutocomplete();
  searchFeedbackOut.textContent = `Prototype search submitted → ${mappedUrlOut.textContent} (no production redirect)`;
});
updateHeroUrlAndBadges();

// ============================================================================
// 3. PROPERTY CARDS: SAVE SYNC, CAROUSEL & COMPARE TOGGLE
// ============================================================================
const savedIds = new Set(["fix-01"]);
const globalSavedCount = document.getElementById("globalSavedCount");

function syncHearts() {
  if (globalSavedCount) globalSavedCount.textContent = String(savedIds.size);
  document.querySelectorAll("[data-save-id]").forEach((btn) => {
    const saved = savedIds.has(btn.dataset.saveId);
    btn.setAttribute("aria-pressed", String(saved));
    const svg = btn.querySelector("svg");
    if (svg) svg.setAttribute("fill", saved ? "currentColor" : "none");
  });
}

document.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-save-id]");
  if (!btn) return;
  const id = btn.dataset.saveId;
  if (savedIds.has(id)) savedIds.delete(id);
  else savedIds.add(id);
  syncHearts();
});
syncHearts();

// Horizontal List Card Inline Carousel
const listSlides = LAB_PROPERTIES[0].images;
let listIdx = 0;
function updateListCarousel() {
  const img = document.getElementById("listCarouselImg");
  const counter = document.getElementById("listSlideCounter");
  if (img) img.src = listSlides[listIdx];
  if (counter) counter.textContent = `${listIdx + 1} / ${listSlides.length}`;
}
document.getElementById("listPrevBtn")?.addEventListener("click", () => {
  listIdx = (listIdx - 1 + listSlides.length) % listSlides.length;
  updateListCarousel();
});
document.getElementById("listNextBtn")?.addEventListener("click", () => {
  listIdx = (listIdx + 1) % listSlides.length;
  updateListCarousel();
});

const compareToggleBtn = document.getElementById("compareToggleDemoBtn");
compareToggleBtn?.addEventListener("click", () => {
  const active = compareToggleBtn.getAttribute("aria-pressed") !== "true";
  compareToggleBtn.setAttribute("aria-pressed", String(active));
  compareToggleBtn.textContent = active ? "✓ Added to Compare" : "Compare";
  compareToggleBtn.classList.toggle("btn-secondary", active);
  compareToggleBtn.classList.toggle("btn-outline", !active);
});

// ============================================================================
// 4. GALLERY PROTOTYPE & ACCESSIBLE FULLSCREEN LIGHTBOX
// ============================================================================
const GALLERY_PHOTOS = [
  { src: "../../../../public/images/properties/prestige-lakeside-habitat.jpg", cap: "Exterior Elevation & Landscaped Courtyard (Sample 1/4)" },
  { src: "../../../../public/images/hero/luxury-living-interior.jpg", cap: "Living Room & Balcony Terrace (Sample 2/4)" },
  { src: "../../../../public/images/categories/residential-apartments.jpg", cap: "Tower Facade & Amenities View (Sample 3/4)" },
  { src: "../../../../public/images/categories/independent-villas.jpg", cap: "Clubhouse & Garden Deck (Sample 4/4)" },
];
const galleryMount = document.getElementById("galleryMount");
const lightbox = document.getElementById("galleryLightbox");
const lightboxImg = document.getElementById("lightboxImg");
const lightboxCaption = document.getElementById("lightboxCaption");
let lbIdx = 0;
let lbOpener = null;

function openLightbox(idx, openerEl) {
  lbIdx = idx;
  lbOpener = openerEl;
  lightboxImg.src = GALLERY_PHOTOS[lbIdx].src;
  lightboxImg.alt = GALLERY_PHOTOS[lbIdx].cap;
  lightboxCaption.textContent = GALLERY_PHOTOS[lbIdx].cap;
  lightbox.hidden = false;
  document.getElementById("closeLightboxBtn")?.focus();
}
function closeLightbox() {
  if (lightbox.hidden) return;
  lightbox.hidden = true;
  lbOpener?.focus();
}
function stepLightbox(delta) {
  lbIdx = (lbIdx + delta + GALLERY_PHOTOS.length) % GALLERY_PHOTOS.length;
  lightboxImg.src = GALLERY_PHOTOS[lbIdx].src;
  lightboxImg.alt = GALLERY_PHOTOS[lbIdx].cap;
  lightboxCaption.textContent = GALLERY_PHOTOS[lbIdx].cap;
}

document.getElementById("closeLightboxBtn")?.addEventListener("click", closeLightbox);
document.getElementById("lbPrevBtn")?.addEventListener("click", () => stepLightbox(-1));
document.getElementById("lbNextBtn")?.addEventListener("click", () => stepLightbox(1));
lightbox?.addEventListener("click", (e) => {
  if (e.target === lightbox) closeLightbox();
});

function renderGallery(mode) {
  if (mode === "loading") {
    galleryMount.innerHTML = `<div class="gallery-bento"><div class="skel" style="aspect-ratio:16/10;"></div><div class="gallery-side"><div class="skel"></div><div class="skel"></div></div></div>`;
    return;
  }
  if (mode === "missing") {
    galleryMount.innerHTML = `<div class="form-card" style="min-height:240px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:var(--ivory);text-align:center;">
      <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--slate-blue)" stroke-width="1.6"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
      <strong style="font-family:var(--font-display);font-size:16px;">Photos not yet uploaded by advertiser</strong>
      <p style="font-size:13px;color:var(--muted-ink);max-width:420px;">You can still inspect verified area specifications, locality context, and request photos directly from the advertiser.</p>
    </div>`;
    return;
  }
  const guestMarkup =
    mode === "guest"
      ? `<div class="guest-overlay">
          <span class="meta-tag winner">PRIVACY-PROTECTED GALLERY</span>
          <strong style="font-family:var(--font-display);font-size:18px;">Sign in &amp; add mobile to unlock all 4 photos &amp; exact pin</strong>
          <p style="font-size:13px;max-width:380px;opacity:.9;">Property Viewers do not need an OTP — preserves Property25's existing <code>requiresPhoneVerification</code> security policy while keeping a clear cover preview.</p>
          <div style="display:flex;gap:8px;"><button type="button" class="btn btn-sm btn-primary">Sign In to Unlock</button><button type="button" class="btn btn-sm btn-ivory">Create Account</button></div>
        </div>`
      : "";
  galleryMount.innerHTML = `
    <div class="gallery-bento">
      <div class="gallery-main" tabindex="0" role="button" aria-label="Open photo 1 in fullscreen lightbox" data-open-lb="0">
        <img src="${GALLERY_PHOTOS[0].src}" alt="${GALLERY_PHOTOS[0].cap}" />
        <span class="trust-badge">✓ RERA Recorded</span>
        ${guestMarkup}
      </div>
      <div class="gallery-side">
        <div class="gallery-thumb" tabindex="0" role="button" aria-label="Open photo 2 in fullscreen lightbox" data-open-lb="1">
          <img src="${GALLERY_PHOTOS[1].src}" alt="${GALLERY_PHOTOS[1].cap}" />
        </div>
        <div class="gallery-thumb" tabindex="0" role="button" aria-label="View all 4 photos in lightbox" data-open-lb="2">
          <img src="${GALLERY_PHOTOS[2].src}" alt="${GALLERY_PHOTOS[2].cap}" />
          <span class="gallery-count-pill">View All 4 Photos</span>
        </div>
      </div>
    </div>`;
  if (mode === "photos") {
    galleryMount.querySelectorAll("[data-open-lb]").forEach((el) => {
      const open = () => openLightbox(Number(el.dataset.openLb), el);
      el.addEventListener("click", open);
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    });
  }
}
document.querySelectorAll("#galleryModeSwitcher [data-gmode]").forEach((b) => {
  b.addEventListener("click", () => {
    document.querySelectorAll("#galleryModeSwitcher [data-gmode]").forEach((x) => {
      x.classList.remove("active");
      x.setAttribute("aria-selected", "false");
    });
    b.classList.add("active");
    b.setAttribute("aria-selected", "true");
    renderGallery(b.dataset.gmode);
  });
});
renderGallery("photos");

// Category Icon Rail Selection
document.querySelectorAll("#catIconRail .icon-rail-btn").forEach((b) => {
  b.addEventListener("click", () => {
    document.querySelectorAll("#catIconRail .icon-rail-btn").forEach((x) => {
      x.classList.remove("active");
      x.setAttribute("aria-selected", "false");
    });
    b.classList.add("active");
    b.setAttribute("aria-selected", "true");
  });
});

// ============================================================================
// 6. LIVE INTERACTIVE FILTER & SEARCH RESULTS + SPLIT-MAP SYNC
// ============================================================================
const filterState = {
  category: "ALL",
  minL: 0,
  maxL: 400,
  bhk: [],
  reraOnly: false,
  sort: "relevance",
  view: "grid",
  hoveredId: null,
};

const minBudgetInput = document.getElementById("minBudgetInput");
const maxBudgetInput = document.getElementById("maxBudgetInput");
const maxBudgetSlider = document.getElementById("maxBudgetSlider");
const budgetReadout = document.getElementById("budgetReadout");
const filterReraCheck = document.getElementById("filterReraCheck");
const srpSortSelect = document.getElementById("srpSortSelect");
const srpResultsMount = document.getElementById("srpResultsMount");
const srpResultCount = document.getElementById("srpResultCount");
const activeFilterChipsRow = document.getElementById("activeFilterChipsRow");
const mobileFilterCount = document.getElementById("mobileFilterCount");

function formatLakhs(l) {
  return l >= 100 ? `₹${(l / 100).toFixed(2)} Cr` : `₹${l} Lakh`;
}

function getFilteredListings() {
  let list = LAB_PROPERTIES.filter((p) => {
    if (filterState.category !== "ALL" && p.category !== filterState.category) return false;
    if (p.priceLakhs < filterState.minL || p.priceLakhs > filterState.maxL) return false;
    if (filterState.bhk.length > 0 && !filterState.bhk.includes(p.bhk)) return false;
    if (filterState.reraOnly && !p.rera) return false;
    return true;
  });
  if (filterState.sort === "price_asc") list = [...list].sort((a, b) => a.priceLakhs - b.priceLakhs);
  if (filterState.sort === "price_desc") list = [...list].sort((a, b) => b.priceLakhs - a.priceLakhs);
  return list;
}

function renderSrp() {
  const items = getFilteredListings();
  srpResultCount.textContent = `${items.length} illustrative ${items.length === 1 ? "listing" : "listings"}`;
  budgetReadout.textContent = `${formatLakhs(filterState.minL)} – ${formatLakhs(filterState.maxL)}`;

  // Sync pressed UI
  document.querySelectorAll("[data-fcat]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.fcat === filterState.category)));
  document.querySelectorAll("[data-fbhk]").forEach((b) => b.setAttribute("aria-pressed", String(filterState.bhk.includes(Number(b.dataset.fbhk)))));
  filterReraCheck.checked = filterState.reraOnly;

  // Render removable chips
  const chips = [];
  if (filterState.category !== "ALL") chips.push({ key: "cat", label: filterState.category });
  if (filterState.minL > 0 || filterState.maxL < 400) chips.push({ key: "budget", label: `${formatLakhs(filterState.minL)}–${formatLakhs(filterState.maxL)}` });
  filterState.bhk.forEach((b) => chips.push({ key: `bhk-${b}`, label: `${b} BHK` }));
  if (filterState.reraOnly) chips.push({ key: "rera", label: "RERA Recorded" });

  mobileFilterCount.textContent = String(chips.length);
  activeFilterChipsRow.querySelectorAll(".active-chip").forEach((c) => c.remove());
  for (const ch of chips) {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "active-chip";
    el.setAttribute("aria-label", `Remove ${ch.label} filter`);
    el.innerHTML = `<span>${ch.label}</span><span aria-hidden="true">×</span>`;
    el.addEventListener("click", () => {
      if (ch.key === "cat") filterState.category = "ALL";
      if (ch.key === "budget") {
        filterState.minL = 0;
        filterState.maxL = 400;
        minBudgetInput.value = "0";
        maxBudgetInput.value = "400";
        maxBudgetSlider.value = "400";
      }
      if (ch.key.startsWith("bhk-")) {
        const n = Number(ch.key.split("-")[1]);
        filterState.bhk = filterState.bhk.filter((x) => x !== n);
      }
      if (ch.key === "rera") filterState.reraOnly = false;
      renderSrp();
    });
    activeFilterChipsRow.appendChild(el);
  }

  if (items.length === 0) {
    srpResultsMount.innerHTML = `<div class="form-card" style="text-align:center;padding:36px 20px;background:var(--ivory);">
      <h3 style="font-family:var(--font-display);font-size:18px;font-weight:800;">No illustrative properties match these filters</h3>
      <p style="font-size:13.5px;color:var(--muted-ink);margin:6px 0 14px;">Adjust budget, BHK, or category filters to view available fixtures.</p>
      <button type="button" class="btn btn-sm btn-primary" id="inlineResetSrpBtn">Reset Filters</button>
    </div>`;
    document.getElementById("inlineResetSrpBtn")?.addEventListener("click", resetAllFilters);
    return;
  }

  const cardsHtml = items
    .map(
      (p) => `<article class="p-card" data-srp-card="${p.id}">
        <div class="p-media">
          <img src="${p.images[0]}" alt="${p.title}" />
          ${p.rera ? `<span class="trust-badge">✓ RERA</span>` : `<span class="trust-badge slate">${p.category}</span>`}
          <button type="button" class="heart-btn" data-save-id="${p.id}" aria-label="Save ${p.title}" aria-pressed="${savedIds.has(p.id)}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="${savedIds.has(p.id) ? "currentColor" : "none"}" stroke="currentColor" stroke-width="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
          </button>
        </div>
        <div class="p-body">
          <div class="p-meta-row"><span>${p.category} · ${p.type}</span><span style="color:var(--muted-ink);text-transform:none;">${p.possession}</span></div>
          <div class="p-price-row"><span class="p-price tnum">${p.priceLabel}</span><span class="p-rate tnum">${p.rateLabel}</span></div>
          <h3 class="p-title">${p.title}</h3>
          <p class="p-loc">${p.locality}, ${p.city}</p>
          <div class="p-specs-inline"><span>${p.areaLabel}</span><span>·</span><span>${p.bhk ? `${p.bhk} BHK` : p.workstations || p.floor}</span><span>·</span><span>${p.facing}</span></div>
        </div>
      </article>`
    )
    .join("");

  if (filterState.view === "split-map") {
    const pinsHtml = items
      .map(
        (p) =>
          `<button type="button" class="map-pin tnum ${filterState.hoveredId === p.id ? "active" : ""}" data-pin-id="${p.id}" style="top:${p.mapPos.top};left:${p.mapPos.left};" aria-label="${p.title} ${p.priceLabel}">${p.priceLabel}</button>`
      )
      .join("");
    srpResultsMount.innerHTML = `<div class="split-map-grid">
      <div style="display:grid;grid-template-columns:1fr;gap:14px;">${cardsHtml}</div>
      <div class="mock-map-canvas" role="region" aria-label="Illustrative interactive map synchronization prototype">
        <div style="position:relative;z-index:2;display:inline-flex;padding:5px 10px;border-radius:8px;background:rgba(255,255,255,0.92);border:1px solid var(--soft-gray);font-size:11.5px;font-weight:700;color:var(--slate-blue);">Illustrative Leaflet Split-Map Sync (Hover cards ↔ pins)</div>
        ${pinsHtml}
      </div>
    </div>`;

    srpResultsMount.querySelectorAll("[data-srp-card]").forEach((card) => {
      card.addEventListener("mouseenter", () => {
        const id = card.dataset.srpCard;
        srpResultsMount.querySelectorAll(".map-pin").forEach((pin) => pin.classList.toggle("active", pin.dataset.pinId === id));
      });
    });
    srpResultsMount.querySelectorAll("[data-pin-id]").forEach((pin) => {
      pin.addEventListener("click", () => {
        const id = pin.dataset.pinId;
        srpResultsMount.querySelectorAll(".map-pin").forEach((x) => x.classList.toggle("active", x.dataset.pinId === id));
        const targetCard = srpResultsMount.querySelector(`[data-srp-card="${id}"]`);
        targetCard?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    });
  } else {
    srpResultsMount.innerHTML = `<div class="grid-2">${cardsHtml}</div>`;
  }
}

function resetAllFilters() {
  filterState.category = "ALL";
  filterState.minL = 0;
  filterState.maxL = 400;
  filterState.bhk = [];
  filterState.reraOnly = false;
  minBudgetInput.value = "0";
  maxBudgetInput.value = "400";
  maxBudgetSlider.value = "400";
  renderSrp();
}

document.querySelectorAll("#filterCategoryGroup [data-fcat]").forEach((b) => {
  b.addEventListener("click", () => {
    filterState.category = b.dataset.fcat;
    renderSrp();
  });
});
document.querySelectorAll("#filterBhkGroup [data-fbhk]").forEach((b) => {
  b.addEventListener("click", () => {
    const n = Number(b.dataset.fbhk);
    filterState.bhk = filterState.bhk.includes(n) ? filterState.bhk.filter((x) => x !== n) : [...filterState.bhk, n];
    renderSrp();
  });
});
minBudgetInput?.addEventListener("input", () => {
  filterState.minL = Math.max(0, Math.min(Number(minBudgetInput.value) || 0, filterState.maxL));
  renderSrp();
});
maxBudgetInput?.addEventListener("input", () => {
  filterState.maxL = Math.max(filterState.minL, Math.min(Number(maxBudgetInput.value) || 400, 400));
  maxBudgetSlider.value = String(filterState.maxL);
  renderSrp();
});
maxBudgetSlider?.addEventListener("input", () => {
  filterState.maxL = Number(maxBudgetSlider.value);
  maxBudgetInput.value = String(filterState.maxL);
  renderSrp();
});
filterReraCheck?.addEventListener("change", () => {
  filterState.reraOnly = filterReraCheck.checked;
  renderSrp();
});
srpSortSelect?.addEventListener("change", () => {
  filterState.sort = srpSortSelect.value;
  renderSrp();
});
document.getElementById("resetAllFiltersBtn")?.addEventListener("click", resetAllFilters);

document.querySelectorAll("#srpViewSwitcher [data-view]").forEach((b) => {
  b.addEventListener("click", () => {
    document.querySelectorAll("#srpViewSwitcher [data-view]").forEach((x) => {
      x.classList.remove("active");
      x.setAttribute("aria-selected", "false");
    });
    b.classList.add("active");
    b.setAttribute("aria-selected", "true");
    filterState.view = b.dataset.view;
    renderSrp();
  });
});

// Mobile Filter Drawer
const mobileFilterDrawer = document.getElementById("mobileFilterDrawer");
const openMobileFiltersBtn = document.getElementById("openMobileFiltersBtn");
const closeMobileFilterBtn = document.getElementById("closeMobileFilterBtn");
const mobileFilterBody = document.getElementById("mobileFilterBody");

function openMobileFilters() {
  mobileFilterBody.innerHTML = `
    <div class="filter-block"><h4>Asset Category</h4><div class="chip-wrap">${["ALL", "Residential", "Commercial", "Plots & Land"]
      .map((c) => `<button type="button" class="f-chip" data-mfcat="${c}" aria-pressed="${filterState.category === c}">${c === "ALL" ? "All" : c}</button>`)
      .join("")}</div></div>
    <div class="filter-block"><h4>BHK Configuration</h4><div class="chip-wrap">${[2, 3, 4]
      .map((n) => `<button type="button" class="f-chip" data-mfbhk="${n}" aria-pressed="${filterState.bhk.includes(n)}">${n} BHK</button>`)
      .join("")}</div></div>
    <div class="filter-block"><h4>Verification</h4><label style="display:flex;align-items:center;gap:8px;font-size:13.5px;font-weight:600;min-height:44px;"><input type="checkbox" id="mobReraChk" ${filterState.reraOnly ? "checked" : ""} style="width:18px;height:18px;accent-color:var(--burgundy);" /> RERA Recorded Only</label></div>`;
  mobileFilterBody.querySelectorAll("[data-mfcat]").forEach((b) =>
    b.addEventListener("click", () => {
      filterState.category = b.dataset.mfcat;
      openMobileFilters();
      renderSrp();
    })
  );
  mobileFilterBody.querySelectorAll("[data-mfbhk]").forEach((b) =>
    b.addEventListener("click", () => {
      const n = Number(b.dataset.mfbhk);
      filterState.bhk = filterState.bhk.includes(n) ? filterState.bhk.filter((x) => x !== n) : [...filterState.bhk, n];
      openMobileFilters();
      renderSrp();
    })
  );
  document.getElementById("mobReraChk")?.addEventListener("change", (e) => {
    filterState.reraOnly = e.target.checked;
    renderSrp();
  });
  mobileFilterDrawer.hidden = false;
  closeMobileFilterBtn?.focus();
}
function closeMobileFilters() {
  if (mobileFilterDrawer.hidden) return;
  mobileFilterDrawer.hidden = true;
  openMobileFiltersBtn?.focus();
}
openMobileFiltersBtn?.addEventListener("click", openMobileFilters);
closeMobileFilterBtn?.addEventListener("click", closeMobileFilters);
document.getElementById("mobApplyFiltersBtn")?.addEventListener("click", closeMobileFilters);
document.getElementById("mobResetFiltersBtn")?.addEventListener("click", () => {
  resetAllFilters();
  openMobileFilters();
});
renderSrp();

// ============================================================================
// 7. PROPERTY DETAIL SUMMARY PROTOTYPE (3 MODES)
// ============================================================================
const detailMount = document.getElementById("detailSummaryMount");
function renderDetailSummary(mode) {
  const headerTop = `
    <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:14px;padding-bottom:16px;border-bottom:1px solid var(--soft-gray);">
      <div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
          <span class="meta-tag">For Sale · Apartment</span>
          <span class="badge-rec">✓ RERA Recorded</span>
          <span class="badge-alt">Ready to Move</span>
        </div>
        <h3 style="font-family:var(--font-display);font-size:24px;font-weight:800;line-height:1.18;">3 BHK Lake-View Residence, Whitefield</h3>
        <p style="font-size:13.5px;color:var(--muted-ink);margin-top:4px;">ITPL Main Road, Whitefield, Bengaluru · Ref SAMPLE-01</p>
      </div>
      <div style="text-align:right;">
        <div class="tnum" style="font-family:var(--font-display);font-size:28px;font-weight:800;color:var(--deep-slate);">₹2.48 Cr</div>
        <div class="tnum" style="font-size:12.5px;color:var(--muted-ink);">₹15,500 / sq.ft. · Negotiable</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;margin-top:8px;">
          <a href="#lab-states" class="meta-tag">Est. EMI ₹1.72 L/mo →</a>
          <a href="#lab-states" class="meta-tag">Stamp Duty →</a>
        </div>
      </div>
    </div>`;

  let bodyHtml = "";
  if (mode === "grouped") {
    bodyHtml = `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:10px;margin-top:16px;">
      <div class="form-card" style="padding:12px;background:var(--ivory);"><span style="font-size:11px;font-weight:700;color:var(--slate-blue);text-transform:uppercase;">Configuration</span><strong style="display:block;font-size:14.5px;margin-top:2px;">3 BHK · 3 Baths · 2 Balconies</strong></div>
      <div class="form-card" style="padding:12px;background:var(--ivory);"><span style="font-size:11px;font-weight:700;color:var(--slate-blue);text-transform:uppercase;">Carpet / Super Area</span><strong style="display:block;font-size:14.5px;margin-top:2px;" class="tnum">1,185 / 1,600 sq.ft.</strong></div>
      <div class="form-card" style="padding:12px;background:var(--ivory);"><span style="font-size:11px;font-weight:700;color:var(--slate-blue);text-transform:uppercase;">Floor &amp; Facing</span><strong style="display:block;font-size:14.5px;margin-top:2px;">9th of 24 · North-East</strong></div>
      <div class="form-card" style="padding:12px;background:var(--ivory);"><span style="font-size:11px;font-weight:700;color:var(--slate-blue);text-transform:uppercase;">Furnishing &amp; Parking</span><strong style="display:block;font-size:14.5px;margin-top:2px;">Semi-Furnished · 2 Covered</strong></div>
    </div>`;
  } else if (mode === "dense") {
    bodyHtml = `<table style="width:100%;border-collapse:collapse;margin-top:14px;font-size:13px;">
      <tbody>
        <tr style="border-bottom:1px solid var(--soft-gray);"><td style="padding:8px;color:var(--muted-ink);">Carpet Area</td><td style="padding:8px;font-weight:700;" class="tnum">1,185 sq.ft.</td><td style="padding:8px;color:var(--muted-ink);">Super Built-up</td><td style="padding:8px;font-weight:700;" class="tnum">1,600 sq.ft.</td></tr>
        <tr style="border-bottom:1px solid var(--soft-gray);"><td style="padding:8px;color:var(--muted-ink);">Bedrooms / Baths</td><td style="padding:8px;font-weight:700;">3 BHK / 3 Baths</td><td style="padding:8px;color:var(--muted-ink);">Floor</td><td style="padding:8px;font-weight:700;">9 of 24</td></tr>
        <tr><td style="padding:8px;color:var(--muted-ink);">Facing</td><td style="padding:8px;font-weight:700;">North-East</td><td style="padding:8px;color:var(--muted-ink);">Ownership</td><td style="padding:8px;font-weight:700;">Freehold · 3 yrs old</td></tr>
      </tbody>
    </table>`;
  } else {
    bodyHtml = `<div style="margin-top:14px;font-size:14px;color:var(--muted-ink);max-width:66ch;">
      <p>Corner east-lit 3-bedroom residence overlooking the landscaped lake promenade with cross-ventilation, dedicated study alcove, and dual covered parking bays.</p>
      <details style="margin-top:10px;border:1px solid var(--soft-gray);border-radius:10px;padding:10px 14px;background:var(--surface-subtle);">
        <summary style="font-weight:700;color:var(--deep-slate);cursor:pointer;">Show complete technical specifications (8 attributes)</summary>
        <p style="margin-top:8px;font-size:13px;">Carpet: 1,185 sq.ft. · Super Built-up: 1,600 sq.ft. · Floor 9 of 24 · North-East · Semi-Furnished · 2 Covered Parking · Age: 3 years · RERA Verified.</p>
      </details>
    </div>`;
  }

  detailMount.innerHTML = `<div class="grid-2" style="grid-template-columns:minmax(0,1.65fr) minmax(260px,0.85fr);align-items:start;">
    <div class="form-card">${headerTop}${bodyHtml}</div>
    <aside class="form-card" style="background:var(--ivory);">
      <div style="font-size:11px;font-weight:800;letter-spacing:0.1em;color:var(--slate-blue);text-transform:uppercase;">Advertiser Contact</div>
      <div style="display:flex;align-items:center;gap:10px;margin:10px 0 14px;">
        <div class="lister-av" style="width:40px;height:40px;font-size:14px;">DO</div>
        <div><strong style="display:block;font-size:14.5px;">Direct Property Owner</strong><span style="font-size:12px;color:var(--muted-ink);">Verified identity · Zero spam policy</span></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <a href="#lab-forms" class="btn btn-primary" style="width:100%;">Send Direct Enquiry</a>
        <a href="#lab-forms" class="btn btn-outline-slate" style="width:100%;">Schedule Site Visit</a>
      </div>
    </aside>
  </div>`;
}
document.querySelectorAll("#detailModeSwitcher [data-dmode]").forEach((b) => {
  b.addEventListener("click", () => {
    document.querySelectorAll("#detailModeSwitcher [data-dmode]").forEach((x) => {
      x.classList.remove("active");
      x.setAttribute("aria-selected", "false");
    });
    b.classList.add("active");
    b.setAttribute("aria-selected", "true");
    renderDetailSummary(b.dataset.dmode);
  });
});
renderDetailSummary("grouped");

// ============================================================================
// 8. ENQUIRY FORM & ₹25 OFFER DIALOG PROTOTYPES
// ============================================================================
let enquiryMode = "enquiry";
const visitDateWrap = document.getElementById("visitDateWrap");
document.querySelectorAll("#enquiryModeTabs [data-emode]").forEach((b) => {
  b.addEventListener("click", () => {
    document.querySelectorAll("#enquiryModeTabs [data-emode]").forEach((x) => {
      x.classList.remove("active");
      x.setAttribute("aria-selected", "false");
    });
    b.classList.add("active");
    b.setAttribute("aria-selected", "true");
    enquiryMode = b.dataset.emode;
    visitDateWrap.hidden = enquiryMode !== "visit";
  });
});

const enqForm = document.getElementById("labEnquiryForm");
const enqStatus = document.getElementById("enquiryStatusBanner");
const enqSubmitBtn = document.getElementById("enqSubmitBtn");

enqForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  enqStatus.hidden = true;
  const nameEl = document.getElementById("enqName");
  const phoneEl = document.getElementById("enqPhone");
  const dateEl = document.getElementById("enqVisitDate");
  const consentEl = document.getElementById("enqConsent");

  let ok = true;
  const setErr = (el, errId, msg) => {
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    document.getElementById(errId).textContent = msg || "";
    if (msg) ok = false;
  };
  setErr(nameEl, "errEnqName", nameEl.value.trim().length < 2 ? "Please enter your full name (at least 2 characters)." : "");
  setErr(phoneEl, "errEnqPhone", !/^[6-9]\d{9}$/.test(phoneEl.value.trim()) ? "Enter a valid 10-digit Indian mobile number." : "");
  if (enquiryMode === "visit") {
    setErr(dateEl, "errEnqDate", !dateEl.value ? "Please choose a preferred site visit date." : "");
  } else {
    document.getElementById("errEnqDate").textContent = "";
  }
  document.getElementById("errEnqConsent").textContent = consentEl.checked ? "" : "Please provide explicit consent before submitting.";
  if (!consentEl.checked) ok = false;

  if (!ok) {
    enqForm.querySelector('[aria-invalid="true"]')?.focus();
    return;
  }

  enqSubmitBtn.disabled = true;
  enqSubmitBtn.textContent = "Submitting (Simulated)...";
  setTimeout(() => {
    enqSubmitBtn.disabled = false;
    enqSubmitBtn.textContent = "Send Prototype Enquiry";
    enqStatus.className = "status-banner success";
    enqStatus.textContent = `✓ Prototype ${enquiryMode === "visit" ? "site visit request" : "enquiry"} validated cleanly. Zero production API calls made.`;
    enqStatus.hidden = false;
  }, 450);
});

document.getElementById("enqSimErrBtn")?.addEventListener("click", () => {
  enqStatus.className = "status-banner error";
  enqStatus.textContent = "Simulated 423 / Network Error: Unable to reach advertiser service right now. Please retry.";
  enqStatus.hidden = false;
});

// Offer Dialog & Banner
const offerDialog = document.getElementById("offerDialog");
let offerOpener = null;
function openOffer(el) {
  offerOpener = el;
  offerDialog.hidden = false;
  document.getElementById("closeOfferDialogBtn")?.focus();
}
function closeOffer() {
  if (offerDialog.hidden) return;
  offerDialog.hidden = true;
  offerOpener?.focus();
}
document.getElementById("openOfferModalBtn")?.addEventListener("click", (e) => openOffer(e.currentTarget));
document.getElementById("openOfferModalBtn2")?.addEventListener("click", (e) => openOffer(e.currentTarget));
document.getElementById("closeOfferDialogBtn")?.addEventListener("click", closeOffer);
document.getElementById("cancelOfferDialogBtn")?.addEventListener("click", closeOffer);
document.getElementById("confirmOfferDemoBtn")?.addEventListener("click", () => {
  document.getElementById("offerDemoFeedback").hidden = false;
});
document.getElementById("dismissOfferBarBtn")?.addEventListener("click", () => {
  document.getElementById("dismissibleOfferBar").hidden = true;
});

// ============================================================================
// 9. FAQ ACCORDION & RETRY BUTTON
// ============================================================================
document.querySelectorAll("#labFaqAccordion .acc-trigger").forEach((btn) => {
  btn.addEventListener("click", () => {
    const panel = document.getElementById(btn.getAttribute("aria-controls"));
    const willExpand = btn.getAttribute("aria-expanded") !== "true";
    btn.setAttribute("aria-expanded", String(willExpand));
    btn.lastElementChild.textContent = willExpand ? "−" : "+";
    if (panel) panel.hidden = !willExpand;
  });
});

document.getElementById("retryDemoBtn")?.addEventListener("click", (e) => {
  const b = e.currentTarget;
  b.textContent = "Retrying...";
  setTimeout(() => (b.textContent = "✓ Connection Restored (Simulated)"), 500);
});

// Global Escape handler across all dialogs, drawers & dropdowns
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  closeHeaderPanels();
  closeAutocomplete();
  closeMobileDrawer();
  closeMobileFilters();
  closeLightbox();
  closeOffer();
});
