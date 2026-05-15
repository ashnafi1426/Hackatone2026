import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import productApi from '../services/productApi';
import './ProductManagement.css';

const ProductManagement = () => {
  const { token, user } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    category_id: '',
    sku: '',
    cost_price: '',
    selling_price: '',
    stock_quantity: '',
    status: 'active'
  });

  // Load products and categories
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
      console.error('     Error loading products:', err);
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
      console.error('     Error loading categories:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (!formData.name || !formData.category_id || !formData.sku || !formData.cost_price || !formData.selling_price || !formData.stock_quantity) {
        alert('     Please fill in all required fields');
        return;
      }

      if (editingProduct) {
        // Update product
        await productApi.updateProduct(editingProduct.id, formData);
        alert('   Product updated successfully');
      } else {
        // Create product
        await productApi.createProduct(formData);
        alert('   Product created successfully');
      }

      // Reset form and reload
      setFormData({
        name: '',
        category_id: '',
        sku: '',
        cost_price: '',
        selling_price: '',
        stock_quantity: '',
        status: 'active'
      });
      setEditingProduct(null);
      setShowForm(false);
      loadProducts();
    } catch (err) {
      console.error('     Error saving product:', err);
      alert('     Error: ' + (err.message || 'Failed to save product'));
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name,
      category_id: product.category_id,
      sku: product.sku,
      cost_price: product.cost_price,
      selling_price: product.selling_price,
      stock_quantity: product.stock_quantity,
      status: product.status
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) {
      return;
    }

    try {
      await productApi.deleteProduct(id);
      alert('   Product deleted successfully');
      loadProducts();
    } catch (err) {
      console.error('     Error deleting product:', err);
      alert('     Error: ' + (err.message || 'Failed to delete product'));
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingProduct(null);
    setFormData({
      name: '',
      category_id: '',
      sku: '',
      cost_price: '',
      selling_price: '',
      stock_quantity: '',
      status: 'active'
    });
  };

  // Filter products
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || product.category_id === parseInt(selectedCategory);
    const matchesStatus = !statusFilter || product.status === statusFilter;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  };

  if (loading) {
    return (
      <div className="product-management">
        <div className="loading-state">
          <div style={{ fontSize: '32px', marginBottom: '12px' }}></div>
          <div>Loading products...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="product-management">
      <div className="pm-header">
        <h1>Product Management</h1>
        <p>Manage your product inventory</p>
      </div>

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button onClick={loadProducts}>Retry</button>
        </div>
      )}

      {/* Add Product Button */}
      {!showForm && (
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          Add New Product
        </button>
      )}

      {/* Product Form */}
      {showForm && (
        <div className="product-form">
          <h2>{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label>Product Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="Enter product name"
                  required
                />
              </div>
              <div className="form-group">
                <label>Category *</label>
                <select
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Select category</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.category_name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>SKU (Unique) *</label>
                <input
                  type="text"
                  name="sku"
                  value={formData.sku}
                  onChange={handleInputChange}
                  placeholder="e.g., PROD-001"
                  required
                />
              </div>
              <div className="form-group">
                <label>Status</label>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Cost Price (Birr) *</label>
                <input
                  type="number"
                  name="cost_price"
                  value={formData.cost_price}
                  onChange={handleInputChange}
                  placeholder="0.00"
                  step="0.01"
                  required
                />
              </div>
              <div className="form-group">
                <label>Selling Price (Birr) *</label>
                <input
                  type="number"
                  name="selling_price"
                  value={formData.selling_price}
                  onChange={handleInputChange}
                  placeholder="0.00"
                  step="0.01"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Initial Stock Quantity *</label>
                <input
                  type="number"
                  name="stock_quantity"
                  value={formData.stock_quantity}
                  onChange={handleInputChange}
                  placeholder="0"
                  required
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-success">
                {editingProduct ? 'Update Product' : 'Create Product'}
              </button>
              <button type="button" className="btn-secondary" onClick={handleCancel}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters */}
      <div className="filters">
        <input
          type="text"
          placeholder="Search by name or SKU..."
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
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="filter-select"
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="products-table">
        <table>
          <thead>
            <tr>
              <th>Product Name</th>
              <th>Category</th>
              <th>SKU</th>
              <th>Cost Price</th>
              <th>Selling Price</th>
              <th>Stock</th>
              <th>Margin</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan="9" style={{ textAlign: 'center', padding: '20px', color: '#999' }}>
                  📭 No products found
                </td>
              </tr>
            ) : (
              filteredProducts.map(product => {
                const margin = ((product.selling_price - product.cost_price) / product.cost_price * 100).toFixed(1);
                return (
                  <tr key={product.id}>
                    <td><strong>{product.name}</strong></td>
                    <td>{product.category_relation?.category_name || 'N/A'}</td>
                    <td><code>{product.sku}</code></td>
                    <td>{formatCurrency(product.cost_price)}</td>
                    <td>{formatCurrency(product.selling_price)}</td>
                    <td>
                      <span className={`stock-badge ${product.stock_quantity < 10 ? 'low' : ''}`}>
                        {product.stock_quantity} units
                      </span>
                    </td>
                    <td>
                      <span className="margin-badge">{margin}%</span>
                    </td>
                    <td>
                      <span className={`status-badge ${product.status}`}>
                        {product.status === 'active' ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn-edit"
                        onClick={() => handleEdit(product)}
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        className="btn-delete"
                        onClick={() => handleDelete(product.id)}
                        title="Delete"
                      >
                        🗑️
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Summary */}
      <div className="summary">
        <div className="summary-card">
          <div className="summary-label">Total Products</div>
          <div className="summary-value">{filteredProducts.length}</div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Total Stock Value</div>
          <div className="summary-value">
            {formatCurrency(
              filteredProducts.reduce((sum, p) => sum + (p.cost_price * p.stock_quantity), 0)
            )}
          </div>
        </div>
        <div className="summary-card">
          <div className="summary-label">Low Stock Items</div>
          <div className="summary-value" style={{ color: '#E24B4A' }}>
            {filteredProducts.filter(p => p.stock_quantity < 10).length}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductManagement;
