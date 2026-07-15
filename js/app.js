import {
  BROWSE_AREAS,
  LISTINGS,
  listingMatchesArea,
  formatPrice,
  formatMeta,
  formatSpecs,
  formatListedDate,
  listingDetails,
  ownerInitials,
} from './listings.js';
import { openMapWindow } from './map-utils.js';

const SAVED_KEY = 'gulfcoast-fsbo-saved';

const state = {
  query: '',
  area: '',
};

let activeModalListingId = null;
let liveListings = [];

const els = {
  searchForm: document.getElementById('search-form'),
  searchInput: document.getElementById('search-input'),
  searchHint: document.getElementById('search-hint'),
  areas: document.getElementById('areas'),
  filterClear: document.getElementById('filter-clear'),
  placeholderGrid: document.getElementById('placeholder-grid'),
  comingSoon: document.getElementById('coming-soon'),
  carouselPrev: document.getElementById('carousel-prev'),
  carouselNext: document.getElementById('carousel-next'),
  leadForm: document.getElementById('lead-form'),
  formNote: document.getElementById('form-note'),
  modal: document.getElementById('listing-modal'),
  modalClose: document.getElementById('modal-close'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
  navToggle: document.querySelector('.nav-toggle'),
  navMenu: document.getElementById('nav-menu'),
  viewMapBtn: document.getElementById('view-map-btn'),
  modalMapBtn: document.getElementById('modal-map-btn'),
};

function getSavedIds() {
  return new Set(JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'));
}

function toggleSaved(id) {
  const saved = getSavedIds();
  if (saved.has(id)) saved.delete(id);
  else saved.add(id);
  localStorage.setItem(SAVED_KEY, JSON.stringify([...saved]));
  return saved.has(id);
}

function normalize(text) {
  return text.toLowerCase().trim();
}

function matchesListing(listing, query, area) {
  if (!listingMatchesArea(listing, area)) return false;
  if (!query) return true;

  const haystack = [
    listing.city,
    listing.zip,
    listing.address,
    listing.title,
    listing.tag,
    listing.owner,
    listing.headline,
  ].join(' ').toLowerCase();

  return haystack.includes(query);
}

function parsePrice(value) {
  if (value == null || value === '') return null;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const n = Number(String(value).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : null;
}

function normalizeApiListing(row) {
  const price = parsePrice(row.price);
  return {
    id: `api-${row.id}`,
    apiId: row.id,
    source: 'api',
    tag: row.featured ? 'Featured' : (row.type || 'For Sale'),
    featured: Boolean(row.featured),
    title: row.headline || row.address,
    address: row.address,
    city: row.city,
    zip: row.zip || '',
    price: price ?? 0,
    priceLabel: price != null ? formatPrice(price) : (row.price || 'Price upon request'),
    beds: row.beds ?? '—',
    baths: row.baths ?? '—',
    sqft: row.sqft || 0,
    listedDate: row.publishedAt || row.createdAt,
    owner: 'Owner',
    image: (row.photos && row.photos[0]) || '',
    images: row.photos || [],
    description: row.description || 'Listed directly by the owner on Gulf Coast FSBO.',
    features: [],
    propertyType: row.type || 'Home',
    yearBuilt: '—',
    lotSqft: 0,
    garage: '—',
    hoa: null,
    annualTaxes: 0,
  };
}

function getFilteredListings() {
  const query = normalize(state.query);
  const pool = liveListings.length ? liveListings : [];
  return pool.filter((listing) => matchesListing(listing, query, state.area));
}

function openMapForFilters(listingId) {
  openMapWindow({
    listingId,
    query: state.query,
    area: state.area,
  });
}

function badgeClass(tag) {
  if (tag === 'Waterfront') return 'waterfront';
  if (tag === 'Price Drop') return 'price-drop';
  return '';
}

function badgeLabel(tag) {
  if (tag === 'New Listing') return 'New';
  return tag;
}

function formatLiveSpecs(listing) {
  const beds = listing.beds === '—' || listing.beds == null ? '? beds' : `${listing.beds} bed`;
  const baths = listing.baths === '—' || listing.baths == null ? '? bath' : `${listing.baths} bath`;
  const sqft = listing.sqft ? `${Number(listing.sqft).toLocaleString()} sqft` : '';
  return [beds, baths, sqft].filter(Boolean).join(' · ');
}

function buildLiveCard(listing) {
  const photo = listing.image
    ? `background-image:url('${listing.image}')`
    : 'background:linear-gradient(135deg,#dce8e6,#f4f7f6)';
  const tagClass = listing.featured ? 'featured-tag' : '';
  const tagLabel = listing.featured ? 'Featured' : badgeLabel(listing.tag);

  return `
    <button type="button" class="card${listing.featured ? ' is-featured' : ''}" data-open="${listing.id}">
      <div class="photo" style="${photo}">
        <span class="tag ${tagClass}">${tagLabel}</span>
      </div>
      <div class="card-body">
        <p class="price">${listing.priceLabel || formatPrice(listing.price)}</p>
        <p class="meta">${formatLiveSpecs(listing)}</p>
        <p class="addr">${listing.address}, ${listing.city}${listing.zip ? `, FL ${listing.zip}` : ''}</p>
      </div>
    </button>
  `;
}

function updateSearchHint() {
  const parts = [];
  if (state.area) parts.push(state.area);
  if (state.query) parts.push(`"${state.query}"`);

  if (!parts.length) {
    els.searchHint.hidden = true;
    return;
  }

  const filtered = getFilteredListings();
  if (liveListings.length && filtered.length) {
    els.searchHint.hidden = false;
    els.searchHint.textContent = `${filtered.length} listing${filtered.length === 1 ? '' : 's'}${parts.length ? ` in ${parts.join(' · ')}` : ''}`;
    return;
  }

  els.searchHint.hidden = false;
  els.searchHint.textContent = `New listings coming soon${parts.length ? ` in ${parts.join(' · ')}` : ''}`;
}

function buildGhostCard() {
  return `
    <div class="ghost-card" aria-hidden="true">
      <div class="ghost-photo">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M3 11 12 4l9 7M5 10v9h14v-9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      <div class="ghost-body">
        <div class="ghost-line"></div>
        <div class="ghost-line w60"></div>
        <div class="ghost-line w40"></div>
      </div>
    </div>
  `;
}

function renderPlaceholders() {
  updateSearchHint();
  els.placeholderGrid.classList.remove('live-grid');
  els.placeholderGrid.innerHTML = Array.from({ length: 4 }, buildGhostCard).join('');
  if (els.comingSoon) {
    els.comingSoon.hidden = false;
    els.comingSoon.textContent = 'New listings coming soon';
  }
  els.carouselPrev.disabled = true;
  els.carouselNext.disabled = true;
}

function syncAreaUI() {
  els.areas?.querySelectorAll('[data-area]').forEach((button) => {
    const isActive = button.dataset.area === state.area && !!state.area;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });

  if (els.filterClear) {
    els.filterClear.classList.toggle('visible', !!state.area);
  }

  if (els.searchInput) {
    els.searchInput.placeholder = state.area
      ? `Searching in ${state.area}…`
      : 'Search by address or ZIP code';
  }
}

function renderListings() {
  const filtered = getFilteredListings();

  if (!liveListings.length) {
    renderPlaceholders();
    return;
  }

  updateSearchHint();
  els.placeholderGrid.classList.add('live-grid');

  if (!filtered.length) {
    els.placeholderGrid.innerHTML = '<p class="empty-state">No listings match that search yet.</p>';
    if (els.comingSoon) els.comingSoon.hidden = true;
    return;
  }

  els.placeholderGrid.innerHTML = filtered.map(buildLiveCard).join('');
  if (els.comingSoon) els.comingSoon.hidden = true;
  els.carouselPrev.disabled = true;
  els.carouselNext.disabled = true;
}

async function loadLiveListings() {
  try {
    const res = await fetch('/api/listings?status=live');
    if (!res.ok) throw new Error('Failed to load listings');
    const data = await res.json();
    liveListings = (data.listings || []).map(normalizeApiListing);
  } catch {
    liveListings = [];
  }
  renderListings();
}

function findListing(id) {
  return liveListings.find((item) => String(item.id) === String(id))
    || LISTINGS.find((item) => String(item.id) === String(id));
}

function openListingModal(id) {
  const listing = findListing(id);
  if (!listing) return;

  activeModalListingId = id;
  const photos = (listing.images?.length ? listing.images : [listing.image]).filter(Boolean);

  const photoEl = document.getElementById('modal-photo');
  photoEl.style.backgroundImage = photos[0]
    ? `url('${photos[0]}')`
    : 'linear-gradient(135deg,#dce8e6,#f4f7f6)';

  const galleryEl = document.getElementById('modal-gallery');
  galleryEl.innerHTML = photos.map((url, index) => `
    <button type="button" class="modal-thumb${index === 0 ? ' active' : ''}" data-photo="${url}" aria-label="View photo ${index + 1}">
      <img src="${url}" alt="" loading="lazy">
    </button>
  `).join('');

  galleryEl.querySelectorAll('[data-photo]').forEach((button) => {
    button.addEventListener('click', () => {
      photoEl.style.backgroundImage = `url('${button.dataset.photo}')`;
      galleryEl.querySelectorAll('.modal-thumb').forEach((thumb) => thumb.classList.remove('active'));
      button.classList.add('active');
    });
  });

  document.getElementById('modal-tag').textContent = listing.featured ? 'Featured' : listing.tag;
  document.getElementById('modal-title').textContent = listing.title;
  document.getElementById('modal-price').textContent = listing.priceLabel || formatPrice(listing.price);
  document.getElementById('modal-meta').textContent = formatLiveSpecs(listing);
  document.getElementById('modal-addr').textContent = `${listing.address}, ${listing.city}${listing.zip ? `, FL ${listing.zip}` : ''}`;
  document.getElementById('modal-listed').textContent = listing.listedDate
    ? `Listed ${formatListedDate(String(listing.listedDate).replace(' ', 'T'))}`
    : 'Listed by owner';
  document.getElementById('modal-owner').textContent = `Listed by owner${listing.owner && listing.owner !== 'Owner' ? ` - ${listing.owner}` : ''}`;

  const detailRows = listing.source === 'api'
    ? [
        { label: 'Property Type', value: listing.propertyType || '—' },
        { label: 'Beds', value: String(listing.beds ?? '—') },
        { label: 'Baths', value: String(listing.baths ?? '—') },
        { label: 'Sq Ft', value: listing.sqft ? Number(listing.sqft).toLocaleString() : '—' },
      ]
    : listingDetails(listing);

  document.getElementById('modal-details').innerHTML = detailRows
    .map(({ label, value }) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
    .join('');

  document.getElementById('modal-desc').innerHTML = String(listing.description || '')
    .split('\n\n')
    .filter(Boolean)
    .map((paragraph) => `<p>${paragraph}</p>`)
    .join('') || '<p>Listed directly by the owner.</p>';

  document.getElementById('modal-features').innerHTML = (listing.features || [])
    .map((feature) => `<li>${feature}</li>`)
    .join('');

  els.modal.showModal();
}

function closeModal() {
  if (els.modal.open) els.modal.close();
}

async function shareListing(id) {
  const listing = findListing(id);
  if (!listing) return;

  const url = new URL(window.location.href);
  url.searchParams.set('listing', id);
  const shareData = {
    title: `${listing.title} - Gulf Coast FSBO`,
    text: `${listing.priceLabel || formatPrice(listing.price)} · ${listing.address}, ${listing.city}, FL`,
    url: url.toString(),
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return;
    } catch {
      /* user cancelled or share failed */
    }
  }

  try {
    await navigator.clipboard.writeText(url.toString());
    alert('Listing link copied to clipboard.');
  } catch {
    prompt('Copy this link:', url.toString());
  }
}

function clearFilters() {
  state.query = '';
  state.area = '';
  els.searchInput.value = '';
  syncAreaUI();
  renderListings();
}

function applyQueryFromInput() {
  state.query = els.searchInput.value;
  renderListings();
  document.getElementById('view-listings')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function initSearch() {
  els.searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    applyQueryFromInput();
  });

  els.searchInput.addEventListener('input', () => {
    state.query = els.searchInput.value;
    renderListings();
  });
}

function initListingGrid() {
  els.placeholderGrid?.addEventListener('click', (event) => {
    const openBtn = event.target.closest('[data-open]');
    if (openBtn) {
      openListingModal(openBtn.dataset.open);
    }
  });
}

function initAreas() {
  els.areas?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-area]');
    if (!button) return;

    const area = button.dataset.area;
    state.area = state.area === area ? '' : area;
    syncAreaUI();
    renderListings();
    document.getElementById('view-listings')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  els.filterClear?.addEventListener('click', () => {
    state.area = '';
    syncAreaUI();
    renderListings();
  });
}

function initCarousel() {
  els.carouselPrev?.addEventListener('click', () => {});
  els.carouselNext?.addEventListener('click', () => {});
}

function initMapButton() {
  els.viewMapBtn?.addEventListener('click', () => openMapForFilters());

  els.modalMapBtn?.addEventListener('click', () => {
    if (activeModalListingId) openMapForFilters(activeModalListingId);
  });
}

function initModal() {
  els.modalClose.addEventListener('click', closeModal);
  els.modalCloseBtn.addEventListener('click', closeModal);
  els.modal.addEventListener('click', (event) => {
    if (event.target === els.modal) closeModal();
  });
  els.modal.addEventListener('cancel', closeModal);
}

function initLeadForm() {
  els.leadForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(els.leadForm);
    const leads = JSON.parse(localStorage.getItem('gulfcoast-fsbo-leads') || '[]');
    leads.push({
      name: data.get('name'),
      phone: data.get('phone'),
      address: data.get('address'),
      city: data.get('city'),
      submittedAt: new Date().toISOString(),
    });
    localStorage.setItem('gulfcoast-fsbo-leads', JSON.stringify(leads));

    els.leadForm.reset();
    els.formNote.textContent = 'Thanks! We\'ll call you within one business day to schedule your free yard sign.';
    els.formNote.classList.add('success');
  });
}

