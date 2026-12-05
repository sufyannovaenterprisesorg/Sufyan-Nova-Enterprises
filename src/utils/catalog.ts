import type {
  CourseFilterCategory,
  CourseItem,
  GalleryItem,
  OfferFilterCategory,
  OfferItem,
  PageId,
  PortfolioInitiative,
  WorkFilterCategory,
  WorkItem,
} from '../types';

export function filterWorkItems(
  items: readonly WorkItem[],
  category: WorkFilterCategory,
  searchQuery = '',
): WorkItem[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return items
    .filter((item) => {
      const matchesCategory = category === 'All' || item.category === category;
      if (!matchesCategory) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      return (
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.domainTag.toLowerCase().includes(normalizedQuery) ||
        item.summary.toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => b.isoDate.localeCompare(a.isoDate));
}

export function getCategoryCounts(
  items: readonly WorkItem[],
): Record<WorkFilterCategory, number> {
  const counts: Record<WorkFilterCategory, number> = {
    All: items.length,
    Research: 0,
    'Student Guides': 0,
    Projects: 0,
  };

  for (const item of items) {
    counts[item.category] += 1;
  }

  return counts;
}

export function filterGalleryItems(
  items: readonly GalleryItem[],
  category: 'All' | GalleryItem['category'],
): GalleryItem[] {
  if (category === 'All') {
    return [...items];
  }
  return items.filter((item) => item.category === category);
}

export function filterPortfolioInitiatives(
  items: readonly PortfolioInitiative[],
  category: 'All' | PortfolioInitiative['category'],
): PortfolioInitiative[] {
  if (category === 'All') {
    return [...items];
  }
  return items.filter((item) => item.category === category);
}

export function filterOffers(
  offers: readonly OfferItem[],
  category: OfferFilterCategory,
  searchQuery = '',
  includeInactive = false,
): OfferItem[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return [...offers]
    .filter((offer) => {
      if (!includeInactive && !offer.active) {
        return false;
      }
      if (category !== 'All' && offer.category !== category) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        offer.title.toLowerCase().includes(normalizedQuery) ||
        offer.summary.toLowerCase().includes(normalizedQuery) ||
        offer.deliveryMode.toLowerCase().includes(normalizedQuery) ||
        offer.category.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function filterCourses(
  courses: readonly CourseItem[],
  category: CourseFilterCategory,
  searchQuery = '',
  includeInactive = false,
): CourseItem[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  return [...courses]
    .filter((course) => {
      if (!includeInactive && !course.active) {
        return false;
      }
      if (category !== 'All' && course.category !== category) {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      return (
        course.title.toLowerCase().includes(normalizedQuery) ||
        course.summary.toLowerCase().includes(normalizedQuery) ||
        course.category.toLowerCase().includes(normalizedQuery) ||
        course.level.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

const VALID_PAGES: readonly PageId[] = [
  'home',
  'research',
  'consultancy',
  'courses',
  'offers',
  'portfolio',
  'values',
  'contact',
  'dashboard',
  'portal',
  'auth',
  'admin',
];

export function parsePageFromPath(pathname: string): PageId {
  const cleaned = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!cleaned) {
    return 'home';
  }
  const firstSegment = cleaned.split('/')[0] as PageId;
  return VALID_PAGES.includes(firstSegment) ? firstSegment : 'home';
}

export function getPathForPage(page: PageId): string {
  return page === 'home' ? '/' : `/${page}`;
}
