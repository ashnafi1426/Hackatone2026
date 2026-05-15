import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import productApi from '../services/productApi';
import './CreateSale.css';

const CreateSaleInline = () => {
  const { token } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [cartItems, setCartItems] = useState([]);
  const [showCart, setShowCart] = useState(true);
  const [successMessage, setSuccessMessage] = useState('');
  const [discountPercentage, setDiscountPercentage] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (token) {
      loadProducts();
      loadCategories();
    }
  }, [token]);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const response = await productApi.getProducts();
      setProducts(response.data || []);
      setError(null);
    } catch (err) {
      console.error('Error loading products:', err);
      setError('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const response = await productApi.getCategories();
      setCategories(response.data || []);
    } catch (err) {
      console.error('Error loading categories:', err);
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || product.category_id === parseInt(selectedCategory);
    const isActive = product.status === 'active';
    const hasStock = product.stock_quantity > 0;
    return matchesSearch && matchesCategory && isActive && hasStock;
  });

  const addToCart = (product) => {
    const existingItem = cartItems.find(item => item.id === product.id);
    
    if (existingItem) {
      if (existingItem.quantity < product.stock_quantity) {
        setCartItems(cartItems.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ));
      } else {
        alert('     Cannot exceed available stock');
      }
    } else {
      setCartItems([...cartItems, {
        id: product.id,
        name: product.name,
        sku: product.sku,
        selling_price: product.selling_price,
        quantity: 1,
        max_quantity: product.stock_quantity
      }]);
      // Auto-expand cart when item added
      setShowCart(true);
    }
  };

  const removeFromCart = (productId) => {
    setCartItems(cartItems.filter(item => item.id !== productId));
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
    } else {
      const item = cartItems.find(i => i.id === productId);
      if (quantity <= item.max_quantity) {
        setCartItems(cartItems.map(item =>
          item.id === productId
            ? { ...item, quantity }
            : item
        ));
      } else {
        alert('     Cannot exceed available stock');
      }
    }
  };

  const calculateSubtotal = () => {
    return cartItems.reduce((sum, item) => sum + (item.selling_price * item.quantity), 0);
  };

  const calculateDiscountAmount = (subtotal) => {
    return (subtotal * discountPercentage) / 100;
  };

  const calculateTaxableAmount = (subtotal, discountAmount) => {
    return subtotal - discountAmount;
  };

  const calculateTax = (taxableAmount) => {
    return taxableAmount * 0.15; // 15% VAT
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const discountAmount = calculateDiscountAmount(subtotal);
    const taxableAmount = calculateTaxableAmount(subtotal, discountAmount);
    const tax = calculateTax(taxableAmount);
    return taxableAmount + tax;
  };

  const handleCreateSale = async () => {
    if (cartItems.length === 0) {
      alert('     Please add items to cart');
      return;
    }

    // Validate discount percentage
    if (discountPercentage < 0 || discountPercentage > 100) {
      alert('     Discount must be between 0 and 100%');
      return;
    }

    setIsSubmitting(true);

    try {
      const saleData = {
        items: cartItems.map(item => ({
          product_id: item.id,
          quantity: item.quantity,
          unit_price: item.selling_price
        })),
        discount_percentage: parseFloat(discountPercentage) || 0,
        notes: 'Sale created from POS'
      };

      const response = await fetch('http://127.0.0.1:8000/api/sales', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(saleData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create sale');
      }

      const result = await response.json();
      const saleId = result.data?.id || result.sale?.id;
      const requiresApproval = result.requires_approval || result.data?.status === 'pending';
      
      setSuccessMessage(
        `${result.message || 'Sale created successfully!'} ${requiresApproval ? ' Pending manager approval' : ''}`
      );
      
      // Reset form
      setCartItems([]);
      setDiscountPercentage(0);
      setShowCart(false);
      loadProducts(); // Reload to update stock
      
      // Clear success message after 4 seconds
      setTimeout(() => setSuccessMessage(''), 4000);
    } catch (err) {
      console.error(' Error creating sale:', err);
      alert(' Error: ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  };

  if (loading) {
    return (
      <div className="create-sale">
        <div className="loading-state">
          <div style={{ fontSize: '32px', marginBottom: '12px' }}></div>
          <div>Loading products...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="create-sale">
      <div className="cs-header">
        <h1>Create Sale</h1>
        <p>Select products and create a new sale</p>
      </div>

      {successMessage && (
        <div className="success-banner">
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div className="error-banner">
          <span>     {error}</span>
          <button onClick={loadProducts}>Retry</button>
        </div>
      )}

      <div className="cs-container">
        {/* Products Section */}
        <div className="products-section">
          <div className="filters">
            <input
              type="text"
              placeholder=" Search products..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="filter-select"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.category_name}</option>
              ))}
            </select>
          </div>

          <div className="products-grid">
            {filteredProducts.length === 0 ? (
              <div className="empty-state">
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>📭</div>
                <div>No products available</div>
              </div>
            ) : (
              filteredProducts.map(product => (
                <div key={product.id} className="product-card">
                  <div className="product-info">
                    <h3>{product.name}</h3>
                    <p className="sku">SKU: {product.sku}</p>
                    <p className="category">{product.category_relation?.category_name}</p>
                    <div className="price">{formatCurrency(product.selling_price)}</div>
                    <div className="stock">
                      Stock: <strong>{product.stock_quantity}</strong>
                    </div>
                  </div>
                  <button
                    className="btn-add-to-cart"
                    onClick={() => addToCart(product)}
                  >
                    ➕ Add to Cart
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Cart Section */}
        <div className="cart-section">
          <div className="cart-header">
            <h2> Cart ({cartItems.length})</h2>
            <button
              className="btn-toggle-cart"
              onClick={() => setShowCart(!showCart)}
            >
              {showCart ? '▼' : '▶'}
            </button>
          </div>

          {showCart && (
            <div className="cart-content">
              {cartItems.length === 0 ? (
                <div className="empty-cart">
                  <div style={{ fontSize: '32px', marginBottom: '12px' }}></div>
                  <div>Your cart is empty</div>
                </div>
              ) : (
                <>
                  <div className="cart-items">
                    {cartItems.map(item => (
                      <div key={item.id} className="cart-item">
                        <div className="item-info">
                          <div className="item-name">{item.name}</div>
                          <div className="item-sku">{item.sku}</div>
                        </div>
                        <div className="item-price">
                          {formatCurrency(item.selling_price)}
                        </div>
                        <div className="item-quantity">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="qty-btn"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => updateQuantity(item.id, parseInt(e.target.value) || 1)}
                            className="qty-input"
                          />
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="qty-btn"
                          >
                            +
                          </button>
                        </div>
                        <div className="item-total">
                          {formatCurrency(item.selling_price * item.quantity)}
                        </div>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="btn-remove"
                        >
                          🗑️
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="cart-summary">
                    <div className="summary-row">
                      <span>Subtotal:</span>
                      <span>{formatCurrency(calculateSubtotal())}</span>
                    </div>
                    <div className="summary-row">
                      <span>Discount (%):</span>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="0.01"
                          value={discountPercentage}
                          onChange={(e) => setDiscountPercentage(parseFloat(e.target.value) || 0)}
                          className="discount-input"
                          placeholder="0"
                          style={{
                            width: '60px',
                            padding: '6px',
                            border: '1px solid #ddd',
                            borderRadius: '4px',
                            fontSize: '14px'
                          }}
                        />
                        <span>%</span>
                      </div>
                    </div>
                    {discountPercentage > 0 && (
                      <div className="summary-row" style={{ color: '#27ae60' }}>
                        <span>Discount Amount:</span>
                        <span>-{formatCurrency(calculateDiscountAmount(calculateSubtotal()))}</span>
                      </div>
                    )}
                    <div className="summary-row">
                      <span>Taxable Amount:</span>
                      <span>{formatCurrency(calculateTaxableAmount(calculateSubtotal(), calculateDiscountAmount(calculateSubtotal())))}</span>
                    </div>
                    <div className="summary-row">
                      <span>VAT (15%):</span>
                      <span>{formatCurrency(calculateTax(calculateTaxableAmount(calculateSubtotal(), calculateDiscountAmount(calculateSubtotal()))))}</span>
                    </div>
                    <div className="summary-row total">
                      <span>Total Amount:</span>
                      <span>{formatCurrency(calculateTotal())}</span>
                    </div>
                  </div>

                  <button
                    className="btn-create-sale"
                    onClick={handleCreateSale}
                    disabled={isSubmitting}
                    style={{ opacity: isSubmitting ? 0.6 : 1, cursor: isSubmitting ? 'not-allowed' : 'pointer' }}
                  >
                      {isSubmitting ? ' Processing...' : ' Create Sale'}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateSaleInline;
