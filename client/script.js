// Global variables
let currentUser = null;
let cart = JSON.parse(localStorage.getItem('cart')) || [];

// API Base URL
const API_BASE = 'http://localhost:3000/api';

// DOM Content Loaded
document.addEventListener('DOMContentLoaded', function() {
    updateCartCount();
    loadFeaturedProducts();
    checkAuthentication();
});

// Navigation functions
function showSection(sectionName) {
    // Hide all sections
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Show selected section
    document.getElementById(`${sectionName}-section`).classList.add('active');
}

function showLogin() {
    showSection('login');
}

function showRegister() {
    showSection('register');
}

function showCart() {
    showSection('cart');
    displayCartItems();
}

// Product Management
async function loadFeaturedProducts() {
    try {
        const response = await fetch(`${API_BASE}/products/featured`);
        const products = await response.json();
        displayProducts(products, 'featuredProducts');
    } catch (error) {
        console.error('Error loading featured products:', error);
    }
}

async function loadAllProducts() {
    try {
        const response = await fetch(`${API_BASE}/products`);
        const products = await response.json();
        displayProducts(products, 'allProducts');
    } catch (error) {
        console.error('Error loading products:', error);
    }
}

function displayProducts(products, containerId) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';

    products.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        productCard.innerHTML = `
            <img src="${product.image || 'https://via.placeholder.com/250'}" alt="${product.name}">
            <h3>${product.name}</h3>
            <p>${product.description}</p>
            <div class="product-price">$${product.price}</div>
            <button class="add-to-cart" onclick="addToCart(${JSON.stringify(product).replace(/"/g, '&quot;')})">
                Add to Cart
            </button>
        `;
        container.appendChild(productCard);
    });
}

// Cart Management
function addToCart(product) {
    const existingItem = cart.find(item => item._id === product._id);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            ...product,
            quantity: 1
        });
    }
    
    updateCartCount();
    saveCart();
    alert('Product added to cart!');
}

function removeFromCart(productId) {
    cart = cart.filter(item => item._id !== productId);
    updateCartCount();
    saveCart();
    displayCartItems();
}

function updateCartCount() {
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.getElementById('cartCount').textContent = totalItems;
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

function displayCartItems() {
    const cartContainer = document.getElementById('cartItems');
    const totalContainer = document.getElementById('cartTotal');
    
    if (cart.length === 0) {
        cartContainer.innerHTML = '<p>Your cart is empty</p>';
        totalContainer.textContent = '0.00';
        return;
    }
    
    cartContainer.innerHTML = '';
    let total = 0;
    
    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        
        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        cartItem.innerHTML = `
            <div>
                <h4>${item.name}</h4>
                <p>$${item.price} x ${item.quantity}</p>
            </div>
            <div>
                <strong>$${itemTotal.toFixed(2)}</strong>
                <button onclick="removeFromCart('${item._id}')" style="margin-left: 1rem;">Remove</button>
            </div>
        `;
        cartContainer.appendChild(cartItem);
    });
    
    totalContainer.textContent = total.toFixed(2);
}

// Authentication
document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('token', data.token);
            currentUser = data.user;
            showUserDashboard();
        } else {
            alert(data.message || 'Login failed');
        }
    } catch (error) {
        console.error('Login error:', error);
        alert('Login failed');
    }
});

document.getElementById('registerForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const userData = {
        name: document.getElementById('registerName').value,
        email: document.getElementById('registerEmail').value,
        password: document.getElementById('registerPassword').value,
        role: document.getElementById('registerRole').value
    };
    
    try {
        const response = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('Registration successful! Please login.');
            showLogin();
        } else {
            alert(data.message || 'Registration failed');
        }
    } catch (error) {
        console.error('Registration error:', error);
        alert('Registration failed');
    }
});

function checkAuthentication() {
    const token = localStorage.getItem('token');
    if (token) {
        // Verify token and get user data
        // This would typically involve a API call to verify the token
        showUserDashboard();
    }
}

function showUserDashboard() {
    showSection('user');
    // Load user-specific data
}

function logout() {
    localStorage.removeItem('token');
    currentUser = null;
    showSection('home');
}

// Checkout
async function checkout() {
    if (!currentUser) {
        alert('Please login to checkout');
        showLogin();
        return;
    }
    
    if (cart.length === 0) {
        alert('Your cart is empty');
        return;
    }
    
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${API_BASE}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                items: cart,
                total: cart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
            })
        });
        
        if (response.ok) {
            alert('Order placed successfully!');
            cart = [];
            saveCart();
            updateCartCount();
            showSection('home');
        } else {
            alert('Checkout failed');
        }
    } catch (error) {
        console.error('Checkout error:', error);
        alert('Checkout failed');
    }
}

// Search functionality
async function searchProducts() {
    const searchTerm = document.getElementById('searchInput').value;
    if (!searchTerm) return;
    
    try {
        const response = await fetch(`${API_BASE}/products/search?q=${encodeURIComponent(searchTerm)}`);
        const products = await response.json();
        showSection('products');
        displayProducts(products, 'allProducts');
    } catch (error) {
        console.error('Search error:', error);
    }
}