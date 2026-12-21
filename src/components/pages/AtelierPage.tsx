import React, { useState } from 'react';
import { AtelierWorkspace } from '../layout/AtelierWorkspace';
import { AtelierWorkspaceMobile } from '../layout/AtelierWorkspaceMobile';
import { ConversationPanel } from '../features/ConversationPanel';
import { InputComposer } from '../features/InputComposer';
import { OutfitCanvas } from '../features/OutfitCanvas';
import { WardrobeGrid } from '../features/WardrobeGrid';
import { ImageUploadZone } from '../features/ImageUploadZone';
import { useMediaQuery, MOBILE_QUERY } from '../../hooks/useMediaQuery';
import { useAtelierStore } from '../../store/atelierStore';

type CanvasView = 'looks' | 'wardrobe';

const VIEWS: ReadonlyArray<{ id: CanvasView; label: string }> = [
  { id: 'looks', label: 'Looks' },
  { id: 'wardrobe', label: 'Wardrobe' },
];

/** Canvas column content: look canvas / wardrobe toggle plus the image upload zone. */
const CanvasContent: React.FC = () => {
  const [view, setView] = useState<CanvasView>('looks');

  return (
    <div className="flex flex-col gap-md">
      <div role="group" aria-label="Canvas view" className="flex gap-sm">
        {VIEWS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={view === id}
            onClick={() => setView(id)}
            className={[
              'min-h-[44px] px-md text-label font-body uppercase border-b-2 transition-colors duration-fast',
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy',
              view === id
                ? 'border-burgundy text-burgundy'
                : 'border-transparent text-text-secondary hover:text-charcoal',
            ].join(' ')}
          >
            {label}
          </button>
        ))}
      </div>
      {view === 'looks' ? <OutfitCanvas /> : <WardrobeGrid />}
      <ImageUploadZone />
    </div>
  );
};

/**
 * Main atelier workspace. ≥769px: 40/60 conversation | canvas split.
 * ≤768px: tabbed Stylist / Look Canvas layout (active tab lives in the store,
 * so it survives resizes and reloads). ConversationPanel already embeds the
 * InputComposer; on mobile the canvas tab gets its own composer so input is
 * reachable from both tabs.
 */
export const AtelierPage: React.FC = () => {
  const isMobile = useMediaQuery(MOBILE_QUERY);
  const activeTab = useAtelierStore((s) => s.activeTab);
  const setActiveTab = useAtelierStore((s) => s.setActiveTab);

  return (
    <main role="main" data-testid="atelier-page" className="min-h-screen bg-ivory">
      {isMobile ? (
        <AtelierWorkspaceMobile
          activeTab={activeTab}
          onTabChange={setActiveTab}
          conversationPanel={<ConversationPanel />}
          canvasPanel={
            <div className="flex flex-col gap-md">
              <CanvasContent />
              <InputComposer />
            </div>
          }
        />
      ) : (
        <AtelierWorkspace>
          <ConversationPanel />
          <CanvasContent />
        </AtelierWorkspace>
      )}
    </main>
  );
};

export default AtelierPage;
