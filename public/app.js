// Application State Machine
const state = {
  token: localStorage.getItem('aura_token') || null,
  user: null,
  cart: JSON.parse(localStorage.getItem('aura_cart')) || [],
  products: [],
  activeView: 'view-shop',
  activeAdminTab: 'admin-products-panel'
};

// Base API URL config
const API_URL = '/api';

// DOM Selectors
const DOM = {
  views: document.querySelectorAll('.app-view'),
  navShop: document.getElementById('btn-nav-shop'),
  navOrders: document.getElementById('btn-nav-orders'),
  navAdmin: document.getElementById('btn-nav-admin'),
  navLogo: document.getElementById('nav-logo'),
  userStatusWrapper: document.getElementById('user-status-wrapper'),
  cartBadgeCount: document.getElementById('cart-badge-count'),
  toast: document.getElementById('toast'),
  
  // Modals & Backdrops
  authBackdrop: document.getElementById('auth-modal-backdrop'),
  authLoginSec: document.getElementById('auth-login-section'),
  authRegisterSec: document.getElementById('auth-register-section'),
  btnSigninTrigger: document.getElementById('btn-signin-trigger'),
  btnCloseAuth: document.getElementById('btn-close-auth'),
  linkToRegister: document.getElementById('link-to-register'),
  linkToLogin: document.getElementById('link-to-login'),
  
  // Auth Forms
  formLogin: document.getElementById('form-login'),
  formRegister: document.getElementById('form-register'),
  
  // Catalog / Shop
  productsGrid: document.getElementById('products-catalog-grid'),
  catalogSearch: document.getElementById('catalog-search'),
  catalogSort: document.getElementById('catalog-sort'),
  categoryFilters: document.getElementById('category-filters'),
  
  // Cart Drawer
  cartDrawerBackdrop: document.getElementById('cart-drawer-backdrop'),
  cartDrawer: document.getElementById('cart-drawer'),
  btnCartTrigger: document.getElementById('btn-cart-trigger'),
  btnCloseCart: document.getElementById('btn-close-cart'),
  cartItemsWrapper: document.getElementById('cart-items-wrapper'),
  cartFooter: document.getElementById('cart-footer'),
  cartSubtotal: document.getElementById('cart-subtotal'),
  checkoutForm: document.getElementById('checkout-form'),
  checkoutAddress: document.getElementById('checkout-address'),
  btnCartContinue: document.getElementById('btn-cart-continue-shopping'),
  
  // Product Details Modal
  productModalBackdrop: document.getElementById('product-modal-backdrop'),
  productDetailsContent: document.getElementById('product-details-content'),
  btnCloseDetails: document.getElementById('btn-close-details'),
  
  // Order Tracking View
  userOrdersContainer: document.getElementById('user-orders-container'),
  
  // Admin Panel
  adminStatsContainer: document.getElementById('admin-stats-container'),
  statRevenue: document.getElementById('stat-revenue'),
  statOrders: document.getElementById('stat-orders'),
  statProducts: document.getElementById('stat-products'),
  statUsers: document.getElementById('stat-users'),
  adminTabs: document.querySelectorAll('.admin-tab'),
  adminPanels: document.querySelectorAll('.admin-panel'),
  adminProductsTableBody: document.getElementById('admin-products-table-body'),
  adminOrdersTableBody: document.getElementById('admin-orders-table-body'),
  
  // Admin Product Modal
  adminProductModalBackdrop: document.getElementById('admin-product-modal-backdrop'),
  adminProductModalTitle: document.getElementById('admin-product-modal-title'),
  formAdminProduct: document.getElementById('form-admin-product'),
  adminProductId: document.getElementById('admin-product-id'),
  adminProductName: document.getElementById('admin-product-name'),
  adminProductPrice: document.getElementById('admin-product-price'),
  adminProductStock: document.getElementById('admin-product-stock'),
  adminProductCategory: document.getElementById('admin-product-category'),
  adminProductImage: document.getElementById('admin-product-image'),
  adminProductDesc: document.getElementById('admin-product-description'),
  btnAddProductTrigger: document.getElementById('btn-add-product-trigger'),
  btnCloseAdminProduct: document.getElementById('btn-close-admin-product')
};

// ----------------------------------------------------
// UI UTILITIES: Toast, Modals, Skeleton Loaders
// ----------------------------------------------------

function showToast(message, type = 'success') {
  DOM.toast.textContent = message;
  DOM.toast.className = `toast ${type}`;
  DOM.toast.style.display = 'flex';
  
  setTimeout(() => {
    DOM.toast.className = 'toast hidden';
  }, 4000);
}

function openModal(backdrop) {
  backdrop.classList.add('show');
}

