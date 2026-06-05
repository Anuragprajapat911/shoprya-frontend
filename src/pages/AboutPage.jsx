import React from 'react';
import PageHead from '../components/seo/PageHead';
import ScrollReveal from '../components/effects/ScrollReveal';

export default function AboutPage() {
  return (
    <div className="about-page container section-spacing anim-fade-in">
      <PageHead title="About Us" description="Learn about Shopyra Contemporary Fashion House. Our heritage, tailoring standards, and commitment to luxury fashion." />
      
      <ScrollReveal>
        <section className="about-hero">
          <div>
            <p className="about-kicker">OUR HERITAGE</p>
            <h2>Defining Contemporary Luxury for the Modern Individual</h2>
            <p>
              Founded with the vision to blend classic tailoring styles with effortless urban silhouettes, Shopyra stands at the intersection of quality craftsmanship and contemporary design. We curate seasonless wardrobes built with high-quality fabrics, sustainable manufacturing processes, and meticulous attention to detail.
            </p>
          </div>
          <div className="about-brand-card">
            <img src="/favicon.svg" alt="Shopyra Icon" style={{ opacity: 0.85, width: '118px', height: '118px' }} />
            <strong>S H O P Y R A</strong>
            <span>EST. 2026</span>
          </div>
        </section>
      </ScrollReveal>

      <ScrollReveal>
        <section className="section-spacing-sm">
          <div className="section-header">
            <h2 className="section-title">Core Brand Pillars</h2>
            <p className="section-subtitle">What defines our process and garments</p>
          </div>
          <div className="about-service-grid">
            <article>
              <strong>✨ Premium Fabrics</strong>
              <p>We source long-staple organic cottons, heavy-duty denims, and premium linen blends designed to last years.</p>
            </article>
            <article>
              <strong>🧵 Perfect Fit</strong>
              <p>Our patterns are meticulously calibrated through countless mockups to strike the perfect structural drape.</p>
            </article>
            <article>
              <strong>🌏 Zero Waste</strong>
              <p>We run limited-quantity batch productions based on live sales demand to completely avoid apparel landfill waste.</p>
            </article>
            <article>
              <strong>⚡ Instant Delivery</strong>
              <p>Fully connected backend systems and local logistics ensure order dispatches within 24 hours of checkout.</p>
            </article>
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
}
