// Black Friday Beacon: routing, search, filters and sorting for the deal list.
// The site is a static page with hash routes and no network requests: every deal
// lives in data.js, and every control below works on that data in the browser.
//
//   #/                              the deal list
//   #/?category=Audio&store=Target  the list, pre-filtered (used by screenshots)
//   #/deal/<id>                     one deal, with its verdict and store link
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { CATEGORIES, DEALS, STORES } from "./data.js";
import {
  dealPage,
  dealRows,
  listPage,
  missingPage,
  percentOff,
  savedAmount,
} from "./views.js";

const app = document.getElementById("app");

const SORTS = {
  pct: (a, b) => percentOff(b) - percentOff(a) || savedAmount(b) - savedAmount(a),
  save: (a, b) => savedAmount(b) - savedAmount(a) || percentOff(b) - percentOff(a),
  low: (a, b) => a.price - b.price,
  high: (a, b) => b.price - a.price,
};

function readState() {
  const query = new URLSearchParams(location.hash.split("?")[1] ?? "");
  const pick = (key, fallback, allowed) => {
    const value = query.get(key) ?? fallback;
    return allowed.includes(value) ? value : fallback;
  };
  return {
    search: query.get("search") ?? "",
    category: pick("category", "all", ["all", ...CATEGORIES]),
    store: pick("store", "all", ["all", ...STORES]),
    tier: pick("tier", "all", ["all", "50", "40", "30", "under30"]),
    sort: pick("sort", "pct", Object.keys(SORTS)),
  };
}

function writeState(state) {
  const query = new URLSearchParams();
  if (state.search) query.set("search", state.search);
  if (state.category !== "all") query.set("category", state.category);
  if (state.store !== "all") query.set("store", state.store);
  if (state.tier !== "all") query.set("tier", state.tier);
  if (state.sort !== "pct") query.set("sort", state.sort);
  const suffix = query.toString();
  history.replaceState(null, "", `#/${suffix ? `?${suffix}` : ""}`);
}

export function applyFilters(deals, state) {
  const needle = state.search.trim().toLowerCase();
  const tierFloor = state.tier === "under30" ? null : Number(state.tier);
  const shown = deals.filter((deal) => {
    if (state.category !== "all" && deal.category !== state.category) return false;
    if (state.store !== "all" && deal.store !== state.store) return false;
    const pct = percentOff(deal);
    if (tierFloor !== null && pct < tierFloor) return false;
    if (state.tier === "under30" && pct >= 30) return false;
    if (
      needle &&
      `${deal.title} ${deal.store} ${deal.category}`.toLowerCase().indexOf(needle) === -1
    ) {
      return false;
    }
    return true;
  });
  return [...shown].sort(SORTS[state.sort]);
}

function summary() {
  const totalSaved = DEALS.reduce((sum, deal) => sum + savedAmount(deal), 0);
  return {
    total: DEALS.length,
    stores: STORES.length,
    categories: CATEGORIES.length,
    totalSaved,
    realCount: DEALS.filter((d) => d.verdict === "real").length,
    strongCount: DEALS.filter((d) => d.verdict === "strong").length,
  };
}

function renderList() {
  const state = readState();
  const shown = applyFilters(DEALS, state);
  document.title = `Black Friday Beacon — ${DEALS.length} verified Black Friday deals`;
  app.innerHTML = listPage(shown, state, CATEGORIES, STORES, summary());
  const search = document.getElementById("search");
  const category = document.getElementById("category");
  const store = document.getElementById("store");
  const tier = document.getElementById("tier");
  const sort = document.getElementById("sort");
  const results = document.getElementById("results");
  const count = document.getElementById("count");
  const refresh = () => {
    const current = {
      search: search.value,
      category: category.value,
      store: store.value,
      tier: tier.value,
      sort: sort.value,
    };
    const next = applyFilters(DEALS, current);
    results.innerHTML = dealRows(next);
    count.textContent = `Showing ${next.length} of ${DEALS.length} deals`;
    writeState(current);
  };
  for (const control of [search, category, store, tier, sort]) {
    control.addEventListener("input", refresh);
    control.addEventListener("change", refresh);
  }
  document.getElementById("filters").addEventListener("submit", (event) => {
    event.preventDefault();
    refresh();
  });
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = DEALS.find((d) => d.id === decodeURIComponent(match[1]));
    if (found) {
      document.title = `${found.title} — ${found.store} | Black Friday Beacon`;
      const sameProduct = DEALS.filter(
        (d) => d.id !== found.id && d.title === found.title,
      );
      app.innerHTML = dealPage(found, sameProduct);
    } else {
      document.title = "Deal not found | Black Friday Beacon";
      app.innerHTML = missingPage();
    }
  } else {
    renderList();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
