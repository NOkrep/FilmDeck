// PREFERENCES: only the values, so every part can read them. They stay in RAM and reach only the panel's other frame;
// never added to diagnostics. ui/accessibility applies them to the panel.
export const hudAccessibility = {
  keepVisible: false, textScale: 100, highContrast: false,
  reduceMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
};
// The user's layout choice (user decision, 14 Nov): the toolbar is the default; 'classic' is Easy-read.
export let hudLayout = 'toolbar';
export function chooseHudLayout(layout) { hudLayout = layout === 'toolbar' ? 'toolbar' : 'classic'; }
// The open section of each layout. An embedded player has two panels, one on the page and one in fullscreen, and both
// open the same section.
export let toolbarGroup = 'player', panelTab = 'player';
export function chooseToolbarGroup(id) { toolbarGroup = id; }
export function choosePanelTab(id) { panelTab = id; }
// Compact toolbar state that lower floors read as well (see COMPACT TOOLBAR).
export let toolbarShown = false;
export function setToolbarShown(show) { toolbarShown = show; }
export let hotkeysEnabled = true;
// Only stores the value; setHotkeysEnabled in ui/switches also tells the user and the other frame.
export function setHotkeysValue(on) { hotkeysEnabled = on; }
