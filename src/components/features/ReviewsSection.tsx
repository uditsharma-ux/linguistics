import React from 'react';
import { motion } from 'framer-motion';

const reviews = [
  {
    id: 1,
    name: 'Sarah M.',
    rating: 5,
    text: 'The quality is exceptional. Worth every penny!',
    verified: true,
  },
  {
    id: 2,
    name: 'Jessica L.',
    rating: 5,
    text: 'Perfect fit and the fabric is so luxurious. Already ordered again.',
    verified: true,
  },
  {
    id: 3,
    name: 'Emma K.',
    rating: 4,
    text: 'Beautiful pieces. Customer service was helpful with sizing.',
    verified: true,
  },
];

export const ReviewsSection: React.FC = () => {
  return (
    <motion.section
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="py-24 bg-gray-50"
    >
      <div className="max-w-7xl mx-auto px-4 md:px-8">
        <motion.div className="text-center mb-16">
          <h2 className="font-serif text-4xl text-text-primary mb-4">
            Customer Testimonials
          </h2>
          <p className="font-sans text-text-secondary">
            Loved by fashion enthusiasts worldwide
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {reviews.map((review, idx) => (
            <motion.div
              key={review.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1, duration: 0.5 }}
              className="bg-white p-8 rounded-lg shadow-sm border border-gray-200"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="font-serif font-semibold text-text-primary">
                    {review.name}
                  </p>
                  {review.verified && (
                    <p className="text-xs text-text-secondary">Verified Purchase</p>
                  )}
                </div>
                {review.verified && (
                  <span className="text-burgundy text-sm font-bold">✓</span>
                )}
              </div>

              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <span
                    key={i}
                    className={`text-lg ${
                      i < review.rating ? 'text-burgundy' : 'text-gray-300'
                    }`}
                  >
                    ★
                  </span>
                ))}
              </div>

              <p className="text-text-secondary leading-relaxed">
                "{review.text}"
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.section>
  );
};
