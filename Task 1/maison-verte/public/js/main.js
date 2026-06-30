const state = {
  products: [],
  cart: [],
  user: null,
  filter: { category: 'all', search: '' }
};

// API Helper
async function api(endpoint, options = {}) {
  const token = localStorage.getItem('mv_token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  
  const res = await fetch(`/api${endpoint}`, { ...options, headers });
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'API Error');
  return data;
}

// Global UI state
let isCartOpen = false;

// Toast
function toast(msg) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<svg width="20" height="20" fill="none" stroke="var(--clay)" stroke-width="2" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg> <span>${msg}</span>`;
  container.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

// Header & Navigation
function initHeader() {
  const header = document.querySelector('.site-header');
  if (header) {
    window.addEventListener('scroll', () => {
      if (window.scrollY > 20) header.classList.add('is-scrolled');
      else header.classList.remove('is-scrolled');
    });
  }

  // Update Auth Links
  const user = localStorage.getItem('mv_user');
  if (user) {
    state.user = JSON.parse(user);
    const authLink = document.querySelector('.auth-link');
    if (authLink) {
      authLink.textContent = 'Account';
      authLink.href = '/orders';
    }
  }

  // Cart Drawer toggles
  document.querySelectorAll('[data-open-cart]').forEach(b => b.addEventListener('click', openCart));
  document.querySelectorAll('[data-close-cart]').forEach(b => b.addEventListener('click', closeCart));

  // Search panel
  const searchPanel = document.getElementById('searchPanel');
  document.querySelector('.search-toggle')?.addEventListener('click', () => {
    searchPanel.hidden = !searchPanel.hidden;
    if (!searchPanel.hidden) searchPanel.querySelector('input')?.focus();
  });
  document.querySelectorAll('[data-close-search]').forEach(b => b.onclick = () => { if(searchPanel) searchPanel.hidden = true; });

  // Mobile menu
  const mobileMenu = document.getElementById('mobileMenu');
  document.querySelector('.menu-toggle')?.addEventListener('click', () => {
    if(mobileMenu) mobileMenu.hidden = !mobileMenu.hidden;
  });

  // Modal close
  document.querySelectorAll('[data-close-modal]').forEach(b => b.addEventListener('click', closeModal));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeCart(); closeModal(); }
  });

  // Newsletter form
  document.getElementById('newsletterForm')?.addEventListener('submit', e => {
    e.preventDefault();
    toast('Thanks — first letter lands soon. <strong>One tree planted.</strong>');
    e.target.reset();
  });
}

// Cart functionality
async function loadCart() {
  try {
    state.cart = await api('/cart');
    renderCartCount();
  } catch (err) { console.error('Failed to load cart', err); }
}

async function loadProducts() {
  if (state.products.length > 0) return;
  try {
    state.products = await api('/products');
  } catch (err) { console.error('Failed to load products', err); }
}

async function addToCart(productId, qty = 1) {
  try {
    state.cart = await api('/cart', { method: 'POST', body: JSON.stringify({ productId, qty }) });
    renderCartCount();
    renderCartDrawer();
    openCart();
  } catch (err) { toast(`Error: ${err.message}`); }
}

async function updateQty(productId, qty) {
  try {
    state.cart = await api(`/cart/${productId}`, { method: 'PUT', body: JSON.stringify({ qty }) });
    renderCartCount();
    renderCartDrawer();
  } catch (err) { toast(`Error: ${err.message}`); }
}

async function removeFromCart(productId) {
  try {
    state.cart = await api(`/cart/${productId}`, { method: 'DELETE' });
    renderCartCount();
    renderCartDrawer();
  } catch (err) { toast(`Error: ${err.message}`); }
}

function saveCart() {
  // handled by backend session/DB, but can trigger local re-render
}

function cartSubtotal() {
  return state.cart.reduce((sum, item) => {
    const p = state.products.find(x => x._id === item.productId);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);
}

function renderCartCount() {
  const count = state.cart.reduce((sum, item) => sum + item.qty, 0);
  document.querySelectorAll('.cart-count').forEach(el => {
    el.textContent = count;
    el.hidden = count === 0;
  });
}

function openCart() {
  const overlay = document.getElementById('cartDrawerOverlay');
  if (overlay) {
    overlay.classList.add('is-open');
    renderCartDrawer();
  }
}

function closeCart() {
  const overlay = document.getElementById('cartDrawerOverlay');
  if (overlay) overlay.classList.remove('is-open');
}

function closeModal() {
  document.querySelectorAll('.modal-overlay').forEach(m => m.classList.remove('is-open'));
}

async function renderCartDrawer() {
  const drawer = document.getElementById('cartDrawerItems');
  const footer = document.getElementById('cartDrawerFooter');
  if (!drawer || !footer) return;

  if (state.products.length === 0) {
    await loadProducts(); // Ensure we have products to show details
  }

  if (state.cart.length === 0) {
    drawer.innerHTML = `
      <div class="empty-state" style="border:none; padding:2rem 0">
        <p>Your cart is empty.</p>
        <a href="/products" class="btn btn-primary" onclick="closeCart()">Shop Now</a>
      </div>
    `;
    footer.hidden = true;
    return;
  }

  footer.hidden = false;
  drawer.innerHTML = state.cart.map(item => {
    const p = state.products.find(x => x._id === item.productId);
    if (!p) return '';
    return `
      <div style="display:flex; gap:1rem; margin-bottom:1rem; padding-bottom:1rem; border-bottom:1px solid var(--twig)">
        <img src="${p.images[0]}" alt="${p.name}" style="width:70px; height:85px; object-fit:cover; border-radius:var(--radius-sm)">
        <div style="flex:1">
          <div style="font-size:0.85rem; color:var(--sage); text-transform:uppercase; letter-spacing:0.05em">${p.category}</div>
          <div style="font-weight:500">${p.name}</div>
          <div style="color:var(--stone); margin:0.25rem 0">$${p.price.toFixed(2)}</div>
          <div class="qty-selector" style="transform:scale(0.85); transform-origin:left center; margin-top:0.5rem">
            <button data-drawer-dec="${p._id}">−</button>
            <span>${item.qty}</span>
            <button data-drawer-inc="${p._id}">+</button>
          </div>
        </div>
        <button data-drawer-remove="${p._id}" style="background:none; border:none; color:var(--stone); cursor:pointer; align-self:flex-start; padding:0.25rem">×</button>
      </div>
    `;
  }).join('');

  const subtotal = cartSubtotal();
  const subEl = document.getElementById('cartDrawerSubtotal');
  if (subEl) subEl.textContent = `$${subtotal.toFixed(2)}`;
  
  // Free shipping progress
  const progressFill = document.getElementById('shippingProgressFill');
  const progressText = document.getElementById('shippingProgressText');
  if (progressFill && progressText) {
    if (subtotal >= 75) {
      progressFill.style.width = '100%';
      progressText.innerHTML = 'You qualify for <strong>free shipping</strong>!';
    } else {
      progressFill.style.width = `${(subtotal / 75) * 100}%`;
      progressText.innerHTML = `Add <strong>$${(75 - subtotal).toFixed(2)}</strong> more for free shipping`;
    }
  }

  // Bind events
  drawer.querySelectorAll('[data-drawer-inc]').forEach(b => b.onclick = () => {
    const i = state.cart.find(x => x.productId === b.dataset.drawerInc);
    updateQty(b.dataset.drawerInc, i.qty + 1);
  });
  drawer.querySelectorAll('[data-drawer-dec]').forEach(b => b.onclick = () => {
    const i = state.cart.find(x => x.productId === b.dataset.drawerDec);
    updateQty(b.dataset.drawerDec, i.qty - 1);
  });
  drawer.querySelectorAll('[data-drawer-remove]').forEach(b => b.onclick = () => {
    removeFromCart(b.dataset.drawerRemove);
  });
}

// Quick View (optional, if we want to render it in products grid)
function openQuickView(productId) {
  // Could implement modal here. Skipping full impl for brevity if not requested explicitly,
  // but let's do a simple redirect if modal isn't built.
  window.location.href = `/product?id=${productId}`;
}

/* ============ Init ============ */
document.addEventListener('DOMContentLoaded', async () => {
  initHeader();
  await loadCart();
  
  if (window.initProductsPage) window.initProductsPage();
});