function closeModal(backdrop) {
  backdrop.classList.remove('show');
}

// ----------------------------------------------------
// API CLIENT IMPLEMENTATION
// ----------------------------------------------------

async function apiRequest(endpoint, options = {}) {
  const url = `${API_URL}${endpoint}`;
  
  // Set headers
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };
  
  if (state.token) {
    headers['Authorization'] = `Bearer ${state.token}`;
  }
  
  const config = {
    ...options,
    headers
  };
  
  try {
    const response = await fetch(url, config);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || 'Server error occurred');
    }
    
    return data;
  } catch (error) {
    console.error(`API Error for ${endpoint}:`, error.message);
    throw error;
  }
}

// Check auth status on launch
async function checkAuthStatus() {
  if (!state.token) {
    updateAuthUI();
    return;
  }
  
  try {
    const user = await apiRequest('/auth/me');
    state.user = user;
  } catch (error) {
    // Token is expired or invalid
    state.token = null;
    state.user = null;
    localStorage.removeItem('aura_token');
    showToast('Session expired, please sign in again.', 'error');
  }
  
  updateAuthUI();
}

function updateAuthUI() {
  if (state.user) {
    // User is logged in
    const initials = state.user.username.substring(0, 2);
    DOM.userStatusWrapper.innerHTML = `
      <div class="user-info-chip">
        <div class="user-avatar">${initials}</div>
        <span class="user-name">${state.user.username}</span>
        <button class="btn-signout" id="btn-signout" title="Sign Out">
          <svg style="width:16px;height:16px;fill:currentColor" viewBox="0 0 24 24"><path d="M10.09 15.59L11.5 17l5-5-5-5-1.41 1.41L12.67 11H3v2h9.67l-2.58 2.59zM19 3H5c-1.11 0-2 .9-2 2v4h2V5h14v14H5v-4H3v4c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z"/></svg>
        </button>
      </div>
    `;
    
    document.getElementById('btn-signout').addEventListener('click', handleLogout);
    
    DOM.navOrders.classList.remove('hidden');
    
    if (state.user.role === 'Admin') {
      DOM.navAdmin.classList.remove('hidden');
    } else {
      DOM.navAdmin.classList.add('hidden');
      if (state.activeView === 'view-admin') {
        switchView('view-shop');
      }
    }
  } else {
    // Guest
    DOM.userStatusWrapper.innerHTML = `<button class="btn btn-secondary" id="btn-signin-trigger">Sign In</button>`;
    document.getElementById('btn-signin-trigger').addEventListener('click', () => {
      DOM.authLoginSec.classList.remove('hidden');
      DOM.authRegisterSec.classList.add('hidden');
      openModal(DOM.authBackdrop);
    });
    
    DOM.navOrders.classList.add('hidden');
    DOM.navAdmin.classList.add('hidden');
    
    if (state.activeView === 'view-orders' || state.activeView === 'view-admin') {
      switchView('view-shop');
    }
  }
}

function handleLogout() {
  state.token = null;
  state.user = null;
  localStorage.removeItem('aura_token');
  showToast('Logged out successfully');
  updateAuthUI();
  switchView('view-shop');
}

// ----------------------------------------------------
// ROUTING & VIEW NAVIGATION
// ----------------------------------------------------

