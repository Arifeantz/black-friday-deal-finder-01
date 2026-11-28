// HTML for every page of Black Friday Beacon, built from the deal data.
// Every value that comes from data is escaped before it reaches the page, and
// every price shown is computed from the deal's own price and usual price, so
// the discount on screen always matches the two prices.

import { VERDICTS } from "./data.js";

const escapeText = (value) =>
  String(value).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

export const money = (amount) =>
  `$${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const percentOff = (deal) =>
  Math.round((1 - deal.price / deal.was) * 100);

export const savedAmount = (deal) => deal.was - deal.price;

export const checkedLabel = (iso) =>
  `${new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  })} UTC`;

export function verdictBadge(deal) {
  const verdict = VERDICTS[deal.verdict] ?? VERDICTS.modest;
  return `<span class="verdict verdict-${escapeText(deal.verdict)}" title="${escapeText(verdict.blurb)}">${escapeText(verdict.label)}</span>`;
}

export function dealCard(deal) {
  return `<article class="card">
  <div class="card-top">
    <span class="category">${escapeText(deal.category)}</span>
    ${verdictBadge(deal)}
  </div>
  <h2><a href="#/deal/${encodeURIComponent(deal.id)}">${escapeText(deal.title)}</a></h2>
  <p class="store">${escapeText(deal.store)}</p>
  <p class="price-row">
    <span class="price">${money(deal.price)}</span>
    <s class="was">${money(deal.was)}</s>
    <span class="off">${percentOff(deal)}% off</span>
  </p>
  <p class="save">You save ${money(savedAmount(deal))}</p>
  <p class="checked">Checked ${checkedLabel(deal.checked)}</p>
  <p class="card-actions">
    <a class="button" href="${escapeText(deal.url)}" rel="noopener" target="_blank">Shop at ${escapeText(deal.store)}</a>
    <a class="details" href="#/deal/${encodeURIComponent(deal.id)}">Details</a>
  </p>
</article>`;
}

export function dealRows(deals) {
  if (deals.length === 0) {
    return `<p class="empty">No deals match those filters. Try clearing the search or choosing another category.</p>`;
  }
  return `<div class="grid">${deals.map(dealCard).join("")}</div>`;
}

export function filterBar(state, categories, stores) {
  const option = (value, current, label) =>
    `<option value="${escapeText(value)}"${value === current ? " selected" : ""}>${escapeText(label)}</option>`;
  return `<form class="filters" id="filters" action="#/" method="get">
  <label class="search-label">Search deals
    <input type="search" id="search" name="search" value="${escapeText(state.search)}" placeholder="Try “Dyson”, “TV”, “LEGO”…" autocomplete="off">
  </label>
  <label>Category
    <select id="category" name="category">
      ${option("all", state.category, "All categories")}
      ${categories.map((c) => option(c, state.category, c)).join("")}
    </select>
  </label>
  <label>Store
    <select id="store" name="store">
      ${option("all", state.store, "All stores")}
      ${stores.map((s) => option(s, state.store, s)).join("")}
    </select>
  </label>
  <label>Discount
    <select id="tier" name="tier">
      ${option("all", state.tier, "Any discount")}
      ${option("50", state.tier, "50% off or more")}
      ${option("40", state.tier, "40% off or more")}
      ${option("30", state.tier, "30% off or more")}
      ${option("under30", state.tier, "Under 30% off")}
    </select>
  </label>
  <label>Sort by
    <select id="sort" name="sort">
      ${option("pct", state.sort, "Biggest % off")}
      ${option("save", state.sort, "Biggest $ saving")}
      ${option("low", state.sort, "Lowest price")}
      ${option("high", state.sort, "Highest price")}
    </select>
  </label>
</form>`;
}

export function listPage(deals, state, categories, stores, summary) {
  return `<section class="intro">
  <h1>Black Friday deals, checked today</h1>
  <p>${summary.total} verified deals from ${summary.stores} stores in ${summary.categories} categories.
  Every price was read at the store or in a deals source that names the store on 28 November 2026,
  and every discount is worked out from the sale price and the usual price shown.</p>
  <p class="totals">Total savings across the list: <strong>${money(summary.totalSaved)}</strong> ·
  ${summary.realCount} real deals · ${summary.strongCount} strong prices</p>
</section>
${filterBar(state, categories, stores)}
<p class="count" id="count" aria-live="polite">Showing ${deals.length} of ${summary.total} deals</p>
<div id="results">${dealRows(deals)}</div>`;
}

export function dealPage(deal, sameProduct) {
  const verdict = VERDICTS[deal.verdict] ?? VERDICTS.modest;
  const others =
    sameProduct.length > 0
      ? `<section class="compare">
  <h2>Same product, another store</h2>
  <ul>
    ${sameProduct
      .map(
        (other) =>
          `<li><a href="#/deal/${encodeURIComponent(other.id)}">${escapeText(other.store)}: ${money(other.price)}</a> (usually ${money(other.was)}, ${percentOff(other)}% off)</li>`,
      )
      .join("")}
  </ul>
</section>`
      : "";
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <p class="card-top"><span class="category">${escapeText(deal.category)}</span>${verdictBadge(deal)}</p>
  <h1>${escapeText(deal.title)}</h1>
  <p class="store">${escapeText(deal.store)}</p>
  <p class="big-price">${money(deal.price)} <s>${money(deal.was)}</s> <span class="off">${percentOff(deal)}% off</span></p>
  <p class="save">You save ${money(savedAmount(deal))} on the usual price of ${money(deal.was)}.</p>
  <section class="verdict-box">
    <h2>Really a deal?</h2>
    <p><strong>${escapeText(verdict.label)}.</strong> ${escapeText(verdict.blurb)}</p>
    <p>${escapeText(deal.note)}</p>
  </section>
  <dl class="facts">
    <dt>Store</dt><dd>${escapeText(deal.store)}</dd>
    <dt>Category</dt><dd>${escapeText(deal.category)}</dd>
    <dt>Sale price</dt><dd>${money(deal.price)}</dd>
    <dt>Usual price</dt><dd>${money(deal.was)}</dd>
    <dt>Discount</dt><dd>${percentOff(deal)}% off, saving ${money(savedAmount(deal))}</dd>
    <dt>Price checked</dt><dd>${checkedLabel(deal.checked)}</dd>
    <dt>Read in</dt><dd>${escapeText(deal.source)}</dd>
  </dl>
  <p><a class="button big" href="${escapeText(deal.url)}" rel="noopener" target="_blank">Shop this deal at ${escapeText(deal.store)}</a></p>
</article>
${others}`;
}

export function missingPage() {
  return `<h1>Deal not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
