/* Global State */
const state = {
    user: null,
    token: null,
    view: 'auth',
    inventory: [],
    wishlist: new Set(),
    pollingInterval: null,
    inventoryLoading: false,
    reservationProcessing: new Set(), // card element ids (card-${itemId}) or reservation ids
    searchQuery: '',
    filterInStockOnly: false,
    darkMode: false
};

const STORAGE_KEYS = { user: 'luxe_user', token: 'luxe_token', darkMode: 'luxe_dark' };
const POLL_INTERVAL_MS = 5000;

function escapeHtml(str) {
    if (str == null) return '';
    const div = document.createElement('div');
    div.textContent = String(str);
    return div.innerHTML;
}

function authHeaders() {
    const h = { 'Content-Type': 'application/json' };
    if (state.token) h['Authorization'] = `Bearer ${state.token}`;
    return h;
}

async function apiFetch(url, options = {}) {
    const res = await fetch(url, { ...options, headers: { ...authHeaders(), ...options.headers } });
    if (res.status === 401) {
        logout();
        throw new Error('Session expired');
    }
    return res;
}

const views = { auth: document.getElementById('view-auth'), app: document.getElementById('view-app') };
const pages = {
    inventory: document.getElementById('page-inventory'),
    wishlist: document.getElementById('page-wishlist'),
    reservations: document.getElementById('page-reservations'),
    logs: document.getElementById('page-logs'),
    admin: document.getElementById('page-admin')
};

/* Dark mode */
function applyDarkMode(isDark) {
    state.darkMode = !!isDark;
    if (state.darkMode) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    try { localStorage.setItem(STORAGE_KEYS.darkMode, state.darkMode ? '1' : '0'); } catch (e) {}
}

function toggleDarkMode() {
    applyDarkMode(!state.darkMode);
}

/* Mobile menu */
function openMobileMenu() {
    const menu = document.getElementById('mobile-menu');
    const overlay = document.getElementById('mobile-menu-overlay');
    const btn = document.getElementById('nav-mobile-toggle');
    if (menu && overlay && btn) {
        menu.classList.remove('-translate-x-full');
        overlay.classList.remove('opacity-0', 'pointer-events-none');
        overlay.classList.add('opacity-100');
        btn.setAttribute('aria-expanded', 'true');
        btn.setAttribute('aria-label', 'Close menu');
    }
}

function closeMobileMenu() {
    const menu = document.getElementById('mobile-menu');
    const overlay = document.getElementById('mobile-menu-overlay');
    const btn = document.getElementById('nav-mobile-toggle');
    if (menu && overlay && btn) {
        menu.classList.add('-translate-x-full');
        overlay.classList.add('opacity-0', 'pointer-events-none');
        overlay.classList.remove('opacity-100');
        btn.setAttribute('aria-expanded', 'false');
        btn.setAttribute('aria-label', 'Open menu');
    }
}

function buildMobileMenuLinks() {
    const container = document.getElementById('mobile-menu-links');
    if (!container || !state.user) return;
    const links = state.user.isAdmin
        ? [{ target: 'admin', label: 'Admin Dashboard' }]
        : [
            { target: 'inventory', label: 'Inventory' },
            { target: 'wishlist', label: `Wishlist${state.wishlist.size ? ` (${state.wishlist.size})` : ''}` },
            { target: 'reservations', label: 'My Orders' },
            { target: 'logs', label: 'Activity Log' }
        ];
    container.innerHTML = links.map(l => `
        <button type="button" onclick="closeMobileMenu(); router('${l.target}')" class="nav-btn w-full text-left px-4 py-3 rounded-lg text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-700 font-medium data-[active=true]:bg-indigo-50 dark:data-[active=true]:bg-indigo-900/30 data-[active=true]:text-indigo-600 focus-ring" data-target="${l.target}">${escapeHtml(l.label)}</button>
    `).join('');
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.setAttribute('data-active', btn.dataset.target === state.view);
    });
}

