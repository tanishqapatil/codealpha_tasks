document.addEventListener('DOMContentLoaded', async () => {
  if (document.querySelector('.orders')) await loadOrders();
  if (document.querySelector('.checkout')) {
    await loadProducts();
    await loadCart();
    initCheckout();
  }
});

async function loadOrders() {
  const container = document.getElementById('ordersList');
  try {
    const orders = await api('/orders');
    if (orders.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="border:0">
          <h3>No orders yet.</h3>
          <p>When you place your first order, it'll appear here.</p>
          <a href="/products" class="btn btn-primary">Start shopping</a>
        </div>`;
      return;
    }
    container.innerHTML = orders.map(o => `
      <article class="order-card">
        <header class="order-card-head">
          <div>
            <h3>Order #${o.orderNumber}</h3>
            <p style="color:var(--stone); margin:.25rem 0 0; font-size:.85rem">
              ${new Date(o.createdAt).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' })}
            </p>
          </div>
          <span class="order-status ${o.status.toLowerCase()}">${o.status}</span>
        </header>
        <div class="order-items">
          ${o.items.map(item => {
            const p = item.product;
            return p ? `<img src="${p.images[0]}" alt="${p.name}" title="${p.name} × ${item.qty}" />` : '';
          }).join('')}
        </div>
        <footer class="order-card-foot">
          <span>${o.items.reduce((n,i)=>n+i.qty,0)} item(s)</span>
          <span>$${o.total.toFixed(2)}</span>
        </footer>
      </article>`).join('');
  } catch (err) {
    container.innerHTML = `<p style="color:var(--stone)">Sign in to view your orders.</p>`;
  }
}

function initCheckout() {
  const form = document.getElementById('checkoutForm');
  const summaryEl = document.getElementById('checkoutSummary');
  if (!form) return;

  // Render order summary in checkout
  if (summaryEl && state.cart.length > 0) {
    let html = state.cart.map(item => {
      const p = state.products.find(x => x._id === item.productId);
      if (!p) return '';
      return `
        <div class="row" style="align-items:center; margin-bottom:1rem">
          <div style="display:flex; align-items:center; gap:1rem">
            <img src="${p.images[0]}" style="width:50px; height:50px; border-radius:4px; object-fit:cover">
            <div>
              <div style="font-weight:500; font-size:0.9rem">${p.name}</div>
              <div style="font-size:0.8rem; color:var(--stone)">Qty: ${item.qty}</div>
            </div>
          </div>
          <div>$${(p.price * item.qty).toFixed(2)}</div>
        </div>
      `;
    }).join('');
    
    const sub = cartSubtotal();
    const ship = sub >= 75 ? 0 : 8;
    html += `
      <div style="border-top:1px solid var(--twig); padding-top:1rem; margin-top:1rem">
        <div class="row"><span>Subtotal</span> <span>$${sub.toFixed(2)}</span></div>
        <div class="row"><span>Shipping</span> <span>${ship === 0 ? 'Free' : '$' + ship.toFixed(2)}</span></div>
        <div class="row total" style="margin-top:0.5rem; font-weight:bold; font-size:1.1rem; color:var(--moss)"><span>Total</span> <span>$${(sub + ship).toFixed(2)}</span></div>
      </div>
    `;
    summaryEl.innerHTML = html;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    try {
      const order = await api('/orders', {
        method: 'POST',
        body: JSON.stringify({
          items: state.cart,
          shippingAddress: data,
          email: data.email
        }),
      });
      state.cart = [];
      saveCart();
      renderCartCount();
      location.href = `/order-confirmation?id=${order._id}`;
    } catch (err) {
      toast(`Checkout failed: ${err.message}`);
    }
  });
}