function switchView(targetViewId) {
  // Check permission gates
  if (targetViewId === 'view-orders' && !state.user) {
    showToast('Please sign in to view your orders', 'error');
    DOM.authLoginSec.classList.remove('hidden');
    DOM.authRegisterSec.classList.add('hidden');
    openModal(DOM.authBackdrop);
    return;
  }
  
  if (targetViewId === 'view-admin' && (!state.user || state.user.role !== 'Admin')) {
    showToast('Access denied: Administrator privileges required', 'error');
    switchView('view-shop');
    return;
  }

  state.activeView = targetViewId;
  
  // Toggle UI active elements
  DOM.views.forEach(view => {
    if (view.id === targetViewId) {
      view.classList.remove('hidden');
    } else {
      view.classList.add('hidden');
    }
  });

  const allNavLinks = [DOM.navShop, DOM.navOrders, DOM.navAdmin];
  allNavLinks.forEach(link => {
    if (link.dataset.target === targetViewId) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Load contextual view database queries
  if (targetViewId === 'view-shop') {
    fetchProducts();
  } else if (targetViewId === 'view-orders') {
    fetchUserOrders();
  } else if (targetViewId === 'view-admin') {
    fetchAdminDashboard();
  }
}

// ----------------------------------------------------
// SHOPPING CATALOG LOGIC
// ----------------------------------------------------

async function fetchProducts() {
  const searchVal = DOM.catalogSearch.value;
  const sortVal = DOM.catalogSort.value;
  const activePill = DOM.categoryFilters.querySelector('.filter-pill.active');
  const categoryVal = activePill ? activePill.dataset.category : 'All';
  
  let endpoint = `/products?sort=${sortVal}`;
  if (categoryVal && categoryVal !== 'All') {
    endpoint += `&category=${encodeURIComponent(categoryVal)}`;
  }
  if (searchVal) {
    endpoint += `&search=${encodeURIComponent(searchVal)}`;
  }
  
  try {
    // Show skeleton loaders
    DOM.productsGrid.innerHTML = `
      <div class="product-card skeleton-card"></div>
      <div class="product-card skeleton-card"></div>
      <div class="product-card skeleton-card"></div>
      <div class="product-card skeleton-card"></div>
    `;
    
    const products = await apiRequest(endpoint);
    state.products = products;
    
    renderCatalogGrid();
    renderCategoryFilters(products);
  } catch (error) {
    showToast('Failed to fetch products: ' + error.message, 'error');
  }
}

function renderCatalogGrid() {
  if (state.products.length === 0) {
    DOM.productsGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1">
        <p>No products found matching your filter criteria.</p>
      </div>
    `;
    return;
  }
  
  DOM.productsGrid.innerHTML = state.products.map(product => {
    const isOutOfStock = product.stock <= 0;
    const stockClass = isOutOfStock ? '' : 'in-stock';
    const stockText = isOutOfStock ? 'Out of Stock' : `${product.stock} left`;
    const btnDisabled = isOutOfStock ? 'disabled' : '';
    const btnText = isOutOfStock ? 'Sold Out' : 'Add to Cart';
    
    return `
      <div class="product-card" data-id="${product.id}">
        <div class="product-image-container btn-details-trigger">
          <img class="product-image" src="${product.imageUrl}" alt="${product.name}" loading="lazy">
          <span class="product-category-tag">${product.category}</span>
          <span class="product-stock-tag ${stockClass}">${stockText}</span>
        </div>
        <div class="product-info">
          <h3 class="product-title btn-details-trigger">${product.name}</h3>
          <p class="product-desc">${product.description || 'No description provided.'}</p>
          <div class="product-footer">
            <span class="product-price">$${parseFloat(product.price).toFixed(2)}</span>
            <button class="btn btn-primary btn-add-cart" ${btnDisabled}>
              ${btnText}
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
  
  // Register click bindings
  DOM.productsGrid.querySelectorAll('.btn-add-cart').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const card = e.target.closest('.product-card');
      const productId = card.dataset.id;
      addToCart(productId);
    });
  });
  
  DOM.productsGrid.querySelectorAll('.btn-details-trigger').forEach(trigger => {
    trigger.addEventListener('click', (e) => {
      const card = e.target.closest('.product-card');
      const productId = card.dataset.id;
      openDetailsModal(productId);
    });
  });
}

function renderCategoryFilters(products) {
  // Track all categories in database, add 'All'
  const endpoint = '/products';
  // Keep active category selected during lists refreshes
  const activePill = DOM.categoryFilters.querySelector('.filter-pill.active');
  const currentCategory = activePill ? activePill.dataset.category : 'All';
  
  // Static/dynamic array generator
  // To avoid reloading category buttons constantly, populate once or calculate based on loaded database catalog categories
  const categories = ['All', ...new Set(state.products.map(p => p.category))];
  
  // Render pills
  DOM.categoryFilters.innerHTML = categories.map(cat => {
    const isActive = cat === currentCategory ? 'active' : '';
    return `<button class="filter-pill ${isActive}" data-category="${cat}">${cat}</button>`;
  }).join('');
  
  // Register click events
  DOM.categoryFilters.querySelectorAll('.filter-pill').forEach(pill => {
    pill.addEventListener('click', (e) => {
      DOM.categoryFilters.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
      e.target.classList.add('active');
      fetchProducts();
    });
  });
}

// ----------------------------------------------------
// PRODUCT DETAILS SCREEN
// ----------------------------------------------------

