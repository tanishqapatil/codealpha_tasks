document.addEventListener('DOMContentLoaded', async () => {
  if (!document.querySelector('.cart-page')) return;
  await loadProducts();
  await loadCart();
  renderCartPage();
});

function renderCartPage() {
  const itemsEl = document.querySelector('.cart-page-items');
  const summaryEl = document.querySelector('.cart-summary');
  if (state.cart.length === 0) {
    itemsEl.innerHTML = `
      <div class="empty-state" style="border:0">
        <h3>Your cart is empty.</h3>
        <p>Once you add something, it'll live here.</p>
        <a href="/products" class="btn btn-primary">Browse the collection</a>
      </div>`;
    summaryEl.hidden = true;
    return;
  }
  summaryEl.hidden = false;
  itemsEl.innerHTML = state.cart.map(item => {
    const p = state.products.find(x => x._id === item.productId);
    if (!p) return '';
    return `
      <div class="cart-page-item">
        <img src="${p.images[0]}" alt="${p.name}" />
        <div>
          <span class="product-category">${p.category}</span>
          <h3 class="product-name">${p.name}</h3>
          <p style="color:var(--stone); font-size:.9rem; margin:.25rem 0 1rem">$${p.price.toFixed(2)}</p>
          <div style="display:flex; align-items:center;">
            <div class="qty-selector">
              <button data-dec="${p._id}">−</button>
              <span>${item.qty}</span>
              <button data-inc="${p._id}">+</button>
            </div>
            <button class="cart-item-remove" data-remove="${p._id}" style="margin-left:1.5rem">Remove</button>
          </div>
        </div>
        <span class="product-price" style="font-family:var(--font-display); color:var(--moss)">$${(p.price * item.qty).toFixed(2)}</span>
      </div>`;
  }).join('');

  itemsEl.querySelectorAll('[data-inc]').forEach(b => b.onclick = () => {
    const i = state.cart.find(x => x.productId === b.dataset.inc);
    updateQty(b.dataset.inc, i.qty + 1).then(renderCartPage);
  });
  itemsEl.querySelectorAll('[data-dec]').forEach(b => b.onclick = () => {
    const i = state.cart.find(x => x.productId === b.dataset.dec);
    updateQty(b.dataset.dec, i.qty - 1).then(renderCartPage);
  });
  itemsEl.querySelectorAll('[data-remove]').forEach(b => b.onclick = () => {
    removeFromCart(b.dataset.remove).then(renderCartPage);
  });

  const subtotal = cartSubtotal();
  const shipping = subtotal >= 75 ? 0 : 8;
  document.querySelector('[data-page-subtotal]').textContent = `$${subtotal.toFixed(2)}`;
  document.querySelector('[data-page-shipping]').textContent = shipping === 0 ? 'Free' : `$${shipping.toFixed(2)}`;
  document.querySelector('[data-page-total]').textContent = `$${(subtotal + shipping).toFixed(2)}`;
}
