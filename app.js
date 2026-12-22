// ---------- Data layer ----------
const STORAGE_KEY = 'dressInventoryData_v1';

function seedSampleData() {
  const seller1 = 'sample-seller-1';
  const seller2 = 'sample-seller-2';
  const now = Date.now();
  return {
    sellers: [
      { id: seller1, name: '(Sample) Rosa Diaz', phone: '555-123-4567', notes: 'Sample data — delete when you add your real sellers', createdAt: now },
      { id: seller2, name: '(Sample) Ana Torres', phone: '555-987-6543', notes: 'Sample data — delete when you add your real sellers', createdAt: now }
    ],
    dresses: [
      { id: 'sample-dress-1', name: '(Sample) Red floral maxi dress', category: 'Dress', price: 45, status: 'sold', sellerId: seller1, paid: 20, notes: 'Sample data — shows an item that is sold but still owed on', photo: null, createdAt: now },
      { id: 'sample-dress-2', name: '(Sample) Blue lace gown', category: 'Dress', price: 60, status: 'with_seller', sellerId: seller2, paid: 0, notes: 'Sample data — shows an item out with a seller, not yet sold', photo: null, createdAt: now },
      { id: 'sample-dress-3', name: '(Sample) Gold hoop earrings', category: 'Jewelry', price: 15, status: 'available', sellerId: null, paid: 0, notes: 'Sample data — shows a non-dress item still in your own inventory', photo: null, createdAt: now }
    ]
  };
}

// Data lives in IndexedDB (room for many photos). The old localStorage copy is left untouched as a safety net.
let dbPromise = null;
function openDb() {
  if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open('mariaLibro', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('data');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { dbPromise = null; reject(req.error); };
  });
  return dbPromise;
}
async function dbGet() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction('data').objectStore('data').get('state');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function dbPut(value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('data', 'readwrite');
    tx.objectStore('data').put(value, 'state');
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}

// Old items kept one "paid" number; turn it into the first entry of a payment list.
function normalize(data) {
  const out = {
    dresses: Array.isArray(data.dresses) ? data.dresses : [],
    sellers: Array.isArray(data.sellers) ? data.sellers : []
  };
  out.dresses.forEach(d => {
    if (!Array.isArray(d.payments)) {
      const paid = Number(d.paid) || 0;
      d.payments = paid > 0 ? [{ id: d.id + '-p0', amount: paid, date: null }] : [];
    }
    d.paid = sumPayments(d.payments);
  });
  return out;
}
function sumPayments(list) {
  return Math.round(list.reduce((sum, p) => sum + (Number(p.amount) || 0), 0) * 100) / 100;
}

async function loadData() {
  const stored = await dbGet();
  if (stored) return normalize(stored);
  const raw = localStorage.getItem(STORAGE_KEY);
  const data = normalize(raw ? JSON.parse(raw) : seedSampleData());
  await dbPut(data);
  return data;
}

// Apply a change and save it. If saving fails, undo the change and say so.
async function commit(change) {
  const before = JSON.stringify(state);
  change();
  try {
    await dbPut(state);
    return true;
  } catch (e) {
    console.error('Save failed', e);
    state = JSON.parse(before);
    alert(t('saveFailed'));
    renderAll();
    return false;
  }
}