/* Toast with type */
function showToast(msg, type = 'info') {
    const toast = document.getElementById('toast');
    const box = document.getElementById('toast-box');
    const iconEl = document.getElementById('toast-icon');
    const msgEl = document.getElementById('toast-msg');
    if (!toast || !box || !msgEl) return;
    msgEl.textContent = msg;
    const isDark = document.documentElement.classList.contains('dark');
    if (type === 'success') {
        box.className = 'shadow-xl rounded-lg px-4 py-3 flex items-center gap-3 border-l-4 bg-white dark:bg-slate-800 border-green-500';
        iconEl.textContent = '✓';
        iconEl.className = 'text-green-500 text-lg font-bold';
    } else if (type === 'error') {
        box.className = 'shadow-xl rounded-lg px-4 py-3 flex items-center gap-3 border-l-4 bg-white dark:bg-slate-800 border-red-500';
        iconEl.textContent = '✕';
        iconEl.className = 'text-red-500 text-lg font-bold';
    } else {
        box.className = 'shadow-xl rounded-lg px-4 py-3 flex items-center gap-3 border-l-4 bg-white dark:bg-slate-800 border-indigo-500';
        iconEl.textContent = 'ℹ';
        iconEl.className = 'text-indigo-500 text-lg';
    }
    toast.classList.remove('translate-x-full', 'opacity-0');
    const t = setTimeout(() => {
        toast.classList.add('translate-x-full', 'opacity-0');
    }, 4000);
    toast._toastTimer = t;
}

/* Start Up */
function init() {
    applyDarkMode(localStorage.getItem(STORAGE_KEYS.darkMode) === '1');
    const savedUser = localStorage.getItem(STORAGE_KEYS.user);
    const savedToken = localStorage.getItem(STORAGE_KEYS.token);
    if (savedUser && savedToken) {
        try {
            const user = JSON.parse(savedUser);
            state.user = user;
            state.token = savedToken;
            state.view = user.isAdmin ? 'admin' : 'inventory';
            setupAppView();
            loadData();
            fetchWishlist();
            state.pollingInterval = setInterval(loadData, POLL_INTERVAL_MS);
            render();
            return;
        } catch (e) {
            localStorage.removeItem(STORAGE_KEYS.user);
            localStorage.removeItem(STORAGE_KEYS.token);
        }
    }
    render();
    document.getElementById('dark-mode-toggle')?.addEventListener('click', toggleDarkMode);
    document.getElementById('auth-dark-mode-toggle')?.addEventListener('click', toggleDarkMode);
    document.getElementById('nav-mobile-toggle')?.addEventListener('click', () => {
        if (document.getElementById('mobile-menu').classList.contains('-translate-x-full')) openMobileMenu();
        else closeMobileMenu();
    });
    document.getElementById('mobile-menu-overlay')?.addEventListener('click', closeMobileMenu);
    document.getElementById('inventory-search')?.addEventListener('input', (e) => { state.searchQuery = (e.target.value || '').trim().toLowerCase(); renderInventory(); });
    document.getElementById('filter-in-stock')?.addEventListener('change', (e) => { state.filterInStockOnly = !!e.target.checked; renderInventory(); });
    document.getElementById('admin-log-copy')?.addEventListener('click', copyAdminLog);
}

function copyAdminLog() {
    const el = document.getElementById('admin-logs');
    if (!el) return;
    const text = el.innerText || el.textContent || '';
    if (!text) { showToast('Log is empty', 'info'); return; }
    navigator.clipboard.writeText(text).then(() => showToast('Log copied to clipboard', 'success')).catch(() => showToast('Could not copy', 'error'));
}

function setupAppView() {
    if (state.user.isAdmin) {
        document.getElementById('nav-user-links').classList.add('hidden');
        document.getElementById('nav-user-links').classList.remove('md:flex');
        document.getElementById('nav-admin-links').classList.remove('hidden');
        document.getElementById('nav-admin-links').classList.add('flex');
    } else {
        document.getElementById('nav-user-links').classList.remove('hidden');
        document.getElementById('nav-user-links').classList.add('md:flex');
        document.getElementById('nav-admin-links').classList.add('hidden');
        document.getElementById('nav-admin-links').classList.remove('flex');
    }
    document.getElementById('user-email').textContent = state.user.email;
    const roleEl = document.getElementById('user-role');
    roleEl.textContent = state.user.isAdmin ? 'Admin' : 'Member';
    roleEl.className = `text-[10px] uppercase tracking-wider ${state.user.isAdmin ? 'text-indigo-600 dark:text-indigo-400 font-bold' : 'text-gray-500 dark:text-slate-400'}`;
    buildMobileMenuLinks();
    updateWishlistNavCount();
}

function updateWishlistNavCount() {
    const el = document.getElementById('nav-wishlist-label');
    if (el) el.textContent = state.wishlist.size ? `Wishlist (${state.wishlist.size})` : 'Wishlist';
}

