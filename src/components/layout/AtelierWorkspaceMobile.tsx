import React from 'react';
import { MobileTabBar } from './MobileTabBar';
import { ATELIER_TABS, panelId, tabId, type AtelierTab } from './atelierTabs';

interface AtelierWorkspaceMobileProps {
  activeTab: AtelierTab;
  onTabChange: (tab: AtelierTab) => void;
  conversationPanel: React.ReactNode;
  canvasPanel: React.ReactNode;
  className?: string;
}

/**
 * Mobile layout (≤768px): tab bar (Stylist / Look Canvas) above a single
 * full-height scrollable column. Both panels stay mounted; the inactive one is
 * `hidden`, so component state (scroll, inputs, chat) survives tab switches.
 */
export const AtelierWorkspaceMobile: React.FC<AtelierWorkspaceMobileProps> = ({
  activeTab,
  onTabChange,
  conversationPanel,
  canvasPanel,
  className = '',
}) => {
  const content: Record<AtelierTab, React.ReactNode> = {
    stylist: conversationPanel,
    canvas: canvasPanel,
  };

  return (
    <div
      data-testid="atelier-workspace-mobile"
      className={`flex flex-col w-full h-[calc(100vh-56px)] overflow-hidden bg-ivory ${className}`}
    >
      <MobileTabBar activeTab={activeTab} onTabChange={onTabChange} />
      {ATELIER_TABS.map(({ id }) => (
        <div
          key={id}
          role="tabpanel"
          id={panelId(id)}
          aria-labelledby={tabId(id)}
          hidden={id !== activeTab}
          tabIndex={0}
          className={`flex-1 min-h-0 overflow-y-auto px-md py-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-burgundy ${
            id === 'canvas' ? 'bg-white' : 'bg-ivory'
          }`}
        >
          {content[id]}
        </div>
      ))}
    </div>
  );
};

export default AtelierWorkspaceMobile;
