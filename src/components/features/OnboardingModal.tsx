import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { DisplayMd, BodyMd, BodySm } from '../common/Typography';

interface OnboardingModalProps {
  onComplete: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ onComplete }) => {
  const [step, setStep] = useState(0);
  const [preferences, setPreferences] = useState({
    aesthetic: '',
    occasions: [] as string[],
    budget: '',
    bodyType: '',
  });

  const steps = [
    {
      title: 'Welcome to LINGUISTICS',
      subtitle: 'Your personal AI styling studio',
      content: 'Tell me about your style so I can create better recommendations for you.',
    },
    {
      title: 'Your Aesthetic',
      subtitle: 'What\'s your style vibe?',
      options: ['Minimalist', 'Romantic', 'Edgy', 'Classic', 'Eclectic'],
      key: 'aesthetic',
    },
    {
      title: 'Styling Occasions',
      subtitle: 'What do you need most?',
      options: ['Work', 'Casual', 'Evening', 'Vacation', 'Gym'],
      key: 'occasions',
      multiple: true,
    },
    {
      title: 'Budget Range',
      subtitle: 'What\'s your typical spend?',
      options: ['Budget-friendly', 'Mid-range', 'Premium', 'Luxury'],
      key: 'budget',
    },
    {
      title: 'All Set!',
      subtitle: 'Let\'s start styling',
      content: 'You\'re ready to explore personalized recommendations based on your preferences.',
    },
  ];

  const currentStep = steps[step];
  const isLastStep = step === steps.length - 1;

  const handleOptionSelect = (option: string) => {
    if ('multiple' in currentStep && currentStep.multiple) {
      const key = currentStep.key as keyof typeof preferences;
      const current = preferences[key] as string[];
      setPreferences({
        ...preferences,
        [key]: current.includes(option)
          ? current.filter((o) => o !== option)
          : [...current, option],
      });
    } else {
      const key = currentStep.key as keyof typeof preferences;
      setPreferences({
        ...preferences,
        [key]: option,
      });
    }
  };

  const handleNext = () => {
    if (isLastStep) {
      localStorage.setItem('linguistics-preferences', JSON.stringify(preferences));
      onComplete();
    } else {
      setStep(step + 1);
    }
  };

  const canProceed =
    step === 0 ||
    (step === 1 && preferences.aesthetic) ||
    (step === 2 && preferences.occasions.length > 0) ||
    (step === 3 && preferences.budget) ||
    isLastStep;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="bg-ivory rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
        >
          {/* Header */}
          <div className="bg-burgundy text-ivory p-8">
            <DisplayMd>{currentStep.title}</DisplayMd>
            <BodyMd className="text-ivory/80 mt-2">{currentStep.subtitle}</BodyMd>
          </div>

          {/* Content */}
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ delay: 0.1 }}
            className="p-8 space-y-8"
          >
            {currentStep.content ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.15 }}
              >
                <BodyMd className="text-text-secondary">{currentStep.content}</BodyMd>
              </motion.div>
            ) : (
              'options' in currentStep && (
                <div className="grid grid-cols-2 gap-3">
                  {currentStep.options?.map((option, idx) => {
                    const isSelected =
                      'multiple' in currentStep && currentStep.multiple
                        ? (preferences[currentStep.key as keyof typeof preferences] as string[]).includes(option)
                        : preferences[currentStep.key as keyof typeof preferences] === option;

                    return (
                      <motion.button
                        key={option}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: idx * 0.05 }}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleOptionSelect(option)}
                        className={`px-4 py-3 rounded-lg font-medium text-sm transition ${
                          isSelected
                            ? 'bg-burgundy text-ivory shadow-md'
                            : 'bg-gray-100 text-text-primary hover:bg-gray-200'
                        }`}
                      >
                        {option}
                      </motion.button>
                    );
                  })}
                </div>
              )
            )}

            {/* Progress */}
            <div className="flex gap-1">
              {steps.map((_, idx) => (
                <motion.div
                  key={idx}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.2 + idx * 0.05 }}
                  className={`h-1 flex-1 rounded-full transition origin-left ${
                    idx < step ? 'bg-burgundy' : idx === step ? 'bg-burgundy/60' : 'bg-gray-200'
                  }`}
                />
              ))}
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              {step > 0 && (
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setStep(step - 1)}
                  className="flex-1 px-4 py-3 border border-gray-300 text-text-primary rounded-lg font-medium hover:bg-gray-50 transition"
                >
                  Back
                </motion.button>
              )}

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={handleNext}
                disabled={!canProceed}
                className="flex-1 px-4 py-3 bg-burgundy text-ivory rounded-lg font-medium hover:opacity-90 disabled:opacity-50 transition"
              >
                {isLastStep ? 'Start Styling' : 'Next'}
              </motion.button>
            </div>

            <BodySm className="text-center text-text-tertiary">
              Step {step + 1} of {steps.length}
            </BodySm>
          </motion.div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