async function openDetailsModal(productId) {
  try {
    const product = await apiRequest(`/products/${productId}`);
    const isOutOfStock = product.stock <= 0;
    const stockText = isOutOfStock ? 'Out of Stock' : `In Stock (${product.stock} available)`;
    const stockClass = isOutOfStock ? 'out-of-stock' : '';
    const btnDisabled = isOutOfStock ? 'disabled' : '';
    const btnText = isOutOfStock ? 'Sold Out' : 'Add to Cart';
    
    DOM.productDetailsContent.innerHTML = `
      <div class="details-img-wrapper">
        <img class="details-img" src="${product.imageUrl}" alt="${product.name}">
      </div>
      <div class="details-content">
        <div class="details-header">
          <span class="details-category">${product.category}</span>
          <h2 class="details-title">${product.name}</h2>
          <span class="details-stock ${stockClass}">${stockText}</span>
        </div>
        <p class="details-desc">${product.description || 'No description available for this item.'}</p>
        <div>
          <div class="details-price">$${parseFloat(product.price).toFixed(2)}</div>
          <button class="btn btn-primary btn-block btn-add-cart-detail" ${btnDisabled} data-id="${product.id}">
            ${btnText}
          </button>
        </div>
      </div>
    `;
    
    openModal(DOM.productModalBackdrop);
    
    DOM.productDetailsContent.querySelector('.btn-add-cart-detail').addEventListener('click', (e) => {
      const pid = e.target.dataset.id;
      addToCart(pid);
      closeModal(DOM.productModalBackdrop);
    });
  } catch (error) {
    showToast('Failed to load product details: ' + error.message, 'error');
  }
}

// ----------------------------------------------------
// CART AND CHECKOUT SYSTEM
// ----------------------------------------------------

function saveCart() {
  localStorage.setItem('aura_cart', JSON.stringify(state.cart));
  updateCartBadge();
  renderCartDrawer();
}

function updateCartBadge() {
  const totalQty = state.cart.reduce((sum, item) => sum + item.quantity, 0);
  DOM.cartBadgeCount.textContent = totalQty;
}

function addToCart(productId) {
  // Find local cached product info
  const product = state.products.find(p => p.id === productId);
  if (!product) return;
  
  // Find item in cart
  const cartItem = state.cart.find(item => item.product.id === productId);
  
  if (cartItem) {
    if (cartItem.quantity >= product.stock) {
      showToast(`Cannot add more. Only ${product.stock} items are in stock.`, 'error');
      return;
    }
    cartItem.quantity += 1;
  } else {
    state.cart.push({ product, quantity: 1 });
  }
  
  saveCart();
  showToast(`Added '${product.name}' to cart`);
  
  // Open cart drawer
  openModal(DOM.cartDrawerBackdrop);
}

function changeCartQty(productId, amount) {
  const cartItem = state.cart.find(item => item.product.id === productId);
  if (!cartItem) return;
  
  const newQty = cartItem.quantity + amount;
  
  if (newQty <= 0) {
    // Remove
    state.cart = state.cart.filter(item => item.product.id !== productId);
    showToast(`Removed '${cartItem.product.name}' from cart`);
  } else {
    // Verify stock
    if (amount > 0 && newQty > cartItem.product.stock) {
      showToast(`Only ${cartItem.product.stock} items available in stock.`, 'error');
      return;
    }
    cartItem.quantity = newQty;
  }
  saveCart();
}

function removeFromCart(productId) {
  const cartItem = state.cart.find(item => item.product.id === productId);
  if (cartItem) {
    state.cart = state.cart.filter(item => item.product.id !== productId);
    saveCart();
    showToast(`Removed '${cartItem.product.name}' from cart`);
  }
}

