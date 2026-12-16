import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Briefcase,
  Compass,
  Home,
  Leaf,
  PlusCircle,
  Rocket,
  ShieldCheck,
  User,
  Users,
  Zap,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  auth,
  logOut,
  signInWithGoogle,
} from './lib/firebase.ts';
import { buildSampleRides } from './data/maharashtraRoutes.ts';
import { TRANSLATIONS } from './i18n/translations.ts';
import {
  createBookingRequest,
  ensureUserProfile,
  listDriverBookings,
  listDriverRides,
  listMyReports,
  listPassengerBookings,
  listPublicRides,
  listUserVehicles,
  seedSampleMaharashtraData,
} from './services/ruvyqoService.ts';
import type {
  AppMode,
  Booking,
  BookingType,
  LanguageCode,
  NavTab,
  PaymentMethod,
  Ride,
  SafetyReport,
  SearchFilters,
  UserProfile,
  Vehicle,
} from './types/ruvyqo.ts';
import { HomeAndSearchView } from './components/HomeAndSearchView.tsx';
import { PublishAndDriverView } from './components/PublishAndDriverView.tsx';
import { BookingsView } from './components/BookingsView.tsx';
import { ProfileAndInfoView, type InfoSection } from './components/ProfileAndInfoView.tsx';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { RideDetailModal } from './components/RideDetailModal.tsx';
import { RoutePreviewModal } from './components/RoutePreviewModal.tsx';
import { BookingChatModal } from './components/BookingChatModal.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { PWAInstallButton } from './components/PWAInstallButton.tsx';
import { RuvyqoLogoMark } from './components/RuvyqoLogo.tsx';

const RECENT_SEARCHES_KEY = 'ruvyqo_recent_searches';

function isValidLanguage(value: unknown): value is LanguageCode {
  return value === 'en' || value === 'mr' || value === 'hi';
}

