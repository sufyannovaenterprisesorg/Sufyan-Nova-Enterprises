/**
 * ============================================================================
 * SUFYAN NOVA ENTERPRISES — CENTRALIZED SITE CONFIGURATION
 * ============================================================================
 *
 * How to edit this site directly:
 * 1. Edit `/src/content.json` for all headlines, paragraphs, image URLs,
 *    core values, gallery entries, publications, and contact details.
 * 2. Or toggle "Edit Page" directly in the live browser UI to edit text,
 *    swap/upload images, reorder/hide sections, add/remove cards, and export
 *    your updated `content.json`.
 */

import rawContent from './content.json';
import type { SiteConfig, ThemePreset } from './types';

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'emerald-gold',
    name: 'Emerald & Gold',
    primary: '#0D9488',
    primaryHover: '#0F766E',
    secondary: '#D97706',
  },
  {
    id: 'cobalt-amber',
    name: 'Cobalt & Amber',
    primary: '#2563EB',
    primaryHover: '#1D4ED8',
    secondary: '#D97706',
  },
  {
    id: 'indigo-brass',
    name: 'Deep Indigo & Brass',
    primary: '#4F46E5',
    primaryHover: '#4338CA',
    secondary: '#B45309',
  },
  {
    id: 'forest-terracotta',
    name: 'Forest & Ochre',
    primary: '#047857',
    primaryHover: '#065F46',
    secondary: '#C2410C',
  },
];

export const DEFAULT_SITE_CONFIG: SiteConfig = rawContent as SiteConfig;