function renderCartDrawer() {
  if (state.cart.length === 0) {
    DOM.cartItemsWrapper.innerHTML = `
      <div class="empty-cart-state">
        <p>Your cart is empty.</p>
        <button class="btn btn-primary" id="btn-cart-continue-shopping">Browse Catalog</button>
      </div>
    `;
    DOM.cartFooter.classList.add('hidden');
    
    const continueBtn = document.getElementById('btn-cart-continue-shopping');
    if (continueBtn) {
      continueBtn.addEventListener('click', () => closeModal(DOM.cartDrawerBackdrop));
    }
    return;
  }
  
  DOM.cartFooter.classList.remove('hidden');
  
  let subtotal = 0;
  DOM.cartItemsWrapper.innerHTML = state.cart.map(item => {
    const itemSubtotal = parseFloat(item.product.price) * item.quantity;
    subtotal += itemSubtotal;
    
    return `
      <div class="cart-item" data-id="${item.product.id}">
        <img class="cart-item-img" src="${item.product.imageUrl}" alt="${item.product.name}">
        <div class="cart-item-info">
          <div class="cart-item-title">${item.product.name}</div>
          <div class="cart-item-price">$${parseFloat(item.product.price).toFixed(2)}</div>
          <div class="cart-item-actions">
            <div class="quantity-control">
              <button class="quantity-btn dec-btn">&minus;</button>
              <span class="quantity-val">${item.quantity}</span>
              <button class="quantity-btn inc-btn">&plus;</button>
            </div>
            <button class="btn-remove-item">Remove</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
  
  DOM.cartSubtotal.textContent = `$${subtotal.toFixed(2)}`;
  
  // Register item triggers
  DOM.cartItemsWrapper.querySelectorAll('.dec-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.closest('.cart-item').dataset.id;
      changeCartQty(id, -1);
    });
  });
  
  DOM.cartItemsWrapper.querySelectorAll('.inc-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.closest('.cart-item').dataset.id;
      changeCartQty(id, 1);
    });
  });
  
  DOM.cartItemsWrapper.querySelectorAll('.btn-remove-item').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.closest('.cart-item').dataset.id;
      removeFromCart(id);
    });
  });
}

// ----------------------------------------------------
// CUSTOMER ORDER HISTORY & TRACKING
// ----------------------------------------------------

async function fetchUserOrders() {
  try {
    const orders = await apiRequest('/orders');
    renderUserOrders(orders);
  } catch (error) {
    showToast('Failed to fetch orders: ' + error.message, 'error');
  }
}

function renderUserOrders(orders) {
  if (orders.length === 0) {
    DOM.userOrdersContainer.innerHTML = `
      <div class="empty-state">
        <p>No orders placed yet. Return to the shop and add something to your cart!</p>
        <button class="btn btn-primary" style="margin-top: 1rem" onclick="switchView('view-shop')">Shop Now</button>
      </div>
    `;
    return;
  }

  DOM.userOrdersContainer.innerHTML = orders.map(order => {
    const dateFormatted = new Date(order.createdAt).toLocaleDateString(undefined, {
      year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    
    // Calculate tracker visual fills
    const statusMap = { 'Pending': 0, 'Processing': 1, 'Shipped': 2, 'Delivered': 3, 'Cancelled': -1 };
    const stepIndex = statusMap[order.status];
    const isCancelled = order.status === 'Cancelled';
    
    let lineFillPercentage = 0;
    if (stepIndex >= 0) {
      lineFillPercentage = (stepIndex / 3) * 100;
    }
    
    // Status badges
    let statusClass = `status-${order.status.toLowerCase()}`;
    
    return `
      <div class="order-card">
        <div class="order-card-header">
          <div class="order-meta-info">
            <div class="meta-item">
              <span class="meta-label">Order Reference</span>
              <span class="meta-val" style="font-family: monospace; font-size: 0.8rem;">#${order.id}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Date Placed</span>
              <span class="meta-val">${dateFormatted}</span>
            </div>
            <div class="meta-item">
              <span class="meta-label">Fulfillment Amount</span>
              <span class="meta-val" style="color: var(--accent-secondary)">$${parseFloat(order.totalAmount).toFixed(2)}</span>
            </div>
          </div>
          <span class="order-status-badge ${statusClass}">${order.status}</span>
        </div>
        
        <div class="order-card-body">
          <div class="order-items-grid">
            ${order.items.map(item => `
              <div class="order-item-row">
                <div class="order-item-prod">
                  <img class="order-item-thumbnail" src="${item.product ? item.product.imageUrl : 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=50'}" alt="${item.product ? item.product.name : 'Unknown Product'}">
                  <div>
                    <div class="order-item-name">${item.product ? item.product.name : 'Deleted Product'}</div>
                    <div class="order-item-qty">Qty: ${item.quantity} @ $${parseFloat(item.price).toFixed(2)} each</div>
                  </div>
                </div>
                <div class="order-item-subtotal">$${(item.quantity * parseFloat(item.price)).toFixed(2)}</div>
              </div>
            `).join('')}
          </div>
          
          <div style="border-top: 1px solid rgba(255,255,255,0.05); padding-top:1rem">
            <div class="meta-label">Shipping Address</div>
            <div class="meta-val" style="font-weight: 400; color: var(--text-secondary); margin-bottom: 1.5rem">${order.shippingAddress}</div>
          </div>

          <!-- Timeline Tracking -->
          ${isCancelled ? `
            <div class="payment-mock-badge" style="background: rgba(239, 68, 68, 0.08); border-color: rgba(239, 68, 68, 0.2); color: var(--danger); justify-content: center; margin: 1rem 0 0 0;">
              <span>This order has been cancelled. Funds have been returned to your original payment method.</span>
            </div>
          ` : `
            <div class="order-tracker-timeline">
              <div class="tracker-line-fill" style="width: ${lineFillPercentage}%"></div>
              
              <div class="tracker-step ${stepIndex >= 0 ? 'completed' : ''} ${order.status === 'Pending' ? 'active' : ''}">
                <div class="tracker-node">1</div>
                <div class="tracker-label">Pending</div>
              </div>
              <div class="tracker-step ${stepIndex >= 1 ? 'completed' : ''} ${order.status === 'Processing' ? 'active' : ''}">
                <div class="tracker-node">2</div>
                <div class="tracker-label">Processing</div>
              </div>
              <div class="tracker-step ${stepIndex >= 2 ? 'completed' : ''} ${order.status === 'Shipped' ? 'active' : ''}">
                <div class="tracker-node">3</div>
                <div class="tracker-label">Shipped</div>
              </div>
              <div class="tracker-step ${stepIndex >= 3 ? 'completed' : ''} ${order.status === 'Delivered' ? 'active' : ''}">
                <div class="tracker-node">4</div>
                <div class="tracker-label">Delivered</div>
              </div>
            </div>
          `}
        </div>
      </div>
    `;
  }).join('');
}

// ----------------------------------------------------
// ADMIN DASHBOARD
// ----------------------------------------------------

async function fetchAdminDashboard() {
  try {
    const data = await apiRequest('/dashboard/stats');
    
    // Stats cards
    DOM.statRevenue.textContent = `$${parseFloat(data.stats.totalRevenue).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    DOM.statOrders.textContent = data.stats.totalOrders;
    DOM.statProducts.textContent = data.stats.totalProducts;
    DOM.statUsers.textContent = data.stats.totalUsers;
    
    // Products Table
    const products = await apiRequest('/products');
    renderAdminProducts(products);
    
    // Orders Table
    const orders = await apiRequest('/orders');
    renderAdminOrders(orders);
    
  } catch (error) {
    showToast('Failed to load admin stats: ' + error.message, 'error');
  }
}

function renderAdminProducts(products) {
  if (products.length === 0) {
    DOM.adminProductsTableBody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; color: var(--text-secondary)">No products in database.</td>
      </tr>
    `;
    return;
  }
  
  DOM.adminProductsTableBody.innerHTML = products.map(product => {
    let stockClass = 'stock-normal';
    if (product.stock === 0) stockClass = 'stock-critical';
    else if (product.stock <= 5) stockClass = 'stock-warning';
    
    return `
      <tr data-id="${product.id}">
        <td>
          <div class="table-prod-info">
            <img class="table-prod-img" src="${product.imageUrl}" alt="${product.name}">
            <div>
              <div class="table-prod-name">${product.name}</div>
              <div style="font-size: 0.75rem; color: var(--text-muted); font-family: monospace; max-width: 200px; overflow: hidden; text-overflow: ellipsis;">ID: ${product.id}</div>
            </div>
          </div>
        </td>
        <td>${product.category}</td>
        <td>$${parseFloat(product.price).toFixed(2)}</td>
        <td>
          <span class="table-stock-badge ${stockClass}">${product.stock} items</span>
        </td>
        <td>
          <div class="table-actions">
            <button class="btn-table-action edit" title="Edit Product">
              <svg viewBox="0 0 24 24"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>
            </button>
            <button class="btn-table-action delete" title="Delete Product">
              <svg viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
            </button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
  
  // Handlers
  DOM.adminProductsTableBody.querySelectorAll('.edit').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const pid = e.target.closest('tr').dataset.id;
      openAdminProductModal(pid);
    });
  });
  
  DOM.adminProductsTableBody.querySelectorAll('.delete').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const row = e.target.closest('tr');
      const pid = row.dataset.id;
      const pname = row.querySelector('.table-prod-name').textContent;
      
      if (confirm(`Are you sure you want to delete product '${pname}'?`)) {
        try {
          await apiRequest(`/products/${pid}`, { method: 'DELETE' });
          showToast(`Deleted product '${pname}'`);
          fetchAdminDashboard();
        } catch (error) {
          showToast('Failed to delete product: ' + error.message, 'error');
        }
      }
    });
  });
}