function loadRecentSearches(): Array<{ from: string; to: string; date: string }> {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
      .map((item) => ({
        from: typeof item.from === 'string' ? item.from : '',
        to: typeof item.to === 'string' ? item.to : '',
        date: typeof item.date === 'string' ? item.date : '',
      }))
      .filter((item) => Boolean(item.from || item.to))
      .slice(0, 5);
  } catch {
    return [];
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    const p = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    if (p === '/search') return 'search';
    if (p === '/publish') return 'publish';
    if (p === '/bookings') return 'bookings';
    if (p === '/admin') return 'admin';
    if (
      p === '/profile' ||
      p === '/privacy' ||
      p === '/privacy-policy' ||
      p === '/delete-account' ||
      p === '/terms' ||
      p === '/safety' ||
      p === '/cancellation' ||
      p === '/help' ||
      p === '/about' ||
      p === '/how-it-works'
    ) {
      return 'profile';
    }
    return 'home';
  });
  const [profileInfoTab, setProfileInfoTab] = useState<InfoSection>(() => {
    const p = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    if (p === '/privacy' || p === '/privacy-policy') return 'privacy';
    if (p === '/delete-account') return 'delete-account';
    if (p === '/terms') return 'terms';
    if (p === '/safety') return 'safety';
    if (p === '/cancellation') return 'cancellation';
    if (p === '/help') return 'help';
    if (p === '/about') return 'about';
    return 'how';
  });
  const [focusLegalFirst, setFocusLegalFirst] = useState<boolean>(() => {
    const p = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    return [
      '/privacy',
      '/privacy-policy',
      '/delete-account',
      '/terms',
      '/safety',
      '/cancellation',
      '/help',
      '/about',
      '/how-it-works',
    ].includes(p);
  });
  const [appMode, setAppMode] = useState<AppMode>('passenger');
  const [language, setLanguage] = useState<LanguageCode>('en');

  const [publicRides, setPublicRides] = useState<Ride[]>(buildSampleRides());
  const [loadingRides, setLoadingRides] = useState(true);
  const [passengerBookings, setPassengerBookings] = useState<Booking[]>([]);
  const [driverRides, setDriverRides] = useState<Ride[]>([]);
  const [driverBookings, setDriverBookings] = useState<Booking[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [myReports, setMyReports] = useState<SafetyReport[]>([]);

  const [previewRide, setPreviewRide] = useState<Ride | null>(null);
  const [selectedRide, setSelectedRide] = useState<Ride | null>(null);
  const [chatModalState, setChatModalState] = useState<{
    booking: Booking;
    tab: 'chat' | 'receipt' | 'rate' | 'report';
  } | null>(null);

  const [toastMsg, setToastMsg] = useState('');
  const [recentSearches, setRecentSearches] = useState<Array<{ from: string; to: string; date: string }>>(
    loadRecentSearches,
  );

  const [filters, setFilters] = useState<SearchFilters>({
    from: '',
    to: '',
    date: '',
    seats: 1,
    rideType: 'all',
    vehicleType: 'all',
    maxPrice: 3000,
    departureWindow: 'all',
    sortBy: 'earliest',
  });

  const t = TRANSLATIONS[language] ?? TRANSLATIONS.en;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 4500);
  };

  const syncUrl = useCallback((path: string, replace = false) => {
    try {
      if (window.location.pathname !== path) {
        if (replace) {
          window.history.replaceState(null, '', path);
        } else {
          window.history.pushState(null, '', path);
        }
      }
    } catch {
      // Ignore History API restrictions in sandboxed environments
    }
  }, []);

  const infoSectionToPath = (section: InfoSection): string =>
    section === 'how' ? '/how-it-works' : `/${section}`;

  const navigateTab = (tab: NavTab) => {
    setActiveTab(tab);
    setFocusLegalFirst(false);
    syncUrl(tab === 'home' ? '/' : `/${tab}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openInfoSection = (section: InfoSection) => {
    setProfileInfoTab(section);
    setFocusLegalFirst(true);
    setActiveTab('profile');
    syncUrl(infoSectionToPath(section));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onPopState = () => {
      const p = window.location.pathname.replace(/\/+$/, '').toLowerCase();
      if (p === '/search') {
        setActiveTab('search');
        setFocusLegalFirst(false);
      } else if (p === '/publish') {
        setActiveTab('publish');
        setFocusLegalFirst(false);
      } else if (p === '/bookings') {
        setActiveTab('bookings');
        setFocusLegalFirst(false);
      } else if (p === '/admin') {
        setActiveTab('admin');
        setFocusLegalFirst(false);
      } else if (p === '/profile') {
        setActiveTab('profile');
        setFocusLegalFirst(false);
      } else if (p === '/privacy' || p === '/privacy-policy') {
        setActiveTab('profile');
        setProfileInfoTab('privacy');
        setFocusLegalFirst(true);
      } else if (p === '/delete-account') {
        setActiveTab('profile');
        setProfileInfoTab('delete-account');
        setFocusLegalFirst(true);
      } else if (p === '/terms' || p === '/safety' || p === '/cancellation' || p === '/help' || p === '/about') {
        setActiveTab('profile');
        setProfileInfoTab(p.slice(1) as InfoSection);
        setFocusLegalFirst(true);
      } else if (p === '/how-it-works') {
        setActiveTab('profile');
        setProfileInfoTab('how');
        setFocusLegalFirst(true);
      } else {
        setActiveTab('home');
        setFocusLegalFirst(false);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshPublicRides = useCallback(async () => {
    setLoadingRides(true);
    try {
      const liveRides = await listPublicRides();
      if (liveRides.length > 0) {
        setPublicRides(liveRides);
      } else {
        setPublicRides(buildSampleRides());
      }
    } catch {
      setPublicRides(buildSampleRides());
    } finally {
      setLoadingRides(false);
    }
  }, []);

  const refreshUserWorkspace = useCallback(async (uid: string) => {
    const [pBookings, dRides, dBookings, userVehicles, reports] = await Promise.all([
      listPassengerBookings(uid),
      listDriverRides(uid),
      listDriverBookings(uid),
      listUserVehicles(uid),
      listMyReports(uid),
    ]);
    setPassengerBookings(pBookings);
    setDriverRides(dRides);
    setDriverBookings(dBookings);
    setVehicles(userVehicles);
    setMyReports(reports);
  }, []);

  const refreshAll = useCallback(async () => {
    await refreshPublicRides();
    if (currentUser) {
      const refreshedProfile = auth.currentUser ? await ensureUserProfile(auth.currentUser) : currentUser;
      setCurrentUser(refreshedProfile);
      await refreshUserWorkspace(currentUser.uid);
    }
  }, [currentUser, refreshPublicRides, refreshUserWorkspace]);

  useEffect(() => {
    void refreshPublicRides();
  }, [refreshPublicRides]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setCurrentUser(null);
        setIsAdmin(false);
        setPassengerBookings([]);
        setDriverRides([]);
        setDriverBookings([]);
        setVehicles([]);
        setMyReports([]);
        setAuthReady(true);
        return;
      }

      try {
        const profile = await ensureUserProfile(fbUser);
        setCurrentUser(profile);
        setLanguage(isValidLanguage(profile.preferredLanguage) ? profile.preferredLanguage : 'en');
        setAppMode(profile.activeMode === 'driver' ? 'driver' : 'passenger');
        setIsAdmin(fbUser.email === ADMIN_EMAIL && fbUser.emailVerified);
        await refreshUserWorkspace(fbUser.uid);
      } catch (err) {
        console.error('Auth hydration error:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [refreshUserWorkspace]);

  const handleSignIn = async () => {
    try {
      await signInWithGoogle();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Sign-in was cancelled.');
    }
  };

  const handleSignOut = async () => {
    await logOut();
    navigateTab('home');
    showToast('Signed out of RUVYQO.');
  };

  const handleExecuteSearch = (next: SearchFilters) => {
    setFilters(next);
    if (next.from.trim() || next.to.trim()) {
      const entry = { from: next.from.trim(), to: next.to.trim(), date: next.date };
      const deduped = [entry, ...recentSearches.filter((r) => r.from !== entry.from || r.to !== entry.to)].slice(0, 5);
      setRecentSearches(deduped);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(deduped));
      } catch {
        // Ignore storage quota errors
      }
    }
    navigateTab('search');
  };

  const handleConfirmBooking = async (options: {
    bookingType: BookingType;
    seatsRequested: number;
    paymentMethod: PaymentMethod;
    passengerNotes: string;
  }) => {
    if (!currentUser || !selectedRide) return;
    const created = await createBookingRequest(currentUser, selectedRide, options);
    setSelectedRide(null);
    await refreshAll();
    navigateTab('bookings');
    showToast(`Booking ${created.bookingRef} submitted! Awaiting driver confirmation.`);
  };

  const handleSeedSampleRides = async () => {
    const count = await seedSampleMaharashtraData();
    await refreshPublicRides();
    showToast(`Loaded ${count} live Maharashtra carpool rides.`);
  };

  const handleModeSwitch = (mode: AppMode) => {
    setAppMode(mode);
    if (mode === 'driver') {
      navigateTab('publish');
    } else if (activeTab === 'publish') {
      navigateTab('home');
    }
  };

  const upcomingBookings = passengerBookings.filter(
    (b) => b.status === 'pending' || b.status === 'confirmed',
  );

  const handleOpenLatestChat = () => {
    if (!currentUser) {
      void handleSignIn();
      return;
    }
    const target = upcomingBookings[0] || passengerBookings[0] || driverBookings[0];
    if (target) {
      setChatModalState({ booking: target, tab: 'chat' });
    } else {
      navigateTab('bookings');
      showToast('Book or accept a ride to start messaging your co-traveller.');
    }
  };

  const workspaceToolbar = (
    <div className="bg-white border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-xl">
          <button
            type="button"
            onClick={() => handleModeSwitch('passenger')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              appMode === 'passenger'
                ? 'bg-[#101D35] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#101D35]'
            }`}
          >
            {t.passengerMode}
          </button>
          <button
            type="button"
            onClick={() => handleModeSwitch('driver')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              appMode === 'driver'
                ? 'bg-[#101D35] text-white shadow-xs'
                : 'text-slate-600 hover:text-[#101D35]'
            }`}
          >
            {t.driverMode}
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <PWAInstallButton variant="subtle" />
          {isAdmin && (
            <button
              type="button"
              onClick={() => navigateTab('admin')}
              className="font-semibold text-[#0D8A7C] hover:text-[#101D35] transition-colors whitespace-nowrap"
            >
              Admin Panel
            </button>
          )}
          <div className="flex items-center gap-1 p-0.5 bg-[#F1F5F9] rounded-lg">
            {(['en', 'mr', 'hi'] as LanguageCode[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                  language === lang ? 'bg-[#101D35] text-white' : 'text-slate-600 hover:text-[#101D35]'
                }`}
              >
                {lang === 'en' ? 'EN' : lang === 'mr' ? 'मराठी' : 'हिन्दी'}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#101D35] pb-[64px] md:pb-0">
        {/* Strict 3-Zone Top Bar Contract — Midnight Navy */}
        <header className="sticky top-0 z-30 bg-[#0A1426]/95 backdrop-blur-md border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Brand mark & wordmark (single inline element, no subtitle) */}
            <button
              type="button"
              onClick={() => navigateTab('home')}
              className="inline-flex items-center gap-2.5 text-lg md:text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 font-display cursor-pointer"
            >
              <RuvyqoLogoMark className="w-7 h-6 md:w-8 md:h-7 shrink-0" />
              <span>RUVYQO</span>
            </button>

            {/* Zone 2: 5 concise single-line text links */}
            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
              {(
                [
                  ['home', t.navHome],
                  ['search', t.navSearch],
                  ['publish', t.navPublish],
                  ['bookings', t.navBookings],
                  isAdmin ? ['admin', t.navAdmin] : ['profile', t.navProfile],
                ] as Array<[NavTab, string]>
              ).map(([tabKey, label]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => navigateTab(tabKey)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 cursor-pointer ${
                    activeTab === tabKey
                      ? 'text-[#2DD4BF] border-[#13B8A6] font-semibold'
                      : 'border-transparent hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </nav>

            {/* Zone 3: 1 Primary Action */}
            <div className="shrink-0">
              {!authReady ? (
                <span className="text-xs text-slate-400">Loading...</span>
              ) : currentUser ? (
                <button
                  type="button"
                  onClick={() => navigateTab('profile')}
                  className="px-4 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-xs sm:text-sm font-semibold hover:bg-white/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {(currentUser.fullName || 'Account').trim().split(' ')[0] || 'Account'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="px-4 sm:px-5 py-2 rounded-xl bg-[#13B8A6] text-[#091326] text-xs sm:text-sm font-bold hover:bg-[#19CBB7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.signIn}
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Sub-header toolbar sits directly under header on inner tabs; on Home it sits below the full-bleed Hero */}
        {activeTab !== 'home' && workspaceToolbar}

        {/* Offline Connectivity Banner */}
        <OfflineIndicator />

        {/* Toast Notification */}
        {toastMsg && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 w-full">
            <div className="px-4 py-3 rounded-xl bg-[#101D35] border border-white/10 text-white text-sm flex items-center justify-between gap-4 shadow-lg">
              <span>{toastMsg}</span>
              <button
                type="button"
                onClick={() => setToastMsg('')}
                className="text-xs font-semibold text-[#2DD4BF] hover:text-white whitespace-nowrap"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Main Content Viewport */}
        <main
          className={
            activeTab === 'home'
              ? 'flex-1 w-full'
              : 'flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8'
          }
        >
          {(activeTab === 'home' || activeTab === 'search') && (
            <HomeAndSearchView
              mode={activeTab}
              t={t}
              language={language}
              currentUser={currentUser}
              rides={publicRides}
              upcomingBookings={upcomingBookings}
              filters={filters}
              recentSearches={recentSearches}
              loadingRides={loadingRides}
              isAdmin={isAdmin}
              utilityToolbar={activeTab === 'home' ? workspaceToolbar : undefined}
              onUpdateFilters={setFilters}
              onExecuteSearch={handleExecuteSearch}
              onSelectRide={setPreviewRide}
              onBookRide={setSelectedRide}
              onRequireAuth={handleSignIn}
              onNavigatePublish={() => {
                setAppMode('driver');
                navigateTab('publish');
              }}
              onNavigateBookings={() => navigateTab('bookings')}
              onOpenInfo={openInfoSection}
              onOpenLatestChat={handleOpenLatestChat}
              onSeedSampleRides={handleSeedSampleRides}
            />
          )}

          {activeTab === 'publish' && (
            <PublishAndDriverView
              currentUser={currentUser}
              vehicles={vehicles}
              driverRides={driverRides}
              driverBookings={driverBookings}
              isAdmin={isAdmin}
              onRequireAuth={handleSignIn}
              onRefreshAll={refreshAll}
              onOpenChat={(booking) => setChatModalState({ booking, tab: 'chat' })}
            />
          )}

          {activeTab === 'bookings' && (
            <BookingsView
              currentUser={currentUser}
              bookings={passengerBookings}
              onRequireAuth={handleSignIn}
              onRefresh={refreshAll}
              onOpenBookingModal={(booking, tab) => setChatModalState({ booking, tab })}
              onBrowseRides={() => navigateTab('search')}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileAndInfoView
              currentUser={currentUser}
              language={language}
              myReports={myReports}
              initialInfoTab={profileInfoTab}
              focusLegalFirst={focusLegalFirst}
              onSelectInfoTab={(section) => {
                setProfileInfoTab(section);
                if (focusLegalFirst) {
                  syncUrl(infoSectionToPath(section), true);
                }
              }}
              onChangeLanguage={setLanguage}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onRefresh={refreshAll}
              onSwitchToDriverWorkspace={() => {
                setAppMode('driver');
                navigateTab('publish');
              }}
            />
          )}

          {activeTab === 'admin' && (
            <AdminDashboardView isAdmin={isAdmin} onRefreshPublicRides={refreshPublicRides} />
          )}
        </main>

        {/* Deep Midnight Navy Brand Footer */}
        <footer className="bg-[#0A1426] text-slate-300 border-t border-white/10 mt-14">
          {/* Brand Pillars Strip echoing the showcase footer */}
          <div className="border-b border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
              {[
                [ShieldCheck, 'Trust & Safety'],
                [Rocket, 'Modern Experience'],
                [Zap, 'Fast Booking'],
                [Users, 'Community Focused'],
                [Leaf, 'Eco-Friendly Travel'],
              ].map(([IconComp, label]) => {
                const Icon = IconComp as typeof ShieldCheck;
                return (
                  <div key={String(label)} className="flex items-center gap-3">
                    <Icon className="w-5 h-5 text-[#2DD4BF] shrink-0" />
                    <span className="text-xs sm:text-sm font-semibold text-white">{String(label)}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-3.5">
              <RuvyqoLogoMark className="w-10 h-8 shrink-0" />
              <div>
                <p className="font-display text-base font-extrabold tracking-tight text-white">RUVYQO</p>
                <p className="text-[11px] font-bold tracking-wider text-[#2DD4BF] uppercase">
                  Your Ride. Your Way.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
              <button type="button" onClick={() => openInfoSection('how')} className="hover:text-[#2DD4BF] transition-colors">
                How It Works
              </button>
              <button type="button" onClick={() => openInfoSection('safety')} className="hover:text-[#2DD4BF] transition-colors">
                Safety
              </button>
              <button type="button" onClick={() => openInfoSection('about')} className="hover:text-[#2DD4BF] transition-colors">
                About
              </button>
              <button type="button" onClick={() => openInfoSection('help')} className="hover:text-[#2DD4BF] transition-colors">
                Help Centre
              </button>
              <button type="button" onClick={() => openInfoSection('terms')} className="hover:text-[#2DD4BF] transition-colors">
                Terms
              </button>
              <button type="button" onClick={() => openInfoSection('privacy')} className="hover:text-[#2DD4BF] transition-colors cursor-pointer">
                Privacy
              </button>
              <button type="button" onClick={() => openInfoSection('delete-account')} className="hover:text-[#2DD4BF] transition-colors cursor-pointer">
                Delete Account
              </button>
            </div>
          </div>

          <div className="border-t border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
              <span>RUVYQO Mobility Pvt. Ltd. · Pune, Maharashtra, India</span>
              <PWAInstallButton variant="dark" />
            </div>
          </div>
        </footer>

        {/* Mobile Bottom Navigation (60px height — keeps header + bottom nav under 15% of viewport) */}
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] pb-safe bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center"
        >
          {(
            [
              ['home', t.navHome, Home],
              ['search', t.navSearch, Compass],
              ['publish', t.navPublish, PlusCircle],
              ['bookings', t.navBookings, Briefcase],
              ['profile', t.navProfile, User],
            ] as Array<[NavTab, string, typeof Home]>
          ).map(([key, label, Icon]) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => navigateTab(key)}
                className={`relative h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                  active ? 'text-[#101D35]' : 'text-slate-500'
                }`}
              >
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-[#13B8A6]" />
                )}
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.4] text-[#101D35]' : 'stroke-[1.9]'}`} />
                <span className="truncate max-w-[60px]">{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Modals */}
        {previewRide && (
          <RoutePreviewModal
            ride={previewRide}
            onClose={() => setPreviewRide(null)}
            onProceedToBooking={(ride) => {
              setPreviewRide(null);
              setSelectedRide(ride);
            }}
          />
        )}

        {selectedRide && (
          <RideDetailModal
            ride={selectedRide}
            currentUser={currentUser}
            onClose={() => setSelectedRide(null)}
            onRequireAuth={handleSignIn}
            onConfirmBooking={handleConfirmBooking}
          />
        )}

        {chatModalState && currentUser && (
          <BookingChatModal
            booking={chatModalState.booking}
            currentUser={currentUser}
            initialTab={chatModalState.tab}
            onClose={() => setChatModalState(null)}
            onRefresh={() => void refreshAll()}
          />
        )}
    </div>
  );
}
