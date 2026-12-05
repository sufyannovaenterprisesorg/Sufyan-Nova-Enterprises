import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminConsolePage } from './components/AdminConsolePage';
import { AiAdvisorWidget } from './components/AiAdvisorWidget';
import {
  AuthModal,
  AuthPanel,
  type LoginPayload,
  type SignupPayload,
} from './components/AuthPageModal';
import { BugReportModal } from './components/BugReportModal';
import { CartDrawer } from './components/CartDrawer';
import { ConsultancyContactSection } from './components/ConsultancyContactSection';
import { ConsultancyPage } from './components/ConsultancyPage';
import { CoreValuesSection } from './components/CoreValuesSection';
import { CoursesPage } from './components/CoursesPage';
import { DetailsFaqSection } from './components/DetailsFaqSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import {
  CursorAura,
  ToastStack,
  type ToastNotice,
} from './components/InteractivePolish';
import { Navbar } from './components/Navbar';
import { OffersCatalogView } from './components/OffersCatalogView';
import { OffersPage } from './components/OffersPage';
import { OwnerInboxModal } from './components/OwnerInboxModal';
import { PillarsBento } from './components/PillarsBento';
import { PortfolioPage } from './components/PortfolioPage';
import { ResearchPage } from './components/ResearchPage';
import {
  StudentDashboardPage,
  type DashboardTab,
} from './components/StudentDashboardPage';
import { StudioUtilityBar } from './components/StudioUtilityBar';
import { VisualGallerySection } from './components/VisualGallerySection';
import { WorkFeedSection } from './components/WorkFeedSection';
import { WorkReaderModal } from './components/WorkReaderModal';
import { DEFAULT_COURSES } from './data/defaultCourses';
import { DEFAULT_OFFERS } from './data/defaultOffers';
import { auth, isAuthorizedFounderEmail } from './firebase';
import {
  checkoutCartItems,
  fetchActiveCourses,
  fetchActiveOffers,
  fetchCustomerEnrollments,
  fetchCustomerProfile,
  fetchPublishedSiteConfig,
  publishSiteConfigAdmin,
  upsertCustomerProfile,
} from './services/marketplaceService';
import { DEFAULT_SITE_CONFIG, THEME_PRESETS } from './siteConfig';
import type {
  CartItem,
  ConsultancyTrack,
  CourseItem,
  CustomerProfile,
  EnrollmentPaymentMethod,
  EnrollmentRecord,
  OfferItem,
  OfferRequestType,
  PageId,
  PromoCoupon,
  SectionKey,
  SiteConfig,
  WorkItem,
} from './types';
import { getPathForPage, parsePageFromPath } from './utils/catalog';
import { isEnrollmentAccessible } from './utils/commerce';
import {
  getThemePreset,
  parseImportedSiteConfig,
  reorderSection,
  toggleSectionVisibility,
} from './utils/editorConfig';

const CONFIG_STORAGE_KEY = 'sne-site-config-v5';
const CART_STORAGE_KEY = 'sne-cart-v1';

