import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SITE_CONFIG, THEME_PRESETS } from '../siteConfig';
import {
  addCoreValueCard,
  addGalleryCard,
  deleteCoreValueCard,
  deleteGalleryCard,
  getThemePreset,
  parseImportedSiteConfig,
  reorderSection,
  toggleSectionVisibility,
} from './editorConfig';

test('getThemePreset returns matched preset or falls back to default', () => {
  const cobalt = getThemePreset('cobalt-amber', THEME_PRESETS);
  assert.equal(cobalt.primary, '#2563EB');

  const fallback = getThemePreset('non-existent', THEME_PRESETS);
  assert.equal(fallback.id, THEME_PRESETS[0].id);
});

test('reorderSection moves section up and down within bounds', () => {
  const initial = DEFAULT_SITE_CONFIG.sectionOrder;
  const movedUp = reorderSection(initial, 'values', 'up');
  assert.deepEqual(movedUp.slice(0, 3), ['hero', 'values', 'pillars']);

  const atTop = reorderSection(initial, 'hero', 'up');
  assert.deepEqual(atTop, initial);
});

test('toggleSectionVisibility hides non-hero sections and preserves hero', () => {
  const hidden = toggleSectionVisibility([], 'gallery');
  assert.deepEqual(hidden, ['gallery']);

  const unhidden = toggleSectionVisibility(hidden, 'gallery');
  assert.deepEqual(unhidden, []);

  const heroProtected = toggleSectionVisibility([], 'hero');
  assert.deepEqual(heroProtected, []);
});

test('addCoreValueCard and deleteCoreValueCard renumber sequentially', () => {
  const added = addCoreValueCard(DEFAULT_SITE_CONFIG.coreValues);
  assert.equal(added.length, 6);
  assert.equal(added[5]?.number, '06');

  const deleted = deleteCoreValueCard(added, added[1].id);
  assert.equal(deleted.length, 5);
  assert.equal(deleted[1]?.number, '02');
});

test('addGalleryCard and deleteGalleryCard keep at least one item', () => {
  const added = addGalleryCard(DEFAULT_SITE_CONFIG.gallery, '/fallback.jpg');
  assert.equal(added.length, DEFAULT_SITE_CONFIG.gallery.length + 1);

  const removed = deleteGalleryCard(added, added[added.length - 1].id);
  assert.equal(removed.length, DEFAULT_SITE_CONFIG.gallery.length);
});

test('parseImportedSiteConfig validates config shape cleanly', () => {
  const valid = parseImportedSiteConfig(
    JSON.stringify(DEFAULT_SITE_CONFIG),
    DEFAULT_SITE_CONFIG,
  );
  assert.equal(valid.ok, true);

  const invalid = parseImportedSiteConfig('{"broken":true}', DEFAULT_SITE_CONFIG);
  assert.equal(invalid.ok, false);
});

test('DEFAULT_SITE_CONFIG exposes canonical founder email and updated section entries', () => {
  assert.equal(
    DEFAULT_SITE_CONFIG.contact.email,
    'sufyan.novaenterprises.org@gmail.com',
  );
  assert.equal(DEFAULT_SITE_CONFIG.researchSection.cards.length, 4);
  assert.equal(DEFAULT_SITE_CONFIG.consultancySection.services.length, 4);
  assert.equal(DEFAULT_SITE_CONFIG.portfolioInitiatives.length, 5);
  assert.match(DEFAULT_SITE_CONFIG.portfolioSection.founderBio, /Chakdara, Pakistan/);
});

