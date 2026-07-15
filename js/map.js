import { LISTINGS, formatPrice, formatMeta, listingMatchesArea } from './listings.js';

const markers = new Map();
let activeId = null;
let map;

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
  ].join(' ').toLowerCase();

  return haystack.includes(query);
}

function getFilteredListings() {
  const params = new URLSearchParams(window.location.search);
  const query = normalize(params.get('q') || '');
  const area = params.get('area') || '';
  return LISTINGS.filter((listing) => matchesListing(listing, query, area));
}

function buildPopupHtml(listing) {
  const homeUrl = new URL('index.html', window.location.href);
  homeUrl.searchParams.set('listing', listing.id);

  return `
    <p class="map-popup-price">${formatPrice(listing.price)}</p>
    <p class="map-popup-title">${listing.title}</p>
    <p class="map-popup-addr">${listing.address}, ${listing.city}, FL ${listing.zip}</p>
    <p class="map-popup-addr">${formatMeta(listing)}</p>
    <a class="map-popup-link" href="${homeUrl}" target="_blank" rel="noopener">View listing details</a>
  `;
}

function setActiveListing(id) {
  activeId = id;

  document.querySelectorAll('.map-listing').forEach((button) => {
    button.classList.toggle('active', button.dataset.id === id);
  });

  markers.forEach((entry, listingId) => {
    const isActive = listingId === id;
    entry.marker.getElement()?.querySelector('.price-marker')?.classList.toggle('active', isActive);
    if (isActive) entry.marker.setZIndexOffset(1000);
    else entry.marker.setZIndexOffset(0);
  });
}

function focusListing(listing) {
  setActiveListing(listing.id);
  map.setView([listing.lat, listing.lng], Math.max(map.getZoom(), 13), { animate: true });
  markers.get(listing.id)?.marker.openPopup();
}

function renderSidebar(listings) {
  const sidebar = document.getElementById('map-sidebar');
  const countEl = document.getElementById('map-count');

  if (!listings.length) {
    countEl.textContent = '0 homes';
    sidebar.innerHTML = '<p class="map-empty">No listings match your current filters.</p>';
    return;
  }

  countEl.textContent = `${listings.length} home${listings.length === 1 ? '' : 's'}`;

  sidebar.innerHTML = listings.map((listing) => `
    <button type="button" class="map-listing" data-id="${listing.id}">
      <p class="map-listing-price">${formatPrice(listing.price)}</p>
      <p class="map-listing-addr">${listing.address}, ${listing.city}</p>
      <p class="map-listing-meta">${formatMeta(listing)}</p>
    </button>
  `).join('');
}

function initSidebar(listings) {
  renderSidebar(listings);

  document.getElementById('map-sidebar').addEventListener('click', (event) => {
    const button = event.target.closest('[data-id]');
    if (!button) return;
    const listing = listings.find((item) => item.id === button.dataset.id);
    if (listing) focusListing(listing);
  });
}

function createPriceIcon(priceLabel) {
  return L.divIcon({
    className: 'price-marker-wrap',
    html: `<div class="price-marker">${priceLabel}</div>`,
    iconSize: [72, 28],
    iconAnchor: [36, 14],
  });
}

function initMap(listings) {
  map = L.map('map', { scrollWheelZoom: true }).setView([27.85, -82.75], 10);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 18,
  }).addTo(map);

  const bounds = [];

  listings.forEach((listing) => {
    const priceLabel = formatPrice(listing.price).replace('.00', '');
    const marker = L.marker([listing.lat, listing.lng], {
      icon: createPriceIcon(priceLabel),
      title: listing.title,
    }).addTo(map);

    marker.bindPopup(buildPopupHtml(listing));
    marker.on('click', () => setActiveListing(listing.id));
    markers.set(listing.id, { marker, listing });
    bounds.push([listing.lat, listing.lng]);
  });

  if (bounds.length > 1) {
    map.fitBounds(bounds, { padding: [50, 50] });
  } else if (bounds.length === 1) {
    map.setView(bounds[0], 13);
  }

  const params = new URLSearchParams(window.location.search);
  const focusId = params.get('listing');
  if (focusId) {
    const listing = listings.find((item) => item.id === focusId);
    if (listing) {
      requestAnimationFrame(() => focusListing(listing));
    }
  }
}

const listings = getFilteredListings();
const params = new URLSearchParams(window.location.search);
const titleEl = document.getElementById('map-title');

if (params.get('area')) {
  titleEl.textContent = `Listings Map - ${params.get('area')}`;
} else if (params.get('q')) {
  titleEl.textContent = `Listings Map - "${params.get('q')}"`;
}

renderSidebar(listings);
initSidebar(listings);
initMap(listings);

window.addEventListener('resize', () => map?.invalidateSize());
