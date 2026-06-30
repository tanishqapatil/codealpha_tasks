/* ============ PDP page logic ============ */
document.addEventListener('DOMContentLoaded', async () => {
  if (!document.querySelector('.pdp')) return;

  const id = new URLSearchParams(location.search).get('id');
  if (!id) {
    document.querySelector('.pdp').innerHTML = `
      <div class="empty-state" style="grid-column:1/-1; border:0">
        <h3>Product not found.</h3>
        <a href="/products" class="btn btn-primary">Back to the Collection</a>
      </div>`;
    return;
  }

  try {
    // Fetch this specific product directly from the API
    const product = await api(`/products/${id}`);
    document.title = `${product.name} | Maison Verte`;
    renderPDP(product);
  } catch (err) {
    document.querySelector('.pdp').innerHTML = `
      <div class="empty-state" style="grid-column:1/-1; border:0">
        <h3>Product not found.</h3>
        <p>Sorry, we couldn't find that item.</p>
        <a href="/products" class="btn btn-primary">Back to the Collection</a>
      </div>`;
  }
});

function renderPDP(p) {
  document.querySelector('.pdp-name').textContent = p.name;
  document.querySelector('.pdp-price').textContent = `$${p.price.toFixed(2)}`;
  document.querySelector('.pdp-desc').textContent = p.description;
  const matEl = document.querySelector('[data-material]');
  if(matEl) matEl.textContent = p.material || '—';
  const makerEl = document.querySelector('[data-maker]');
  if(makerEl) makerEl.textContent = p.maker || '—';
  
  document.querySelector('.pdp-main-image img').src = p.images[0];
  document.querySelector('.pdp-main-image img').alt = p.name;
  document.querySelector('.pdp-cat').textContent = p.category;

  const thumbs = document.querySelector('.pdp-thumbs');
  if (thumbs) {
    thumbs.innerHTML = p.images.map((src, i) => `
      <div class="pdp-thumb ${i === 0 ? 'is-active' : ''}" data-thumb="${i}">
        <img src="${src}" alt="" />
      </div>`).join('');
    thumbs.querySelectorAll('.pdp-thumb').forEach(t => {
      t.onclick = () => {
        thumbs.querySelectorAll('.pdp-thumb').forEach(x => x.classList.remove('is-active'));
        t.classList.add('is-active');
        document.querySelector('.pdp-main-image img').src = p.images[t.dataset.thumb];
      };
    });
  }

  // Quantity
  let qty = 1;
  const qtyEl = document.querySelector('[data-qty]');
  const decBtn = document.querySelector('[data-qty-dec]');
  const incBtn = document.querySelector('[data-qty-inc]');
  if (decBtn) decBtn.onclick = () => { qty = Math.max(1, qty - 1); qtyEl.textContent = qty; };
  if (incBtn) incBtn.onclick = () => { qty += 1; qtyEl.textContent = qty; };

  // Add to cart
  const addBtn = document.querySelector('[data-add-to-cart]');
  if (addBtn) {
    addBtn.onclick = () => {
      addToCart(p._id, qty);
    };
  }

  // Tabs
  document.querySelectorAll('.tab-headers button').forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll('.tab-headers button').forEach(b => b.classList.remove('is-active'));
      document.querySelectorAll('.tab-panel').forEach(panel => panel.hidden = true);
      btn.classList.add('is-active');
      document.getElementById(btn.dataset.tab).hidden = false;
    };
  });
}
