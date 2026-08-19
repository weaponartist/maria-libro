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

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedSampleData();
    const parsed = JSON.parse(raw);
    return {
      dresses: Array.isArray(parsed.dresses) ? parsed.dresses : [],
      sellers: Array.isArray(parsed.sellers) ? parsed.sellers : []
    };
  } catch (e) {
    console.error('Failed to load data', e);
    return { dresses: [], sellers: [] };
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

let state = loadData();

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
const topbarTitles = { dresses: 'Items', sellers: 'Sellers', summary: 'Summary' };
let activeTab = 'dresses';

function switchTab(tab) {
  activeTab = tab;
  tabs.forEach(t => {
    document.getElementById('tab-' + t).classList.toggle('hidden', t !== tab);
  });
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
  });
  document.getElementById('topbarTitle').textContent = topbarTitles[tab];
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
}

function populateSellerSelect() {
  const sel = document.getElementById('dressSeller');
  const current = sel.value;
  sel.innerHTML = '<option value="">— None —</option>' +
    state.sellers.map(s => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('');
  sel.value = current;
}

function openDressModal(dress) {
  populateSellerSelect();
  editingDressId = dress ? dress.id : null;
  document.getElementById('dressModalTitle').textContent = dress ? 'Edit Item' : 'Add Item';
  document.getElementById('dressDeleteBtn').classList.toggle('hidden', !dress);
  pendingPhoto = dress ? (dress.photo || null) : null;
  updatePhotoPreview();

  document.getElementById('dressName').value = dress ? dress.name : '';
  document.getElementById('dressCategory').value = dress ? (dress.category || '') : '';
  document.getElementById('dressPrice').value = dress ? dress.price : '';
  document.getElementById('dressStatus').value = dress ? dress.status : 'available';
  document.getElementById('dressSeller').value = dress ? (dress.sellerId || '') : '';
  document.getElementById('dressPaid').value = dress ? (dress.paid || '') : '';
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
  });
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

document.getElementById('dressSaveBtn').addEventListener('click', () => {
  const name = document.getElementById('dressName').value.trim();
  const category = document.getElementById('dressCategory').value.trim();
  const price = parseFloat(document.getElementById('dressPrice').value) || 0;
  const status = document.getElementById('dressStatus').value;
  const sellerId = document.getElementById('dressSeller').value || null;
  const paid = parseFloat(document.getElementById('dressPaid').value) || 0;
  const notes = document.getElementById('dressNotes').value.trim();

  if (!name) {
    alert('Please enter a name or description for the item.');
    return;
  }

  if (editingDressId) {
    const d = state.dresses.find(x => x.id === editingDressId);
    Object.assign(d, { name, category, price, status, sellerId, paid, notes, photo: pendingPhoto });
  } else {
    state.dresses.push({
      id: uid(), name, category, price, status, sellerId, paid, notes,
      photo: pendingPhoto, createdAt: Date.now()
    });
  }
  saveData();
  closeModal('dressModal');
  renderAll();
});

