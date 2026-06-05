import React from 'react';
import { Link } from 'react-router-dom';
import Button from '../ui/Button';
import { money } from '../../utils/helpers';

const FALLBACK_FASHION_IMAGE =
  'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=80';

function ProductCard({
  product,
  isWishlisted,
  onAddToCart,
  onToggleWishlist,
  onQuickView,
}) {
  const title = product.title || product.name;
  const price = product.discountPrice || product.price;
  const imageUrl = product.imageUrl || product.images?.[0] || FALLBACK_FASHION_IMAGE;

  return (
    <article className="product-card modern-card anim-reveal">
      <div className="product-image-wrap">
        <Link to={`/product/${product.id}`}>
          <img
            src={imageUrl}
            alt={title}
            className="product-image-el"
            loading="lazy"
            decoding="async"
            style={{ display: 'block', transition: 'transform 0.4s ease' }}
          />
        </Link>
        <button
          type="button"
          className={isWishlisted ? 'wishlist-btn active' : 'wishlist-btn'}
          onClick={() => onToggleWishlist(product.id)}
          aria-label="Toggle wishlist"
        >
          {isWishlisted ? '❤️' : '🤍'}
        </button>
      </div>
      <div className="product-body">
        <p className="product-category">{product.category?.name || 'Collection'}</p>
        <Link to={`/product/${product.id}`}>
          <h4 style={{ margin: 0, textDecoration: 'none', color: 'inherit' }}>{title}</h4>
        </Link>
        <div className="price-line">
          <strong>INR {money(price)}</strong>
          {product.discountPrice && <span>INR {money(product.price)}</span>}
        </div>
        <div className="card-actions" style={{ marginTop: '10px' }}>
          <Button variant="ghost" onClick={() => onQuickView(product)} style={{ flex: 1 }}>Quick View</Button>
          <Button
            onClick={() => onAddToCart(product.id, 1)}
            disabled={product.stock <= 0}
            style={{ flex: 1.2 }}
          >
            {product.stock > 0 ? 'Add to Bag' : 'Out of Stock'}
          </Button>
        </div>
      </div>
    </article>
  );
}

export default React.memo(ProductCard);
