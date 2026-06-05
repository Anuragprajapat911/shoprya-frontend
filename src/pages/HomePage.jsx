/* eslint-disable no-unused-vars */
import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import LazyImage from '../components/ui/LazyImage';
import ProductCard from '../components/product/ProductCard';
import PageHead from '../components/seo/PageHead';
import ScrollReveal from '../components/effects/ScrollReveal';
import StaggerChildren from '../components/effects/StaggerChildren';
import { money } from '../utils/helpers';
import './HomePage.css';

const HERO_SLIDES = [
  {
    image: 'https://images.unsplash.com/photo-1464863979621-258859e62245?auto=format&fit=crop&w=1800&q=80',
    title: 'Minimal Silhouettes for a Modern Wardrobe',
    subtitle: 'Shop elevated essentials curated for instant checkout.',
    cta: 'Explore Collection',
    link: '/shop',
  },
  {
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1800&q=80',
    title: 'Classic Tailoring with Effortless Edge',
    subtitle: 'Premium edits designed for everyday luxury and seasonal layering.',
    cta: 'Shop Now',
    link: '/shop',
  },
  {
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=80',
    title: 'Timeless Pieces. Fresh Styling.',
    subtitle: 'Discover statement-ready looks with clean forms and refined texture.',
    cta: 'View New Arrivals',
    link: '/shop',
  },
];

const FEATURES = [
  { icon: '🚚', title: 'Free Shipping', desc: 'On orders above ₹1,499' },
  { icon: '↩️', title: 'Easy Returns', desc: '30-day return policy' },
  { icon: '🔒', title: 'Secure Payment', desc: 'Razorpay protected checkout' },
  { icon: '💬', title: '24/7 Support', desc: 'Dedicated customer care' },
];