function renderAdminOrders(orders) {
  if (orders.length === 0) {
    DOM.adminOrdersTableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; color: var(--text-secondary)">No orders found.</td>
      </tr>
    `;
    return;
  }
  
  DOM.adminOrdersTableBody.innerHTML = orders.map(order => {
    const dateFormatted = new Date(order.createdAt).toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    
    const customerName = order.user ? order.user.username : 'Unknown Customer';
    
    return `
      <tr data-id="${order.id}">
        <td style="font-family: monospace; font-size: 0.8rem;">#${order.id.substring(0, 8)}...</td>
        <td>
          <div style="font-weight: 500">${customerName}</div>
          <div style="font-size: 0.75rem; color: var(--text-muted)">${order.user ? order.user.email : ''}</div>
        </td>
        <td>${dateFormatted}</td>
        <td style="font-weight: 700; color: var(--accent-secondary)">$${parseFloat(order.totalAmount).toFixed(2)}</td>
        <td>
          <select class="select-input select-order-status" style="padding: 0.35rem 0.5rem; font-size: 0.85rem">
            <option value="Pending" ${order.status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option value="Processing" ${order.status === 'Processing' ? 'selected' : ''}>Processing</option>
            <option value="Shipped" ${order.status === 'Shipped' ? 'selected' : ''}>Shipped</option>
            <option value="Delivered" ${order.status === 'Delivered' ? 'selected' : ''}>Delivered</option>
            <option value="Cancelled" ${order.status === 'Cancelled' ? 'selected' : ''}>Cancelled</option>
          </select>
        </td>
        <td style="font-size: 0.85rem; color: var(--text-secondary); max-width: 150px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${order.shippingAddress}">${order.shippingAddress}</td>
      </tr>
    `;
  }).join('');
  
  // Status change handler
  DOM.adminOrdersTableBody.querySelectorAll('.select-order-status').forEach(select => {
    select.addEventListener('change', async (e) => {
      const orderId = e.target.closest('tr').dataset.id;
      const newStatus = e.target.value;
      
      try {
        await apiRequest(`/orders/${orderId}/status`, {
          method: 'PUT',
          body: JSON.stringify({ status: newStatus })
        });
        showToast(`Order #${orderId.substring(0, 6)} status updated to '${newStatus}'`);
        fetchAdminDashboard();
      } catch (error) {
        showToast('Failed to update status: ' + error.message, 'error');
        fetchAdminDashboard(); // Refresh back to actual DB status on failure
      }
    });
  });
}