let state = { dresses: [], sellers: [] };

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function money(n) {
  n = Number(n) || 0;
  return '$' + n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function dressOwed(d) {
  if (d.status !== 'sold') return 0;
  const owed = (Number(d.price) || 0) - (Number(d.paid) || 0);
  return owed > 0 ? owed : 0;
}

function sellerById(id) {
  return state.sellers.find(s => s.id === id);
}

// ---------- Tab navigation ----------
const tabs = ['dresses', 'sellers', 'summary'];
const topbarTitles = { dresses: 'items', sellers: 'sellers', summary: 'summary' };
let activeTab = 'dresses';

function switchTab(tab) {
  activeTab = tab;
  tabs.forEach(t => {
    document.getElementById('tab-' + t).classList.toggle('hidden', t !== tab);
  });
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.getElementById('topbarTitle').dataset.i18n = topbarTitles[tab];
  document.getElementById('topbarTitle').textContent = t(topbarTitles[tab]);
  document.getElementById('searchToggleBtn').classList.toggle('hidden', tab === 'summary');
  if (tab !== 'dresses') {
    document.getElementById('searchBar').classList.add('hidden');
    document.getElementById('searchInput').value = '';
    searchQuery = '';
  }
  renderAll();
}

document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

// ---------- Search ----------
let searchQuery = '';
const searchToggleBtn = document.getElementById('searchToggleBtn');
const searchBar = document.getElementById('searchBar');
const searchInput = document.getElementById('searchInput');

searchToggleBtn.addEventListener('click', () => {
  searchBar.classList.toggle('hidden');
  if (!searchBar.classList.contains('hidden')) searchInput.focus();
});
searchInput.addEventListener('input', () => {
  searchQuery = searchInput.value.trim().toLowerCase();
  renderAll();
});

// ---------- Dress filter chips ----------
let dressFilter = 'all';
document.getElementById('dressFilterRow').addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  document.querySelectorAll('#dressFilterRow .chip').forEach(c => c.classList.remove('active'));
  chip.classList.add('active');
  dressFilter = chip.dataset.filter;
  renderDresses();
});

// ---------- Modal helpers ----------
function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

document.querySelectorAll('[data-close]').forEach(btn => {
  btn.addEventListener('click', () => closeModal(btn.dataset.close));
});
document.querySelectorAll('.modal').forEach(modal => {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
});

// ---------- FAB ----------
document.getElementById('fab').addEventListener('click', () => {
  if (activeTab === 'sellers') {
    openSellerModal(null);
  } else {
    openDressModal(null);
  }
});

// ================= DRESSES =================
let editingDressId = null;
let pendingPhoto = null;

const dressStatusEl = document.getElementById('dressStatus');
const dressSellerGroup = document.getElementById('dressSellerGroup');
const dressPaidGroup = document.getElementById('dressPaidGroup');

dressStatusEl.addEventListener('change', updateDressFormVisibility);

function updateDressFormVisibility() {
  const status = dressStatusEl.value;
  dressSellerGroup.classList.toggle('hidden', status === 'available');
  dressPaidGroup.classList.toggle('hidden', status !== 'sold');
  renderPayments();
}

function populateSellerSelect() {
  const sel = document.getElementById('dressSeller');
  const current = sel.value;
  sel.innerHTML = `<option value="">${t('none')}</option>` +
    state.sellers.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
  sel.value = current;
}

function openDressModal(dress) {
  populateSellerSelect();
  editingDressId = dress ? dress.id : null;
  document.getElementById('dressModalTitle').textContent = t(dress ? 'editItem' : 'addItem');
  document.getElementById('dressDeleteBtn').classList.toggle('hidden', !dress);
  pendingPhoto = dress ? (dress.photo || null) : null;
  updatePhotoPreview();

  document.getElementById('dressName').value = dress ? dress.name : '';
  document.getElementById('dressCategory').value = dress ? (dress.category || '') : '';
  document.getElementById('dressPrice').value = dress ? dress.price : '';
  document.getElementById('dressStatus').value = dress ? dress.status : 'available';
  document.getElementById('dressSeller').value = dress ? (dress.sellerId || '') : '';
  pendingPayments = dress ? dress.payments.map(p => ({ ...p })) : [];
  document.getElementById('dressPaid').value = '';
  document.getElementById('dressPaidDate').value = today();
  document.getElementById('dressNotes').value = dress ? (dress.notes || '') : '';
  updateDressFormVisibility();
  openModal('dressModal');
}