function loadSavedCart(): CartItem[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function mapFirebaseAuthError(error: unknown, fallback: string): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    case 'auth/email-already-in-use':
      return 'An account already exists with this email. Please switch to Log In instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not yet enabled in Firebase Auth settings. You can continue with Google below.';
    default:
      return error instanceof Error ? error.message : fallback;
  }
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>(() => {
    if (typeof window !== 'undefined') {
      return parsePageFromPath(window.location.pathname);
    }
    return 'home';
  });

  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => {
    if (typeof window === 'undefined') {
      return DEFAULT_SITE_CONFIG;
    }
    const saved = window.localStorage.getItem(CONFIG_STORAGE_KEY);
    if (!saved) {
      return DEFAULT_SITE_CONFIG;
    }
    const parsed = parseImportedSiteConfig(saved, DEFAULT_SITE_CONFIG);
    return parsed.ok
      ? {
          ...DEFAULT_SITE_CONFIG,
          ...parsed.config,
          faqs: parsed.config.faqs ?? DEFAULT_SITE_CONFIG.faqs,
        }
      : DEFAULT_SITE_CONFIG;
  });

  const [offers, setOffers] = useState<OfferItem[]>(DEFAULT_OFFERS);
  const [courses, setCourses] = useState<CourseItem[]>(DEFAULT_COURSES);
  const [cartItems, setCartItems] = useState<CartItem[]>(loadSavedCart);
  const [cartOpen, setCartOpen] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }
    return window.localStorage.getItem('sne-theme') === 'dark';
  });

  // Shared Authentication & Student State (Strictly User-Scoped + Founder Admin)
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [customerProfile, setCustomerProfile] = useState<CustomerProfile | null>(null);
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);

  const isAdmin = Boolean(
    user && user.emailVerified && isAuthorizedFounderEmail(user.email),
  );

  // Interactive UI States
  const [editMode, setEditMode] = useState(false);
  const [publishingLive, setPublishingLive] = useState(false);
  const [inboxOpen, setInboxOpen] = useState(false);
  const [bugModalOpen, setBugModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const [reopenCartAfterAuth, setReopenCartAfterAuth] = useState(false);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [activeWorkItem, setActiveWorkItem] = useState<WorkItem | null>(null);
  const [selectedTrack, setSelectedTrack] = useState<ConsultancyTrack>(
    'University Admissions',
  );

  // Student Dashboard Shortcuts
  const [portalOfferToBuy, setPortalOfferToBuy] = useState<OfferItem | null>(null);
  const [dashboardInitialTab, setDashboardInitialTab] =
    useState<DashboardTab>('vault');
  const [portalRequestType, setPortalRequestType] =
    useState<OfferRequestType>('1-on-1 WhatsApp Session');

  // AI Q&A Advisor Drawer State
  const [aiOpen, setAiOpen] = useState(false);
  const [aiStarterPrompt, setAiStarterPrompt] = useState<string | null>(null);

  const activeThemePreset = useMemo(
    () => getThemePreset(siteConfig.themePresetId, THEME_PRESETS),
    [siteConfig.themePresetId],
  );

  const enrolledCourseIds = useMemo(() => {
    const ids = new Set<string>();
    for (const enr of enrollments) {
      if (isEnrollmentAccessible(enr, customerProfile).allowed) {
        ids.add(enr.courseId);
      }
    }
    return ids;
  }, [enrollments, customerProfile]);

  const cartItemIds = useMemo(
    () => new Set(cartItems.map((item) => item.id)),
    [cartItems],
  );

  const addToast = useCallback(
    (title: string, kind: 'success' | 'info' = 'success') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, kind }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4500);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const loadCustomerState = useCallback(async (currentUser: User) => {
    try {
      let profile = await fetchCustomerProfile(currentUser.uid);
      if (!profile) {
        await upsertCustomerProfile(
          {
            uid: currentUser.uid,
            name: currentUser.displayName || 'Scholar',
            email: currentUser.email || '',
            whatsapp: '',
            countryCity: '',
            educationLevel: 'Undergraduate Student',
            targetGoal: 'IELTS / DET Test Prep',
          },
          false,
        );
        profile = await fetchCustomerProfile(currentUser.uid);
      }
      setCustomerProfile(profile);
    } catch {
      // Surface graceful fallback if Firestore rules/network temporarily fail
    }

    try {
      const myEnrollments = await fetchCustomerEnrollments(currentUser.uid);
      setEnrollments(myEnrollments);
    } catch {
      setEnrollments([]);
    }
  }, []);

  const reloadCurrentProfile = useCallback(async () => {
    if (!user) {
      return;
    }
    const profile = await fetchCustomerProfile(user.uid);
    setCustomerProfile(profile);
  }, [user]);

  const reloadEnrollments = useCallback(async () => {
    if (!user) {
      setEnrollments([]);
      return;
    }
    const nextEnrollments = await fetchCustomerEnrollments(user.uid);
    setEnrollments(nextEnrollments);
  }, [user]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void loadCustomerState(nextUser);
      } else {
        setCustomerProfile(null);
        setEnrollments([]);
      }
    });
    return unsubscribe;
  }, [loadCustomerState]);

  // Ensure non-admins never hold admin UI states
  useEffect(() => {
    if (!isAdmin) {
      setEditMode(false);
      setInboxOpen(false);
    }
  }, [isAdmin]);

  // Fetch global published siteConfig, active offers, and active courses from Firestore
  useEffect(() => {
    let active = true;

    fetchPublishedSiteConfig()
      .then((remoteConfig) => {
        if (active && remoteConfig) {
          setSiteConfig({
            ...DEFAULT_SITE_CONFIG,
            ...remoteConfig,
            faqs: remoteConfig.faqs ?? DEFAULT_SITE_CONFIG.faqs,
          });
        }
      })
      .catch(() => {
        // Fall back gracefully to bundled defaults
      });

    fetchActiveOffers()
      .then((remoteOffers) => {
        if (active && remoteOffers.length > 0) {
          setOffers(remoteOffers);
        }
      })
      .catch(() => {
        // Fall back gracefully to starter offers
      });

    fetchActiveCourses()
      .then((remoteCourses) => {
        if (active && remoteCourses.length > 0) {
          setCourses(remoteCourses);
        }
      })
      .catch(() => {
        // Fall back gracefully to starter courses
      });

    return () => {
      active = false;
    };
  }, []);

  // Persist siteConfig snapshot locally
  useEffect(() => {
    window.localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(siteConfig));
  }, [siteConfig]);

  // Persist cart snapshot locally
  useEffect(() => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
  }, [cartItems]);

  // Apply dynamic CSS custom properties for selected accent palette
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent-primary', activeThemePreset.primary);
    root.style.setProperty(
      '--accent-primary-hover',
      activeThemePreset.primaryHover,
    );
    root.style.setProperty('--accent-secondary', activeThemePreset.secondary);
  }, [activeThemePreset]);

  // Sync `.dark` class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      window.localStorage.setItem('sne-theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('sne-theme', 'light');
    }
  }, [isDark]);

  // Listen to browser Back / Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setCurrentPage(parsePageFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigate = useCallback((page: PageId) => {
    if (page === 'values') {
      setCurrentPage('values');
      window.history.pushState({ page: 'values' }, '', '/values');
      setTimeout(() => {
        const el = document.getElementById('core-values');
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return;
    }

    if (page === 'contact') {
      setCurrentPage('contact');
      window.history.pushState({ page: 'contact' }, '', '/contact');
      setTimeout(() => {
        const el = document.getElementById('contact-section');
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
      return;
    }

    setCurrentPage(page);
    const nextPath = getPathForPage(page);
    if (window.location.pathname !== nextPath) {
      window.history.pushState({ page }, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const finishAuthSuccess = useCallback(
    (signedInUser: User, toastLabel: string) => {
      setAuthError(null);
      setAuthModalOpen(false);
      setAuthModalReason(null);
      addToast(toastLabel, 'success');
      if (reopenCartAfterAuth) {
        setReopenCartAfterAuth(false);
        setCartOpen(true);
      } else if (currentPage === 'auth') {
        handleNavigate('dashboard');
      }
      void loadCustomerState(signedInUser);
    },
    [
      addToast,
      currentPage,
      handleNavigate,
      loadCustomerState,
      reopenCartAfterAuth,
    ],
  );

  const handleEmailLogin = useCallback(
    async ({ email, password }: LoginPayload) => {
      setAuthError(null);
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password);
        finishAuthSuccess(cred.user, 'Signed in to your Student Dashboard.');
      } catch (error) {
        setAuthError(mapFirebaseAuthError(error, 'Email sign-in failed.'));
      }
    },
    [finishAuthSuccess],
  );

  const handleEmailSignup = useCallback(
    async (payload: SignupPayload) => {
      setAuthError(null);
      try {
        const cred = await createUserWithEmailAndPassword(
          auth,
          payload.email,
          payload.password,
        );
        await updateProfile(cred.user, { displayName: payload.name }).catch(
          () => {},
        );
        await upsertCustomerProfile(
          {
            uid: cred.user.uid,
            name: payload.name,
            email: payload.email,
            whatsapp: payload.whatsapp,
            countryCity: payload.countryCity,
            educationLevel: payload.educationLevel,
            targetGoal: payload.targetGoal,
          },
          false,
        );
        await sendEmailVerification(cred.user).catch(() => {});
        finishAuthSuccess(
          cred.user,
          'Account created! Verification email sent — welcome aboard.',
        );
      } catch (error) {
        setAuthError(
          mapFirebaseAuthError(error, 'Could not complete registration.'),
        );
      }
    },
    [finishAuthSuccess],
  );

  const handleGoogleSignIn = useCallback(async () => {
    setAuthError(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      finishAuthSuccess(cred.user, 'Signed in with Google.');
    } catch (error) {
      setAuthError(
        mapFirebaseAuthError(error, 'Google sign-in was cancelled or failed.'),
      );
    }
  }, [finishAuthSuccess]);

  const handleGoogleSignOut = useCallback(async () => {
    setEditMode(false);
    setInboxOpen(false);
    setCustomerProfile(null);
    setEnrollments([]);
    await signOut(auth);
    addToast('Signed out safely.', 'info');
  }, [addToast]);

  const handleToggleTheme = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  const handleOpenAiAdvisor = useCallback((starterQuestion?: string) => {
    if (starterQuestion) {
      setAiStarterPrompt(starterQuestion);
    }
    setAiOpen(true);
  }, []);

  const handleOpenPortalForOffer = useCallback(
    (offer: OfferItem) => {
      setPortalOfferToBuy(offer);
      setDashboardInitialTab('orders');
      handleNavigate('dashboard');
    },
    [handleNavigate],
  );

  const handleOpenPortalForRequest = useCallback(
    (requestType: OfferRequestType = '1-on-1 WhatsApp Session') => {
      setPortalRequestType(requestType);
      setDashboardInitialTab('request');
      handleNavigate('dashboard');
    },
    [handleNavigate],
  );

  const handleAddToCart = useCallback(
    (item: CartItem) => {
      if (item.kind === 'course' && enrolledCourseIds.has(item.id)) {
        addToast('You already own this course — opening your Study Vault.', 'info');
        setDashboardInitialTab('vault');
        handleNavigate('dashboard');
        return;
      }
      if (cartItems.some((c) => c.id === item.id)) {
        setCartOpen(true);
        return;
      }
      setCartItems((prev) => [...prev, item]);
      addToast(`Added "${item.title}" to cart.`, 'success');
    },
    [addToast, cartItems, enrolledCourseIds, handleNavigate],
  );

  const handleBuyNow = useCallback(
    (item: CartItem) => {
      if (item.kind === 'course' && enrolledCourseIds.has(item.id)) {
        setDashboardInitialTab('vault');
        handleNavigate('dashboard');
        return;
      }
      setCartItems((prev) =>
        prev.some((c) => c.id === item.id) ? prev : [...prev, item],
      );
      setCartOpen(true);
    },
    [enrolledCourseIds, handleNavigate],
  );

  const handleRemoveCartItem = useCallback((id: string) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const handleRequestAuthFromCart = useCallback((reason: string) => {
    setCartOpen(false);
    setReopenCartAfterAuth(true);
    setAuthModalReason(reason);
    setAuthError(null);
    setAuthModalOpen(true);
  }, []);

  const handleCartCheckoutComplete = useCallback(
    async ({
      coupon,
      applyFeeWaiver,
      paymentMethod,
      receiptNote,
    }: {
      coupon: PromoCoupon | null;
      applyFeeWaiver: boolean;
      paymentMethod: EnrollmentPaymentMethod;
      receiptNote: string;
    }) => {
      if (!user) {
        handleRequestAuthFromCart(
          'Sign up or log in to unlock your Study Vault & AI Mock Exams.',
        );
        return;
      }
      if (customerProfile?.restricted) {
        throw new Error(
          'Your account is currently restricted from making new enrollments.',
        );
      }
      if (cartItems.length === 0) {
        return;
      }

      const result = await checkoutCartItems(
        {
          customerUid: user.uid,
          customerName:
            customerProfile?.name || user.displayName || 'Scholar',
          customerEmail:
            customerProfile?.email || user.email || '',
          customerWhatsapp: customerProfile?.whatsapp || '',
          items: cartItems,
          coupon,
          applyFeeWaiver,
          paymentMethod,
          receiptNote,
        },
        siteConfig.contact.email,
      );

      setCartItems([]);
      setCartOpen(false);
      await reloadEnrollments();
      setDashboardInitialTab(
        result.enrollments.length > 0 ? 'vault' : 'orders',
      );
      handleNavigate('dashboard');
      addToast(
        result.enrollments.length > 0
          ? `Unlocked ${result.enrollments.length} course(s) in your Study Vault!`
          : 'Order submitted to Sufyan Khan.',
        'success',
      );
    },
    [
      addToast,
      cartItems,
      customerProfile,
      handleNavigate,
      handleRequestAuthFromCart,
      reloadEnrollments,
      siteConfig.contact.email,
      user,
    ],
  );

  const handleStartJourney = useCallback(
    (track: ConsultancyTrack = 'University Admissions') => {
      setSelectedTrack(track);

      if (
        currentPage === 'home' ||
        currentPage === 'values' ||
        currentPage === 'contact'
      ) {
        const contactEl = document.getElementById('contact-section');
        if (contactEl) {
          contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          const nameInput = document.getElementById('inquiry-name');
          nameInput?.focus({ preventScroll: true });
          return;
        }
      }

      if (currentPage === 'consultancy') {
        const bookingEl = document.getElementById('consultancy-booking-form');
        if (bookingEl) {
          bookingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          const nameInput = document.getElementById('inquiry-name');
          nameInput?.focus({ preventScroll: true });
          return;
        }
      }

      handleNavigate('consultancy');
      setTimeout(() => {
        const bookingEl = document.getElementById('consultancy-booking-form');
        if (bookingEl) {
          bookingEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          const nameInput = document.getElementById('inquiry-name');
          nameInput?.focus({ preventScroll: true });
        }
      }, 80);
    },
    [currentPage, handleNavigate],
  );

  const handleInquireAboutWork = useCallback(
    (item: WorkItem) => {
      setActiveWorkItem(null);
      const track: ConsultancyTrack =
        item.category === 'Research'
          ? 'Research Collaboration'
          : item.category === 'Student Guides'
            ? 'University Admissions'
            : 'Mentorship';
      handleStartJourney(track);
    },
    [handleStartJourney],
  );

  const handlePublishLiveAdmin = useCallback(async () => {
    if (!isAdmin || !user?.email) {
      return;
    }
    setPublishingLive(true);
    try {
      await publishSiteConfigAdmin(siteConfig, user.email);
      addToast('Published live site updates to Firestore.', 'success');
    } finally {
      setPublishingLive(false);
    }
  }, [addToast, isAdmin, siteConfig, user]);

  const handleExportJson = useCallback(() => {
    const jsonString = JSON.stringify(siteConfig, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'content.json';
    anchor.click();
    URL.revokeObjectURL(url);
  }, [siteConfig]);

  const handleCopyJson = useCallback(async () => {
    const jsonString = JSON.stringify(siteConfig, null, 2);
    try {
      await navigator.clipboard.writeText(jsonString);
      addToast('Copied site configuration JSON to clipboard.', 'info');
    } catch {
      // Clipboard fallback ignored cleanly
    }
  }, [addToast, siteConfig]);

  const handleResetConfig = useCallback(() => {
    setSiteConfig(DEFAULT_SITE_CONFIG);
    window.localStorage.removeItem(CONFIG_STORAGE_KEY);
    addToast('Reset local site layout to defaults.', 'info');
  }, [addToast]);

  const isLandingComposite =
    currentPage === 'home' ||
    currentPage === 'values' ||
    currentPage === 'contact';

  const homeFeaturedWork = siteConfig.publications.filter(
    (item) => item.featuredOnHome,
  );

  const activeEditMode = isAdmin && editMode;

  const renderHomeSection = (key: SectionKey) => {
    if (siteConfig.hiddenSections.includes(key)) {
      return null;
    }

    switch (key) {
      case 'hero':
        return (
          <HeroSection
            key="hero"
            hero={siteConfig.hero}
            editMode={activeEditMode}
            onUpdateHero={(patch) =>
              setSiteConfig((prev) => ({
                ...prev,
                hero: { ...prev.hero, ...patch },
              }))
            }
            onNavigate={handleNavigate}
          />
        );
      case 'pillars':
        return (
          <PillarsBento
            key="pillars"
            pillars={siteConfig.pillars}
            editMode={activeEditMode}
            onUpdatePillars={(nextPillars) =>
              setSiteConfig((prev) => ({ ...prev, pillars: nextPillars }))
            }
            onNavigate={handleNavigate}
          />
        );
      case 'values':
        return (
          <CoreValuesSection
            key="values"
            header={siteConfig.coreValuesHeader}
            values={siteConfig.coreValues}
            editMode={activeEditMode}
            onUpdateHeader={(patch) =>
              setSiteConfig((prev) => ({
                ...prev,
                coreValuesHeader: { ...prev.coreValuesHeader, ...patch },
              }))
            }
            onUpdateValues={(nextValues) =>
              setSiteConfig((prev) => ({ ...prev, coreValues: nextValues }))
            }
          />
        );
      case 'gallery':
        return (
          <VisualGallerySection
            key="gallery"
            header={siteConfig.galleryHeader}
            items={siteConfig.gallery}
            editMode={activeEditMode}
            onUpdateHeader={(patch) =>
              setSiteConfig((prev) => ({
                ...prev,
                galleryHeader: { ...prev.galleryHeader, ...patch },
              }))
            }
            onUpdateItems={(nextGallery) =>
              setSiteConfig((prev) => ({ ...prev, gallery: nextGallery }))
            }
          />
        );
      case 'publications':
        return (
          <WorkFeedSection
            key="publications"
            items={homeFeaturedWork}
            onSelectItem={setActiveWorkItem}
            header={siteConfig.publicationsHeader}
            editMode={activeEditMode}
            onUpdateHeader={(patch) =>
              setSiteConfig((prev) => ({
                ...prev,
                publicationsHeader: { ...prev.publicationsHeader, ...patch },
              }))
            }
          />
        );
      case 'contact':
        return (
          <ConsultancyContactSection
            key="contact"
            contact={siteConfig.contact}
            whatsappNumber={siteConfig.whatsappNumber}
            isAdmin={isAdmin}
            editMode={activeEditMode}
            onUpdateContact={(patch) =>
              setSiteConfig((prev) => ({
                ...prev,
                contact: { ...prev.contact, ...patch },
              }))
            }
            onOpenOwnerInbox={isAdmin ? () => setInboxOpen(true) : undefined}
            onOpenPortalRequest={() =>
              handleOpenPortalForRequest('1-on-1 WhatsApp Session')
            }
            preselectedTrack={selectedTrack}
          />
        );
    }
  };

  const pageKicker =
    currentPage === 'research'
      ? 'RESEARCH PLATFORM • OPEN ACCESS'
      : currentPage === 'consultancy'
        ? 'STUDENT CONSULTANCY • GLOBAL ACCESS'
        : currentPage === 'courses'
          ? 'COURSES, NOTES & AI MOCK EXAM STORE'
          : currentPage === 'offers'
            ? 'MENTORSHIP OFFERS & 1-ON-1 BOOKINGS'
            : currentPage === 'portfolio'
              ? "FOUNDER'S PORTFOLIO • SUFYAN KHAN"
              : currentPage === 'dashboard' || currentPage === 'portal'
                ? 'PRIVATE STUDENT DASHBOARD & STUDY VAULT'
                : currentPage === 'auth'
                  ? 'STUDENT AUTHENTICATION & ONBOARDING'
                  : currentPage === 'admin'
                    ? 'FOUNDER ADMINISTRATION CONSOLE'
                    : siteConfig.hero.kicker;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8F7F4] text-[#0F172A] transition-colors duration-150 dark:bg-[#0B111E] dark:text-[#F8FAFC]">
      <CursorAura />

      <Navbar
        brandName={siteConfig.brandName}
        currentPage={currentPage}
        onNavigate={handleNavigate}
        cartCount={cartItems.length}
        onOpenCart={() => setCartOpen(true)}
        isSignedIn={Boolean(user)}
        isAdmin={isAdmin}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 sm:px-6 sm:pt-10 lg:px-8">
        <StudioUtilityBar
          kickerText={pageKicker}
          isDark={isDark}
          onToggleTheme={handleToggleTheme}
          presets={THEME_PRESETS}
          activePresetId={siteConfig.themePresetId}
          onSelectPreset={(presetId) =>
            setSiteConfig((prev) => ({ ...prev, themePresetId: presetId }))
          }
          isAdmin={isAdmin}
          editMode={activeEditMode}
          onToggleEditMode={() => setEditMode((prev) => !prev)}
          onOpenInbox={() => setInboxOpen(true)}
          onOpenAdminConsole={() => handleNavigate('admin')}
          onPublishLive={() => void handlePublishLiveAdmin()}
          publishingLive={publishingLive}
          sectionOrder={siteConfig.sectionOrder}
          hiddenSections={siteConfig.hiddenSections}
          onReorderSection={(key, dir) =>
            setSiteConfig((prev) => ({
              ...prev,
              sectionOrder: reorderSection(prev.sectionOrder, key, dir),
            }))
          }
          onToggleSectionVisibility={(key) =>
            setSiteConfig((prev) => ({
              ...prev,
              hiddenSections: toggleSectionVisibility(prev.hiddenSections, key),
            }))
          }
          onExportJson={handleExportJson}
          onCopyJson={handleCopyJson}
          onResetConfig={handleResetConfig}
          showSectionControls={isLandingComposite}
        />

        {isLandingComposite && (
          <>
            {siteConfig.sectionOrder.map((sectionKey) =>
              renderHomeSection(sectionKey),
            )}

            {/* Home Offers Preview + Program FAQ */}
            <section className="border-t border-[#E5E2DC] py-16 dark:border-slate-800">
              <OffersCatalogView
                offers={offers.slice(0, 3)}
                onSelectOfferToBuy={handleOpenPortalForOffer}
                onRequestCustomOrCall={handleOpenPortalForRequest}
                onAskAiAboutOffer={(title) =>
                  handleOpenAiAdvisor(
                    `Tell me more about "${title}" and how to get started.`,
                  )
                }
                showSearch={false}
              />
            </section>

            <DetailsFaqSection
              faqs={siteConfig.faqs ?? []}
              onOpenAiAdvisor={handleOpenAiAdvisor}
            />
          </>
        )}

        {currentPage === 'research' && (
          <ResearchPage
            researchSection={siteConfig.researchSection}
            items={siteConfig.publications}
            heroImage={siteConfig.pillars.research.imageUrl}
            editMode={activeEditMode}
            onUpdateResearchSection={(next) =>
              setSiteConfig((prev) => ({ ...prev, researchSection: next }))
            }
            onUpdateHeroImage={(url) =>
              setSiteConfig((prev) => ({
                ...prev,
                pillars: {
                  ...prev.pillars,
                  research: { ...prev.pillars.research, imageUrl: url },
                },
              }))
            }
            onSelectItem={setActiveWorkItem}
            onRequestCollaboration={() =>
              handleStartJourney('Research Collaboration')
            }
          />
        )}

        {currentPage === 'consultancy' && (
          <>
            <ConsultancyPage
              consultancySection={siteConfig.consultancySection}
              programs={siteConfig.consultancyPrograms}
              contact={siteConfig.contact}
              whatsappNumber={siteConfig.whatsappNumber}
              isAdmin={isAdmin}
              heroImage={siteConfig.pillars.consultancy.imageUrl}
              editMode={activeEditMode}
              onUpdateConsultancySection={(next) =>
                setSiteConfig((prev) => ({ ...prev, consultancySection: next }))
              }
              onUpdateHeroImage={(url) =>
                setSiteConfig((prev) => ({
                  ...prev,
                  pillars: {
                    ...prev.pillars,
                    consultancy: { ...prev.pillars.consultancy, imageUrl: url },
                  },
                }))
              }
              onOpenOwnerInbox={isAdmin ? () => setInboxOpen(true) : undefined}
              onOpenPortalRequest={() =>
                handleOpenPortalForRequest('1-on-1 WhatsApp Session')
              }
              selectedTrack={selectedTrack}
              onSelectTrack={setSelectedTrack}
            />
            <DetailsFaqSection
              faqs={siteConfig.faqs ?? []}
              onOpenAiAdvisor={handleOpenAiAdvisor}
            />
          </>
        )}

        {currentPage === 'courses' && (
          <CoursesPage
            courses={courses}
            offers={offers}
            enrolledCourseIds={enrolledCourseIds}
            cartItemIds={cartItemIds}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onSelectOfferToBuy={handleOpenPortalForOffer}
            onRequestCall={handleOpenPortalForRequest}
            onOpenAiAdvisor={handleOpenAiAdvisor}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'offers' && (
          <OffersPage
            offers={offers}
            onBuyOffer={handleOpenPortalForOffer}
            onRequestCall={handleOpenPortalForRequest}
            onOpenAiAdvisor={handleOpenAiAdvisor}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'portfolio' && (
          <PortfolioPage
            portfolioSection={siteConfig.portfolioSection}
            initiatives={siteConfig.portfolioInitiatives}
            founderPortrait={siteConfig.pillars.portfolio.imageUrl}
            editMode={activeEditMode}
            onUpdatePortfolioSection={(next) =>
              setSiteConfig((prev) => ({ ...prev, portfolioSection: next }))
            }
            onUpdatePortrait={(url) =>
              setSiteConfig((prev) => ({
                ...prev,
                pillars: {
                  ...prev.pillars,
                  portfolio: { ...prev.pillars.portfolio, imageUrl: url },
                },
              }))
            }
            onBookGuidance={() => handleStartJourney('Mentorship')}
          />
        )}

        {(currentPage === 'dashboard' || currentPage === 'portal') && (
          <StudentDashboardPage
            user={user}
            authReady={authReady}
            isAdmin={isAdmin}
            authError={authError}
            profile={customerProfile}
            onReloadProfile={reloadCurrentProfile}
            onEmailLogin={handleEmailLogin}
            onEmailSignup={handleEmailSignup}
            onGoogleSignIn={handleGoogleSignIn}
            onSignOut={handleGoogleSignOut}
            courses={courses}
            offers={offers}
            enrollments={enrollments}
            onEnrollmentsChanged={reloadEnrollments}
            onAddToCart={handleAddToCart}
            siteConfig={siteConfig}
            initialOfferToBuy={portalOfferToBuy}
            onClearInitialOffer={() => setPortalOfferToBuy(null)}
            initialRequestType={portalRequestType}
            initialTab={dashboardInitialTab}
            onOpenAiAdvisor={handleOpenAiAdvisor}
            onNavigate={handleNavigate}
            onNotifyToast={addToast}
          />
        )}

        {currentPage === 'auth' && (
          <section className="mx-auto max-w-xl py-8 pb-16">
            {user ? (
              <div className="rounded-2xl border border-[#E5E2DC] bg-white p-8 text-center shadow-xs dark:border-slate-800 dark:bg-[#111C2D]">
                <p className="font-mono text-xs font-medium text-[var(--accent-primary)]">
                  ALREADY SIGNED IN
                </p>
                <h1 className="mt-2 font-editorial text-2xl font-semibold text-[#0F172A] dark:text-white">
                  Welcome back, {customerProfile?.name || user.displayName || 'Scholar'}
                </h1>
                <p className="mt-2 text-sm text-[#475569] dark:text-slate-300">
                  Your private Study Vault, AI Mock Exams, and mentorship requests are ready in your Student Dashboard.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleNavigate('dashboard')}
                    className="cta-tactile rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-primary-hover)]"
                  >
                    Open My Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('courses')}
                    className="cta-tactile rounded-lg border border-[#E5E2DC] px-5 py-2.5 text-sm font-semibold text-[#0F172A] dark:border-slate-700 dark:text-white"
                  >
                    Browse Courses
                  </button>
                </div>
              </div>
            ) : (
              <AuthPanel
                initialMode="signup"
                reasonMessage={authModalReason}
                authError={authError}
                onEmailLogin={handleEmailLogin}
                onEmailSignup={handleEmailSignup}
                onGoogleSignIn={handleGoogleSignIn}
              />
            )}
          </section>
        )}

        {currentPage === 'admin' && (
          <AdminConsolePage
            user={user}
            authReady={authReady}
            isAdmin={isAdmin}
            authError={authError}
            onSignIn={handleGoogleSignIn}
            onSignOut={handleGoogleSignOut}
            siteConfig={siteConfig}
            onUpdateSiteConfig={setSiteConfig}
            onOffersSynced={(syncedOffers) => {
              if (syncedOffers.length > 0) {
                setOffers(syncedOffers);
              }
            }}
            onCoursesSynced={(syncedCourses) => {
              if (syncedCourses.length > 0) {
                setCourses(syncedCourses);
              }
            }}
            onNavigate={handleNavigate}
          />
        )}
      </main>

      <Footer
        brandName={siteConfig.brandName}
        founderName={siteConfig.founderName}
        contactEmail={siteConfig.contact.email}
        onNavigate={handleNavigate}
        onOpenBugReport={() => setBugModalOpen(true)}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
      />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cartItems}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        isSignedIn={Boolean(user)}
        isRestricted={Boolean(customerProfile?.restricted)}
        onRequestAuth={handleRequestAuthFromCart}
        onCheckoutComplete={handleCartCheckoutComplete}
      />

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setAuthModalReason(null);
          setReopenCartAfterAuth(false);
        }}
        initialMode="signup"
        reasonMessage={authModalReason}
        authError={authError}
        onEmailLogin={handleEmailLogin}
        onEmailSignup={handleEmailSignup}
        onGoogleSignIn={handleGoogleSignIn}
      />

      <BugReportModal
        isOpen={bugModalOpen}
        onClose={() => setBugModalOpen(false)}
        userUid={user?.uid ?? null}
        userName={customerProfile?.name || user?.displayName || 'Visitor'}
        userEmail={customerProfile?.email || user?.email || ''}
        recipientEmail={siteConfig.contact.email}
        onSubmittedToast={(msg) => addToast(msg, 'success')}
      />

      <WorkReaderModal
        item={activeWorkItem}
        onClose={() => setActiveWorkItem(null)}
        onInquireAboutWork={handleInquireAboutWork}
      />

      {isAdmin && (
        <OwnerInboxModal
          isOpen={inboxOpen}
          onClose={() => setInboxOpen(false)}
          recipientEmail={siteConfig.contact.email}
        />
      )}

      <AiAdvisorWidget
        isOpen={aiOpen}
        onOpenChange={setAiOpen}
        starterPrompt={aiStarterPrompt}
        onConsumeStarterPrompt={() => setAiStarterPrompt(null)}
        siteConfig={siteConfig}
        offers={offers}
        onNavigate={handleNavigate}
      />

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
