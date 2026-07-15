import './how-nav.js';

const MAX_PHOTOS = 20;
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

let currentStep = 1;
let selectedFiles = [];

const els = {
  progress: document.getElementById('progress'),
  thumbs: document.getElementById('thumbs'),
  photos: document.getElementById('photos'),
  dropzone: document.getElementById('dropzone'),
  reviewSummary: document.getElementById('review-summary'),
  reviewText: document.getElementById('review-text'),
  submitBtn: document.getElementById('submit-btn'),
  formError: document.getElementById('form-error'),
};

function val(id) {
  return document.getElementById(id)?.value.trim() || '';
}

function showError(message) {
  if (!els.formError) return;
  els.formError.textContent = message;
  els.formError.classList.toggle('visible', !!message);
}

function goToStep(n) {
  if (n > 1 && currentStep === 1) {
    if (!val('address') || !val('city')) {
      alert('Please add your street address and town before continuing.');
      return;
    }
  }

  document.querySelectorAll('.step-panel').forEach((panel) => panel.classList.remove('visible'));

  if (n === 'success') {
    document.getElementById('step-success').classList.add('visible');
    document.querySelectorAll('.p-step').forEach((step) => {
      step.classList.remove('active');
      step.classList.add('done');
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  document.getElementById(`step-${n}`).classList.add('visible');
  currentStep = n;
  updateProgress(n);
  if (n === 3) buildReview();
  showError('');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateProgress(n) {
  document.querySelectorAll('.p-step').forEach((step) => {
    const stepNum = Number(step.dataset.step);
    step.classList.toggle('active', stepNum === n);
    step.classList.toggle('done', stepNum < n);
  });
}

function renderThumbs() {
  els.thumbs.innerHTML = '';
  selectedFiles.forEach((file) => {
    const img = document.createElement('img');
    img.src = URL.createObjectURL(file);
    img.alt = '';
    els.thumbs.appendChild(img);
  });
}

function addFiles(fileList) {
  const incoming = [...fileList].filter((file) => file.type.startsWith('image/'));
  const next = [...selectedFiles, ...incoming].slice(0, MAX_PHOTOS);
  const oversized = next.find((file) => file.size > MAX_PHOTO_BYTES);
  if (oversized) {
    alert('Each photo must be under 8MB.');
    return;
  }
  selectedFiles = next;
  renderThumbs();
}

function buildReview() {
  const parts = [];
  const address = val('address');
  const city = val('city');
  if (address) parts.push(city ? `${address}, ${city}` : address);
  if (val('price')) parts.push(`Asking ${val('price')}`);
  const specs = [
    val('beds') && `${val('beds')} bed`,
    val('baths') && `${val('baths')} bath`,
    val('sqft') && `${val('sqft')} sqft`,
  ].filter(Boolean).join(' · ');
  if (specs) parts.push(specs);
  if (val('headline')) parts.push(`"${val('headline')}"`);

  if (parts.length) {
    els.reviewSummary.classList.add('visible');
    els.reviewText.textContent = parts.join(' — ');
  } else {
    els.reviewSummary.classList.remove('visible');
  }
}

async function submitListing() {
  const name = val('name');
  const phone = val('phone');
  const email = val('email');

  if (!name || (!phone && !email)) {
    showError('Please add your name and at least one way to reach you.');
    return;
  }

  if (!val('address') || !val('city')) {
    showError('Street address and town are required.');
    goToStep(1);
    return;
  }

  const formData = new FormData();
  [
    'address', 'city', 'zip', 'price', 'beds', 'baths', 'sqft', 'type',
    'headline', 'description', 'name', 'phone', 'email',
  ].forEach((field) => formData.append(field, val(field)));

  selectedFiles.forEach((file) => formData.append('photos', file));

  els.submitBtn.disabled = true;
  els.submitBtn.textContent = 'Publishing…';
  showError('');

  try {
    const response = await fetch('/api/listings', {
      method: 'POST',
      body: formData,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || 'Something went wrong. Please try again.');
    }

    goToStep('success');
  } catch (err) {
    showError(err.message || 'Could not submit your listing. Is the server running?');
  } finally {
    els.submitBtn.disabled = false;
    els.submitBtn.textContent = 'Publish My Listing — Free';
  }
}

function initWizard() {
  document.querySelectorAll('[data-next]').forEach((button) => {
    button.addEventListener('click', () => goToStep(Number(button.dataset.next)));
  });

  document.querySelectorAll('[data-prev]').forEach((button) => {
    button.addEventListener('click', () => goToStep(Number(button.dataset.prev)));
  });

  els.submitBtn?.addEventListener('click', submitListing);

  els.photos?.addEventListener('change', () => {
    if (els.photos.files?.length) addFiles(els.photos.files);
    els.photos.value = '';
  });

  const dropzone = els.dropzone;
  if (dropzone) {
    ['dragenter', 'dragover'].forEach((eventName) => {
      dropzone.addEventListener(eventName, (event) => {
        event.preventDefault();
        dropzone.classList.add('dragover');
      });
    });
    ['dragleave', 'drop'].forEach((eventName) => {
      dropzone.addEventListener(eventName, (event) => {
        event.preventDefault();
        dropzone.classList.remove('dragover');
      });
    });
    dropzone.addEventListener('drop', (event) => {
      if (event.dataTransfer?.files?.length) addFiles(event.dataTransfer.files);
    });
  }
}

const OFFER_KEY = 'gcfsbo_offer_declined';

function dismissOffer() {
  localStorage.setItem(OFFER_KEY, 'true');
  document.getElementById('offer-overlay')?.classList.remove('show');
}

function showOffer() {
  document.getElementById('offer-overlay')?.classList.add('show');
}

function initOfferModal() {
  const overlay = document.getElementById('offer-overlay');
  const dismissBtn = document.getElementById('dismiss-offer');
  const openLink = document.getElementById('open-concierge');
  if (!overlay) return;

  dismissBtn?.addEventListener('click', dismissOffer);
  openLink?.addEventListener('click', showOffer);

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) dismissOffer();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && overlay.classList.contains('show')) dismissOffer();
  });

  if (localStorage.getItem(OFFER_KEY)) return;

  setTimeout(showOffer, 600);
}

initWizard();
initOfferModal();
