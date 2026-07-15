/**
 * SushiWave - Shopping Cart & Checkout Controller
 */

// Cart State Manager
const Cart = {
  items: [],

  // Initialize Cart
  init() {
    this.load();
    this.updateNavbarBadge();
    this.setupListeners();
    this.render();
  },

  // Load from LocalStorage
  load() {
    const savedCart = localStorage.getItem('sushiwave_cart');
    if (savedCart) {
      try {
        this.items = JSON.parse(savedCart);
      } catch (e) {
        console.error("Error parsing cart from localStorage, resetting...", e);
        this.items = [];
      }
    } else {
      this.items = [];
    }
  },

  // Save to LocalStorage
  save() {
    localStorage.setItem('sushiwave_cart', JSON.stringify(this.items));
    this.updateNavbarBadge();
    this.render();
  },

  // Add Item to Cart
  add(product) {
    const existingItem = this.items.find(item => item.id === product.id);

    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      this.items.push({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        quantity: 1
      });
    }

    this.save();
    this.showToast(product.name);
  },

  // Change Quantity
  changeQuantity(productId, amount) {
    const item = this.items.find(item => item.id === productId);
    if (!item) return;

    item.quantity += amount;

    if (item.quantity <= 0) {
      this.remove(productId);
    } else {
      this.save();
    }
  },

  // Remove Item
  remove(productId) {
    this.items = this.items.filter(item => item.id !== productId);
    this.save();
  },

  // Get Grand Total
  getTotal() {
    return this.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  },

  // Get Items Count
  getCount() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  },

  // Clear Cart
  clear() {
    this.items = [];
    localStorage.removeItem('sushiwave_cart');
    this.updateNavbarBadge();
    this.render();
  },

  // Update navbar badge count
  updateNavbarBadge() {
    const badges = document.querySelectorAll('.cart-badge');
    const totalCount = this.getCount();
    badges.forEach(badge => {
      badge.textContent = totalCount;
      if (totalCount === 0) {
        badge.style.display = 'none';
      } else {
        badge.style.display = 'inline-block';
      }
    });
  },

  // Setup Event Listeners
  setupListeners() {
    // Cart Modal Element
    const cartModalEl = document.getElementById('cartModal');
    if (cartModalEl) {
      // Event delegation for cart actions
      cartModalEl.addEventListener('click', (e) => {
        const target = e.target;
        
        // Remove item
        if (target.closest('.btn-cart-remove')) {
          const productId = target.closest('.btn-cart-remove').dataset.id;
          this.remove(productId);
        }
        
        // Decrease quantity
        if (target.closest('.btn-qty-minus')) {
          const productId = target.closest('.btn-qty-minus').dataset.id;
          this.changeQuantity(productId, -1);
        }
        
        // Increase quantity
        if (target.closest('.btn-qty-plus')) {
          const productId = target.closest('.btn-qty-plus').dataset.id;
          this.changeQuantity(productId, 1);
        }
      });
    }

    // Checkout Form Submission
    const checkoutForm = document.getElementById('checkoutForm');
    if (checkoutForm) {
      checkoutForm.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleCheckout();
      });
    }
  },

  // Render Cart Modal Content
  render() {
    const cartItemsContainer = document.getElementById('cartItemsList');
    const cartSummaryContainer = document.getElementById('cartSummaryBox');
    const checkoutFormContainer = document.getElementById('checkoutFormContainer');
    const btnCheckoutSubmit = document.getElementById('btnCheckoutSubmit');
    
    if (!cartItemsContainer) return;

    if (this.items.length === 0) {
      // Empty state
      cartItemsContainer.innerHTML = `
        <div class="cart-empty-message">
          <i class="fas fa-shopping-basket mb-3 d-block text-muted"></i>
          <h5>Твій кошик порожній</h5>
          <p class="text-muted-custom small">Додай смачні роли з нашого меню, щоб зробити замовлення.</p>
        </div>
      `;
      if (cartSummaryContainer) cartSummaryContainer.style.display = 'none';
      if (checkoutFormContainer) checkoutFormContainer.style.display = 'none';
      if (btnCheckoutSubmit) btnCheckoutSubmit.style.display = 'none';
    } else {
      // List items
      let html = '';
      this.items.forEach(item => {
        html += `
          <div class="cart-item-row animate__animated animate__fadeIn">
            <img src="${item.image}" alt="${item.name}" class="cart-item-img">
            <div class="cart-item-details">
              <div class="cart-item-name">${item.name}</div>
              <div class="cart-item-price">${item.price} ₴</div>
            </div>
            <div class="cart-item-controls">
              <button class="btn-qty btn-qty-minus" data-id="${item.id}" aria-label="Decrease quantity">
                <i class="fas fa-minus"></i>
              </button>
              <span class="qty-num">${item.quantity}</span>
              <button class="btn-qty btn-qty-plus" data-id="${item.id}" aria-label="Increase quantity">
                <i class="fas fa-plus"></i>
              </button>
            </div>
            <button class="btn-cart-remove ms-2" data-id="${item.id}" aria-label="Remove item">
              <i class="far fa-trash-alt"></i>
            </button>
          </div>
        `;
      });
      cartItemsContainer.innerHTML = html;

      // Render totals
      const total = this.getTotal();
      const delivery = total >= 500 ? 0 : 50; // Free delivery over 500
      const grandTotal = total + delivery;

      if (cartSummaryContainer) {
        cartSummaryContainer.style.display = 'block';
        cartSummaryContainer.innerHTML = `
          <div class="cart-total-box">
            <div class="cart-total-row">
              <span class="text-muted-custom">Сума:</span>
              <span>${total} ₴</span>
            </div>
            <div class="cart-total-row">
              <span class="text-muted-custom">Доставка:</span>
              <span>${delivery === 0 ? '<span class="text-cyan">Безкоштовно</span>' : delivery + ' ₴'}</span>
            </div>
            <div class="cart-total-row">
              <span>Загалом:</span>
              <span class="text-orange">${grandTotal} ₴</span>
            </div>
          </div>
        `;
      }
      
      if (checkoutFormContainer) checkoutFormContainer.style.display = 'block';
      if (btnCheckoutSubmit) btnCheckoutSubmit.style.display = 'block';
    }
  },

  // Checkout process handler
  handleCheckout() {
    const name = document.getElementById('checkoutName').value.trim();
    const phone = document.getElementById('checkoutPhone').value.trim();
    const address = document.getElementById('checkoutAddress').value.trim();
    const comment = document.getElementById('checkoutComment').value.trim();

    if (!name || !phone || !address) {
      alert("Будь ласка, заповніть обов'язкові поля!");
      return;
    }

    // Success state
    const modalBody = document.querySelector('#cartModal .modal-body');
    const modalFooter = document.querySelector('#cartModal .modal-footer');
    
    if (modalBody) {
      modalBody.innerHTML = `
        <div class="success-checkout-box animate__animated animate__fadeIn">
          <div class="success-icon-box">
            <i class="fas fa-check"></i>
          </div>
          <h3 class="mb-3 text-cyan">Дякуємо за замовлення!</h3>
          <p class="mb-4">Ми вже готуємо найсвіжіші роли для вас. Наш менеджер зателефонує вам протягом 5 хвилин для підтвердження доставки.</p>
          <div class="text-muted-custom small">
            <div><strong>Отримувач:</strong> ${name}</div>
            <div><strong>Телефон:</strong> ${phone}</div>
            <div><strong>Адреса:</strong> ${address}</div>
            ${comment ? `<div><strong>Коментар:</strong> ${comment}</div>` : ''}
            <div class="mt-3 text-orange font-weight-bold">Доставка очікується впродовж 30 хвилин!</div>
          </div>
        </div>
      `;
    }

    if (modalFooter) {
      modalFooter.innerHTML = `
        <button type="button" class="btn btn-premium btn-premium-primary" data-bs-dismiss="modal">Зрозуміло</button>
      `;
    }

    // Reset checkout forms after modal closes to restore default cart UI
    const cartModalEl = document.getElementById('cartModal');
    if (cartModalEl) {
      cartModalEl.addEventListener('hidden.bs.modal', function restoreModal() {
        // Reset modal structure to original
        location.reload(); // Quick reset of the state & DOM
        cartModalEl.removeEventListener('hidden.bs.modal', restoreModal);
      });
    }

    // Clear cart memory
    this.clear();
  },

  // Display Toast Notification
  showToast(productName) {
    // Create toast container dynamically if not exists
    let toastContainer = document.querySelector('.toast-container-custom');
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'toast-container-custom';
      document.body.appendChild(toastContainer);
    }

    const toastId = 'toast-' + Date.now();
    const toastHtml = `
      <div id="${toastId}" class="toast toast-premium animate__animated animate__fadeInUp" role="alert" aria-live="assertive" aria-atomic="true" data-bs-delay="3000">
        <div class="toast-header toast-premium-header">
          <strong class="me-auto">🍣 SushiWave</strong>
          <small>Щойно</small>
          <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
        <div class="toast-body">
          <strong>${productName}</strong> успішно додано до кошика!
        </div>
      </div>
    `;

    toastContainer.insertAdjacentHTML('beforeend', toastHtml);
    const toastElement = document.getElementById(toastId);
    
    // Initialize Bootstrap Toast
    if (window.bootstrap) {
      const toast = new bootstrap.Toast(toastElement);
      toast.show();
      
      // Remove element from DOM after hidden
      toastElement.addEventListener('hidden.bs.toast', () => {
        toastElement.remove();
      });
    }
  }
};

// Expose Cart to window
window.Cart = Cart;
document.addEventListener('DOMContentLoaded', () => Cart.init());
