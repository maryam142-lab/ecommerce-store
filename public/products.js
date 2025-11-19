// Products page functionality
document.addEventListener('DOMContentLoaded', () => {
    loadProducts();
    setupModal();
});

// Load all products
function loadProducts() {
    const container = document.getElementById('products-container');

    fetch('/api/products')
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                container.innerHTML = data.products.map(product => `
                    <div class="product-card">
                        <img src="${product.image || '/diverse-products-still-life.png'}" alt="${product.name}">
                        <h3>${product.name}</h3>
                        <p>${product.description || 'Premium quality product'}</p>
                        <div class="product-price">$${product.price.toFixed(2)}</div>

                        <div class="product-actions">
                            <button class="btn-secondary" onclick="openProductModal(${product.id}); event.stopPropagation();">
                                View Details
                            </button>
                            <button class="primary-btn" onclick="addToCart(${product.id}); event.stopPropagation();">
                                Add to Cart
                            </button>
                        </div>
                    </div>
                `).join('');
            } else {
                container.innerHTML = '<p>No products available.</p>';
            }
        })
        .catch(err => {
            console.error('Failed to load products', err);
            if (container) container.innerHTML = '<p>Failed to load products.</p>';
        });
}

// Open product modal
function openProductModal(productId) {
    fetch(`/api/products/${productId}`)
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                const product = data.product;
                const modal = document.getElementById('product-modal');
                const body = document.getElementById('modal-body');

                body.innerHTML = `
                    <div style="display: flex; gap: 30px; flex-wrap: wrap;">
                        <div style="flex: 1; min-width: 250px;">
                            <img src="${product.image || '/diverse-products-still-life.png'}" alt="${product.name}" style="width: 100%; border-radius: 10px;" onerror="this.src='diverse-products-still-life.png'">
                        </div>
                        <div style="flex: 1; min-width: 250px;">
                            <h2>${product.name}</h2>
                            <p style="color: #666; margin: 15px 0;">${product.description || 'Premium quality product'}</p>
                            <div style="font-size: 28px; font-weight: 700; color: #4A90E2; margin: 20px 0;">$${product.price.toFixed(2)}</div>
                            <p style="color: #666; margin-bottom: 20px;">Stock: ${product.stock || 'In Stock'}</p>
                            <div style="display:flex; gap:10px;">
                                <button class="primary-btn" onclick="addToCart(${product.id}); document.getElementById('product-modal').style.display='none';">
                                    Add to Cart
                                </button>
                                <button class="btn-secondary" onclick="document.getElementById('product-modal').style.display='none';">
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                `;

                modal.style.display = 'block';
            } else {
                alert('Failed to load product details.');
            }
        })
        .catch(err => {
            console.error('Product fetch error', err);
            alert('Failed to load product details.');
        });
}

// Modal setup
function setupModal() {
    const modal = document.getElementById('product-modal');
    const closeBtn = document.querySelector('.close');

    if (!modal) return;

    closeBtn.onclick = () => {
        modal.style.display = 'none';
    };

    window.onclick = (event) => {
        if (event.target === modal) {
            modal.style.display = 'none';
        }
    };
}
