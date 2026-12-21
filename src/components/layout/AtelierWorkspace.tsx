import React from 'react';

/** Persistent header height; the workspace fills the rest of the viewport. */
export const HEADER_HEIGHT_PX = 56;

interface AtelierWorkspaceProps {
  /** Exactly two children: [conversation panel (40%, left), canvas panel (60%, right)]. */
  children: [React.ReactNode, React.ReactNode];
  className?: string;
}

/**
 * Desktop/tablet layout (>768px): 40% conversation | 60% canvas, separated by a
 * 1px #E0E0E0 divider. Each panel scrolls independently. Spacing tightens on
 * tablet (<1024px) and opens up on desktop.
 */
export const AtelierWorkspace: React.FC<AtelierWorkspaceProps> = ({ children, className = '' }) => {
  const panels = React.Children.toArray(children);
  if (import.meta.env.DEV && panels.length !== 2) {
    console.warn(
      `AtelierWorkspace expects exactly 2 children (conversation, canvas); received ${panels.length}.`,
    );
  }
  const [conversation, canvas] = panels;

  return (
    <div
      data-testid="atelier-workspace"
      className={`flex flex-row w-full h-[calc(100vh-56px)] lg:h-[calc(100vh-64px)] overflow-hidden bg-charcoal ${className}`}
    >
      <section
        aria-label="Stylist conversation"
        data-testid="atelier-conversation-panel"
        className="w-[40%] shrink-0 min-w-0 h-full overflow-y-auto border-r border-burgundy-dark/30 p-md lg:p-lg"
      >
        {conversation}
      </section>
      <section
        aria-label="Look canvas"
        data-testid="atelier-canvas-panel"
        className="w-[60%] shrink-0 min-w-0 h-full overflow-y-auto bg-charcoal-medium p-md lg:p-xl"
      >
        {canvas}
      </section>
    </div>
  );
};

export default AtelierWorkspace;
