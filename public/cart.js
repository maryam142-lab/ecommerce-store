// Cart page functionality
document.addEventListener('DOMContentLoaded', () => {
    loadCart();
});

// Load cart items
function loadCart() {
    const content = document.getElementById('cart-content');

    fetch('/api/cart')
        .then(res => res.json())
        .then(data => {
            if (!data.success || data.items.length === 0) {
                content.innerHTML = '<div class="empty-message">Your cart is empty. <a href="products.html" style="color: #4A90E2;">Continue shopping</a></div>';
                return;
            }

            const items = data.items;
            let total = 0;

            const tableHTML = `
                <table class="cart-table">
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Price</th>
                            <th>Quantity</th>
                            <th>Subtotal</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${items.map(item => {
                            const subtotal = item.price * item.quantity;
                            total += subtotal;
                            return `
                                <tr>
                                    <td>${item.name}</td>
                                    <td>$${item.price.toFixed(2)}</td>
                                    <td>${item.quantity}</td>
                                    <td>$${subtotal.toFixed(2)}</td>
                                    <td><button class="remove-btn" onclick="removeFromCart(${item.id})">Remove</button></td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>

                <div class="cart-summary">
                    <div class="summary-row">
                        <span>Subtotal:</span>
                        <span>$${total.toFixed(2)}</span>
                    </div>
                    <div class="summary-row">
                        <span>Shipping:</span>
                        <span>$0.00</span>
                    </div>
                    <div class="summary-row">
                        <span>Tax:</span>
                        <span>$0.00</span>
                    </div>
                    <div class="summary-row total">
                        <span>Total:</span>
                        <span>$${total.toFixed(2)}</span>
                    </div>
                    <button class="checkout-btn" onclick="checkout()">Proceed to Checkout</button>
                </div>
            `;

            content.innerHTML = tableHTML;
        });
}

// Remove item from cart
function removeFromCart(cartId) {
    fetch(`/api/cart/${cartId}`, { method: 'DELETE' })
        .then(res => res.json())
        .then(data => {
            if (data.success) {
                loadCart();
                updateCartCount();
            }
        });
}

// Checkout
function checkout() {
    window.location.href = 'checkout.html';
}