function initNav() {
  els.navToggle.addEventListener('click', () => {
    const open = els.navMenu.classList.toggle('open');
    els.navToggle.setAttribute('aria-expanded', String(open));
  });

  els.navMenu.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const id = link.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (!target) return;

      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.replaceState(null, '', `#${id}`);

      els.navMenu.classList.remove('open');
      els.navToggle.setAttribute('aria-expanded', 'false');
    });
  });

  els.navMenu.querySelectorAll('a:not([href^="#"])').forEach((link) => {
    link.addEventListener('click', () => {
      els.navMenu.classList.remove('open');
      els.navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

function initDeepLinks() {
  const params = new URLSearchParams(window.location.search);
  const area = params.get('area');
  const q = params.get('q');
  const listingId = params.get('listing');

  if (area && BROWSE_AREAS.some((item) => item.id === area)) state.area = area;
  if (q) {
    state.query = q;
    els.searchInput.value = q;
  }

  syncAreaUI();

  if (listingId) {
    requestAnimationFrame(() => openListingModal(listingId));
  }
}

window.addEventListener('resize', () => {});

syncAreaUI();
initDeepLinks();
initSearch();
initAreas();
initCarousel();
initListingGrid();
initMapButton();
initModal();
initLeadForm();
initNav();
loadLiveListings();
