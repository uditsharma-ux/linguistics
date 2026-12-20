import React, { useState } from 'react';
import { WorkspaceLayout } from '../layout/WorkspaceLayout';
import { StylingConversationPanel } from '../features/StylingConversationPanel';
import { RecommendationsPanel } from '../features/RecommendationsPanel';
import { OnboardingModal } from '../features/OnboardingModal';
import { useStylingStore } from '../../store/stylingStore';

export const AIWorkspacePage: React.FC = () => {
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const { messages, isLoading } = useStylingStore();

  // Show onboarding on first visit
  React.useEffect(() => {
    const hasOnboarded = localStorage.getItem('linguistics-onboarded');
    if (!hasOnboarded && messages.length === 0) {
      setShowOnboarding(true);
    }
  }, []);

  return (
    <>
      <WorkspaceLayout
        conversation={
          <StylingConversationPanel
            onRecommendationsUpdate={setRecommendations}
          />
        }
        recommendations={
          <RecommendationsPanel items={recommendations} isLoading={isLoading} />
        }
      />

      {showOnboarding && (
        <OnboardingModal
          onComplete={() => {
            localStorage.setItem('linguistics-onboarded', 'true');
            setShowOnboarding(false);
          }}
        />
      )}
    </>
  );
};
