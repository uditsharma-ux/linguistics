import React from 'react';
import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { useNavigate } from 'react-router-dom';
import { HeroSection } from '../sections/HeroSection';
import { ValuePropsSection } from '../sections/ValuePropsSection';
import { useStylingStore } from '../../store/stylingStore';

/** Destination of every "Enter Studio" CTA (routing finalised in Task 3.3). */
export const STUDIO_PATH = '/atelier';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const reduceMotion = usePrefersReducedMotion();
  const { setUploadedImage, setOccasion, setCurrentPrompt } = useStylingStore();

  const enterStudio = async (context?: { uploadedImage?: File; occasion?: string; prompt?: string }) => {
    if (context?.uploadedImage) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        setUploadedImage(dataUrl);
      };
      reader.readAsDataURL(context.uploadedImage);
    }
    if (context?.occasion) {
      setOccasion(context.occasion);
    }
    if (context?.prompt) {
      setCurrentPrompt(context.prompt);
    }
    navigate(STUDIO_PATH);
  };

  return (
    <div className="min-h-screen bg-charcoal text-ivory">
      <main role="main">
        <HeroSection onEnterStudio={enterStudio} />
        <ValuePropsSection />

        <motion.section
          aria-labelledby="footer-cta-heading"
          data-testid="footer-cta"
          data-motion={reduceMotion ? 'none' : 'scale'}
          initial={reduceMotion ? false : { opacity: 0, scale: 0.96 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="bg-burgundy-dark px-6 py-16 text-center md:py-24"
        >
          <h2
            id="footer-cta-heading"
            className="font-display text-[32px] font-medium text-ivory md:text-[40px]"
          >
            Ready to elevate your style?
          </h2>
          <button
            type="button"
            onClick={() => enterStudio()}
            className="mt-8 min-h-[48px] border border-ivory/40 bg-burgundy px-10 font-body text-[11px] font-semibold uppercase tracking-[0.08em] text-ivory transition-[background-color,transform] duration-150 hover:-translate-y-1 hover:bg-charcoal motion-reduce:transition-none motion-reduce:hover:translate-y-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivory"
          >
            Enter Studio
          </button>
        </motion.section>
      </main>

      <footer className="border-t border-ivory/15 bg-charcoal px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 font-body text-sm text-ivory/80 md:flex-row">
          <p>&copy; 2026 LINGUISTICS. All rights reserved.</p>
          <nav aria-label="Footer">
            <ul className="flex gap-6">
              <li>
                <a href="#" className="hover:text-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-ivory">
                  Privacy
                </a>
              </li>
              <li>
                <a href="#" className="hover:text-ivory focus-visible:outline focus-visible:outline-2 focus-visible:outline-ivory">
                  Contact
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default HomePage;
