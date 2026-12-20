import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStylingStore } from '../../store/stylingStore';
import { products } from '../../data/products';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({ isOpen, onClose }) => {
  const { cart, removeFromCart, updateCartItem, clearCart } = useStylingStore();

  const cartItems = cart.map((item) => ({
    ...item,
    product: products.find((p) => p.id === item.productId),
  }));

  const subtotal = cartItems.reduce(
    (sum, item) => sum + ((item.product?.price || 0) * item.quantity),
    0
  );

  const shipping = subtotal > 150 ? 0 : 15;
  const tax = subtotal * 0.1;
  const total = subtotal + shipping + tax;

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-30"
          />
          <motion.div
            initial={{ opacity: 0, x: 400 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 400 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-ivory shadow-2xl z-40 overflow-y-auto flex flex-col"
          >
            {/* Header */}
            <div className="sticky top-0 bg-ivory border-b border-gray-200 p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl text-text-primary">Your Cart</h2>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose}
                  className="text-2xl text-text-secondary hover:text-text-primary"
                >
                  ✕
                </motion.button>
              </div>
              <p className="text-sm text-text-secondary mt-2">
                {cart.length} {cart.length === 1 ? 'item' : 'items'}
              </p>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {cartItems.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full flex items-center justify-center text-center"
                >
                  <div>
                    <p className="font-serif text-lg text-text-primary mb-2">
                      Your cart is empty
                    </p>
                    <p className="text-text-secondary">
                      Start adding items to get started
                    </p>
                  </div>
                </motion.div>
              ) : (
                cartItems.map((item, idx) => (
                  <motion.div
                    key={item.productId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="flex gap-4 pb-6 border-b border-gray-200"
                  >
                    {item.product && (
                      <>
                        <motion.img
                          src={item.product.image}
                          alt={item.product.name}
                          className="w-20 h-20 rounded-lg object-cover"
                        />
                        <div className="flex-1">
                          <h3 className="font-serif text-sm text-text-primary font-semibold">
                            {item.product.name}
                          </h3>
                          <p className="text-xs text-text-secondary">
                            {item.size} • {item.color}
                          </p>
                          <div className="flex items-center justify-between mt-3">
                            <span className="font-serif font-semibold text-text-primary">
                              ${(item.product.price * item.quantity).toFixed(2)}
                            </span>
                            <div className="flex items-center gap-2">
                              <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() =>
                                  updateCartItem(
                                    item.productId,
                                    Math.max(0, item.quantity - 1)
                                  )
                                }
                                className="w-6 h-6 border border-gray-200 rounded flex items-center justify-center text-xs hover:border-burgundy transition"
                              >
                                −
                              </motion.button>
                              <span className="text-xs font-semibold w-4 text-center">
                                {item.quantity}
                              </span>
                              <motion.button
                                whileHover={{ scale: 1.1 }}
                                whileTap={{ scale: 0.9 }}
                                onClick={() =>
                                  updateCartItem(item.productId, item.quantity + 1)
                                }
                                className="w-6 h-6 border border-gray-200 rounded flex items-center justify-center text-xs hover:border-burgundy transition"
                              >
                                +
                              </motion.button>
                            </div>
                          </div>
                          <motion.button
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => removeFromCart(item.productId)}
                            className="mt-2 text-xs text-burgundy hover:underline"
                          >
                            Remove
                          </motion.button>
                        </div>
                      </>
                    )}
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer */}
            {cartItems.length > 0 && (
              <motion.div className="border-t border-gray-200 p-6 space-y-4">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between text-text-secondary">
                    <span>Subtotal</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-text-secondary">
                    <span>Shipping</span>
                    <span>
                      {shipping === 0 ? (
                        <span className="text-burgundy font-semibold">FREE</span>
                      ) : (
                        `$${shipping.toFixed(2)}`
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between text-text-secondary">
                    <span>Tax</span>
                    <span>${tax.toFixed(2)}</span>
                  </div>
                  <div className="border-t border-gray-200 pt-3 flex justify-between font-serif text-lg font-semibold text-text-primary">
                    <span>Total</span>
                    <span>${total.toFixed(2)}</span>
                  </div>
                </div>

                {shipping === 0 && subtotal > 0 && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-xs text-burgundy font-semibold"
                  >
                    ✓ Free shipping on orders over $150!
                  </motion.p>
                )}

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-3 bg-burgundy text-ivory rounded-lg font-semibold"
                >
                  Checkout
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => clearCart()}
                  className="w-full py-3 border border-gray-200 text-text-primary rounded-lg font-semibold hover:border-burgundy transition"
                >
                  Clear Cart
                </motion.button>
              </motion.div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
