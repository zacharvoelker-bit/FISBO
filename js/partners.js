import { PARTNER_CATEGORIES, VETTED_PARTNERS } from './partners-data.js';

const CATEGORY_PLACEMENTS = {
  'credit-repair': 'Featured in our Partner Directory and surfaced to buyers working on loan qualification across the Gulf coast.',
  moving: 'Listed in our Partner Directory and recommended to buyers and sellers during closing and move planning.',
  inspector: 'Placed in our Partner Directory and connected to buyers and sellers who need pre-listing or closing inspections.',
  pest: 'Featured in our Partner Directory and highlighted when buyers need WDO and termite reports to clear closing.',
  warranty: 'Promoted in our How It Works section, listing incentives, and Partner Directory for buyer peace of mind.',
  contractor: 'Shown in our Partner Directory and recommended for pre-listing repairs, AC, and home improvement needs.',
  photographer: 'Featured in our Partner Directory and seller onboarding flow for listings that need professional photos.',
  windows: 'Listed in our Partner Directory for sellers upgrading exteriors before list and buyers refreshing coastal homes.',
  painter: 'Featured in our Partner Directory for pre-listing refreshes and move-in ready paint jobs.',
  landscaping: 'Shown in our Partner Directory for curb appeal and yard work ahead of showings and closings.',
  lender: 'Connected only when a buyer opts in for financing help — never cold-called from a list.',
  other: 'Included in our Partner Directory with opportunities for featured placement across targeted Gulf coast regions.',
};

const els = {
  form: document.getElementById('partner-application-form'),
  category: document.getElementById('partner-category'),
  tooltip: document.getElementById('category-tooltip'),
  formNote: document.getElementById('partner-form-note'),
  fab: document.getElementById('partner-fab'),
  intake: document.getElementById('partner-form'),
  directory: document.getElementById('partner-directory'),
  directoryGrid: document.getElementById('partner-directory-grid'),
  directoryEmpty: document.getElementById('partner-directory-empty'),
  directoryFilters: document.getElementById('partner-directory-filters'),
  navToggle: document.querySelector('.nav-toggle'),
  navMenu: document.getElementById('nav-menu'),
};

let activeFilter = 'all';

function categoryLabel(key) {
  return PARTNER_CATEGORIES[key] || key;
}

function buildCard(partner) {
  const category = categoryLabel(partner.category);
  const website = partner.website
    ? `<a class="partner-card-link" href="${partner.website}" target="_blank" rel="noopener noreferrer">Visit website</a>`
    : '';
  const phone = partner.phone
    ? `<a class="partner-card-link" href="tel:${partner.phone.replace(/[^\d+]/g, '')}">${partner.phone}</a>`
    : '';

  return `
    <article class="partner-card" data-category="${partner.category}">
      <p class="partner-card-category">${category}</p>
      <h3 class="partner-card-name">${partner.businessName}</h3>
      <p class="partner-card-city">${partner.city}</p>
      <p class="partner-card-blurb">${partner.blurb}</p>
      <div class="partner-card-actions">
        ${phone}
        ${website}
      </div>
    </article>
  `;
}

function renderFilters() {
  if (!els.directoryFilters) return;

  const used = new Set(VETTED_PARTNERS.map((p) => p.category));
  const chips = ['all', ...[...used].sort((a, b) => categoryLabel(a).localeCompare(categoryLabel(b)))];

  els.directoryFilters.innerHTML = chips.map((key) => {
    const label = key === 'all' ? 'All' : categoryLabel(key);
    const pressed = activeFilter === key ? 'true' : 'false';
    const active = activeFilter === key ? ' active' : '';
    return `<button type="button" class="partner-filter-chip${active}" data-filter="${key}" aria-pressed="${pressed}">${label}</button>`;
  }).join('');
}

function renderDirectory() {
  if (!els.directoryGrid || !els.directory) return;

  const partners = activeFilter === 'all'
    ? VETTED_PARTNERS
    : VETTED_PARTNERS.filter((p) => p.category === activeFilter);

  renderFilters();

  if (!VETTED_PARTNERS.length) {
    els.directoryGrid.innerHTML = '';
    if (els.directoryEmpty) els.directoryEmpty.hidden = false;
    return;
  }

  if (els.directoryEmpty) els.directoryEmpty.hidden = true;
  els.directoryGrid.innerHTML = partners.map(buildCard).join('');

  if (!partners.length) {
    els.directoryGrid.innerHTML = '<p class="partner-directory-none">No partners in this category yet.</p>';
  }
}

function initDirectory() {
  if (!els.directory) return;

  els.directoryFilters?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-filter]');
    if (!button) return;
    activeFilter = button.dataset.filter;
    renderDirectory();
  });

  renderDirectory();
}

function updateCategoryTooltip() {
  const value = els.category.value;
  if (!value || !CATEGORY_PLACEMENTS[value]) {
    els.tooltip.hidden = true;
    els.tooltip.textContent = '';
    return;
  }

  els.tooltip.hidden = false;
  els.tooltip.textContent = `Where you'll appear: ${CATEGORY_PLACEMENTS[value]}`;
}

function initForm() {
  els.category.addEventListener('change', updateCategoryTooltip);

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(els.form);
    const applications = JSON.parse(localStorage.getItem('gulfcoast-fsbo-partners') || '[]');

    applications.push({
      firstName: data.get('firstName'),
      lastName: data.get('lastName'),
      email: data.get('email'),
      phone: data.get('phone'),
      businessName: data.get('businessName'),
      city: data.get('city'),
      category: data.get('category'),
      website: data.get('website'),
      message: data.get('message'),
      submittedAt: new Date().toISOString(),
      status: 'pending',
    });

    localStorage.setItem('gulfcoast-fsbo-partners', JSON.stringify(applications));
    els.form.reset();
    els.tooltip.hidden = true;
    els.formNote.textContent = 'Thanks! We received your application. After vetting, approved partners appear in our Trusted Partners directory.';
    els.formNote.classList.add('success');
  });
}

function initFab() {
  const observer = new IntersectionObserver(
    ([entry]) => {
      els.fab.hidden = entry.isIntersecting;
    },
    { threshold: 0.15 },
  );

  observer.observe(els.intake);

  els.fab.addEventListener('click', () => {
    els.intake.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

function initNav() {
  els.navToggle?.addEventListener('click', () => {
    const open = els.navMenu.classList.toggle('open');
    els.navToggle.setAttribute('aria-expanded', String(open));
  });

  els.navMenu?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      els.navMenu.classList.remove('open');
      els.navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

initDirectory();
initForm();
initFab();
initNav();
