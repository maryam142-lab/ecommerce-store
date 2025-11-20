const express = require('express');
const { Pool } = require('pg');
const path = require('path');
const bodyParser = require('body-parser');
const session = require('express-session');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

app.use(session({
  secret: 'your-secret-key',
  resave: false,
  saveUninitialized: true
}));

// Database
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Initialize database tables
async function initDatabase() {
  try {
    // Users table
    await pool.query(`CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // Products table
    await pool.query(`CREATE TABLE IF NOT EXISTS products (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      price DECIMAL(10,2) NOT NULL,
      stock INTEGER,
      image TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // Cart table
    await pool.query(`CREATE TABLE IF NOT EXISTS cart (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id),
      product_id INTEGER REFERENCES products(id),
      quantity INTEGER
    )`);

    // Orders table
    await pool.query(`CREATE TABLE IF NOT EXISTS orders (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id),
      total_price DECIMAL(10,2),
      status TEXT DEFAULT 'pending',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);

    // Order items table
    await pool.query(`CREATE TABLE IF NOT EXISTS order_items (
      id SERIAL PRIMARY KEY,
      order_id INTEGER REFERENCES orders(id),
      product_id INTEGER REFERENCES products(id),
      quantity INTEGER,
      price DECIMAL(10,2)
    )`);

    console.log('Database tables initialized');
  } catch (err) {
    console.error('Database initialization error:', err);
  }
}

initDatabase();

// Routes

// Home
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Register
app.post('/api/register', (req, res) => {
  const { email, password, name } = req.body;
  const query = 'INSERT INTO users (email, password, name) VALUES (?, ?, ?)';
  
  db.run(query, [email, password, name], function(err) {
    if (err) {
      res.json({ success: false, message: 'Email already exists' });
    } else {
      req.session.userId = this.lastID;
      res.json({ success: true, message: 'Registration successful' });
    }
  });
});

// Login
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const query = 'SELECT * FROM users WHERE email = ? AND password = ?';
  
  db.get(query, [email, password], (err, row) => {
    if (err || !row) {
      res.json({ success: false, message: 'Invalid credentials' });
    } else {
      req.session.userId = row.id;
      res.json({ success: true, message: 'Login successful' });
    }
  });
});

// Logout
app.get('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ success: true });
});

// Get all products
app.get('/api/products', (req, res) => {
  db.all('SELECT * FROM products', [], (err, rows) => {
    if (err) {
      res.json({ success: false });
    } else {
      res.json({ success: true, products: rows });
    }
  });
});

// Get product by ID
app.get('/api/products/:id', (req, res) => {
  db.get('SELECT * FROM products WHERE id = ?', [req.params.id], (err, row) => {
    if (err || !row) {
      res.json({ success: false });
    } else {
      res.json({ success: true, product: row });
    }
  });
});

// Add to cart
app.post('/api/cart', (req, res) => {
  const { product_id, quantity } = req.body;
  const user_id = req.session.userId;

  if (!user_id) {
    res.json({ success: false, message: 'Please login first' });
    return;
  }

  const query = 'INSERT INTO cart (user_id, product_id, quantity) VALUES (?, ?, ?)';
  db.run(query, [user_id, product_id, quantity], function(err) {
    if (err) {
      res.json({ success: false });
    } else {
      res.json({ success: true });
    }
  });
});

// Get cart items
app.get('/api/cart', (req, res) => {
  const user_id = req.session.userId;

  if (!user_id) {
    res.json({ success: false });
    return;
  }

  const query = `
    SELECT c.id, p.id as product_id, p.name, p.price, c.quantity, p.image
    FROM cart c
    JOIN products p ON c.product_id = p.id
    WHERE c.user_id = ?
  `;

  db.all(query, [user_id], (err, rows) => {
    if (err) {
      res.json({ success: false });
    } else {
      res.json({ success: true, items: rows });
    }
  });
});

// Remove from cart
app.delete('/api/cart/:id', (req, res) => {
  db.run('DELETE FROM cart WHERE id = ?', [req.params.id], (err) => {
    if (err) {
      res.json({ success: false });
    } else {
      res.json({ success: true });
    }
  });
});

// Direct checkout for single product
app.post('/api/direct-checkout', (req, res) => {
  const { product_id, quantity = 1 } = req.body;
  const user_id = req.session.userId;

  if (!user_id) {
    res.json({ success: false, message: 'Please login first' });
    return;
  }

  // Get product details
  db.get('SELECT * FROM products WHERE id = ?', [product_id], (err, product) => {
    if (err || !product) {
      res.json({ success: false, message: 'Product not found' });
      return;
    }

    // Calculate total
    const total = product.price * quantity;

    // Create order
    const orderQuery = 'INSERT INTO orders (user_id, total_price, status) VALUES (?, ?, ?)';
    db.run(orderQuery, [user_id, total, 'completed'], function(err) {
      if (err) {
        res.json({ success: false });
        return;
      }

      const orderId = this.lastID;

      // Add order item
      const itemQuery = 'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)';
      db.run(itemQuery, [orderId, product_id, quantity, product.price], (err) => {
        if (err) {
          res.json({ success: false });
        } else {
          res.json({ success: true, orderId });
        }
      });
    });
  });
});

// Create order
app.post('/api/checkout', (req, res) => {
  const user_id = req.session.userId;

  if (!user_id) {
    res.json({ success: false, message: 'Please login first' });
    return;
  }

  // Get cart items
  const cartQuery = `
    SELECT c.id, p.id as product_id, c.quantity, p.price
    FROM cart c
    JOIN products p ON c.product_id = p.id
    WHERE c.user_id = ?
  `;

  db.all(cartQuery, [user_id], (err, cartItems) => {
    if (err || cartItems.length === 0) {
      res.json({ success: false, message: 'Cart is empty' });
      return;
    }

    // Calculate total
    const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

    // Create order
    const orderQuery = 'INSERT INTO orders (user_id, total_price, status) VALUES (?, ?, ?)';
    db.run(orderQuery, [user_id, total, 'completed'], function(err) {
      if (err) {
        res.json({ success: false });
        return;
      }

      const orderId = this.lastID;

      // Add order items
      cartItems.forEach(item => {
        const itemQuery = 'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)';
        db.run(itemQuery, [orderId, item.product_id, item.quantity, item.price]);
      });

      // Clear cart
      db.run('DELETE FROM cart WHERE user_id = ?', [user_id], (err) => {
        res.json({ success: true, orderId });
      });
    });
  });
});

// Get user orders
app.get('/api/orders', (req, res) => {
  const user_id = req.session.userId;

  if (!user_id) {
    res.json({ success: false });
    return;
  }

  db.all('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', [user_id], (err, rows) => {
    if (err) {
      res.json({ success: false });
    } else {
      res.json({ success: true, orders: rows });
    }
  });
});

// Export for Vercel
module.exports = app;

// For local development
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}