function updatePhotoPreview() {
  const img = document.getElementById('dressPhotoPreview');
  const placeholder = document.getElementById('dressPhotoPlaceholder');
  if (pendingPhoto) {
    img.src = pendingPhoto;
    img.classList.remove('hidden');
    placeholder.classList.add('hidden');
  } else {
    img.classList.add('hidden');
    placeholder.classList.remove('hidden');
  }
}

document.getElementById('dressPhotoInput').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  compressImage(file, 500, 0.7).then(dataUrl => {
    pendingPhoto = dataUrl;
    updatePhotoPreview();
  }).catch(() => alert(t('badPhoto')));
  e.target.value = '';
});

function compressImage(file, maxDim, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round(height * (maxDim / width));
          width = maxDim;
        } else if (height > maxDim) {
          width = Math.round(width * (maxDim / height));
          height = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ---------- Payment history ----------
let pendingPayments = [];

function today() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function prettyDate(iso) {
  if (!iso) return '—';
  return new Date(iso + 'T12:00:00').toLocaleDateString(lang === 'es' ? 'es' : 'en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}
function renderPayments() {
  const list = document.getElementById('paymentList');
  list.innerHTML = pendingPayments.length ? '' : `<p class="pay-empty">${t('noPayments')}</p>`;
  pendingPayments.forEach(p => {
    const row = document.createElement('div');
    row.className = 'pay-row';
    row.innerHTML = `<span>${escapeHtml(prettyDate(p.date))}</span><b>${money(p.amount)}</b>
      <button type="button" class="pay-del" aria-label="${t('remove')}">×</button>`;
    row.querySelector('button').addEventListener('click', () => {
      if (!confirm(t('confirmPayment'))) return;
      pendingPayments = pendingPayments.filter(x => x !== p);
      renderPayments();
    });
    list.appendChild(row);
  });
  const paid = sumPayments(pendingPayments);
  const price = parseFloat(document.getElementById('dressPrice').value) || 0;
  document.getElementById('paymentTotals').textContent =
    `${t('paidSum')}: ${money(paid)} · ${t('leftSum')}: ${money(Math.max(price - paid, 0))}`;
}
function addPendingPayment() {
  const input = document.getElementById('dressPaid');
  const amount = parseFloat(input.value);
  if (!(amount > 0)) return false;
  pendingPayments.push({ id: uid(), amount, date: document.getElementById('dressPaidDate').value || today() });
  input.value = '';
  renderPayments();
  return true;
}
document.getElementById('addPaymentBtn').addEventListener('click', () => {
  if (!addPendingPayment()) alert(t('needAmount'));
});
document.getElementById('dressPrice').addEventListener('input', renderPayments);

document.getElementById('dressSaveBtn').addEventListener('click', async () => {
  const name = document.getElementById('dressName').value.trim();
  const category = document.getElementById('dressCategory').value.trim();
  const price = parseFloat(document.getElementById('dressPrice').value) || 0;
  const status = document.getElementById('dressStatus').value;
  const sellerId = document.getElementById('dressSeller').value || null;
  const notes = document.getElementById('dressNotes').value.trim();

  if (!name) {
    alert(t('needItemName'));
    return;
  }
  // An amount typed but not yet added still counts.
  if (status === 'sold') addPendingPayment();
  const payments = pendingPayments.map(p => ({ ...p }));
  const fields = { name, category, price, status, sellerId, notes, payments, paid: sumPayments(payments), photo: pendingPhoto };

  const ok = await commit(() => {
    if (editingDressId) Object.assign(state.dresses.find(x => x.id === editingDressId), fields);
    else state.dresses.push({ id: uid(), createdAt: Date.now(), ...fields });
  });
  if (!ok) return;
  closeModal('dressModal');
  renderAll();
});

document.getElementById('dressDeleteBtn').addEventListener('click', async () => {
  if (!editingDressId) return;
  if (!confirm(t('confirmItem'))) return;
  const ok = await commit(() => { state.dresses = state.dresses.filter(d => d.id !== editingDressId); });
  if (!ok) return;
  closeModal('dressModal');
  renderAll();
});

function renderDresses() {
  const list = document.getElementById('dressList');
  const empty = document.getElementById('dressEmpty');
  let items = state.dresses.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  if (dressFilter !== 'all') {
    items = items.filter(d => d.status === dressFilter);
  }
  if (searchQuery) {
    items = items.filter(d => {
      const seller = sellerById(d.sellerId);
      return d.name.toLowerCase().includes(searchQuery) ||
        (d.category && d.category.toLowerCase().includes(searchQuery)) ||
        (seller && seller.name.toLowerCase().includes(searchQuery));
    });
  }

  list.innerHTML = '';
  empty.classList.toggle('hidden', items.length > 0 || (dressFilter !== 'all' || searchQuery));
  if (items.length === 0 && (dressFilter !== 'all' || searchQuery)) {
    list.innerHTML = `<p class="empty-state">${t('noMatch')}</p>`;
  }

  items.forEach(d => {
    const seller = sellerById(d.sellerId);
    const card = document.createElement('div');
    card.className = 'card';
    const owed = dressOwed(d);
    let badgeHtml;
    if (d.status === 'available') badgeHtml = `<span class="badge available">${t('available')}</span>`;
    else if (d.status === 'with_seller') badgeHtml = `<span class="badge with_seller">${t('with_seller')}</span>`;
    else badgeHtml = owed > 0
      ? `<span class="badge sold">${t('soldOwes')} ${money(owed)}</span>`
      : `<span class="badge sold paid">${t('soldPaid')}</span>`;

    const subParts = [];
    if (d.category) subParts.push(escapeHtml(d.category));
    subParts.push(seller ? escapeHtml(seller.name) : t('noSeller'));

    card.innerHTML = `
      <div class="card-thumb">${d.photo ? `<img src="${escapeAttr(d.photo)}" alt="">` : icon('hanger')}</div>
      <div class="card-body">
        <div class="card-title">${escapeHtml(d.name)}</div>
        <div class="card-sub">${subParts.join(' · ')}</div>
        ${badgeHtml}
      </div>
      <div class="card-right">
        <div class="card-price">${money(d.price)}</div>
      </div>
    `;
    card.addEventListener('click', () => openDressModal(d));
    list.appendChild(card);
  });
}

// ================= SELLERS =================
let editingSellerId = null;

function openSellerModal(seller) {
  editingSellerId = seller ? seller.id : null;
  document.getElementById('sellerModalTitle').textContent = t(seller ? 'editSeller' : 'addSeller');
  document.getElementById('sellerDeleteBtn').classList.toggle('hidden', !seller);
  document.getElementById('sellerName').value = seller ? seller.name : '';
  document.getElementById('sellerPhone').value = seller ? (seller.phone || '') : '';
  document.getElementById('sellerNotes').value = seller ? (seller.notes || '') : '';
  openModal('sellerModal');
}

document.getElementById('sellerSaveBtn').addEventListener('click', async () => {
  const name = document.getElementById('sellerName').value.trim();
  const phone = document.getElementById('sellerPhone').value.trim();
  const notes = document.getElementById('sellerNotes').value.trim();
  if (!name) {
    alert(t('needName'));
    return;
  }
  const ok = await commit(() => {
    if (editingSellerId) Object.assign(sellerById(editingSellerId), { name, phone, notes });
    else state.sellers.push({ id: uid(), name, phone, notes, createdAt: Date.now() });
  });
  if (!ok) return;
  closeModal('sellerModal');
  renderAll();
});

document.getElementById('sellerDeleteBtn').addEventListener('click', async () => {
  if (!editingSellerId) return;
  const hasDresses = state.dresses.some(d => d.sellerId === editingSellerId);
  if (!confirm(t(hasDresses ? 'confirmSellerItems' : 'confirmSeller'))) return;
  const ok = await commit(() => {
    state.dresses.forEach(d => { if (d.sellerId === editingSellerId) d.sellerId = null; });
    state.sellers = state.sellers.filter(s => s.id !== editingSellerId);
  });
  if (!ok) return;
  closeModal('sellerModal');
  renderAll();
});

function sellerTotalOwed(sellerId) {
  return state.dresses
    .filter(d => d.sellerId === sellerId)
    .reduce((sum, d) => sum + dressOwed(d), 0);
}

function renderSellers() {
  const list = document.getElementById('sellerList');
  const empty = document.getElementById('sellerEmpty');
  let items = state.sellers.slice().sort((a, b) => a.name.localeCompare(b.name));
  if (searchQuery) {
    items = items.filter(s => s.name.toLowerCase().includes(searchQuery));
  }
  list.innerHTML = '';
  empty.classList.toggle('hidden', state.sellers.length > 0);

  items.forEach(s => {
    const owed = sellerTotalOwed(s.id);
    const dressCount = state.dresses.filter(d => d.sellerId === s.id).length;
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-thumb">${icon('person')}</div>
      <div class="card-body">
        <div class="card-title">${escapeHtml(s.name)}</div>
        <div class="card-sub">${t('nItems')(dressCount)}${s.phone ? ' · ' + escapeHtml(s.phone) : ''}</div>
      </div>
      <div class="card-right">
        <div class="card-price" style="${owed > 0 ? 'color:var(--danger)' : 'color:var(--green)'}">${money(owed)}</div>
      </div>
    `;
    card.addEventListener('click', () => openSellerDetail(s));
    list.appendChild(card);
  });
}

function openSellerDetail(seller) {
  document.getElementById('sellerDetailName').textContent = seller.name;
  document.getElementById('sellerDetailOwed').textContent = money(sellerTotalOwed(seller.id));
  const dresses = state.dresses.filter(d => d.sellerId === seller.id);
  document.getElementById('sellerDetailDressCount').textContent = dresses.length;
  // WhatsApp reminder. Without a "+country code" we do not guess: WhatsApp opens and she picks the contact.
  const waLink = document.getElementById('sellerDetailWhatsapp');
  const owedNow = sellerTotalOwed(seller.id);
  const digits = (seller.phone || '').trim().startsWith('+') ? seller.phone.replace(/\D/g, '') : '';
  waLink.href = 'https://wa.me/' + digits + '?text=' + encodeURIComponent(t('waMessage')(seller.name, money(owedNow)));
  waLink.classList.toggle('hidden', owedNow <= 0);

  // Plain text message, with the same reminder filled in when something is owed. "?&body=" works on iPhone and Android.
  const textLink = document.getElementById('sellerDetailText');
  const number = (seller.phone || '').replace(/[^0-9+]/g, '');
  textLink.href = 'sms:' + number + (owedNow > 0 ? '?&body=' + encodeURIComponent(t('waMessage')(seller.name, money(owedNow))) : '');
  textLink.classList.toggle('hidden', !number);

  const list = document.getElementById('sellerDetailDressList');
  list.innerHTML = '';
  dresses.forEach(d => {
    const owed = dressOwed(d);
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-thumb">${d.photo ? `<img src="${escapeAttr(d.photo)}" alt="">` : icon('hanger')}</div>
      <div class="card-body">
        <div class="card-title">${escapeHtml(d.name)}</div>
        <div class="card-sub">${d.status === 'sold' ? (owed > 0 ? t('owes') + ' ' + money(owed) : t('paidFull')) : t(d.status)}</div>
      </div>
      <div class="card-right"><div class="card-price">${money(d.price)}</div></div>
    `;
    card.addEventListener('click', () => {
      closeModal('sellerDetailModal');
      openDressModal(d);
    });
    list.appendChild(card);
  });

  document.getElementById('sellerDetailEditBtn').onclick = () => {
    closeModal('sellerDetailModal');
    openSellerModal(seller);
  };

  openModal('sellerDetailModal');
}

// ================= SUMMARY =================
function renderSummary() {
  const totalOwed = state.dresses.reduce((sum, d) => sum + dressOwed(d), 0);
  const inventoryValue = state.dresses
    .filter(d => d.status === 'available')
    .reduce((sum, d) => sum + (Number(d.price) || 0), 0);
  const soldCount = state.dresses.filter(d => d.status === 'sold').length;
  const availableCount = state.dresses.filter(d => d.status === 'available').length;

  document.getElementById('statTotalOwed').textContent = money(totalOwed);
  document.getElementById('statInventoryValue').textContent = money(inventoryValue);
  document.getElementById('statSoldCount').textContent = soldCount;
  document.getElementById('statAvailableCount').textContent = availableCount;

  const owedList = document.getElementById('owedBySeller');
  const owedEmpty = document.getElementById('owedEmpty');
  owedList.innerHTML = '';
  const owedSellers = state.sellers
    .map(s => ({ seller: s, owed: sellerTotalOwed(s.id) }))
    .filter(x => x.owed > 0)
    .sort((a, b) => b.owed - a.owed);

  owedEmpty.classList.toggle('hidden', owedSellers.length > 0);
  owedSellers.forEach(({ seller, owed }) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-thumb">${icon('person')}</div>
      <div class="card-body"><div class="card-title">${escapeHtml(seller.name)}</div></div>
      <div class="card-right"><div class="card-price" style="color:var(--danger)">${money(owed)}</div></div>
    `;
    card.addEventListener('click', () => openSellerDetail(seller));
    owedList.appendChild(card);
  });
}

// ================= Backup / Restore =================
document.getElementById('exportBtn').addEventListener('click', async () => {
  const name = `dress-inventory-backup-${today()}.json`;
  const json = JSON.stringify(state, null, 2);
  // On a phone, the share sheet lets her save it to Files or send it to family.
  const file = new File([json], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ files: [file] }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

document.getElementById('importBtn').addEventListener('click', () => {
  document.getElementById('importFile').click();
});
document.getElementById('importFile').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (ev) => {
    let data;
    try {
      const parsed = JSON.parse(ev.target.result);
      if (!Array.isArray(parsed.dresses) || !Array.isArray(parsed.sellers)) throw new Error('Invalid backup file');
      data = normalize(parsed);
    } catch (err) {
      alert(t('badFile'));
      return;
    }
    if (!confirm(t('confirmImport'))) return;
    if (!await commit(() => { state = data; })) return;
    renderAll();
    alert(t('imported'));
  };
  reader.readAsText(file);
  e.target.value = '';
});

// ================= Utilities =================
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str == null ? '' : String(str);
  return div.innerHTML;
}
function escapeAttr(str) {
  return escapeHtml(str).replace(/"/g, '&quot;');
}
function icon(name) {
  return `<svg class="ic" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

function renderAll() {
  renderDresses();
  renderSellers();
  renderSummary();
}

document.getElementById('langBtn').addEventListener('click', () => {
  lang = lang === 'es' ? 'en' : 'es';
  try { localStorage.setItem('mariaLang', lang); } catch (e) {}
  applyLanguage();
  renderAll();
});

// The opening cover leaves by itself (CSS); a tap skips it.
document.getElementById('cover').addEventListener('click', (e) => e.currentTarget.remove());
document.getElementById('cover').addEventListener('animationend', (e) => { if (e.animationName === 'coverOut' || e.animationName === 'coverFade') e.currentTarget.remove(); });

// ================= Start =================
applyLanguage();
loadData().then(data => {
  state = data;
  renderAll();
}).catch(err => {
  console.error('Load failed', err);
  document.getElementById('fab').classList.add('hidden');
  alert(t('loadFailed'));
});
// Ask the phone not to clear our data when it is low on space.
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// ================= Service worker registration =================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
