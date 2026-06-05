import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { useToast } from '../contexts/ToastContext';
import PageHead from '../components/seo/PageHead';
import Button from '../components/ui/Button';
import Skeleton from '../components/ui/Skeleton';
import SearchBar from '../components/search/SearchBar';
import ProductCard from '../components/product/ProductCard';
import ProductQuickView from '../components/product/ProductQuickView';
import { money, asArray } from '../utils/helpers';

const HERO_SLIDES = [
  {
    image: 'https://images.unsplash.com/photo-1464863979621-258859e62245?auto=format&fit=crop&w=1800&q=80',
    title: 'Minimal silhouettes for a modern wardrobe.',
    subtitle: 'Shop elevated essentials curated from your live catalog and ready for instant checkout.',
  },
  {
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1800&q=80',
    title: 'Classic tailoring with effortless edge.',
    subtitle: 'Premium edits designed for everyday luxury and seasonal layering.',
  },
  {
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1800&q=80',
    title: 'Timeless pieces. Fresh styling.',
    subtitle: 'Discover statement-ready looks with clean forms and refined texture.',
  },
];

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=1200&q=80';

export default function ShopPage() {
  const { api, isLoggedIn } = useAuth();
  const { addToCart, cart } = useCart();
  const { wishlist, toggleWishlist } = useWishlist();
  const { success, error } = useToast();

  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get('q') || '';
  const categoryIdParam = searchParams.get('categoryId') || '';

  // Local Page Swaps & Catalog Lists
  const [activeSlide, setActiveSlide] = useState(0);
  const [categories, setCategories] = useState([]);
  const [productsPage, setProductsPage] = useState({ content: [], number: 0, totalPages: 0 });
  const [isProductsLoading, setIsProductsLoading] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);

  // Filters State
  const [productFilter, setProductFilter] = useState({
    page: 0,
    size: 12,
    sortBy: 'createdAt',
    sortDir: 'desc',
    q: qParam,
    categoryId: categoryIdParam,
  });

  const changeFilter = (patch) => setProductFilter((prev) => ({ ...prev, ...patch }));

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.categories.list();
      setCategories(asArray(res?.data));
    } catch {
      /* fail silently */
    }
  }, [api.categories]);

  const fetchProducts = useCallback(async (overrides = {}) => {
    const next = { ...productFilter, ...overrides };
    setIsProductsLoading(true);
    try {
      let res;
      if (next.q) {
        res = await api.products.search({ q: next.q, page: next.page, size: next.size });
      } else if (next.categoryId) {
        res = await api.products.getByCategory(next.categoryId, { page: next.page, size: next.size });
      } else {
        res = await api.products.list({ page: next.page, size: next.size, sortBy: next.sortBy, sortDir: next.sortDir });
      }
      setProductFilter(next);
      setProductsPage(res.data || { content: [], number: 0, totalPages: 0 });
    } catch {
      error('Failed to load products.');
    } finally {
      setIsProductsLoading(false);
    }
  }, [api.products, productFilter, error]);

  // Initial Boot
  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Sync with URL query parameters
  useEffect(() => {
    setProductFilter((prev) => ({
      ...prev,
      q: qParam,
      categoryId: categoryIdParam,
      page: 0,
    }));
    fetchProducts({ q: qParam, categoryId: categoryIdParam, page: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qParam, categoryIdParam]);

  // Slide Transitions
  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  // Search Auto-suggestions Debounce
  useEffect(() => {
    const query = String(productFilter.q || '').trim();
    if (query.length < 2) {
      setSearchSuggestions([]);
      setSuggestionsLoading(false);
      return;
    }

    const timer = window.setTimeout(async () => {
      try {
        setSuggestionsLoading(true);
        const res = await api.products.search({ q: query, page: 0, size: 5 });
        setSearchSuggestions(res.data?.content || []);
      } catch {
        setSearchSuggestions([]);
      } finally {
        setSuggestionsLoading(false);
      }
    }, 250);

    return () => window.clearTimeout(timer);
  }, [api.products, productFilter.q]);

  // Actions
  const handleAddToCart = async (productId) => {
    if (!isLoggedIn) {
      error('Please login to buy items.');
      return;
    }
    try {
      await addToCart(productId, 1);
      success('Added to bag.');
    } catch (err) {
      error(err.message || 'Failed to add item to bag.');
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchParams({ q: productFilter.q });
  };

  const handleSelectSuggestion = (item) => {
    setSearchParams({ q: item.name });
    setSearchSuggestions([]);
  };

  const handleApplyFilters = () => {
    const params = {};
    if (productFilter.q) params.q = productFilter.q;
    if (productFilter.categoryId) params.categoryId = productFilter.categoryId;
    if (productFilter.sortBy) params.sortBy = productFilter.sortBy;
    if (productFilter.sortDir) params.sortDir = productFilter.sortDir;
    setSearchParams(params);
  };

  const visibleProducts = productsPage?.content || [];

  return (
    <div className="anim-fade-in">
      <PageHead title="Shop Collection" description="Explore our catalog of premium contemporary clothing designs. Elevate your season wardrobe." />
      
      {/* Hero Section */}
      <section className="lux-hero panel">
        <div className="classic-slider">
          {HERO_SLIDES.map((slide, index) => (
            <div
              key={slide.image}
              className={index === activeSlide ? 'classic-slide active' : 'classic-slide'}
              style={{ backgroundImage: `url(${slide.image})` }}
            >
              <div className="lux-hero-overlay">
                <p>SHOPYRA LUXE EDIT</p>
                <h2>{slide.title}</h2>
                <span>{slide.subtitle}</span>
                <div className="hero-actions">
                  <Button onClick={() => fetchProducts({ page: 0 })}>
                    Shop Collection
                  </Button>
                  <Button variant="ghost" onClick={() => fetchProducts({ sortBy: 'createdAt', sortDir: 'desc', page: 0 })}>
                    New Arrivals
                  </Button>
                </div>
              </div>
            </div>
          ))}

          <button
            type="button"
            className="classic-arrow left"
            onClick={() => setActiveSlide((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
            aria-label="Previous slide"
          >
            ‹
          </button>
          <button
            type="button"
            className="classic-arrow right"
            onClick={() => setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length)}
            aria-label="Next slide"
          >
            ›
          </button>

          <div className="classic-dots">
            {HERO_SLIDES.map((_, index) => (
              <button
                key={`hero-dot-${index}`}
                type="button"
                className={index === activeSlide ? 'classic-dot active' : 'classic-dot'}
                onClick={() => setActiveSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Stats Band */}
      <section className="panel stats-band">
        <article>
          <strong>{productsPage.totalElements || visibleProducts.length}</strong>
          <span>Total Products</span>
        </article>
        <article>
          <strong>{categories.length}</strong>
          <span>Categories</span>
        </article>
        <article>
          <strong>{cart?.itemCount || 0}</strong>
          <span>Bag Items</span>
        </article>
        <article>
          <strong>{wishlist.length}</strong>
          <span>Wishlist Items</span>
        </article>
      </section>

      {/* Shop Layout */}
      <section className="shop-layout">
        <aside className="panel filters-panel">
          <h3>Refine</h3>
          <SearchBar
            value={productFilter.q}
            suggestions={searchSuggestions}
            loading={suggestionsLoading}
            onChange={(val) => changeFilter({ q: val, page: 0 })}
            onSubmit={handleSearchSubmit}
            onSelectSuggestion={handleSelectSuggestion}
          />

          <div className="field">
            <label className="text-label" htmlFor="filter-category">Category</label>
            <select
              id="filter-category"
              value={productFilter.categoryId}
              onChange={(e) => changeFilter({ categoryId: e.target.value, page: 0 })}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="text-label" htmlFor="filter-sort">Sort by</label>
            <select
              id="filter-sort"
              value={productFilter.sortBy}
              onChange={(e) => changeFilter({ sortBy: e.target.value })}
            >
              <option value="createdAt">Newest</option>
              <option value="price">Price</option>
              <option value="name">Name</option>
            </select>
          </div>

          <div className="field">
            <label className="text-label" htmlFor="filter-dir">Direction</label>
            <select
              id="filter-dir"
              value={productFilter.sortDir}
              onChange={(e) => changeFilter({ sortDir: e.target.value })}
            >
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </div>

          <Button onClick={handleApplyFilters}>Apply Filters</Button>
        </aside>

        <div className="products-wrap">
          {/* Category Chip Rail */}
          <div className="category-rail">
            <button
              type="button"
              className={!productFilter.categoryId ? 'active-chip' : ''}
              onClick={() => {
                setSearchParams({});
              }}
            >
              All Collection
            </button>
            {categories.map((cat) => (
              <button
                type="button"
                key={cat.id}
                className={String(productFilter.categoryId) === String(cat.id) ? 'active-chip' : ''}
                onClick={() => {
                  setSearchParams({ categoryId: String(cat.id) });
                }}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Product Cards Grid */}
          <div className="products-grid">
            {isProductsLoading && (
              <>
                <Skeleton className="product-skeleton" />
                <Skeleton className="product-skeleton" />
                <Skeleton className="product-skeleton" />
                <Skeleton className="product-skeleton" />
              </>
            )}

            {!isProductsLoading && visibleProducts.length === 0 && (
              <p className="muted" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '3rem' }}>
                No products found matching your active filters.
              </p>
            )}

            {!isProductsLoading &&
              visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={{ ...product, imageUrl: product.imageUrl || product.images?.[0] || FALLBACK_IMAGE }}
                  isLoggedIn={isLoggedIn}
                  money={money}
                  isWishlisted={wishlist.includes(product.id)}
                  onAddToCart={handleAddToCart}
                  onToggleWishlist={toggleWishlist}
                  onQuickView={setQuickViewProduct}
                />
              ))}
          </div>

          {/* Pagination */}
          {productsPage.totalPages > 1 && (
            <div className="pager" style={{ marginTop: '2rem' }}>
              <Button
                variant="ghost"
                disabled={productFilter.page <= 0}
                onClick={() => fetchProducts({ page: productFilter.page - 1 })}
              >
                Prev
              </Button>
              <p>
                Page {productFilter.page + 1} / {productsPage.totalPages}
              </p>
              <Button
                variant="ghost"
                disabled={productFilter.page >= productsPage.totalPages - 1}
                onClick={() => fetchProducts({ page: productFilter.page + 1 })}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </section>

      {/* Quick View Modal Overlay */}
      <ProductQuickView
        open={Boolean(quickViewProduct)}
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleAddToCart}
        money={money}
        isLoggedIn={isLoggedIn}
      />
    </div>
  );
}
