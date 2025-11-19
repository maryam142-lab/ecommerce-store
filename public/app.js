let isLoggedIn = false;
let products = []; // store products globally

document.addEventListener('DOMContentLoaded', () => {
    updateAuthButton();
    updateCartCount();
    loadFeaturedProducts();
    setupModal();
});

// Load featured products on home page
function loadFeaturedProducts() {
    const container = document.getElementById('featured-products');
    if (!container) return;

    fetch('/api/products')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                products = data.products; // save globally
                const featured = data.products.slice(0, 6);
                container.innerHTML = featured.map(product => `
                    <div class="product-card">
                        <img src="${product.image || '/diverse-products-still-life.png'}" alt="${product.name}">
                        <h3>${product.name}</h3>
                        <p>${product.description || 'Premium quality product'}</p>
                        <div class="product-price">$${product.price.toFixed(2)}</div>
                        <div class="product-actions">
                            <button class="secondary-btn view-detail-btn" data-id="${product.id}">View Details</button>
                            <button class="primary-btn" onclick="addToCart(${product.id})">Add to Cart</button>
                        </div>
                    </div>
                `).join('');

                // attach modal click
                document.querySelectorAll('.view-detail-btn').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const productId = btn.dataset.id;
                        const product = products.find(p => p.id == productId);
                        if (product) openProductModal(product);
                    });
                });
            }
        });
}

// Add product to cart
function addToCart(productId) {
    if (!isLoggedIn) {
        alert('Please login first');
        window.location.href = '/login.html';
        return;
    }

    fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ product_id: productId, quantity: 1 })
    })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                alert('Added to cart!');
                updateCartCount();
            }
        });
}

// Update cart count
function updateCartCount() {
    if (!isLoggedIn) {
        document.querySelectorAll('#cart-count').forEach(el => el.textContent = '(0)');
        return;
    }

    fetch('/api/cart')
        .then(res => res.json())
        .then(data => {
            const count = data.success ? data.items.length : 0;
            document.querySelectorAll('#cart-count').forEach(el => el.textContent = `(${count})`);
        });
}

// Update auth button
function updateAuthButton() {
    const btn = document.getElementById('auth-btn');
    if (!btn) return;

    if (isLoggedIn) {
        btn.textContent = 'Logout';
        btn.href = '#';
        btn.onclick = logout;
    } else {
        btn.textContent = 'Login';
        btn.href = '/login.html';
    }
}

// Logout
function logout(e) {
    e.preventDefault();
    fetch('/api/logout')
        .then(() => {
            isLoggedIn = false;
            updateAuthButton();
            updateCartCount();
            window.location.href = '/index.html';
        });
}

// Check if user is logged in on page load
fetch('/api/cart')
    .then(res => res.json())
    .then(data => {
        if (data.success) {
            isLoggedIn = true;
            updateAuthButton();
        }
    });

// ===== Modal Functionality =====
const modal = document.getElementById('product-modal');
const modalImage = document.getElementById('modal-image');
const modalTitle = document.getElementById('modal-title');
const modalDescription = document.getElementById('modal-description');
const modalPrice = document.getElementById('modal-price');
const closeModal = modal.querySelector('.close');
const modalAddBtn = document.getElementById('modal-add-to-cart');

function openProductModal(product) {
    modalImage.src = product.image || '/diverse-products-still-life.png';
    modalTitle.textContent = product.name;
    modalDescription.textContent = product.description || 'No description available.';
    modalPrice.textContent = product.price.toFixed(2);
    modal.style.display = 'block';

    modalAddBtn.onclick = () => {
        addToCart(product.id);
        modal.style.display = 'none';
    };
}

function setupModal() {
    closeModal.onclick = () => { modal.style.display = 'none'; };
    window.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };
}