/* Auth */
document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    try {
        const res = await fetch('/api/users/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Login failed');
        state.user = data.user;
        state.token = data.token;
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(data.user));
        localStorage.setItem(STORAGE_KEYS.token, data.token);
        state.view = data.user.isAdmin ? 'admin' : 'inventory';
        setupAppView();
        loadData();
        fetchWishlist();
        state.pollingInterval = setInterval(loadData, POLL_INTERVAL_MS);
        render();
        showToast(`Welcome back, ${data.user.email.split('@')[0]}!`, 'success');
    } catch (err) {
        showToast(err.message || 'Login failed', 'error');
    }
});

function logout() {
    state.user = null;
    state.token = null;
    state.wishlist = new Set();
    clearInterval(state.pollingInterval);
    localStorage.removeItem(STORAGE_KEYS.user);
    localStorage.removeItem(STORAGE_KEYS.token);
    render();
}

/* Navigation */
function router(page) {
    state.view = page;
    render();
    loadData();
}

function render() {
    if (!state.user) {
        views.auth.classList.remove('hidden');
        views.app.classList.add('hidden');
        return;
    }
    views.auth.classList.add('hidden');
    views.app.classList.remove('hidden');
    Object.keys(pages).forEach(key => {
        const page = pages[key];
        if (key === state.view) {
            page.classList.remove('hidden');
            page.classList.add('page-visible');
        } else {
            page.classList.add('hidden');
            page.classList.remove('page-visible');
        }
    });
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.setAttribute('data-active', btn.dataset.target === state.view);
    });
    buildMobileMenuLinks();
}

/* Loading skeletons */
function showInventorySkeletons() {
    const grid = document.getElementById('inventory-grid');
    const loading = document.getElementById('inventory-loading');
    const emptySearch = document.getElementById('inventory-empty-search');
    if (!grid || !loading) return;
    grid.classList.add('hidden');
    emptySearch.classList.add('hidden');
    loading.classList.remove('hidden');
    loading.innerHTML = Array(6).fill(0).map(() => `
        <div class="bg-white dark:bg-slate-800 rounded-xl p-5 shadow-sm border border-gray-100 dark:border-slate-700">
            <div class="skeleton h-5 w-3/4 rounded mb-2"></div>
            <div class="skeleton h-4 w-1/2 rounded mb-4"></div>
            <div class="skeleton h-16 rounded-lg mb-4"></div>
            <div class="flex gap-2"><div class="skeleton h-10 w-16 rounded-lg"></div><div class="skeleton h-10 flex-1 rounded-lg"></div></div>
        </div>
    `).join('');
}

function hideInventorySkeletons() {
    const grid = document.getElementById('inventory-grid');
    const loading = document.getElementById('inventory-loading');
    if (grid) grid.classList.remove('hidden');
    if (loading) loading.classList.add('hidden');
}

/* Data */
async function loadData() {
    if (!state.user) return;
    if (state.view === 'inventory') {
        state.inventoryLoading = true;
        showInventorySkeletons();
    }
    try {
        const res = await apiFetch('/api/inventory');
        const data = await res.json();
        if (data.error && data.code === 'UNAUTHORIZED') { logout(); return; }
        state.inventory = Array.isArray(data) ? data : [];
        if (state.view === 'inventory') {
            state.inventoryLoading = false;
            hideInventorySkeletons();
            renderInventory();
        }
        if (state.view === 'wishlist') renderWishlist();
        if (state.view === 'admin') renderAdmin();
    } catch (e) { console.error(e); state.inventoryLoading = false; hideInventorySkeletons(); }
    if (state.view === 'reservations') loadReservations();
    if (state.view === 'logs') loadLogs();
    if (state.view === 'admin') loadAdminLogs();
}

function getFilteredInventory() {
    let list = state.inventory;
    if (state.searchQuery) {
        const q = state.searchQuery;
        list = list.filter(i => (i.name && i.name.toLowerCase().includes(q)) || (i.sku && i.sku.toLowerCase().includes(q)));
    }
    if (state.filterInStockOnly) {
        list = list.filter(i => (i.totalQuantity - (i.reservedQuantity || 0)) > 0);
    }
    return list;
}

