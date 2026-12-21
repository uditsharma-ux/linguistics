export type AtelierTab = 'stylist' | 'canvas';

export const ATELIER_TABS: ReadonlyArray<{ id: AtelierTab; label: string }> = [
  { id: 'stylist', label: 'Stylist' },
  { id: 'canvas', label: 'Look Canvas' },
];

export const tabId = (tab: AtelierTab): string => `atelier-tab-${tab}`;
export const panelId = (tab: AtelierTab): string => `atelier-panel-${tab}`;
