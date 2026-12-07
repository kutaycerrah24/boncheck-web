const retailers = [
  { id: 'aldi-sued', name: 'ALDI Süd', group: 'grocery', url: 'https://www.aldi-sued.de/angebote' },
  { id: 'aldi-nord', name: 'ALDI Nord', group: 'grocery', url: 'https://www.aldi-nord.de/angebote.html' },
  { id: 'lidl', name: 'Lidl', group: 'grocery', url: 'https://www.lidl.de/c/online-prospekte/s10005610' },
  { id: 'rewe', name: 'REWE', group: 'grocery', url: 'https://www.rewe.de/angebote/' },
  { id: 'edeka', name: 'EDEKA', group: 'grocery', url: 'https://www.edeka.de/angebote/' },
  { id: 'netto', name: 'Netto', group: 'grocery', url: 'https://www.netto-online.de/ueber-netto/Online-Prospekte.chtm/' },
  { id: 'kaufland', name: 'Kaufland', group: 'grocery', url: 'https://filiale.kaufland.de/angebote/uebersicht.html', leaflet: 'https://filiale.kaufland.de/prospekte.html' },
  { id: 'penny', name: 'PENNY', group: 'grocery', url: 'https://www.penny.de/angebote/' },
  { id: 'dm', name: 'dm', group: 'beauty', url: 'https://www.dm.de/neu/aktionen' },
  { id: 'rossmann', name: 'ROSSMANN', group: 'beauty', url: 'https://www.rossmann.de/de/assets/angebote/m/angebote' },
  { id: 'mueller', name: 'Müller', group: 'beauty', url: 'https://www.mueller.de/c/online-angebote/' },
  { id: 'mediamarkt', name: 'MediaMarkt', group: 'tech', url: 'https://www.mediamarkt.de/de/campaign/angebote-aktionen' },
  { id: 'saturn', name: 'Saturn', group: 'tech', url: 'https://www.saturn.de/de/campaign/angebote-aktionen' },
];
const stores = new Map(retailers.map(store => [store.id, store]));
const copy = {
  de: {
    headline: 'Angebote entdecken', prototype: 'Prototyp', favorites: 'Favoriten', leaflets: 'Prospekte', stores: 'Händler',
    search: 'Suchen', placeholder: 'Produkt suchen …', searchLabel: 'Angebote suchen',
    location: 'Postleitzahl', postal: 'Deutsche Postleitzahl', postalAction: 'PLZ eingeben',
    clear: 'Zurücksetzen', save: 'Übernehmen', close: 'Schließen',
    all: 'Alle', grocery: 'Supermärkte', beauty: 'Drogerien', tech: 'Elektronik', saved: 'Favoriten',
    now: 'Jetzt gültig', ending: 'Endet bald', upcoming: 'Demnächst', more: 'Mehr anzeigen',
    highlights: 'Aktuelle Angebote', offersFor: name => `Angebote bei ${name}`,
    external: 'Beim Händler ansehen', favorite: 'Merken', favorited: 'Gemerkt',
    loading: 'Angebote werden geladen …', dataError: 'Die Angebotsliste konnte nicht geladen werden.',
    empty: 'Keine Angebote für diese Auswahl.', fallback: 'Aktuelle Angebote und Prospekte findest du beim Händler.',
    emptySaved: 'Wähle einen Händler aus und tippe auf „Merken“.',
    localLimit: 'Für diese PLZ sind keine Filialangebote hinterlegt.',
    updated: value => `Stand ${value}`, partial: 'Einige Quellen konnten nicht aktualisiert werden.',
    start: value => `Ab ${value}`, end: value => `Bis ${value}`, limits: 'Zeitraum beim Händler', coupon: 'App/Konto', online: 'Online',
    independent: 'Es gelten die Preise und Bedingungen des jeweiligen Händlers.', photo: 'Foto',
    dark: 'Dunkel', light: 'Hell', darkLabel: 'Dunkles Design einschalten', lightLabel: 'Helles Design einschalten',
    groups: 'Händler filtern', periods: 'Zeitraum',
  },
  en: {
    headline: 'Discover deals', prototype: 'Prototype', favorites: 'Favourites', leaflets: 'Leaflets', stores: 'Retailers',
    search: 'Search', placeholder: 'Search for a product …', searchLabel: 'Search deals',
    location: 'Postal code', postal: 'German postal code', postalAction: 'Enter postal code',
    clear: 'Clear', save: 'Apply', close: 'Close',
    all: 'All', grocery: 'Supermarkets', beauty: 'Drugstores', tech: 'Electronics', saved: 'Favourites',
    now: 'Available now', ending: 'Ending soon', upcoming: 'Coming soon', more: 'Show more',
    highlights: 'Current offers', offersFor: name => `Offers at ${name}`,
    external: 'See retailer offers', favorite: 'Save store', favorited: 'Saved',
    loading: 'Loading offers …', dataError: 'The offer list could not be loaded.',
    empty: 'No offers match this selection.', fallback: 'Find current deals and leaflets on the retailer’s website.',
    emptySaved: 'Select a retailer and tap “Save store”.',
    localLimit: 'There are no branch offers for this postal code.',
    updated: value => `Updated ${value}`, partial: 'Some sources could not be refreshed.',
    start: value => `From ${value}`, end: value => `Until ${value}`, limits: 'Check dates at the retailer', coupon: 'App/account', online: 'Online',
    independent: 'The retailer’s prices and terms apply.', photo: 'Photo',
    dark: 'Dark', light: 'Light', darkLabel: 'Switch to dark mode', lightLabel: 'Switch to light mode',
    groups: 'Filter retailers', periods: 'Offer dates',
  },
};

