import React from 'react';
import { motion } from 'framer-motion';

export const BrandStory: React.FC = () => {
  return (
    <motion.section
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
      className="py-24 bg-burgundy text-ivory"
    >
      <div className="max-w-4xl mx-auto px-4 md:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="text-center"
        >
          <h2 className="font-serif text-5xl mb-6">About LINGUISTICS</h2>
          <p className="font-sans text-lg leading-relaxed opacity-90">
            LINGUISTICS is a premium fashion platform designed for the modern stylist who values authenticity, quality, and intelligent guidance. We believe personal style is a conversation—not a prescription.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.6 }}
          className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {[
            {
              title: 'Curated Quality',
              desc: 'Every piece is hand-selected for quality, design, and longevity.',
            },
            {
              title: 'AI-Powered Guidance',
              desc: 'Get personalized styling recommendations through natural conversation.',
            },
            {
              title: 'Sustainable Fashion',
              desc: 'We prioritize ethical production and sustainable materials.',
            },
          ].map((item, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + idx * 0.1, duration: 0.5 }}
              className="text-center"
            >
              <h3 className="font-serif text-xl mb-3">{item.title}</h3>
              <p className="font-sans opacity-80">{item.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </motion.section>
  );
};