async function loadReservations() {
    try {
        const res = await apiFetch(`/api/users/${state.user.id}/reservations`);
        const reservations = await res.json();
        const list = Array.isArray(reservations) ? reservations : [];
        const tbody = document.getElementById('reservations-body');
        const cardsContainer = document.getElementById('reservations-cards');
        const emptyEl = document.getElementById('empty-reservations');
        if (list.length === 0) {
            if (tbody) tbody.innerHTML = '';
            if (cardsContainer) cardsContainer.innerHTML = '';
            if (emptyEl) emptyEl.classList.remove('hidden');
        } else {
            if (emptyEl) emptyEl.classList.add('hidden');
            const getStatusColor = (s) => { if (s === 'SUCCESS') return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'; if (s === 'PENDING') return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400'; if (s === 'FAILED') return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'; return 'bg-gray-100 dark:bg-slate-600 text-gray-600 dark:text-slate-300'; };
            const rows = list.map(r => {
                const name = escapeHtml(r.inventory?.name || 'Unknown');
                const status = String(r.status);
                const ratingHtml = r.status === 'SUCCESS' && !r.userRating ? `<div class="mt-2 flex items-center gap-1"><select id="rate-${escapeHtml(r.id)}" class="text-xs border dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded bg-gray-50"><option value="5">5★</option><option value="4">4★</option><option value="3">3★</option><option value="2">2★</option><option value="1">1★</option></select><button type="button" onclick="rateTransaction('${escapeHtml(r.id)}')" class="text-xs bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded hover:bg-indigo-100 dark:hover:bg-indigo-900/50">Rate</button></div>` : '';
                const starsHtml = r.userRating ? `<div class="mt-1 text-xs text-yellow-500">${'★'.repeat(Math.min(5, Math.max(0, r.userRating)))}</div>` : '';
                return `<tr><td class="px-6 py-4 font-mono text-xs text-gray-500 dark:text-slate-400">${escapeHtml(r.id?.slice(0, 8) || '')}</td><td class="px-6 py-4 font-medium text-gray-900 dark:text-white">${name}</td><td class="px-6 py-4">${escapeHtml(r.quantity)}</td><td class="px-6 py-4"><span class="px-2 py-1 rounded-full text-xs font-bold ${getStatusColor(status)}">${escapeHtml(status)}</span>${ratingHtml}${starsHtml}</td><td class="px-6 py-4 text-gray-500 dark:text-slate-400 text-xs">${escapeHtml(new Date(r.createdAt).toLocaleString())}</td></tr>`;
            }).join('');
            if (tbody) tbody.innerHTML = rows;
            if (cardsContainer) {
                cardsContainer.innerHTML = list.map(r => {
                    const name = escapeHtml(r.inventory?.name || 'Unknown');
                    const status = String(r.status);
                    const sc = status === 'SUCCESS' ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : status === 'PENDING' ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400' : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400';
                    let rateBlock = '';
                    if (r.status === 'SUCCESS' && !r.userRating) rateBlock = `<div class="mt-2"><select id="rate-m-${escapeHtml(r.id)}" class="text-xs border dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded px-2 py-1"><option value="5">5★</option><option value="4">4★</option><option value="3">3★</option><option value="2">2★</option><option value="1">1★</option></select><button type="button" onclick="rateTransaction('${escapeHtml(r.id)}')" class="text-xs bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 px-2 py-1 rounded ml-1">Rate</button></div>`;
                    if (r.userRating) rateBlock = `<div class="mt-1 text-xs text-yellow-500">${'★'.repeat(Math.min(5, r.userRating))}</div>`;
                    return `<div class="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-100 dark:border-slate-700"><div class="flex justify-between items-start"><span class="font-medium text-gray-900 dark:text-white">${name}</span><span class="px-2 py-0.5 rounded-full text-xs font-bold ${sc}">${escapeHtml(status)}</span></div><div class="mt-2 text-xs text-gray-500 dark:text-slate-400">ID: ${escapeHtml(r.id?.slice(0, 8))} · Qty: ${escapeHtml(r.quantity)} · ${escapeHtml(new Date(r.createdAt).toLocaleString())}</div>${rateBlock}</div>`;
                }).join('');
            }
        }
    } catch (e) { console.error(e); }
}

async function fetchWishlist() {
    try {
        const res = await apiFetch(`/api/users/${state.user.id}/wishlist`);
        const items = await res.json();
        state.wishlist = new Set((items || []).map(i => i.inventoryId));
        updateWishlistNavCount();
        if (state.view === 'inventory') renderInventory();
    } catch (e) { console.error(e); }
}

async function loadLogs() {
    try {
        const res = await apiFetch(`/api/users/${state.user.id}/logs`);
        const logs = await res.json();
        const list = logs || [];
        const tbody = document.getElementById('logs-body');
        const cardsContainer = document.getElementById('logs-cards');
        const getActionColor = (a) => { switch (a) { case 'HOLD': return 'text-yellow-600 dark:text-yellow-400'; case 'PURCHASE_COMPLETE': return 'text-green-600 dark:text-green-400'; case 'PAYMENT_FAILED': return 'text-red-600 dark:text-red-400'; case 'STOCK_ADD': return 'text-blue-600 dark:text-blue-400'; default: return 'text-gray-600 dark:text-slate-400'; } };
        if (tbody) tbody.innerHTML = list.map(log => `<tr><td class="px-6 py-4 whitespace-nowrap text-gray-500 dark:text-slate-400">${escapeHtml(new Date(log.timestamp).toLocaleTimeString())}</td><td class="px-6 py-4 font-bold ${getActionColor(log.action)}">${escapeHtml(log.action)}</td><td class="px-6 py-4">${escapeHtml(log.inventory?.name || '-')}</td><td class="px-6 py-4 font-mono text-xs text-gray-400 dark:text-slate-500">${escapeHtml(log.metadata || '')}</td></tr>`).join('');
        if (cardsContainer) cardsContainer.innerHTML = list.map(log => `<div class="bg-white dark:bg-slate-800 rounded-xl p-4 border border-gray-100 dark:border-slate-700"><div class="flex justify-between flex-wrap gap-1"><span class="text-xs text-gray-500 dark:text-slate-400">${escapeHtml(new Date(log.timestamp).toLocaleTimeString())}</span><span class="font-bold text-sm ${getActionColor(log.action)}">${escapeHtml(log.action)}</span></div><div class="mt-1 text-sm text-gray-700 dark:text-slate-300">${escapeHtml(log.inventory?.name || '-')}</div><div class="mt-0.5 font-mono text-xs text-gray-400 dark:text-slate-500">${escapeHtml(log.metadata || '')}</div></div>`).join('');
    } catch (e) { console.error(e); }
}

async function loadAdminLogs() {
    if (!state.user) return;
    try {
        const res = await apiFetch(`/api/admin/history/${state.user.id}`);
        const logs = await res.json();
        const container = document.getElementById('admin-logs');
        if (!container) return;
        if (logs && logs.error) {
            container.textContent = logs.error;
            container.className = 'text-red-400';
            return;
        }
        const list = logs || [];
        const getActionColor = (a) => { switch (a) { case 'HOLD': return 'text-yellow-400'; case 'PURCHASE_COMPLETE': return 'text-green-400'; case 'PAYMENT_FAILED': return 'text-red-400'; case 'STOCK_ADD': return 'text-blue-400'; default: return 'text-gray-400'; } };
        container.className = 'space-y-1';
        container.innerHTML = list.map(log => `<div class="border-b border-gray-800 pb-1 mb-1"><span class="text-gray-500">[${escapeHtml(new Date(log.timestamp).toLocaleTimeString())}]</span> <span class="${getActionColor(log.action)}">${escapeHtml(log.action)}</span> <span class="text-gray-400">on ${escapeHtml(log.inventory?.sku || 'N/A')}</span><span class="text-xs text-gray-600 block">${escapeHtml(log.metadata || '')}</span></div>`).join('');
    } catch (e) { console.error(e); }
}

/* Render inventory with search/filter and processing overlays */
function renderInventory() {
    const grid = document.getElementById('inventory-grid');
    const emptySearch = document.getElementById('inventory-empty-search');
    if (!grid) return;
    const filtered = getFilteredInventory();
    if (state.inventory.length > 0 && filtered.length === 0) {
        grid.classList.add('hidden');
        if (emptySearch) emptySearch.classList.remove('hidden');
        return;
    }
    if (emptySearch) emptySearch.classList.add('hidden');
    grid.classList.remove('hidden');
    const currentIds = new Set(filtered.map(i => i.id));
    filtered.forEach(item => {
        const existingCard = document.getElementById(`card-${item.id}`);
        if (existingCard) {
            updateExistingCard(existingCard, item);
        } else {
            grid.appendChild(createCard(item));
        }
    });
    const toRemove = [];
    grid.querySelectorAll('[id^="card-"]').forEach(el => {
        if (!currentIds.has(el.id.replace('card-', ''))) toRemove.push(el);
    });
    toRemove.forEach(el => el.remove());
}

function updateExistingCard(card, item) {
    const available = item.totalQuantity - item.reservedQuantity;
    const availEl = card.querySelector('.item-available');
    if (availEl) { availEl.textContent = available; availEl.className = `font-bold text-xl item-available ${available < 5 ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'}`; }
    const statusEl = card.querySelector('.item-status');
    const btn = card.querySelector('.item-btn');
    const starsEl = card.querySelector('.item-stars');
    const countEl = card.querySelector('.item-rating-count');
    if (starsEl) starsEl.innerHTML = getStarHTML(item.averageRating || 0);
    if (countEl) countEl.innerHTML = `<span class="text-gray-900 dark:text-white font-bold text-xs mr-1">${escapeHtml((item.averageRating || 0).toFixed(1))}</span> <span class="text-gray-400 dark:text-slate-500">(${escapeHtml(item.ratingCount || 0)})</span>`;
    if (statusEl) {
        if (available <= 0) { statusEl.textContent = 'Out of Stock'; statusEl.className = 'bg-gray-100 dark:bg-slate-600 text-gray-400 dark:text-slate-400 text-xs font-bold px-2 py-1 rounded-full item-status'; }
        else if (available < 5) { statusEl.textContent = 'Low Stock'; statusEl.className = 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 text-xs font-bold px-2 py-1 rounded-full item-status'; }
        else { statusEl.textContent = 'In Stock'; statusEl.className = 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-xs font-bold px-2 py-1 rounded-full item-status'; }
    }
    if (btn) {
        btn.disabled = available <= 0;
        btn.textContent = available <= 0 ? 'Unavailable' : 'Reserve Now';
    }
    const isWishlisted = state.wishlist.has(item.id);
    const heartBtn = card.querySelector('.wishlist-btn');
    if (heartBtn) {
        const currentlyRed = heartBtn.classList.contains('text-red-500');
        if (currentlyRed !== isWishlisted) {
            heartBtn.innerHTML = isWishlisted ? `<svg class="w-6 h-6 text-red-500 dark:text-red-400 fill-current" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>` : `<svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
            heartBtn.classList.toggle('text-red-500', isWishlisted);
        }
    }
    const overlay = card.querySelector('.reservation-processing-overlay');
    const cardId = `card-${item.id}`;
    if (overlay) {
        if (state.reservationProcessing.has(cardId)) {
            overlay.classList.remove('hidden');
        } else {
            overlay.classList.add('hidden');
        }
    }
}

function renderWishlist() {
    const grid = document.getElementById('wishlist-grid');
    const emptyEl = document.getElementById('empty-wishlist');
    if (!grid) return;
    grid.innerHTML = '';
    const items = state.inventory.filter(i => state.wishlist.has(i.id));
    if (items.length === 0) {
        if (emptyEl) emptyEl.classList.remove('hidden');
    } else {
        if (emptyEl) emptyEl.classList.add('hidden');
        items.forEach(item => grid.appendChild(createCard(item)));
    }
    updateWishlistNavCount();
}

function createCard(item) {
    const template = document.getElementById('card-template');
    const clone = template.content.cloneNode(true);
    const available = item.totalQuantity - item.reservedQuantity;
    const isWishlisted = state.wishlist.has(item.id);
    const root = clone.querySelector('div');
    root.id = `card-${item.id}`;
    clone.querySelector('.item-name').textContent = item.name;
    const avg = item.averageRating || 0;
    const count = item.ratingCount || 0;
    clone.querySelector('.item-stars').innerHTML = getStarHTML(avg);
    clone.querySelector('.item-rating-count').innerHTML = `<span class="text-gray-900 dark:text-white font-bold text-xs mr-1">${escapeHtml(avg.toFixed(1))}</span> <span class="text-gray-400 dark:text-slate-500">(${escapeHtml(count)})</span>`;
    clone.querySelector('.item-sku').textContent = item.sku;
    const availEl = clone.querySelector('.item-available');
    availEl.textContent = available;
    availEl.classList.add(available < 5 ? 'text-red-500' : 'text-emerald-600', 'dark:text-emerald-400');
    // clone.querySelector('.item-total').textContent = item.totalQuantity; // Removed per user request
    const status = clone.querySelector('.item-status');
    if (available <= 0) { status.textContent = 'Out of Stock'; status.className = 'bg-gray-100 dark:bg-slate-600 text-gray-400 dark:text-slate-400 text-xs font-bold px-2 py-1 rounded-full item-status'; }
    else if (available < 5) { status.textContent = 'Low Stock'; status.className = 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 text-xs font-bold px-2 py-1 rounded-full item-status'; }
    const heartBtn = clone.querySelector('.wishlist-btn');
    heartBtn.innerHTML = isWishlisted ? `<svg class="w-6 h-6 text-red-500 dark:text-red-400 fill-current" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>` : `<svg class="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
    heartBtn.classList.toggle('text-red-500', isWishlisted);
    heartBtn.onclick = () => toggleWishlist(item.id);
    heartBtn.setAttribute('aria-label', isWishlisted ? 'Remove from wishlist' : 'Add to wishlist');
    const qtyInput = clone.querySelector('.item-qty');
    const reserveBtn = clone.querySelector('.item-btn');
    if (available <= 0) {
        reserveBtn.disabled = true;
        reserveBtn.textContent = 'Unavailable';
    } else {
        reserveBtn.onclick = () => reserveItem(item.id, parseInt(qtyInput.value, 10) || 1);
    }
    const overlay = clone.querySelector('.reservation-processing-overlay');
    if (state.reservationProcessing.has(`card-${item.id}`)) overlay.classList.remove('hidden');
    return clone;
}

function renderAdmin() {
    const grid = document.getElementById('admin-inventory-grid');
    if (!grid) return;
    grid.innerHTML = '';
    state.inventory.forEach(item => {
        const div = document.createElement('div');
        div.className = 'bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 flex flex-col justify-between';
        const safeName = escapeHtml(item.name);
        const safeSku = escapeHtml(item.sku);
        div.innerHTML = `
            <div class="mb-3">
                <div class="font-bold text-gray-900 dark:text-white">${safeName}</div>
                <div class="text-xs text-gray-500 dark:text-slate-400 font-mono mb-2">${safeSku}</div>
                <div class="flex justify-between items-center text-sm text-gray-600 dark:text-slate-400">
                    <span>Total: <span class="font-bold">${escapeHtml(String(item.totalQuantity))}</span></span>
                    <span>Reserved: <span class="font-bold text-orange-500">${escapeHtml(String(item.reservedQuantity))}</span></span>
                </div>
            </div>
            <div class="flex gap-2 mt-2 pt-3 border-t border-gray-50 dark:border-slate-600 items-center">
                <input type="number" id="qty-${String(item.sku).replace(/[^a-zA-Z0-9_-]/g, '_')}" value="5" min="1" class="w-16 border dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded px-2 py-1 text-sm bg-gray-50 dark:bg-slate-700 text-center outline-none focus:border-indigo-500 focus-ring">
                <div class="flex gap-1 flex-1">
                    <button type="button" class="stock-add flex-1 text-xs bg-emerald-50 dark:bg-emerald-900/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-400 px-2 py-2 rounded font-medium transition-colors focus-ring">Add</button>
                    <button type="button" class="stock-remove flex-1 text-xs bg-red-50 dark:bg-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-700 dark:text-red-400 px-2 py-2 rounded font-medium transition-colors focus-ring">Remove</button>
                </div>
            </div>
        `;
        const addBtn = div.querySelector('.stock-add');
        const removeBtn = div.querySelector('.stock-remove');
        const qtyInput = div.querySelector('input[type="number"]');
        addBtn.addEventListener('click', () => manageStockWithQty(item.sku, item.name, 'add', parseInt(qtyInput.value, 10) || 0));
        removeBtn.addEventListener('click', () => manageStockWithQty(item.sku, item.name, 'remove', parseInt(qtyInput.value, 10) || 0));
        grid.appendChild(div);
    });
}

/* Actions */
async function toggleWishlist(inventoryId) {
    if (state.wishlist.has(inventoryId)) state.wishlist.delete(inventoryId);
    else state.wishlist.add(inventoryId);
    if (state.view === 'inventory') renderInventory();
    if (state.view === 'wishlist') renderWishlist();
    updateWishlistNavCount();
    try {
        const res = await apiFetch('/api/users/wishlist', { method: 'POST', body: JSON.stringify({ inventoryId }) });
        if (!res.ok) { const data = await res.json(); throw new Error(data.error || 'Failed'); }
    } catch (e) {
        showToast(e.message || 'Failed to update wishlist', 'error');
        fetchWishlist();
    }
}

async function reserveItem(inventoryId, quantity) {
    if (quantity < 1) return;
    const cardId = `card-${inventoryId}`;
    showToast('Checking availability…', 'info');
    try {
        const res = await apiFetch('/api/reservations/hold', { method: 'POST', body: JSON.stringify({ inventoryId, quantity }) });
        if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'Reservation failed'); }
        const reservation = await res.json();
        // Add to local processing set to show spinner
        state.reservationProcessing.add(cardId);
        
        const card = document.getElementById(cardId);
        if (card) {
            const overlay = card.querySelector('.reservation-processing-overlay');
            const countdownEl = card.querySelector('.countdown-text');
            if (overlay) overlay.classList.remove('hidden');
            if (countdownEl) countdownEl.textContent = 'Processing transaction…';
        }
        showToast('Stock held! Waiting for completion…', 'success');
        
        // Refresh data immediately to show reduced stock
        loadData();
        
        // Polling will handle the completion status update
        // We can add a check in loadData (implied) or just let the overlay stay until state changes
        // For better UX, we'll rely on loadData to eventually clear it if we tracked reservation IDs
        // But simply, we can just let it sit for a few seconds or until next poll clears it if we implement that logic
        // For now, let's keep the spinner for a few seconds then clear it to simulate "refreshing"
        setTimeout(() => {
             state.reservationProcessing.delete(cardId);
             const c = document.getElementById(cardId);
             if (c) {
                 const ov = c.querySelector('.reservation-processing-overlay');
                 if (ov) ov.classList.add('hidden');
             }
             loadData();
        }, 6000); // Wait slightly longer than cron (5s) to ensure we catch the update
    } catch (e) {
        showToast(e.message, 'error');
    }
}

async function completeReservation(reservationId) {
    try {
        const res = await apiFetch('/api/reservations/complete', { method: 'POST', body: JSON.stringify({ reservationId }) });
        const result = await res.json();
        if (result.status === 'SUCCESS') showToast('Payment successful! Order confirmed.', 'success');
        else showToast('Payment failed. Stock released.', 'error');
    } catch (e) {
        console.error(e);
        showToast(e.message || 'Completion failed', 'error');
    }
}

document.getElementById('create-product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('new-prod-name').value;
    const sku = document.getElementById('new-prod-sku').value;
    const totalQuantity = parseInt(document.getElementById('new-prod-qty').value, 10) || 10;
    try {
        await createNewProduct(sku, name, totalQuantity);
        document.getElementById('new-prod-name').value = '';
        document.getElementById('new-prod-sku').value = '';
        document.getElementById('new-prod-qty').value = '10';
    } catch (e) { showToast(e.message, 'error'); }
});

async function manageStockWithQty(sku, name, action, quantity) {
    try {
        const res = await apiFetch('/api/inventory/admin', { method: 'POST', body: JSON.stringify({ sku, name, quantity, action }) });
        if (!res.ok) { const err = await res.json(); throw new Error(err.error || 'Stock update failed'); }
        showToast(action === 'add' ? 'Stock added successfully' : 'Stock removed successfully', 'success');
        loadData();
    } catch (e) { showToast(e.message, 'error'); }
}

async function createNewProduct(sku, name, quantity) {
    const res = await apiFetch('/api/inventory/admin', { method: 'POST', body: JSON.stringify({ sku, name, quantity, action: 'add' }) });
    if (!res.ok) { const data = await res.json(); throw new Error(data.error || 'Failed to create product'); }
    showToast('Product created', 'success');
    loadData();
}

function getActionColor(action) {
    switch (action) {
        case 'HOLD': return 'text-yellow-600 dark:text-yellow-400';
        case 'PURCHASE_COMPLETE': return 'text-green-600 dark:text-green-400';
        case 'PAYMENT_FAILED': return 'text-red-600 dark:text-red-400';
        case 'STOCK_ADD': return 'text-blue-600 dark:text-blue-400';
        default: return 'text-gray-600 dark:text-slate-400';
    }
}

function getStatusColor(status) {
    if (status === 'SUCCESS') return 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400';
    if (status === 'PENDING') return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400';
    if (status === 'FAILED') return 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400';
    return 'bg-gray-100 dark:bg-slate-600 text-gray-500 dark:text-slate-400';
}

async function rateTransaction(reservationId) {
    const select = document.getElementById(`rate-${reservationId}`) || document.getElementById(`rate-m-${reservationId}`);
    if (!select) return;
    const rating = parseInt(select.value, 10);
    try {
        const res = await apiFetch('/api/reservations/rate', { method: 'POST', body: JSON.stringify({ reservationId, rating }) });
        if (!res.ok) { const data = await res.json(); throw new Error(data.error || 'Rating failed'); }
        showToast('Thanks for your rating!', 'success');
        loadData();
    } catch (e) { showToast(e.message, 'error'); }
}

function getStarHTML(rating) {
    let stars = '';
    for (let i = 1; i <= 5; i++) {
        if (rating >= i) stars += '★';
        else if (rating >= i - 0.5) stars += '½';
        else stars += '☆';
    }
    return stars;
}

init();