const $ = selector => document.querySelector(selector);
const root = document.documentElement;
const themeQuery = matchMedia('(prefers-color-scheme: dark)');
const berlinDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' });
const groups = ['all', 'grocery', 'beauty', 'tech', 'saved'];
const dates = ['now', 'ending', 'upcoming'];
const aliases = [
  ['coffee', 'kaffee'], ['milk', 'milch'], ['butter', 'butter'], ['bread', 'brot'], ['cheese', 'kase', 'kaese'],
  ['pasta', 'nudeln', 'spaghetti'], ['chocolate', 'schokolade'], ['apples', 'apfel', 'aepfel'],
  ['eggs', 'eier'], ['potatoes', 'kartoffeln'], ['tomatoes', 'tomaten'], ['broccoli', 'brokkoli'],
  ['pepper', 'paprika'], ['cucumber', 'gurke'], ['headphones', 'kopfhorer', 'kopfhoerer'], ['shampoo', 'shampoo'],
];

function readPreference(key, fallback) {
  try { return JSON.parse(localStorage.getItem(`boncheck.${key}`)) ?? fallback; } catch { return fallback; }
}
function savePreference(key, value) {
  try { localStorage.setItem(`boncheck.${key}`, JSON.stringify(value)); } catch { /* Preferences remain usable for the current visit. */ }
}
const savedLanguage = readPreference('language', 'de');
const savedTheme = readPreference('theme', '');
const savedStores = readPreference('favorites', []);
const savedPostal = readPreference('postal', '');
const state = {
  language: savedLanguage === 'en' ? 'en' : 'de', theme: ['light', 'dark'].includes(savedTheme) ? savedTheme : '',
  favorites: new Set(Array.isArray(savedStores) ? savedStores.filter(store => stores.has(store)) : []),
  postal: /^\d{5}$/.test(savedPostal) ? savedPostal : '', store: '', group: 'all', period: 'now',
  query: '', limit: 8, snapshot: null, request: 'loading',
};
let words = copy[state.language];

