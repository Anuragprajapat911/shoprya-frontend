import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useToast } from '../contexts/ToastContext';
import PageHead from '../components/seo/PageHead';
import Button from '../components/ui/Button';
import ProductCard from '../components/product/ProductCard';
import { money, parseImages } from '../utils/helpers';

const FALLBACK_FASHION_IMAGE =
  'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=1200&q=80';

export default function ProductDetailsPage() {
  const { id } = useParams();
  const { api, isLoggedIn } = useAuth();
  const { addToCart } = useCart();
  const { wishlist, toggleWishlist } = useWishlist();
  const { success, error } = useToast();

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [selectedImage, setSelectedImage] = useState('');
  const [addingToCart, setAddingToCart] = useState(false);

  const fetchProductDetails = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.products.getById(id);
      const data = res.data;
      setProduct(data);
      
      const imagesList = parseImages(data?.imagesCsv).concat(data?.imageUrl ? [data.imageUrl] : []);
      setSelectedImage(imagesList[0] || FALLBACK_FASHION_IMAGE);

      if (data?.category?.id) {
        try {
          const relatedRes = await api.products.getByCategory(data.category.id, { page: 0, size: 4 });
          const items = relatedRes.data?.content || [];
          setRelatedProducts(items.filter((item) => String(item.id) !== String(data.id)));
        } catch {
          /* fail silently */
        }
      }
    } catch (err) {
      error(err.message || 'Product details failed to load.');
    } finally {
      setLoading(false);
    }
  }, [id, api.products, error]);

  useEffect(() => {
    fetchProductDetails();
    setQty(1); // Reset qty on product change
  }, [fetchProductDetails]);

  const handleAddToCart = async () => {
    if (!isLoggedIn) {
      error('Please login to buy items.');
      return;
    }
    setAddingToCart(true);
    try {
      await addToCart(product.id, qty);
      success(`${qty} x ${product.name} added to your bag.`);
    } catch (err) {
      error(err.message || 'Failed to add item to bag.');
    } finally {
      setAddingToCart(false);
    }
  };

  if (loading) {
    return (
      <div className="container section-spacing flex-center" style={{ minHeight: '60vh' }}>
        <p style={{ animation: 'pulse 1.5s infinite', fontWeight: 'bold' }}>Loading product details...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container section-spacing text-center" style={{ minHeight: '60vh' }}>
        <h2>Product Not Found</h2>
        <p className="muted">The product you are looking for does not exist or has been removed.</p>
        <Link to="/shop" className="btn btn--accent">Back to Shop</Link>
      </div>
    );
  }

  const imagesList = parseImages(product.imagesCsv);
  if (product.imageUrl && !imagesList.includes(product.imageUrl)) {
    imagesList.unshift(product.imageUrl);
  }
  if (imagesList.length === 0) {
    imagesList.push(FALLBACK_FASHION_IMAGE);
  }

  const isWishlisted = wishlist.includes(product.id);

  return (
    <div className="container section-spacing anim-fade-in">
      <PageHead title={product.name} description={product.description || 'Premium quality apparel.'} />
      
      <div style={{ marginBottom: '1.5rem' }}>
        <Link to="/shop" style={{ fontSize: '0.875rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          ← Back to Shop
        </Link>
      </div>

      <div className="shop-layout" style={{ gridTemplateColumns: 'minmax(0, 1.1fr) 0.9fr' }}>
        {/* Product Visual Container */}
        <div className="flex-col gap-3">
          <div className="glass-card" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', width: '100%', aspectRatio: '4/5', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--color-surface-2)' }}>
            <img
              src={selectedImage}
              alt={product.name}
              style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }}
              loading="lazy"
            />
          </div>
          {imagesList.length > 1 && (
            <div style={{ display: 'flex', gap: '10px', overflowX: 'auto', paddingBottom: '4px' }}>
              {imagesList.map((img, index) => (
                <button
                  key={`${img}-${index}`}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  style={{
                    width: '64px',
                    height: '80px',
                    padding: 0,
                    border: selectedImage === img ? '2px solid var(--color-brand)' : '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                    background: 'none',
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                  aria-label={`Select product image ${index + 1}`}
                >
                  <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Information Panel */}
        <div className="flex-col gap-6">
          <div>
            <p className="product-category" style={{ fontSize: '0.8rem', color: 'var(--color-brand)' }}>
              {product.category?.name || 'General Collection'}
            </p>
            <h1 style={{ margin: '0.5rem 0', fontFamily: 'var(--font-display)', fontSize: '2.5rem', fontWeight: 'bold', lineHeight: 1.1 }}>
              {product.name}
            </h1>
            <p className="muted" style={{ fontSize: '0.875rem' }}>SKU: {product.sku || 'N/A'}</p>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
            <strong style={{ fontSize: '1.75rem', color: 'var(--color-text)' }}>
              INR {money(product.discountPrice || product.price)}
            </strong>
            {product.discountPrice && (
              <span className="muted" style={{ textDecoration: 'line-through', fontSize: '1.15rem' }}>
                INR {money(product.price)}
              </span>
            )}
          </div>

          <hr className="divider" style={{ margin: 0 }} />

          <div>
            <h4 style={{ margin: '0 0 8px' }}>Product Description</h4>
            <p className="muted" style={{ margin: 0, lineHeight: 1.6, fontSize: '0.95rem' }}>
              {product.description || 'Modern clothing piece built for casual elegance. Carefully crafted with premium stitchwork and structured lines for high durability and daily luxury.'}
            </p>
          </div>

          <div className="flex-col gap-3">
            <span className="text-label" style={{ fontSize: '0.75rem' }}>Availability</span>
            {product.stock > 0 ? (
              <span style={{ color: 'var(--color-success)', fontWeight: 'bold', fontSize: '0.875rem' }}>
                ✓ In Stock ({product.stock} items remaining)
              </span>
            ) : (
              <span style={{ color: 'var(--color-danger)', fontWeight: 'bold', fontSize: '0.875rem' }}>
                ✕ Out of Stock
              </span>
            )}
          </div>

          {product.stock > 0 && (
            <div className="flex-col gap-4">
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span className="text-label" style={{ fontSize: '0.75rem' }}>Quantity:</span>
                <input
                  type="number"
                  min="1"
                  max={product.stock}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Math.min(product.stock, Number(e.target.value))))}
                  style={{ width: '80px', padding: '8px', textAlign: 'center' }}
                  disabled={addingToCart}
                  aria-label="Product quantity to buy"
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <Button
                  onClick={handleAddToCart}
                  disabled={addingToCart}
                  style={{ flex: 1, padding: '14px 20px', fontSize: '1rem' }}
                >
                  {addingToCart ? 'Adding...' : isLoggedIn ? 'Add to Bag' : 'Login to Buy'}
                </Button>
                <button
                  type="button"
                  onClick={() => toggleWishlist(product.id)}
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: 'var(--radius-full)',
                    border: '1px solid var(--color-border)',
                    background: isWishlisted ? 'var(--color-brand)' : 'var(--color-surface)',
                    color: isWishlisted ? '#ffffff' : 'var(--color-brand)',
                    display: 'grid',
                    placeItems: 'center',
                    cursor: 'pointer',
                    fontSize: '1.25rem',
                    boxShadow: isWishlisted ? 'var(--shadow-brand)' : 'none',
                    transition: 'all 0.25s ease',
                  }}
                  aria-label="Add to wishlist"
                >
                  {isWishlisted ? '❤️' : '🤍'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related Products Showcase */}
      {relatedProducts.length > 0 && (
        <section className="section-spacing" style={{ marginTop: '3rem' }}>
          <div className="section-header">
            <h2 className="section-title">You May Also Like</h2>
            <p className="section-subtitle">Related items in the category</p>
          </div>
          <div className="products-grid">
            {relatedProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                isLoggedIn={isLoggedIn}
                money={money}
                isWishlisted={wishlist.includes(p.id)}
                onAddToCart={(id, q) => addToCart(id, q).catch(() => {})}
                onToggleWishlist={toggleWishlist}
                onQuickView={() => {}}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
