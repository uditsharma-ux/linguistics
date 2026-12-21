import React, { useRef } from 'react';
import { ATELIER_TABS, panelId, tabId, type AtelierTab } from './atelierTabs';

export type { AtelierTab };

interface MobileTabBarProps {
  activeTab: AtelierTab;
  onTabChange: (tab: AtelierTab) => void;
  className?: string;
}

/**
 * WAI-ARIA tablist (automatic activation). Roving tabindex: only the active
 * tab is in the Tab order; ArrowLeft/ArrowRight/Home/End move between tabs,
 * activate them, and move focus to the newly active tab.
 */
export const MobileTabBar: React.FC<MobileTabBarProps> = ({
  activeTab,
  onTabChange,
  className = '',
}) => {
  const tabRefs = useRef<Record<AtelierTab, HTMLButtonElement | null>>({
    stylist: null,
    canvas: null,
  });

  const selectAndFocus = (tab: AtelierTab) => {
    onTabChange(tab);
    tabRefs.current[tab]?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const index = ATELIER_TABS.findIndex((t) => t.id === activeTab);
    const last = ATELIER_TABS.length - 1;
    let next: number | null = null;

    switch (event.key) {
      case 'ArrowRight':
        next = index === last ? 0 : index + 1;
        break;
      case 'ArrowLeft':
        next = index === 0 ? last : index - 1;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = last;
        break;
      default:
        return;
    }

    event.preventDefault();
    selectAndFocus(ATELIER_TABS[next].id);
  };

  return (
    <div
      role="tablist"
      aria-label="Atelier workspace"
      aria-orientation="horizontal"
      className={`flex shrink-0 border-b border-border-light bg-ivory ${className}`}
    >
      {ATELIER_TABS.map(({ id, label }) => {
        const selected = id === activeTab;
        return (
          <button
            key={id}
            ref={(el) => {
              tabRefs.current[id] = el;
            }}
            type="button"
            role="tab"
            id={tabId(id)}
            aria-selected={selected}
            aria-controls={panelId(id)}
            tabIndex={selected ? 0 : -1}
            onClick={() => onTabChange(id)}
            onKeyDown={handleKeyDown}
            className={[
              'flex-1 -mb-px min-h-[44px] px-md py-sm text-label font-body uppercase',
              'border-b-2 transition-colors duration-fast ease-out',
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-burgundy',
              selected
                ? 'border-burgundy text-burgundy'
                : 'border-transparent text-text-secondary hover:text-charcoal hover:bg-bg-hover',
            ].join(' ')}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
};

export default MobileTabBar;
