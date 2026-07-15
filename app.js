/**
 * SushiWave - Main Application Controller
 */

const App = {
  products: [],
  filteredProducts: [],
  activeCategory: 'all',
  searchQuery: '',

  // DOM Cache
  nodes: {
    loader: document.getElementById('loaderOverlay'),
    menuGrid: document.getElementById('menuProductsGrid'),
    popularGrid: document.getElementById('popularSetsGrid'),
    searchField: document.getElementById('menuSearchInput'),
    filterButtons: document.querySelectorAll('.filter-btn'),
    navbar: document.querySelector('.navbar-glass')
  },

  // Initialize App
  async init() {
    this.cacheDOM();
    this.setupGlobalEvents();
    await this.fetchProducts();
    this.renderPopular();
    this.renderMenu();
  },

  // Re-cache DOM elements just in case they load at different times
  cacheDOM() {
    this.nodes.loader = document.getElementById('loaderOverlay');
    this.nodes.menuGrid = document.getElementById('menuProductsGrid');
    this.nodes.popularGrid = document.getElementById('popularSetsGrid');
    this.nodes.searchField = document.getElementById('menuSearchInput');
    this.nodes.filterButtons = document.querySelectorAll('.filter-btn');
    this.nodes.navbar = document.querySelector('.navbar-glass');
  },

  // Fetch products from JSON
  async fetchProducts() {
    this.showLoader(true);
    try {
      // Small simulated delay for premium transition flow
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const response = await fetch('products.json');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      this.products = await response.json();
    } catch (error) {
      console.error("Failed to load products:", error);
      if (this.nodes.menuGrid) {
        this.nodes.menuGrid.innerHTML = `
          <div class="col-12 text-center text-danger py-5">
            <i class="fas fa-exclamation-triangle fa-3x mb-3"></i>
            <h3>Помилка завантаження меню</h3>
            <p>Не вдалося завантажити товари. Будь ласка, перевірте з'єднання або спробуйте пізніше.</p>
          </div>
        `;
      }
    } finally {
      this.showLoader(false);
    }
  },

  // Loader visibility
  showLoader(show) {
    if (this.nodes.loader) {
      if (show) {
        this.nodes.loader.classList.remove('hidden');
      } else {
        this.nodes.loader.classList.add('hidden');
      }
    }
  },

  // Render Popular items (Bestsellers or Sets)
  renderPopular() {
    if (!this.nodes.popularGrid) return;

    // Filter bestsellers or high rating items
    const popularItems = this.products
      .filter(item => item.badge === 'Bestseller' || item.category === 'sets')
      .slice(0, 3); // Get top 3

    if (popularItems.length === 0) {
      this.nodes.popularGrid.innerHTML = '<div class="col-12 text-center text-muted">Немає популярних товарів.</div>';
      return;
    }

    let html = '';
    popularItems.forEach(product => {
      html += this.generateProductCardHtml(product, 'popular');
    });

    this.nodes.popularGrid.innerHTML = html;
    this.attachCardButtonListeners(this.nodes.popularGrid, popularItems);
  },

  // Render Menu Grid based on Category & Search
  renderMenu() {
    if (!this.nodes.menuGrid) return;

    // Filter products
    this.filteredProducts = this.products.filter(product => {
      const matchesCategory = this.activeCategory === 'all' || product.category === this.activeCategory;
      const matchesSearch = product.name.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
                            product.description.toLowerCase().includes(this.searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });

    // Clear Grid
    this.nodes.menuGrid.innerHTML = '';

    if (this.filteredProducts.length === 0) {
      this.nodes.menuGrid.innerHTML = `
        <div class="col-12 text-center text-muted py-5 animate__animated animate__fadeIn">
          <i class="fas fa-search-minus fa-3x mb-3 d-block"></i>
          <h5>Нічого не знайдено</h5>
          <p class="small text-muted-custom">Спробуй змінити параметри пошуку або категорію.</p>
        </div>
      `;
      return;
    }

    let html = '';
    this.filteredProducts.forEach(product => {
      html += this.generateProductCardHtml(product, 'menu');
    });

    this.nodes.menuGrid.innerHTML = html;
    this.attachCardButtonListeners(this.nodes.menuGrid, this.filteredProducts);
  },

  // Card HTML template generator
  generateProductCardHtml(product, sectionPrefix) {
    // Stars rating generator
    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
      starsHtml += i <= product.rating ? '<i class="fas fa-star"></i>' : '<i class="far fa-star"></i>';
    }

    // Badge logic
    let badgeHtml = '';
    if (product.badge === 'Bestseller') {
      badgeHtml = `<span class="card-badge-top badge-bestseller"><i class="fas fa-fire me-1"></i> Bestseller</span>`;
    } else if (product.badge === 'New') {
      badgeHtml = `<span class="card-badge-top badge-new"><i class="fas fa-leaf me-1"></i> New</span>`;
    }

    // Pricing
    const oldPriceHtml = product.oldPrice ? `<span class="price-old">${product.oldPrice} ₴</span>` : '';

    return `
      <div class="col-12 col-md-6 col-lg-4 mb-4 fade-in-up">
        <div class="card-glass">
          <div class="card-img-wrapper">
            ${badgeHtml}
            <img src="${product.image}" alt="${product.name}" loading="lazy">
          </div>
          <div class="card-body p-4 d-flex flex-column justify-content-between flex-grow-1">
            <div>
              <div class="rating-stars">${starsHtml}</div>
              <h4 class="card-title h5 text-white mb-2">${product.name}</h4>
              <p class="card-text text-muted-custom small mb-4">${product.description}</p>
            </div>
            <div>
              <div class="price-container">
                <span class="price-new text-orange">${product.price} ₴</span>
                ${oldPriceHtml}
              </div>
              <button class="btn btn-premium btn-premium-primary w-100 btn-add-to-cart-action" data-id="${product.id}">
                <i class="fas fa-shopping-basket me-2"></i> Add to Cart
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  },

  // Attach event listeners to newly generated product cards
  attachCardButtonListeners(container, productsList) {
    const buttons = container.querySelectorAll('.btn-add-to-cart-action');
    buttons.forEach(button => {
      button.addEventListener('click', (e) => {
        const productId = e.currentTarget.dataset.id;
        const product = productsList.find(p => p.id === productId);
        if (product && window.Cart) {
          window.Cart.add(product);
        }
      });
    });
  },

  // Setup UI event listeners (Search, Category clicks, scrolling, forms)
  setupGlobalEvents() {
    // 1. Scroll effect on Navbar
    window.addEventListener('scroll', () => {
      this.cacheDOM();
      if (this.nodes.navbar) {
        if (window.scrollY > 50) {
          this.nodes.navbar.classList.add('scrolled');
        } else {
          this.nodes.navbar.classList.remove('scrolled');
        }
      }
    });

    // 2. Category button clicks
    const filterContainer = document.querySelector('.filter-tabs');
    if (filterContainer) {
      filterContainer.addEventListener('click', (e) => {
        const targetBtn = e.target.closest('.filter-btn');
        if (!targetBtn) return;

        // Reset active states
        const buttons = filterContainer.querySelectorAll('.filter-btn');
        buttons.forEach(btn => btn.classList.remove('active'));

        // Activate clicked button
        targetBtn.classList.add('active');
        this.activeCategory = targetBtn.dataset.category;
        
        this.renderMenu();
      });
    }

    // 3. Search key events
    if (this.nodes.searchField) {
      this.nodes.searchField.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        this.renderMenu();
      });
    }

    // 4. Contact Form Submission
    const contactForm = document.getElementById('contactForm');
    if (contactForm) {
      contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const name = document.getElementById('contactName').value.trim();
        const email = document.getElementById('contactEmail').value.trim();
        const msg = document.getElementById('contactMessage').value.trim();

        if (!name || !email || !msg) {
          alert("Будь ласка, заповніть усі поля!");
          return;
        }

        // Show a premium confirmation alert
        alert(`Дякуємо, ${name}! Ваше повідомлення успішно надіслано. Ми відповімо на пошту: ${email}`);
        contactForm.reset();
      });
    }

    // 5. Smooth Scroll anchors
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function(e) {
        const href = this.getAttribute('href');
        if (href === '#') return;
        
        e.preventDefault();
        const targetElement = document.querySelector(href);
        if (targetElement) {
          const navbarHeight = document.querySelector('.navbar-glass')?.offsetHeight || 70;
          const elementPosition = targetElement.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - navbarHeight;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
        }
      });
    });
  }
};

// Start application
document.addEventListener('DOMContentLoaded', () => App.init());
