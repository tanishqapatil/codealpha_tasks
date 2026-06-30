/* ============ Product listing + quick view ============ */
window.initProductsPage = async function () {
  const grid = document.getElementById('productGrid');
  if (!grid) return;

  // Show skeletons
  grid.innerHTML = Array.from({ length: 8 }).map(() => `
    <div class="product-card skeleton-card">
      <div class="skeleton-media"></div>
      <div class="skeleton-line"></div>
      <div class="skeleton-line short"></div>
    </div>`).join('');

  await loadProducts();
  renderGrid();

  // Filter chips
  document.querySelectorAll('.filter-chips .chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.filter-chips .chip').forEach(c => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      state.filter.category = chip.dataset.category;
      renderGrid();
    });
  });

  // Search
  const search = document.getElementById('productSearch');
  search?.addEventListener('input', e => {
    state.filter.search = e.target.value.toLowerCase().trim();
    renderGrid();
  });

  // Reset
  document.getElementById('resetFilters')?.addEventListener('click', () => {
    state.filter = { category: 'all', search: '' };
    document.querySelectorAll('.filter-chips .chip').forEach(c => c.classList.remove('is-active'));
    document.querySelector('.chip[data-category="all"]')?.classList.add('is-active');
    if (search) search.value = '';
    renderGrid();
  });
};

function renderGrid() {
  const grid = document.getElementById('productGrid');
  const empty = document.getElementById('emptyState');
  if (!grid) return;

  const filtered = state.products.filter(p => {
    const matchCat = state.filter.category === 'all' || p.category === state.filter.category;
    const matchSearch = !state.filter.search ||
      p.name.toLowerCase().includes(state.filter.search) ||
      p.description.toLowerCase().includes(state.filter.search);
    return matchCat && matchSearch;
  });

  if (filtered.length === 0) {
    grid.innerHTML = '';
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  grid.innerHTML = filtered.map(p => `
    <article class="product-card" data-product="${p._id}" tabindex="0">
      <div class="product-media">
        ${p.badge ? `<span class="product-badge ${p.badge === 'New' ? 'badge-new' : ''}">${p.badge}</span>` : ''}
        <img src="${p.images[0]}" alt="${p.name}" loading="lazy" />
        <button class="product-quick-add" data-quick-add="${p._id}">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
          Quick add
        </button>
      </div>
      <div class="product-info">
        <span class="product-category">${p.category}</span>
        <h3 class="product-name">${p.name}</h3>
        <span class="product-price">$${p.price.toFixed(0)}</span>
      </div>
    </article>`).join('');

  // Wire up
  grid.querySelectorAll('[data-quick-add]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      e.preventDefault();
      addToCart(btn.dataset.quickAdd, 1);
    });
  });
  grid.querySelectorAll('.product-card').forEach(card => {
    const open = () => { window.location.href = `/product?id=${card.dataset.product}`; };
    card.addEventListener('click', open);
    card.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
  });
}
