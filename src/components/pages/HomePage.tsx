import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { ProductGrid } from '../features/ProductGrid';
import { FloatingChatBot } from '../features/FloatingChatBot';
import { ProductDetailModal } from '../features/ProductDetailModal';
import { CartDrawer } from '../features/CartDrawer';
import { SearchBar } from '../features/SearchBar';
import { BrandStory } from '../features/BrandStory';
import { ReviewsSection } from '../features/ReviewsSection';
import { useStylingStore } from '../../store/stylingStore';
import { products } from '../../data/products';

export const HomePage: React.FC = () => {
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { cart } = useStylingStore();
  const selectedProduct = selectedProductId ? products.find((p) => p.id === selectedProductId) : null;

  return (
    <div className="bg-ivory min-h-screen">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="sticky top-0 z-30 bg-white border-b border-gray-200"
      >
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 flex items-center justify-between">
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="font-serif text-3xl font-bold text-burgundy tracking-tight"
          >
            LINGUISTICS
          </motion.div>
          <div className="hidden md:flex gap-8 items-center">
            <button className="font-sans text-sm text-text-secondary hover:text-text-primary transition">
              New Arrivals
            </button>
            <button className="font-sans text-sm text-text-secondary hover:text-text-primary transition">
              Collections
            </button>
            <button className="font-sans text-sm text-text-secondary hover:text-text-primary transition">
              About
            </button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setIsCartOpen(true)}
              className="relative px-6 py-2 bg-burgundy text-ivory rounded-sm font-sans text-sm font-semibold"
            >
              Cart
              {cart.length > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-2 -right-2 w-5 h-5 bg-gold text-burgundy rounded-full flex items-center justify-center text-xs font-bold"
                >
                  {cart.length}
                </motion.span>
              )}
            </motion.button>
          </div>
        </div>
      </motion.header>

      {/* Hero Banner */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="bg-gradient-to-br from-burgundy to-burgundy/80 text-ivory py-16 md:py-24"
      >
        <div className="max-w-7xl mx-auto px-4 md:px-8 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="font-serif text-4xl md:text-5xl mb-4"
          >
            Curated Fashion for Every Mood
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.6 }}
            className="font-sans text-lg opacity-90"
          >
            Discover timeless pieces. Get AI-powered styling advice. Express yourself.
          </motion.p>
        </div>
      </motion.div>

      {/* Products Section */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.6 }}
        className="max-w-7xl mx-auto px-4 md:px-8 py-16 md:py-24"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="font-serif text-3xl md:text-4xl text-text-primary mb-4">
            Explore Our Collection
          </h2>
          <p className="font-sans text-text-secondary max-w-2xl mx-auto">
            Browse our carefully selected pieces and use the AI stylist chat for personalized recommendations.
          </p>
        </motion.div>

        <SearchBar />
        <ProductGrid onSelectProduct={setSelectedProductId} />
      </motion.div>

      {/* Brand Story */}
      <BrandStory />

      {/* Reviews Section */}
      <ReviewsSection />

      {/* Modals and Drawers */}
      <ProductDetailModal
        product={selectedProduct || null}
        isOpen={selectedProductId !== null}
        onClose={() => setSelectedProductId(null)}
      />
      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />

      {/* Floating Chatbot */}
      <FloatingChatBot />

      {/* Footer */}
      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="bg-text-primary text-ivory py-12 border-t border-gray-200"
      >
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div>
              <h4 className="font-serif text-lg mb-4">LINGUISTICS</h4>
              <p className="font-sans text-sm opacity-70">
                Your AI-powered personal fashion stylist.
              </p>
            </div>
            <div>
              <h5 className="font-serif text-sm font-bold mb-4 uppercase">Shop</h5>
              <ul className="space-y-2 font-sans text-sm opacity-70">
                <li>
                  <a href="#" className="hover:opacity-100 transition">
                    New Arrivals
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:opacity-100 transition">
                    Collections
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:opacity-100 transition">
                    Sale
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h5 className="font-serif text-sm font-bold mb-4 uppercase">Help</h5>
              <ul className="space-y-2 font-sans text-sm opacity-70">
                <li>
                  <a href="#" className="hover:opacity-100 transition">
                    Contact Us
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:opacity-100 transition">
                    FAQ
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:opacity-100 transition">
                    Shipping
                  </a>
                </li>
              </ul>
            </div>
            <div>
              <h5 className="font-serif text-sm font-bold mb-4 uppercase">Connect</h5>
              <ul className="space-y-2 font-sans text-sm opacity-70">
                <li>
                  <a href="#" className="hover:opacity-100 transition">
                    Instagram
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:opacity-100 transition">
                    Twitter
                  </a>
                </li>
                <li>
                  <a href="#" className="hover:opacity-100 transition">
                    LinkedIn
                  </a>
                </li>
              </ul>
            </div>
          </div>
          <div className="border-t border-opacity-20 border-ivory pt-8 text-center text-sm opacity-60">
            <p>&copy; 2026 LINGUISTICS. All rights reserved.</p>
          </div>
        </div>
      </motion.footer>
    </div>
  );
};
