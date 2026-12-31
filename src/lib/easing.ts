import BezierEasing from 'bezier-easing';

/**
 * Custom crisp cubic-bezier easing definitions powered by bezier-easing.
 * Used for tab switcher transitions, drawers, bottom sheets, and omnibox focus.
 */
export const BEZIER_CURVES = {
  chromePanel: [0.2, 0.0, 0.0, 1.0] as [number, number, number, number],
  tabSwitcher: [0.22, 1.0, 0.36, 1.0] as [number, number, number, number],
  bottomSheet: [0.16, 1.0, 0.3, 1.0] as [number, number, number, number],
  omniboxFocus: [0.25, 0.1, 0.25, 1.0] as [number, number, number, number],
};

export const chromePanelEase = BezierEasing(...BEZIER_CURVES.chromePanel);
export const tabSwitcherEase = BezierEasing(...BEZIER_CURVES.tabSwitcher);
export const bottomSheetEase = BezierEasing(...BEZIER_CURVES.bottomSheet);
export const omniboxFocusEase = BezierEasing(...BEZIER_CURVES.omniboxFocus);

export const MOTION_TRANSITIONS = {
  panel: {
    duration: 0.24,
    ease: BEZIER_CURVES.chromePanel,
  },
  tabSwitcher: {
    duration: 0.26,
    ease: BEZIER_CURVES.tabSwitcher,
  },
  bottomSheet: {
    duration: 0.28,
    ease: BEZIER_CURVES.bottomSheet,
  },
  omnibox: {
    duration: 0.18,
    ease: BEZIER_CURVES.omniboxFocus,
  },
};