async function openAdminProductModal(productId = null) {
  DOM.formAdminProduct.reset();
  
  if (productId) {
    // Edit Product mode
    try {
      const product = await apiRequest(`/products/${productId}`);
      DOM.adminProductId.value = product.id;
      DOM.adminProductName.value = product.name;
      DOM.adminProductPrice.value = product.price;
      DOM.adminProductStock.value = product.stock;
      DOM.adminProductCategory.value = product.category;
      DOM.adminProductImage.value = product.imageUrl || '';
      DOM.adminProductDesc.value = product.description || '';
      
      DOM.adminProductModalTitle.textContent = 'Edit Product Catalog';
      openModal(DOM.adminProductModalBackdrop);
    } catch (error) {
      showToast('Error loading product details: ' + error.message, 'error');
    }
  } else {
    // Create Mode
    DOM.adminProductId.value = '';
    DOM.adminProductModalTitle.textContent = 'Add New Product';
    openModal(DOM.adminProductModalBackdrop);
  }
}

// ----------------------------------------------------
// EVENT LISTENERS & INITS
// ----------------------------------------------------

function registerEventBindings() {
  // Navigation tabs switching
  DOM.navShop.addEventListener('click', () => switchView('view-shop'));
  DOM.navOrders.addEventListener('click', () => switchView('view-orders'));
  DOM.navAdmin.addEventListener('click', () => switchView('view-admin'));
  DOM.navLogo.addEventListener('click', () => switchView('view-shop'));
  
  // Cart triggers
  DOM.btnCartTrigger.addEventListener('click', () => {
    renderCartDrawer();
    openModal(DOM.cartDrawerBackdrop);
  });
  DOM.btnCloseCart.addEventListener('click', () => closeModal(DOM.cartDrawerBackdrop));
  DOM.cartDrawerBackdrop.addEventListener('click', (e) => {
    if (e.target === DOM.cartDrawerBackdrop) closeModal(DOM.cartDrawerBackdrop);
  });
  
  // Detail Modal trigger
  DOM.btnCloseDetails.addEventListener('click', () => closeModal(DOM.productModalBackdrop));
  DOM.productModalBackdrop.addEventListener('click', (e) => {
    if (e.target === DOM.productModalBackdrop) closeModal(DOM.productModalBackdrop);
  });
  
  // Auth Form modal controls
  DOM.btnCloseAuth.addEventListener('click', () => closeModal(DOM.authBackdrop));
  DOM.authBackdrop.addEventListener('click', (e) => {
    if (e.target === DOM.authBackdrop) closeModal(DOM.authBackdrop);
  });
  DOM.linkToRegister.addEventListener('click', () => {
    DOM.authLoginSec.classList.add('hidden');
    DOM.authRegisterSec.classList.remove('hidden');
  });
  DOM.linkToLogin.addEventListener('click', () => {
    DOM.authRegisterSec.classList.add('hidden');
    DOM.authLoginSec.classList.remove('hidden');
  });
  
  // Search & Filtering catalog keys
  let searchDebounce;
  DOM.catalogSearch.addEventListener('input', () => {
    clearTimeout(searchDebounce);
    searchDebounce = setTimeout(() => {
      fetchProducts();
    }, 450);
  });
  
  DOM.catalogSort.addEventListener('change', () => {
    fetchProducts();
  });
  
  // Auth Actions: Login Form Submit
  DOM.formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    const emailOrUsername = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    
    try {
      const response = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ emailOrUsername, password })
      });
      
      state.token = response.token;
      state.user = response.user;
      localStorage.setItem('aura_token', response.token);
      
      showToast('Login successful! Welcome back.');
      closeModal(DOM.authBackdrop);
      DOM.formLogin.reset();
      updateAuthUI();
      
      // Auto routing based on permissions
      if (state.user.role === 'Admin') {
        switchView('view-admin');
      } else {
        switchView('view-shop');
      }
    } catch (error) {
      showToast(error.message, 'error');
    }
  });

  // Auth Actions: Registration Form Submit
  DOM.formRegister.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('register-username').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;
    const role = document.getElementById('register-role').value;
    
    try {
      const response = await apiRequest('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ username, email, password, role })
      });
      
      state.token = response.token;
      state.user = response.user;
      localStorage.setItem('aura_token', response.token);
      
      showToast('Registration successful! Welcome to AURA.');
      closeModal(DOM.authBackdrop);
      DOM.formRegister.reset();
      updateAuthUI();
      
      if (state.user.role === 'Admin') {
        switchView('view-admin');
      } else {
        switchView('view-shop');
      }
    } catch (error) {
      showToast(error.message, 'error');
    }
  });

  // Checkout submission
  DOM.checkoutForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    if (!state.user) {
      showToast('Please sign in to complete checkout', 'error');
      openModal(DOM.authBackdrop);
      return;
    }
    
    const shippingAddress = DOM.checkoutAddress.value;
    const items = state.cart.map(item => ({
      productId: item.product.id,
      quantity: item.quantity
    }));
    
    try {
      const result = await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify({ shippingAddress, items })
      });
      
      showToast('Order placed successfully! Track its status in My Orders.');
      state.cart = [];
      saveCart();
      DOM.checkoutForm.reset();
      closeModal(DOM.cartDrawerBackdrop);
      
      switchView('view-orders');
    } catch (error) {
      showToast('Checkout failed: ' + error.message, 'error');
    }
  });

  // Admin Dashboard Tabs toggle
  DOM.adminTabs.forEach(tab => {
    tab.addEventListener('click', (e) => {
      DOM.adminTabs.forEach(t => t.classList.remove('active'));
      DOM.adminPanels.forEach(p => p.classList.remove('active-panel'));
      
      e.target.classList.add('active');
      const panelId = e.target.dataset.target;
      document.getElementById(panelId).classList.add('active-panel');
    });
  });

  // Admin CRUD Products triggers
  DOM.btnAddProductTrigger.addEventListener('click', () => openAdminProductModal());
  DOM.btnCloseAdminProduct.addEventListener('click', () => closeModal(DOM.adminProductModalBackdrop));
  DOM.adminProductModalBackdrop.addEventListener('click', (e) => {
    if (e.target === DOM.adminProductModalBackdrop) closeModal(DOM.adminProductModalBackdrop);
  });

  DOM.formAdminProduct.addEventListener('submit', async (e) => {
    e.preventDefault();
    const pid = DOM.adminProductId.value;
    
    const productPayload = {
      name: DOM.adminProductName.value,
      price: parseFloat(DOM.adminProductPrice.value),
      stock: parseInt(DOM.adminProductStock.value),
      category: DOM.adminProductCategory.value,
      imageUrl: DOM.adminProductImage.value || undefined,
      description: DOM.adminProductDesc.value || undefined
    };
    
    try {
      if (pid) {
        // Edit Mode
        await apiRequest(`/products/${pid}`, {
          method: 'PUT',
          body: JSON.stringify(productPayload)
        });
        showToast(`Updated product '${productPayload.name}' successfully!`);
      } else {
        // Create Mode
        await apiRequest('/products', {
          method: 'POST',
          body: JSON.stringify(productPayload)
        });
        showToast(`Created product '${productPayload.name}' successfully!`);
      }
      
      closeModal(DOM.adminProductModalBackdrop);
      fetchAdminDashboard(); // refresh tables
      fetchProducts();       // refresh catalogs
    } catch (error) {
      showToast('Failed to save product: ' + error.message, 'error');
    }
  });
}

// ----------------------------------------------------
// LAUNCH & STARTUP
// ----------------------------------------------------

window.addEventListener('DOMContentLoaded', async () => {
  registerEventBindings();
  updateCartBadge();
  await checkAuthStatus();
  
  // Default launch
  switchView('view-shop');
});