function node(tag, className = '', text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}
function link(text, url, className = '') {
  const anchor = node('a', className, text);
  anchor.href = url;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';
  return anchor;
}
function https(value) {
  try { return new URL(value).protocol === 'https:' ? value : ''; } catch { return ''; }
}
function logo(store) {
  const image = node('img', 'store-logo');
  image.src = `assets/logos/${store.id}.svg`;
  image.alt = '';
  return image;
}
function action(text, className, pressed, run) {
  const button = node('button', className, text);
  button.type = 'button';
  button.setAttribute('aria-pressed', String(pressed));
  button.addEventListener('click', run);
  return button;
}
function currentTheme() {
  return state.theme || (themeQuery.matches ? 'dark' : 'light');
}
function normalize(text) {
  return text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').replaceAll('ß', 'ss');
}
function matches(query, available) {
  const haystack = normalize(available);
  return normalize(query).trim().split(/\s+/).every(term => {
    const group = aliases.find(options => options.includes(term));
    return haystack.includes(term) || Boolean(group?.some(alias => haystack.includes(alias)));
  });
}
function shiftDate(today, days) {
  return new Date(Date.parse(`${today}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}
function formattedDay(day) {
  return new Intl.DateTimeFormat(state.language, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
}
function eligible(offer, today) {
  if (state.postal && offer.place && offer.place.postalCode !== state.postal) return false;
  if (offer.end && offer.end < today) return false;
  if (!offer.end && offer.start && offer.start < shiftDate(today, -7)) return false;
  const updatedDay = state.snapshot?.sources?.[offer.store]?.updatedAt?.slice(0, 10);
  if (!offer.end && !offer.start && (!updatedDay || updatedDay < shiftDate(today, -1))) return false;
  if (state.period === 'upcoming') return Boolean(offer.start && offer.start > today);
  if (offer.start && offer.start > today) return false;
  if (state.period === 'ending') return Boolean(offer.end && offer.end <= shiftDate(today, 3));
  return true;
}
function storeAllowed(store) {
  if (state.group === 'saved') return state.favorites.has(store.id);
  return state.group === 'all' || store.group === state.group;
}
function activeOffers() {
  const today = berlinDate.format(new Date());
  const all = Object.entries(state.snapshot?.sources ?? {}).flatMap(([id, source]) => stores.has(id) && Array.isArray(source.offers) ? source.offers : []);
  return all.filter(offer => {
    const store = stores.get(offer.store);
    if (!store || !Number.isInteger(offer.price) || !offer.name) return false;
    if (!storeAllowed(store) || (state.store && state.store !== store.id) || !eligible(offer, today)) return false;
    return !state.query || matches(state.query, `${offer.name} ${offer.details ?? ''} ${store.name}`);
  }).sort((left, right) => {
    if (state.period === 'ending') return left.end.localeCompare(right.end);
    if (state.period === 'upcoming') return left.start.localeCompare(right.start);
    return (right.discount ?? 0) - (left.discount ?? 0) || Number(state.favorites.has(right.store)) - Number(state.favorites.has(left.store));
  });
}

function renderHeader(store) {
  root.lang = state.language;
  const dark = currentTheme() === 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  if (store) root.dataset.store = store.id;
  else delete root.dataset.store;
  document.title = `BonCheck · ${store ? words.offersFor(store.name) : words.headline}`;
  $('#location').textContent = state.postal || words.postalAction;
  $('#theme').textContent = dark ? words.light : words.dark;
  $('#theme').ariaLabel = dark ? words.lightLabel : words.darkLabel;
  $('#search').placeholder = words.placeholder;
  $('#search').ariaLabel = words.searchLabel;
  document.querySelectorAll('[data-text]').forEach(element => { element.textContent = words[element.dataset.text]; });
  document.querySelectorAll('[data-language]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.language === state.language)));
}

function renderStores() {
  $('#groups').ariaLabel = words.groups;
  $('#groups').replaceChildren(...groups.map((group, index) => action(words[group], 'filter', state.group === group, () => {
    state.group = group;
    state.store = '';
    state.limit = 8;
    render();
    $('#groups').children[index].focus();
  })));
  const storeCards = retailers.filter(storeAllowed).map(store => {
    const button = action(store.name, 'store-card', state.store === store.id, () => {
      state.store = state.store === store.id ? '' : store.id;
      state.period = 'now';
      state.limit = 8;
      render();
      document.getElementById(`store-${store.id}`)?.focus({ preventScroll: true });
      if (state.store) $('#angebote').scrollIntoView({ block: 'start' });
    });
    button.id = `store-${store.id}`;
    button.prepend(logo(store));
    return button;
  });
  if (!storeCards.length) storeCards.push(node('p', 'empty', words.emptySaved));
  $('#store-grid').replaceChildren(...storeCards);
}

function offerCard(offer) {
  const store = stores.get(offer.store);
  const url = https(offer.url) || https(offer.source) || store.url;
  const card = link('', url, 'offer-card');
  const visual = node('div', 'product-visual');
  const imageURL = https(offer.image);
  if (imageURL) {
    const image = node('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.addEventListener('error', () => visual.replaceChildren(logo(store)), { once: true });
    image.src = imageURL;
    visual.append(image);
  } else visual.append(logo(store));
  const body = node('div', 'offer-copy');
  const retailer = node('p', 'offer-retailer');
  retailer.append(node('span', '', store.name));
  if (offer.app) retailer.append(node('span', 'app-label', words.coupon));
  if (offer.online) retailer.append(node('span', 'app-label', words.online));
  body.append(retailer, node('h3', '', offer.name));
  if (offer.details) {
    const detail = node('p', 'offer-details', offer.details.replace(/\s+([,.;])/g, '$1'));
    detail.title = detail.textContent;
    body.append(detail);
  }
  const formatter = new Intl.NumberFormat(state.language === 'de' ? 'de-DE' : 'en-DE', { style: 'currency', currency: 'EUR' });
  const prices = node('p', 'price-row');
  prices.append(node('strong', 'offer-price', formatter.format(offer.price / 100)));
  if (offer.discount) prices.append(node('span', 'discount', `−${offer.discount}%`));
  body.append(prices);
  if (offer.place) body.append(node('p', 'offer-validity', `${offer.place.city} · ${offer.place.address}`));
  const when = state.period === 'upcoming' && offer.start ? words.start(formattedDay(offer.start)) : offer.end ? words.end(formattedDay(offer.end)) : words.limits;
  body.append(node('p', 'offer-validity', when));
  card.append(visual, body);
  return card;
}

function renderOffers(store) {
  $('#offers-title').textContent = store ? words.offersFor(store.name) : words.highlights;
  $('#store-actions').hidden = !store;
  $('#results-logo').hidden = !store;
  $('#results-logo').replaceChildren(...(store ? [logo(store)] : []));
  if (store) $('#official').href = store.url;
  const favorite = Boolean(store && state.favorites.has(store.id));
  $('#favorite').setAttribute('aria-pressed', String(favorite));
  $('#favorite').textContent = favorite ? words.favorited : words.favorite;
  $('#periods').ariaLabel = words.periods;
  const storeHasSource = Boolean(store && state.snapshot?.sources?.[store.id]?.offers.length);
  $('#periods').hidden = Boolean(store && !storeHasSource && state.request !== 'loading');
  $('#periods').replaceChildren(...dates.map((period, index) => action(words[period], 'filter', state.period === period, () => {
    state.period = period;
    state.limit = 8;
    renderOffers(store);
    $('#periods').children[index].focus();
  })));
  const offers = activeOffers();
  const regionHasData = Object.values(state.snapshot?.sources ?? {}).some(source => source.offers?.some(offer => offer.place?.postalCode === state.postal));
  const statuses = [];
  if (state.request === 'loading') statuses.push(words.loading);
  if (state.request === 'error') statuses.push(words.dataError);
  const checkedAt = store ? state.snapshot?.sources?.[store.id]?.updatedAt : state.snapshot?.checkedAt;
  if (checkedAt) {
    const checked = new Intl.DateTimeFormat(state.language, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Berlin' }).format(new Date(checkedAt));
    statuses.push(words.updated(checked));
  }
  if (store ? state.snapshot?.sources?.[store.id]?.failed : Object.values(state.snapshot?.sources ?? {}).some(source => source.failed)) statuses.push(words.partial);
  if (state.postal && state.snapshot && !regionHasData) statuses.push(words.localLimit);
  $('#data-status').textContent = statuses.join(' · ');
  if (!offers.length && state.request !== 'loading') {
    const message = store && !storeHasSource ? words.fallback : words.empty;
    $('#offer-grid').replaceChildren(node('p', 'empty', message));
  } else {
    const selected = [];
    if (state.limit === 8 && !state.query && !state.store && state.group === 'all' && state.period === 'now') {
      const visitedStores = new Set();
      for (const offer of offers) {
        if (visitedStores.has(offer.store)) continue;
        selected.push(offer);
        visitedStores.add(offer.store);
        if (selected.length === 8) break;
      }
      for (const offer of offers) {
        if (selected.length === 8) break;
        if (!selected.includes(offer)) selected.push(offer);
      }
    } else selected.push(...offers.slice(0, state.limit));
    $('#offer-grid').replaceChildren(...selected.map(offerCard));
  }
  $('#more').hidden = offers.length <= state.limit;
}

function renderLeaflets(store) {
  const visible = store ? [store, ...retailers.filter(item => item.id !== store.id)] : retailers;
  $('#leaflet-grid').replaceChildren(...visible.map(item => {
    const entry = link('', item.leaflet ?? item.url, 'leaflet-card');
    entry.append(logo(item), node('span', '', item.name));
    return entry;
  }));
}
function render() {
  words = copy[state.language];
  const store = stores.get(state.store);
  renderHeader(store);
  renderStores();
  renderOffers(store);
  renderLeaflets(store);
}

$('#leaflets-link').addEventListener('click', () => { $('#prospekte').open = true; });
if (window.location.hash === '#prospekte') $('#prospekte').open = true;

$('#search').addEventListener('input', event => {
  state.query = event.target.value.trim();
  state.limit = 8;
  renderOffers(stores.get(state.store));
});
$('#search-form').addEventListener('submit', event => {
  event.preventDefault();
  $('#angebote').scrollIntoView({ block: 'start' });
});
$('#more').addEventListener('click', () => {
  state.limit += 16;
  renderOffers(stores.get(state.store));
});
$('#theme').addEventListener('click', () => {
  state.theme = currentTheme() === 'light' ? 'dark' : 'light';
  savePreference('theme', state.theme);
  renderHeader(stores.get(state.store));
});
themeQuery.addEventListener('change', () => { if (!state.theme) renderHeader(stores.get(state.store)); });
document.querySelectorAll('[data-language]').forEach(button => button.addEventListener('click', () => {
  state.language = button.dataset.language;
  savePreference('language', state.language);
  render();
}));
$('#favorite').addEventListener('click', () => {
  if (!state.store) return;
  if (state.favorites.has(state.store)) state.favorites.delete(state.store);
  else state.favorites.add(state.store);
  if (state.group === 'saved' && !state.favorites.has(state.store)) state.store = '';
  savePreference('favorites', [...state.favorites]);
  render();
});
$('#location').addEventListener('click', () => {
  $('#postal').value = state.postal;
  $('#location-dialog').showModal();
});
$('#close-location').addEventListener('click', () => $('#location-dialog').close());
function setPostal(postal) {
  state.postal = postal;
  state.limit = 8;
  savePreference('postal', postal);
  $('#location-dialog').close();
  render();
}
$('#clear-location').addEventListener('click', () => setPostal(''));
$('#postal-form').addEventListener('submit', event => {
  event.preventDefault();
  const postal = $('#postal').value.trim();
  if (!postal || /^\d{5}$/.test(postal)) setPostal(postal);
});

render();
fetch('data/offers.json', { cache: 'no-cache' }).then(response => {
  if (!response.ok) throw new Error('Offer snapshot unavailable');
  return response.json();
}).then(snapshot => {
  state.snapshot = snapshot;
  state.request = 'ready';
  renderOffers(stores.get(state.store));
}).catch(() => {
  state.request = 'error';
  renderOffers(stores.get(state.store));
});
