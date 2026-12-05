import type {
  CoreValueItem,
  GalleryItem,
  SectionKey,
  SiteConfig,
  ThemePreset,
} from '../types';

export function getThemePreset(
  presetId: string,
  presets: readonly ThemePreset[],
): ThemePreset {
  return presets.find((p) => p.id === presetId) ?? presets[0];
}

export function reorderSection(
  order: readonly SectionKey[],
  key: SectionKey,
  direction: 'up' | 'down',
): SectionKey[] {
  const index = order.indexOf(key);
  if (index === -1) {
    return [...order];
  }
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= order.length) {
    return [...order];
  }

  const next = [...order];
  const [moved] = next.splice(index, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

export function toggleSectionVisibility(
  hiddenSections: readonly SectionKey[],
  key: SectionKey,
): SectionKey[] {
  if (key === 'hero') {
    return [...hiddenSections];
  }
  if (hiddenSections.includes(key)) {
    return hiddenSections.filter((item) => item !== key);
  }
  return [...hiddenSections, key];
}

export function addCoreValueCard(
  values: readonly CoreValueItem[],
): CoreValueItem[] {
  const nextIndex = values.length + 1;
  const formattedNumber =
    nextIndex < 10 ? `0${nextIndex}` : String(nextIndex);

  return [
    ...values,
    {
      id: `val-${Date.now()}`,
      number: formattedNumber,
      title: 'New Guiding Principle',
      description:
        'Click to edit this guiding value and tailor it to your research or mentorship pillar.',
      iconKey: 'compass',
    },
  ];
}

export function deleteCoreValueCard(
  values: readonly CoreValueItem[],
  id: string,
): CoreValueItem[] {
  if (values.length <= 1) {
    return [...values];
  }
  return values
    .filter((item) => item.id !== id)
    .map((item, idx) => ({
      ...item,
      number: idx + 1 < 10 ? `0${idx + 1}` : String(idx + 1),
    }));
}

export function addGalleryCard(
  gallery: readonly GalleryItem[],
  fallbackImage: string,
): GalleryItem[] {
  return [
    ...gallery,
    {
      id: `gal-${Date.now()}`,
      title: 'New Visual Showcase Card',
      category: 'Educational Resources',
      date: 'Dec 2026',
      metric: 'Open Resource',
      imageUrl: fallbackImage,
      caption: 'Click in Edit Mode to update caption, category, or swap image.',
      details:
        'Provide detailed context for this visual milestone or blueprint.',
    },
  ];
}

export function deleteGalleryCard(
  gallery: readonly GalleryItem[],
  id: string,
): GalleryItem[] {
  if (gallery.length <= 1) {
    return [...gallery];
  }
  return gallery.filter((item) => item.id !== id);
}

export function parseImportedSiteConfig(
  rawJson: string,
  fallback: SiteConfig,
): { ok: true; config: SiteConfig } | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<SiteConfig>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.hero ||
      !parsed.pillars ||
      !Array.isArray(parsed.coreValues) ||
      !Array.isArray(parsed.gallery)
    ) {
      return {
        ok: false,
        error: 'Invalid site configuration JSON structure.',
      };
    }

    return {
      ok: true,
      config: {
        ...fallback,
        ...parsed,
      },
    };
  } catch {
    return {
      ok: false,
      error: 'Could not parse JSON configuration.',
    };
  }
}