const CATEGORIES_SHOWCASE = [
  { name: 'Women', image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=80', link: '/shop' },
  { name: 'Men', image: 'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?auto=format&fit=crop&w=600&q=80', link: '/shop' },
  { name: 'Accessories', image: 'https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=600&q=80', link: '/shop' },
  { name: 'Footwear', image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=80', link: '/shop' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { api, isLoggedIn } = useAuth();
  const { addToCart } = useCart();
  const { wishlist, toggleWishlist } = useWishlist();

  const [activeSlide, setActiveSlide] = useState(0);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        const res = await api.products.list({ page: 0, size: 8, sortBy: 'createdAt', sortDir: 'desc' });
        setFeaturedProducts(res?.data?.content || []);
      } catch {
        /* silent */
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, [api]);

  const handleAddToCart = useCallback(async (productId, qty) => {
    try { await addToCart(productId, qty); } catch { /* handled by context */ }
  }, [addToCart]);

  return (
    <>
      <PageHead title="Home" description="Shopyra - Contemporary Fashion House. Shop premium fashion essentials with an elevated shopping experience." />

      {/* Hero Section */}
      <section className="hero" id="hero-section">
        <div className="hero__slider">
          {HERO_SLIDES.map((slide, index) => (
            <div
              key={slide.image}
              className={`hero__slide ${index === activeSlide ? 'hero__slide--active' : ''}`}
              style={{ backgroundImage: `url(${slide.image})` }}
            >
              <div className="hero__overlay">
                <motion.div
                  className="hero__content"
                  key={`hero-content-${index}-${activeSlide}`}
                  initial={{ opacity: 0, y: 30 }}
                  animate={index === activeSlide ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
                  transition={{ duration: 0.6, ease: 'easeOut' }}
                >
                  <span className="hero__kicker">SHOPYRA — SS26 COLLECTION</span>
                  <h1 className="hero__title">{slide.title}</h1>
                  <p className="hero__subtitle">{slide.subtitle}</p>
                  <div className="hero__actions">
                    <Link to={slide.link} className="btn btn--accent btn--lg">{slide.cta}</Link>
                    <Link to="/shop" className="btn btn--outline-white btn--lg">Browse All</Link>
                  </div>
                </motion.div>
              </div>
            </div>
          ))}

          <button
            type="button"
            className="hero__arrow hero__arrow--left"
            onClick={() => setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
            aria-label="Previous slide"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <button
            type="button"
            className="hero__arrow hero__arrow--right"
            onClick={() => setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
            aria-label="Next slide"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 18l6-6-6-6"/></svg>
          </button>

          <div className="hero__dots">
            {HERO_SLIDES.map((_, index) => (
              <button
                key={`dot-${index}`}
                type="button"
                className={`hero__dot ${index === activeSlide ? 'hero__dot--active' : ''}`}
                onClick={() => setActiveSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>

          <div className="hero__progress">
            <motion.div
              className="hero__progress-bar"
              key={`progress-${activeSlide}`}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 5, ease: 'linear' }}
            />
          </div>
        </div>
      </section>

      {/* Features Band */}
      <ScrollReveal>
        <section className="features-band" id="features-band">
          {FEATURES.map((feature, i) => (
            <motion.article
              key={feature.title}
              className="feature-card glass-card"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.4 }}
              whileHover={{ y: -4, boxShadow: 'var(--shadow-lg)' }}
            >
              <span className="feature-card__icon">{feature.icon}</span>
              <strong className="feature-card__title">{feature.title}</strong>
              <span className="feature-card__desc">{feature.desc}</span>
            </motion.article>
          ))}
        </section>
      </ScrollReveal>

      {/* Category Showcase */}
      <ScrollReveal>
        <section className="categories-showcase" id="category-showcase">
          <div className="section-header">
            <h2 className="section-title">Shop by Category</h2>
            <p className="section-subtitle">Explore our curated collections</p>
          </div>
          <div className="categories-grid">
            {CATEGORIES_SHOWCASE.map((cat, i) => (
              <motion.div
                key={cat.name}
                className="category-card"
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.4 }}
                whileHover={{ y: -6 }}
              >
                <Link to={cat.link} className="category-card__link">
                  <div className="category-card__image-wrap">
                    <LazyImage src={cat.image} alt={cat.name} className="category-card__image" />
                    <div className="category-card__overlay">
                      <span className="category-card__name">{cat.name}</span>
                      <span className="category-card__cta">Shop Now →</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* Featured Products */}
      <ScrollReveal>
        <section className="featured-products" id="featured-products">
          <div className="section-header">
            <h2 className="section-title">New Arrivals</h2>
            <p className="section-subtitle">The latest additions to our collection</p>
            <Link to="/shop" className="section-link">View All →</Link>
          </div>
          <StaggerChildren>
            <div className="products-grid">
              {loading
                ? Array.from({ length: 4 }).map((_, i) => (
                    <div key={`skel-${i}`} className="product-skeleton-card glass-card">
                      <div className="skeleton-image skeleton-shimmer" />
                      <div className="skeleton-body">
                        <div className="skeleton-line skeleton-shimmer" style={{ width: '40%' }} />
                        <div className="skeleton-line skeleton-shimmer" />
                        <div className="skeleton-line skeleton-shimmer" style={{ width: '60%' }} />
                      </div>
                    </div>
                  ))
                : featuredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onAddToCart={handleAddToCart}
                      onToggleWishlist={toggleWishlist}
                      isWishlisted={wishlist.includes(product.id)}
                      onQuickView={() => navigate(`/product/${product.id}`)}
                    />
                  ))}
            </div>
          </StaggerChildren>
        </section>
      </ScrollReveal>

      {/* Promo Banner */}
      <ScrollReveal>
        <section className="promo-banner" id="promo-banner">
          <div className="promo-banner__content">
            <span className="promo-banner__kicker">LIMITED TIME OFFER</span>
            <h2 className="promo-banner__title">Up to 40% Off New Season Styles</h2>
            <p className="promo-banner__desc">Discover exclusive deals on our latest collection. Limited stock available.</p>
            <Link to="/shop" className="btn btn--accent btn--lg">Shop the Sale</Link>
          </div>
          <div className="promo-banner__visual" />
        </section>
      </ScrollReveal>

      {/* Newsletter */}
      <ScrollReveal>
        <section className="newsletter" id="newsletter-section">
          <div className="newsletter__content glass-card">
            <h2 className="newsletter__title">Stay in the Loop</h2>
            <p className="newsletter__desc">Subscribe for exclusive drops, early access & style tips.</p>
            <form className="newsletter__form" onSubmit={(e) => e.preventDefault()}>
              <input type="email" placeholder="Enter your email" className="newsletter__input" aria-label="Email for newsletter" />
              <button type="submit" className="btn btn--accent">Subscribe</button>
            </form>
          </div>
        </section>
      </ScrollReveal>
    </>
  );
}
