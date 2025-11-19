// =========================
// Checkout Page Functionality
// =========================
document.addEventListener('DOMContentLoaded', () => {
    loadOrderSummary();
    setupCheckoutForm();
});

// =========================
// Load Order Summary
// =========================
async function loadOrderSummary() {
    try {
        const res = await fetch('/api/cart');
        const data = await res.json();

        if (!data.success || data.items.length === 0) {
            window.location.href = 'cart.html';
            return;
        }

        const items = data.items;
        let subtotal = 0;

        const itemsHTML = items.map(item => {
            const itemSubtotal = (item.price || 0) * (item.quantity || 1);
            subtotal += itemSubtotal;

            return `
                <div class="order-item">
                    <div class="item-info">
                        <img src="${item.image || '/diverse-products-still-life.png'}" alt="${item.name}" onerror="this.src='diverse-products-still-life.png'">
                        <div>
                            <h4>${item.name}</h4>
                            <p>Quantity: ${item.quantity}</p>
                        </div>
                    </div>
                    <div class="item-price">$${itemSubtotal.toFixed(2)}</div>
                </div>
            `;
        }).join('');

        document.getElementById('order-items').innerHTML = itemsHTML;
        document.getElementById('subtotal').textContent = `$${subtotal.toFixed(2)}`;

        // simple shipping / tax (you can replace with real calculations)
        const shipping = 0;
        const tax = 0;
        const total = subtotal + shipping + tax;

        document.getElementById('shipping').textContent = `$${shipping.toFixed(2)}`;
        document.getElementById('tax').textContent = `$${tax.toFixed(2)}`;
        document.getElementById('total').textContent = `$${total.toFixed(2)}`;

    } catch (error) {
        console.error("Error loading cart:", error);
        alert("Failed to load your cart.");
    }
}

// =========================
// Setup Checkout Form
// =========================
function setupCheckoutForm() {
    const form = document.getElementById('checkout-form');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const formData = {
            name: document.getElementById('name').value.trim(),
            email: document.getElementById('email').value.trim(),
            address: document.getElementById('address').value.trim(),
            cardNumber: document.getElementById('card-number').value.trim(),
            expiry: document.getElementById('expiry').value.trim(),
            cvv: document.getElementById('cvv').value.trim()
        };

        if (!validateForm(formData)) return;

        await processCheckout(formData);
    });
}

// =========================
// Validate Form
// =========================
function validateForm(data) {

    if (!data.name) return alert("Enter your full name"), false;

    if (!data.email || !/^[^@]+@[^@]+\.[^@]+$/.test(data.email))
        return alert("Enter a valid email"), false;

    if (!data.address) return alert("Enter your shipping address"), false;

    // Remove spaces from card number
    const card = data.cardNumber.replace(/\s+/g, '');

    if (!/^\d{16}$/.test(card))
        return alert("Enter a valid 16-digit card number"), false;

    // MM/YY check
    if (!/^\d{2}\/\d{2}$/.test(data.expiry))
        return alert("Enter expiry date in MM/YY format"), false;

    const [mm, yy] = data.expiry.split('/').map(Number);
    if (mm < 1 || mm > 12)
        return alert("Expiry month must be between 01 and 12"), false;

    if (!/^\d{3,4}$/.test(data.cvv))
        return alert("Enter a valid CVV"), false;

    return true;
}

// =========================
// Process Checkout
// =========================
async function processCheckout(formData) {
    const submitBtn = document.querySelector('#checkout-form button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.textContent = "Processing...";

    try {
        const res = await fetch('/api/checkout', {
            method: 'POST',
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(formData)
        });

        const data = await res.json();

        if (data.success) {
            alert("Order placed successfully! Order ID: " + data.orderId);

            // Optionally clear cart:
            try { await fetch('/api/clear-cart', { method: 'POST' }); } catch(e){}

            window.location.href = "index.html";
        } else {
            alert(data.message || "Checkout failed.");
            submitBtn.disabled = false;
            submitBtn.textContent = "Complete Order";
        }

    } catch (error) {
        alert("An error occurred. Please try again.");
        submitBtn.disabled = false;
        submitBtn.textContent = "Complete Order";
    }
}
