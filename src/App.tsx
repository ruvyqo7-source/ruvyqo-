import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { BookOpen, Compass, Home, PlusCircle, User } from 'lucide-react';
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
import { ProfileAndInfoView } from './components/ProfileAndInfoView.tsx';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { RideDetailModal } from './components/RideDetailModal.tsx';
import { RoutePreviewModal } from './components/RoutePreviewModal.tsx';
import { BookingChatModal } from './components/BookingChatModal.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { PWAInstallButton } from './components/PWAInstallButton.tsx';

const RECENT_SEARCHES_KEY = 'ruvyqo_recent_searches';

function loadRecentSearches(): Array<{ from: string; to: string; date: string }> {
  try {
    const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('home');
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

  const t = TRANSLATIONS[language];

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? '' : prev));
    }, 4500);
  };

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
        setLanguage(profile.preferredLanguage || 'en');
        setAppMode(profile.activeMode || 'passenger');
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
    setActiveTab('home');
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
    setActiveTab('search');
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
    setActiveTab('bookings');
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
      setActiveTab('publish');
    } else if (activeTab === 'publish') {
      setActiveTab('home');
    }
  };

  const upcomingBookings = passengerBookings.filter(
    (b) => b.status === 'pending' || b.status === 'confirmed',
  );

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] pb-20 md:pb-0">
        {/* Strict 3-Zone Top Bar Contract */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Brand Wordmark only */}
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
            >
              RUVYQO
            </button>

            {/* Zone 2: 5 concise single-line text links */}
            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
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
                  onClick={() => setActiveTab(tabKey)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    activeTab === tabKey
                      ? 'text-slate-900 border-[#0D9488] font-semibold'
                      : 'border-transparent hover:text-slate-900'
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
                  onClick={() => setActiveTab('profile')}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {currentUser.fullName.split(' ')[0]}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="px-4 py-2 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] transition-colors whitespace-nowrap shrink-0"
                >
                  {t.signIn}
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Sub-header Workspace Toolbar (Mode Toggle + Language + Quick Admin Link) */}
        <div className="border-b border-slate-200/80 bg-white/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => handleModeSwitch('passenger')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  appMode === 'passenger' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.passengerMode}
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch('driver')}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  appMode === 'driver' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.driverMode}
              </button>
            </div>

            <div className="flex items-center gap-3 sm:gap-4 text-xs">
              <PWAInstallButton />
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setActiveTab('admin')}
                  className="font-semibold text-[#0D9488] hover:underline whitespace-nowrap"
                >
                  Admin Panel
                </button>
              )}
              <div className="flex items-center gap-1.5 text-slate-600">
                {(['en', 'mr', 'hi'] as LanguageCode[]).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`px-2 py-1 rounded-md font-medium transition-colors ${
                      language === lang ? 'bg-slate-900 text-white' : 'hover:bg-slate-100 text-slate-600'
                    }`}
                  >
                    {lang === 'en' ? 'EN' : lang === 'mr' ? 'मराठी' : 'हिन्दी'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Offline Connectivity Banner */}
        <OfflineIndicator />

        {/* Toast Notification */}
        {toastMsg && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 w-full">
            <div className="px-4 py-3 rounded-xl bg-slate-900 text-white text-sm flex items-center justify-between gap-4">
              <span>{toastMsg}</span>
              <button
                type="button"
                onClick={() => setToastMsg('')}
                className="text-xs text-slate-300 hover:text-white"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
          {(activeTab === 'home' || activeTab === 'search') && (
            <HomeAndSearchView
              mode={activeTab}
              t={t}
              rides={publicRides}
              upcomingBookings={upcomingBookings}
              filters={filters}
              recentSearches={recentSearches}
              loadingRides={loadingRides}
              isAdmin={isAdmin}
              onUpdateFilters={setFilters}
              onExecuteSearch={handleExecuteSearch}
              onSelectRide={setPreviewRide}
              onBookRide={setSelectedRide}
              onNavigatePublish={() => {
                setAppMode('driver');
                setActiveTab('publish');
              }}
              onNavigateBookings={() => setActiveTab('bookings')}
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
              onBrowseRides={() => setActiveTab('search')}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileAndInfoView
              currentUser={currentUser}
              language={language}
              myReports={myReports}
              onChangeLanguage={setLanguage}
              onSignIn={handleSignIn}
              onSignOut={handleSignOut}
              onRefresh={refreshAll}
              onSwitchToDriverWorkspace={() => {
                setAppMode('driver');
                setActiveTab('publish');
              }}
            />
          )}

          {activeTab === 'admin' && (
            <AdminDashboardView isAdmin={isAdmin} onRefreshPublicRides={refreshPublicRides} />
          )}
        </main>

        {/* Quiet Footer */}
        <footer className="border-t border-slate-200 bg-white mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <div>
              <span className="font-bold text-slate-900 font-display">RUVYQO Mobility Pvt. Ltd.</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span>YOUR RIDE. YOUR WAY. · Pune, Maharashtra, India</span>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <button type="button" onClick={() => setActiveTab('profile')} className="hover:text-slate-900">
                How It Works
              </button>
              <button type="button" onClick={() => setActiveTab('profile')} className="hover:text-slate-900">
                Safety Guidelines
              </button>
              <button type="button" onClick={() => setActiveTab('profile')} className="hover:text-slate-900">
                Help Centre
              </button>
              <button type="button" onClick={() => setActiveTab('profile')} className="hover:text-slate-900">
                Terms & Privacy
              </button>
            </div>
          </div>
        </footer>

        {/* Mobile Bottom Navigation (5 Tabs matching PRD §18) */}
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center"
        >
          {(
            [
              ['home', t.navHome, Home],
              ['search', t.navSearch, Compass],
              ['publish', t.navPublish, PlusCircle],
              ['bookings', t.navBookings, BookOpen],
              ['profile', t.navProfile, User],
            ] as Array<[NavTab, string, typeof Home]>
          ).map(([key, label, Icon]) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                  active ? 'text-[#0D9488]' : 'text-slate-500'
                }`}
              >
                <Icon className="w-5 h-5" />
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
    </ErrorBoundary>
  );
}
