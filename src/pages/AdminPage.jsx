import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import useConfirm from '../hooks/useConfirm';
import PageHead from '../components/seo/PageHead';
import Button from '../components/ui/Button';
import { money, asArray, parseImages } from '../utils/helpers';

export default function AdminPage() {
  const { api } = useAuth();
  const { success, error } = useToast();
  const { confirm, ConfirmDialog } = useConfirm();

  const [activeTab, setActiveTab] = useState('overview'); // overview, users, categories, products, orders
  const [loading, setLoading] = useState(false);

  // Lists
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [categories, setCategories] = useState([]);

  // Forms
  const [adminUserId, setAdminUserId] = useState('');
  const [categoryForm, setCategoryForm] = useState({ id: '', name: '', slug: '', description: '', parentId: '' });
  const [productForm, setProductForm] = useState({
    id: '', name: '', description: '', sku: '', price: '', discountPrice: '', stock: '', imageUrl: '', imagesCsv: '', categoryId: '', active: true
  });
  const [orderUpdateForm, setOrderUpdateForm] = useState({ id: '', status: 'PENDING' });

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, productsRes, ordersRes, categoriesRes] = await Promise.allSettled([
        api.admin.getUsers({ page: 0, size: 40 }),
        api.products.listAdmin({ page: 0, size: 40 }),
        api.orders.listAll({ page: 0, size: 40 }),
        api.categories.list()
      ]);

      const errs = [];

      if (usersRes.status === 'fulfilled') setUsers(usersRes.value.data?.content || []);
      else errs.push('Users failed to load.');

      if (productsRes.status === 'fulfilled') setProducts(productsRes.value.data?.content || []);
      else errs.push('Products failed to load.');

      if (ordersRes.status === 'fulfilled') setOrders(ordersRes.value.data?.content || []);
      else errs.push('Orders failed to load.');

      if (categoriesRes.status === 'fulfilled') setCategories(asArray(categoriesRes.value.data));
      else errs.push('Categories failed to load.');

      if (errs.length > 0) {
        error(`Partial Admin Load. Errors: ${errs.join(' | ')}`);
      } else {
        success('Admin dashboard refreshed.');
      }
    } catch {
      error('Dashboard refresh failed.');
    } finally {
      setLoading(false);
    }
  }, [api.admin, api.products, api.orders, api.categories, error, success]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // User Actions
  const handleFetchUser = async (e) => {
    e.preventDefault();
    if (!adminUserId.trim()) return;
    try {
      const res = await api.admin.getUserById(adminUserId);
      success(`User found: ${res.data?.name || 'N/A'} (${res.data?.email || 'N/A'})`);
    } catch (err) {
      error(err.message || 'User lookup failed.');
    }
  };

  const handlePromoteUser = async () => {
    if (!adminUserId.trim()) return;
    try {
      await api.admin.promoteUser(adminUserId);
      success('User promoted to Admin.');
      loadAllData();
    } catch (err) {
      error(err.message || 'Promotion failed.');
    }
  };

  const handleDeleteUser = async () => {
    if (!adminUserId.trim()) return;
    const ok = await confirm({
      title: 'Delete User Account?',
      message: `Are you sure you want to permanently delete user #${adminUserId}? This action cannot be undone.`,
      confirmText: 'Delete User'
    });
    if (!ok) return;

    try {
      await api.admin.deleteUser(adminUserId);
      success('User deleted.');
      loadAllData();
      setAdminUserId('');
    } catch (err) {
      error(err.message || 'User deletion failed.');
    }
  };

  // Category Actions
  const handleCreateCategory = async (e) => {
    e.preventDefault();
    try {
      await api.categories.create({
        name: categoryForm.name,
        slug: categoryForm.slug,
        description: categoryForm.description,
        parentId: categoryForm.parentId ? Number(categoryForm.parentId) : null
      });
      success('Category created.');
      setCategoryForm({ id: '', name: '', slug: '', description: '', parentId: '' });
      loadAllData();
    } catch (err) {
      error(err.message || 'Category creation failed.');
    }
  };

  const handleUpdateCategory = async (e) => {
    e.preventDefault();
    if (!categoryForm.id) return;
    try {
      await api.categories.update(Number(categoryForm.id), {
        name: categoryForm.name || null,
        slug: categoryForm.slug || null,
        description: categoryForm.description || null,
        parentId: categoryForm.parentId ? Number(categoryForm.parentId) : null
      });
      success('Category updated.');
      loadAllData();
    } catch (err) {
      error(err.message || 'Category update failed.');
    }
  };

  const handleDeleteCategory = async () => {
    if (!categoryForm.id) return;
    const ok = await confirm({
      title: 'Delete Category?',
      message: 'Are you sure you want to delete this category? Make sure all products are reassigned first.',
      confirmText: 'Delete Category'
    });
    if (!ok) return;

    try {
      await api.categories.remove(Number(categoryForm.id));
      success('Category deleted.');
      setCategoryForm({ id: '', name: '', slug: '', description: '', parentId: '' });
      loadAllData();
    } catch (err) {
      error(err.message || 'Category deletion failed.');
    }
  };

  const handleSelectCategory = (cat) => {
    setCategoryForm({
      id: String(cat.id || ''),
      name: cat.name || '',
      slug: cat.slug || '',
      description: cat.description || '',
      parentId: cat.parentId ? String(cat.parentId) : ''
    });
  };

  // Product Actions
  const getProductPayload = () => ({
    name: productForm.name,
    description: productForm.description,
    sku: productForm.sku,
    price: productForm.price ? Number(productForm.price) : null,
    discountPrice: productForm.discountPrice ? Number(productForm.discountPrice) : null,
    stock: productForm.stock ? Number(productForm.stock) : null,
    imageUrl: productForm.imageUrl,
    images: parseImages(productForm.imagesCsv),
    categoryId: productForm.categoryId ? Number(productForm.categoryId) : null,
    active: Boolean(productForm.active)
  });

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    try {
      await api.products.create(getProductPayload());
      success('Product created.');
      setProductForm({ id: '', name: '', description: '', sku: '', price: '', discountPrice: '', stock: '', imageUrl: '', imagesCsv: '', categoryId: '', active: true });
      loadAllData();
    } catch (err) {
      error(err.message || 'Product creation failed.');
    }
  };

  const handleUpdateProduct = async () => {
    const pId = Number(productForm.id);
    if (!pId) {
      error('Please enter a valid Product ID.');
      return;
    }
    try {
      await api.products.update(pId, getProductPayload());
      success('Product updated.');
      loadAllData();
    } catch (err) {
      error(err.message || 'Product update failed.');
    }
  };

  const handleSoftDeleteProduct = async (pId) => {
    const ok = await confirm({
      title: 'Deactivate Product?',
      message: 'Deactivating hides the product from users. It can be restored later.',
      confirmText: 'Deactivate'
    });
    if (!ok) return;
    try {
      await api.products.softDelete(Number(pId));
      success('Product deactivated.');
      loadAllData();
    } catch (err) {
      error(err.message || 'Deactivation failed.');
    }
  };

  const handleHardDeleteProduct = async (pId) => {
    const ok = await confirm({
      title: 'Hard Delete Product?',
      message: 'Permanently deletes this product record. This cannot be undone.',
      confirmText: 'Delete Permanently'
    });
    if (!ok) return;
    try {
      await api.products.hardDelete(Number(pId));
      success('Product permanently deleted.');
      loadAllData();
    } catch (err) {
      error(err.message || 'Deletion failed.');
    }
  };

  const handleRestoreProduct = async () => {
    const pId = Number(productForm.id);
    if (!pId) return;
    try {
      await api.products.restore(pId);
      success('Product restored.');
      loadAllData();
    } catch (err) {
      error(err.message || 'Restoration failed.');
    }
  };

  const handleSelectProduct = (p) => {
    setProductForm({
      id: String(p.id || ''),
      name: p.name || '',
      description: p.description || '',
      sku: p.sku || '',
      price: p.price ?? '',
      discountPrice: p.discountPrice ?? '',
      stock: p.stock ?? '',
      imageUrl: p.imageUrl || '',
      imagesCsv: Array.isArray(p.images) ? p.images.join(', ') : '',
      categoryId: p.category?.id ? String(p.category.id) : '',
      active: Boolean(p.active)
    });
  };

  // Order Actions
  const handleUpdateOrderStatus = async (e) => {
    e.preventDefault();
    if (!orderUpdateForm.id) return;
    try {
      await api.orders.updateStatus(Number(orderUpdateForm.id), { status: orderUpdateForm.status });
      success('Order status updated.');
      loadAllData();
    } catch (err) {
      error(err.message || 'Order status update failed.');
    }
  };

  // Computed Values
  const categoryTree = useMemo(() => {
    const list = categories || [];
    const byParent = new Map();
    list.forEach((c) => {
      const key = c.parentId == null ? 'root' : String(c.parentId);
      const bucket = byParent.get(key) || [];
      bucket.push(c);
      byParent.set(key, bucket);
    });
    return {
      root: byParent.get('root') || [],
      byParent
    };
  }, [categories]);

  const activeProductsCount = products.filter((p) => p.active).length;
  const catalogHealth = products.length > 0 ? Math.round((activeProductsCount / products.length) * 100) : 0;
  const pendingOrders = orders.filter((o) => o.status === 'PENDING').length;
  const fulfilledOrders = orders.filter((o) => ['SHIPPED', 'DELIVERED'].includes(o.status)).length;

  return (
    <div className="container section-spacing anim-fade-in" style={{ maxWidth: '100%' }}>
      <PageHead title="Admin Operations Panel" description="Management dashboard for catalog categories, product details, user promotions, and shipping stages." />
      <ConfirmDialog />

      <section className="kibana-admin" style={{ borderRadius: 'var(--radius-lg)', minHeight: '80vh' }}>
        <aside className="kibana-sidebar">
          <h3>Store Studio</h3>
          <p className="muted" style={{ margin: 0, fontSize: '0.8rem' }}>SHOPYRA CONTROL PANEL</p>
          <button type="button" className={activeTab === 'overview' ? 'active' : ''} onClick={() => setActiveTab('overview')}>Overview</button>
          <button type="button" className={activeTab === 'users' ? 'active' : ''} onClick={() => setActiveTab('users')}>Users</button>
          <button type="button" className={activeTab === 'categories' ? 'active' : ''} onClick={() => setActiveTab('categories')}>Categories</button>
          <button type="button" className={activeTab === 'products' ? 'active' : ''} onClick={() => setActiveTab('products')}>Products</button>
          <button type="button" className={activeTab === 'orders' ? 'active' : ''} onClick={() => setActiveTab('orders')}>Orders</button>
          <button type="button" onClick={loadAllData} disabled={loading} style={{ marginTop: '20px' }}>
            {loading ? 'Refreshing...' : 'Refresh Data'}
          </button>
        </aside>

        <div className="kibana-main">
          <header className="kibana-topbar flex-between" style={{ padding: '0 0 10px', borderBottom: '1px solid var(--color-border)' }}>
            <div>
              <p className="muted" style={{ margin: 0, fontSize: '0.8rem' }}>COMMERCE CONTROL CENTER</p>
              <h2 style={{ margin: 0, textTransform: 'capitalize' }}>{activeTab} Settings</h2>
            </div>
            <span style={{ fontSize: '0.9rem' }}>{new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
          </header>

          {/* Tab Content: Overview */}
          {activeTab === 'overview' && (
            <div className="flex-col gap-6">
              <div className="kibana-health-strip">
                <article>
                  <p>Catalog Health</p>
                  <strong>{catalogHealth}% Active</strong>
                </article>
                <article>
                  <p>Pending Queue</p>
                  <strong>{pendingOrders} Orders</strong>
                </article>
                <article>
                  <p>Fulfillment Rate</p>
                  <strong>{fulfilledOrders} Shipped/Delivered</strong>
                </article>
              </div>

              <div className="kpi-grid">
                <article>
                  <p>Total Users</p>
                  <strong>{users.length}</strong>
                </article>
                <article>
                  <p>Catalog Items</p>
                  <strong>{products.length}</strong>
                </article>
                <article>
                  <p>Active Items</p>
                  <strong>{activeProductsCount}</strong>
                </article>
                <article>
                  <p>Tracked Orders</p>
                  <strong>{orders.length}</strong>
                </article>
              </div>

              <div className="kpanel" style={{ padding: '20px' }}>
                <h4>Operational Status Overview</h4>
                <p className="muted" style={{ lineHeight: 1.6 }}>
                  Welcome to the Shopyra Operational Dashboard. Use the sidebar panels to review registered shoppers, structure parent-child categories, maintain catalog updates, and advance order delivery stages. Use the top-right refresh triggers to synchronize live store data.
                </p>
              </div>
            </div>
          )}

          {/* Tab Content: Users */}
          {activeTab === 'users' && (
            <div className="kibana-panels">
              <article className="kpanel" style={{ padding: '20px' }}>
                <h4>User Modifications</h4>
                <form className="inline-form" onSubmit={handleFetchUser}>
                  <input
                    placeholder="User ID"
                    value={adminUserId}
                    onChange={(e) => setAdminUserId(e.target.value)}
                    required
                  />
                  <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                    <Button type="submit">Verify</Button>
                    <Button onClick={handlePromoteUser} style={{ background: 'var(--color-success)' }}>Promote</Button>
                    <Button onClick={handleDeleteUser} style={{ background: 'var(--color-danger)' }}>Delete</Button>
                  </div>
                </form>
              </article>

              <article className="kpanel" style={{ padding: '20px' }}>
                <h4>Registered Access Logs</h4>
                <div className="mini-list compact" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  {users.map((u) => (
                    <p key={u.id} style={{ fontSize: '0.85rem', margin: 0, padding: '6px 0', borderBottom: '1px solid var(--color-border)' }}>
                      #{u.id} <strong>{u.name}</strong> ({u.email}) | Role: <span style={{ fontWeight: 'bold' }}>{u.role || 'USER'}</span>
                    </p>
                  ))}
                </div>
              </article>
            </div>
          )}

          {/* Tab Content: Categories */}
          {activeTab === 'categories' && (
            <div className="kibana-panels">
              <article className="kpanel" style={{ padding: '20px' }}>
                <h4>Category Operations</h4>
                <form className="stack-form" onSubmit={categoryForm.id ? handleUpdateCategory : handleCreateCategory}>
                  <div className="field">
                    <input
                      placeholder="Category Name"
                      value={categoryForm.name}
                      onChange={(e) => setCategoryForm((prev) => ({ ...prev, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="field">
                    <input
                      placeholder="Slug (e.g. women-skirts)"
                      value={categoryForm.slug}
                      onChange={(e) => setCategoryForm((prev) => ({ ...prev, slug: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="field">
                    <input
                      placeholder="Description"
                      value={categoryForm.description}
                      onChange={(e) => setCategoryForm((prev) => ({ ...prev, description: e.target.value }))}
                    />
                  </div>
                  <div className="field">
                    <select
                      value={categoryForm.parentId}
                      onChange={(e) => setCategoryForm((prev) => ({ ...prev, parentId: e.target.value }))}
                    >
                      <option value="">No Parent (Root Category)</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          #{c.id} {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Button type="submit">{categoryForm.id ? 'Update' : 'Create'}</Button>
                    {categoryForm.id && (
                      <>
                        <Button onClick={handleDeleteCategory} style={{ background: 'var(--color-danger)' }}>Delete</Button>
                        <Button type="button" variant="ghost" onClick={() => setCategoryForm({ id: '', name: '', slug: '', description: '', parentId: '' })}>Clear</Button>
                      </>
                    )}
                  </div>
                </form>
              </article>

              <article className="kpanel" style={{ padding: '20px' }}>
                <h4>Category Hierarchy Tree</h4>
                <div className="category-tree" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  {categoryTree.root.map((parent) => (
                    <div key={parent.id} style={{ margin: '8px 0', padding: '8px', background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)' }}>
                      <button
                        type="button"
                        onClick={() => handleSelectCategory(parent)}
                        style={{ border: 'none', background: 'none', color: 'var(--color-text)', cursor: 'pointer', textAlign: 'left', fontWeight: 'bold' }}
                      >
                        Parent: #{parent.id} {parent.name}
                      </button>
                      <div style={{ paddingLeft: '1.5rem', marginTop: '6px' }}>
                        {(categoryTree.byParent.get(String(parent.id)) || []).map((child) => (
                          <button
                            key={child.id}
                            type="button"
                            onClick={() => handleSelectCategory(child)}
                            style={{ display: 'block', border: 'none', background: 'none', color: 'var(--color-text-secondary)', cursor: 'pointer', textAlign: 'left', fontSize: '0.85rem', padding: '4px 0' }}
                          >
                            ↳ Child: #{child.id} {child.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          )}

          {/* Tab Content: Products */}
          {activeTab === 'products' && (
            <div className="kibana-panels" style={{ gridTemplateColumns: '1.2fr 0.8fr' }}>
              <article className="kpanel" style={{ padding: '20px' }}>
                <h4>Catalog Product Settings</h4>
                <form className="stack-form" onSubmit={productForm.id ? (e) => e.preventDefault() : handleCreateProduct}>
                  <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr', gap: '8px' }}>
                    <input
                      placeholder="ID"
                      value={productForm.id}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, id: e.target.value }))}
                      disabled={!productForm.id}
                      aria-label="Product modifier ID"
                    />
                    <input
                      placeholder="Garment Name"
                      value={productForm.name}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, name: e.target.value }))}
                      required
                      aria-label="Product name"
                    />
                    <input
                      placeholder="SKU"
                      value={productForm.sku}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, sku: e.target.value }))}
                      required
                      aria-label="Product SKU"
                    />
                  </div>

                  <div className="field">
                    <textarea
                      placeholder="Garment details & styling notes"
                      value={productForm.description}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, description: e.target.value }))}
                      rows="2"
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                    <input
                      type="number"
                      placeholder="Retail Price"
                      value={productForm.price}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, price: e.target.value }))}
                      required
                      aria-label="Retail Price"
                    />
                    <input
                      type="number"
                      placeholder="Discount Price"
                      value={productForm.discountPrice}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, discountPrice: e.target.value }))}
                      aria-label="Discount Price"
                    />
                    <input
                      type="number"
                      placeholder="Stock Qty"
                      value={productForm.stock}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, stock: e.target.value }))}
                      required
                      aria-label="Stock Qty"
                    />
                  </div>

                  <div className="field">
                    <input
                      placeholder="Cover Image URL"
                      value={productForm.imageUrl}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, imageUrl: e.target.value }))}
                    />
                  </div>

                  <div className="field">
                    <input
                      placeholder="Image Gallery URLs (Comma Separated CSV)"
                      value={productForm.imagesCsv}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, imagesCsv: e.target.value }))}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: '8px', alignItems: 'center' }}>
                    <select
                      value={productForm.categoryId}
                      onChange={(e) => setProductForm((prev) => ({ ...prev, categoryId: e.target.value }))}
                      required
                    >
                      <option value="">Select Category</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>

                    <label style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <input
                        type="checkbox"
                        checked={productForm.active}
                        onChange={(e) => setProductForm((prev) => ({ ...prev, active: e.target.checked }))}
                        style={{ width: 'auto' }}
                      />
                      Active
                    </label>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '10px' }}>
                    {!productForm.id ? (
                      <Button type="submit">Create Product</Button>
                    ) : (
                      <>
                        <Button onClick={handleUpdateProduct}>Update</Button>
                        <Button onClick={handleRestoreProduct} style={{ background: 'var(--color-success)' }}>Restore</Button>
                        <Button type="button" variant="ghost" onClick={() => setProductForm({ id: '', name: '', description: '', sku: '', price: '', discountPrice: '', stock: '', imageUrl: '', imagesCsv: '', categoryId: '', active: true })}>Clear</Button>
                      </>
                    )}
                  </div>
                </form>
              </article>

              <article className="kpanel" style={{ padding: '20px' }}>
                <h4>Product Inventory Catalog</h4>
                <div className="mini-list compact" style={{ maxHeight: '420px', overflowY: 'auto' }}>
                  {products.map((p) => (
                    <div key={p.id} className="mini-item flex-between" style={{ padding: '8px', borderBottom: '1px solid var(--color-border)', alignItems: 'center' }}>
                      <div>
                        <strong>#{p.id} {p.name}</strong>
                        <p style={{ margin: '2px 0 0', fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                          SKU: {p.sku} | Price: INR {money(p.discountPrice || p.price)} | Stock: {p.stock}
                        </p>
                        <span style={{ fontSize: '0.7rem', color: p.active ? 'var(--color-success)' : 'var(--color-danger)', fontWeight: 'bold' }}>
                          {p.active ? 'ACTIVE' : 'DEACTIVATED'}
                        </span>
                      </div>
                      <div className="flex-center" style={{ gap: '6px' }}>
                        <button type="button" onClick={() => handleSelectProduct(p)} style={{ fontSize: '0.75rem', padding: '4px 8px' }}>
                          Select
                        </button>
                        <button type="button" onClick={() => handleSoftDeleteProduct(p.id)} style={{ fontSize: '0.75rem', padding: '4px 8px', color: 'var(--color-warning)' }}>
                          Deact.
                        </button>
                        <button type="button" onClick={() => handleHardDeleteProduct(p.id)} style={{ fontSize: '0.75rem', padding: '4px 8px', color: 'var(--color-danger)' }}>
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          )}

          {/* Tab Content: Orders */}
          {activeTab === 'orders' && (
            <div className="kibana-panels">
              <article className="kpanel" style={{ padding: '20px' }}>
                <h4>Order Pipeline Status Update</h4>
                <form className="inline-form" onSubmit={handleUpdateOrderStatus}>
                  <div className="field">
                    <input
                      placeholder="Order ID"
                      value={orderUpdateForm.id}
                      onChange={(e) => setOrderUpdateForm((prev) => ({ ...prev, id: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="field">
                    <select
                      value={orderUpdateForm.status}
                      onChange={(e) => setOrderUpdateForm((prev) => ({ ...prev, status: e.target.value }))}
                    >
                      <option value="PENDING">PENDING</option>
                      <option value="CONFIRMED">CONFIRMED</option>
                      <option value="SHIPPED">SHIPPED</option>
                      <option value="DELIVERED">DELIVERED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </div>
                  <Button type="submit" style={{ marginTop: '10px' }}>Update Status</Button>
                </form>
              </article>

              <article className="kpanel" style={{ padding: '20px' }}>
                <h4>Active Orders Queue</h4>
                <div className="mini-list compact" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                  {orders.map((o) => (
                    <div key={o.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--color-border)', fontSize: '0.85rem' }}>
                      <div className="flex-between">
                        <strong>Order #{o.id} - {o.orderNumber}</strong>
                        <span style={{ fontWeight: 'bold' }}>{o.status}</span>
                      </div>
                      <p style={{ margin: '4px 0 0', color: 'var(--color-text-secondary)' }}>
                        Total Amount: INR {money(o.totalAmount)} | Address: {o.shippingAddress || 'N/A'}
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: '0.75rem', color: o.paid ? 'var(--color-success)' : 'var(--color-danger)' }}>
                        Payment Status: {o.paid ? 'PAID' : 'UNPAID'}
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