document.getElementById('dressDeleteBtn').addEventListener('click', () => {
  if (!editingDressId) return;
  if (!confirm('Delete this dress? This cannot be undone.')) return;
  state.dresses = state.dresses.filter(d => d.id !== editingDressId);
  saveData();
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
    list.innerHTML = '<p class="empty-state">No matching items.</p>';
  }

  items.forEach(d => {
    const seller = sellerById(d.sellerId);
    const card = document.createElement('div');
    card.className = 'card';
    const owed = dressOwed(d);
    let badgeHtml;
    if (d.status === 'available') badgeHtml = '<span class="badge available">Available</span>';
    else if (d.status === 'with_seller') badgeHtml = '<span class="badge with_seller">With Seller</span>';
    else badgeHtml = owed > 0
      ? '<span class="badge sold">Sold · Owes ' + money(owed) + '</span>'
      : '<span class="badge sold paid">Sold · Paid</span>';

    const subParts = [];
    if (d.category) subParts.push(escapeHtml(d.category));
    subParts.push(seller ? escapeHtml(seller.name) : 'No seller assigned');

    card.innerHTML = `
      <div class="card-thumb">${d.photo ? `<img src="${d.photo}" style="width:100%;height:100%;object-fit:cover;border-radius:10px;">` : '🏷️'}</div>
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
  document.getElementById('sellerModalTitle').textContent = seller ? 'Edit Seller' : 'Add Seller';
  document.getElementById('sellerDeleteBtn').classList.toggle('hidden', !seller);
  document.getElementById('sellerName').value = seller ? seller.name : '';
  document.getElementById('sellerPhone').value = seller ? (seller.phone || '') : '';
  document.getElementById('sellerNotes').value = seller ? (seller.notes || '') : '';
  openModal('sellerModal');
}

document.getElementById('sellerSaveBtn').addEventListener('click', () => {
  const name = document.getElementById('sellerName').value.trim();
  const phone = document.getElementById('sellerPhone').value.trim();
  const notes = document.getElementById('sellerNotes').value.trim();
  if (!name) {
    alert('Please enter a name.');
    return;
  }
  if (editingSellerId) {
    const s = sellerById(editingSellerId);
    Object.assign(s, { name, phone, notes });
  } else {
    state.sellers.push({ id: uid(), name, phone, notes, createdAt: Date.now() });
  }
  saveData();
  closeModal('sellerModal');
  renderAll();
});

document.getElementById('sellerDeleteBtn').addEventListener('click', () => {
  if (!editingSellerId) return;
  const hasDresses = state.dresses.some(d => d.sellerId === editingSellerId);
  if (hasDresses && !confirm('This seller has dresses assigned. Delete anyway? Dresses will be unassigned, not deleted.')) return;
  else if (!hasDresses && !confirm('Delete this seller?')) return;
  state.dresses.forEach(d => { if (d.sellerId === editingSellerId) d.sellerId = null; });
  state.sellers = state.sellers.filter(s => s.id !== editingSellerId);
  saveData();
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
      <div class="card-thumb">👤</div>
      <div class="card-body">
        <div class="card-title">${escapeHtml(s.name)}</div>
        <div class="card-sub">${dressCount} item${dressCount === 1 ? '' : 's'}${s.phone ? ' · ' + escapeHtml(s.phone) : ''}</div>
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
  const callLink = document.getElementById('sellerDetailCall');
  if (seller.phone) {
    callLink.href = 'tel:' + seller.phone.replace(/[^0-9+]/g, '');
    callLink.classList.remove('hidden');
  } else {
    callLink.classList.add('hidden');
  }

  const list = document.getElementById('sellerDetailDressList');
  list.innerHTML = '';
  dresses.forEach(d => {
    const owed = dressOwed(d);
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-thumb">${d.photo ? `<img src="${d.photo}" style="width:100%;height:100%;object-fit:cover;border-radius:10px;">` : '🏷️'}</div>
      <div class="card-body">
        <div class="card-title">${escapeHtml(d.name)}</div>
        <div class="card-sub">${d.status === 'sold' ? (owed > 0 ? 'Owes ' + money(owed) : 'Paid in full') : d.status === 'with_seller' ? 'With seller' : 'Available'}</div>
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
      <div class="card-thumb">👤</div>
      <div class="card-body"><div class="card-title">${escapeHtml(seller.name)}</div></div>
      <div class="card-right"><div class="card-price" style="color:var(--danger)">${money(owed)}</div></div>
    `;
    card.addEventListener('click', () => openSellerDetail(seller));
    owedList.appendChild(card);
  });
}

// ================= Backup / Restore =================
document.getElementById('exportBtn').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `dress-inventory-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

document.getElementById('importBtn').addEventListener('click', () => {
  document.getElementById('importFile').click();
});
document.getElementById('importFile').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const parsed = JSON.parse(ev.target.result);
      if (!Array.isArray(parsed.dresses) || !Array.isArray(parsed.sellers)) {
        throw new Error('Invalid backup file');
      }
      if (!confirm('This will replace all current data with the backup. Continue?')) return;
      state = { dresses: parsed.dresses, sellers: parsed.sellers };
      saveData();
      renderAll();
      alert('Backup restored.');
    } catch (err) {
      alert('Could not read that file. Make sure it is a valid backup exported from this app.');
    }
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

function renderAll() {
  renderDresses();
  renderSellers();
  renderSummary();
}

renderAll();

// ================= Service worker registration =================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
