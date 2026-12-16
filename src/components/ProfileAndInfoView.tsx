import { useEffect, useState, type FormEvent } from 'react';
import { HelpCircle, LogOut, Shield, User } from 'lucide-react';
import type { AppMode, LanguageCode, SafetyReport, UserProfile } from '../types/ruvyqo.ts';
import { submitSafetyReport, updateUserPreferences } from '../services/ruvyqoService.ts';
import { AvatarImg } from './AvatarImg.tsx';

export type InfoSection = 'about' | 'how' | 'safety' | 'help' | 'terms' | 'privacy' | 'cancellation';

interface ProfileAndInfoViewProps {
  currentUser: UserProfile | null;
  language: LanguageCode;
  myReports: SafetyReport[];
  initialInfoTab?: InfoSection;
  onChangeLanguage: (lang: LanguageCode) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onRefresh: () => Promise<void>;
  onSwitchToDriverWorkspace: () => void;
}

export function ProfileAndInfoView({
  currentUser,
  language,
  myReports,
  initialInfoTab = 'how',
  onChangeLanguage,
  onSignIn,
  onSignOut,
  onRefresh,
  onSwitchToDriverWorkspace,
}: ProfileAndInfoViewProps) {
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [mobile, setMobile] = useState(currentUser?.mobile || '');
  const [photoUrl, setPhotoUrl] = useState(currentUser?.photoUrl || '');
  const [activeMode, setActiveMode] = useState<AppMode>(currentUser?.activeMode || 'passenger');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  const [infoTab, setInfoTab] = useState<InfoSection>(initialInfoTab);
  const [ticketCategory, setTicketCategory] = useState<SafetyReport['category']>('other');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketBusy, setTicketBusy] = useState(false);
  const [ticketNotice, setTicketNotice] = useState('');

  useEffect(() => {
    setInfoTab(initialInfoTab);
  }, [initialInfoTab]);

  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.fullName || '');
      setMobile(currentUser.mobile || '');
      setPhotoUrl(currentUser.photoUrl || '');
      setActiveMode(currentUser.activeMode || 'passenger');
    }
  }, [currentUser]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setSaving(true);
    setSavedNotice('');
    try {
      await updateUserPreferences(currentUser.uid, {
        fullName: fullName || currentUser.fullName,
        mobile,
        photoUrl,
        preferredLanguage: language,
        activeMode,
      });
      setSavedNotice('Profile and preferences saved.');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleSupportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser || ticketDesc.trim().length < 5) return;
    setTicketBusy(true);
    setTicketNotice('');
    try {
      await submitSafetyReport(currentUser.uid, currentUser.fullName, {
        targetType: 'support',
        targetId: 'help-centre',
        category: ticketCategory,
        description: ticketDesc,
      });
      setTicketDesc('');
      setTicketNotice('Support ticket logged. Our Maharashtra support desk will respond shortly.');
      await onRefresh();
    } finally {
      setTicketBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Account & Mode Switcher */}
      <div className="bg-white border border-mist-border rounded-2xl p-6 sm:p-8">
        {!currentUser ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-mist text-petrol flex items-center justify-center">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h1 className="font-display text-xl font-extrabold text-petrol">Your RUVYQO account</h1>
                <p className="text-sm text-petrol-muted">
                  Sign in with Google to manage passenger & driver modes, bookings, and preferences.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="px-6 py-2.5 rounded-full bg-mobility text-white text-sm font-bold hover:bg-mobility-hover transition-colors"
            >
              Sign in with Google
            </button>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-mist-border pb-5">
              <div className="flex items-center gap-4">
                <AvatarImg
                  src={currentUser.photoUrl}
                  name={currentUser.fullName}
                  sizeClass="w-14 h-14"
                  verified={currentUser.driverVerificationStatus === 'approved'}
                />
                <div>
                  <h1 className="font-display text-xl font-extrabold text-petrol">{currentUser.fullName}</h1>
                  <p className="text-xs text-petrol-muted">
                    {currentUser.email} · Account:{' '}
                    <span className="capitalize font-semibold text-petrol">{currentUser.accountStatus}</span> · Driver
                    check:{' '}
                    <span className="capitalize font-semibold text-petrol">
                      {currentUser.driverVerificationStatus}
                    </span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="px-4 py-2 rounded-full border border-mist-border text-xs font-bold text-petrol hover:bg-mist flex items-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-petrol mb-1">Full name</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mist-border text-sm text-petrol focus:outline-none focus:border-mobility"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-petrol mb-1">Mobile number</label>
                <input
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mist-border text-sm text-petrol focus:outline-none focus:border-mobility"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-petrol mb-1">Preferred language</label>
                <select
                  value={language}
                  onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-mist-border text-sm text-petrol bg-white focus:outline-none focus:border-mobility"
                >
                  <option value="en">English</option>
                  <option value="mr">मराठी (Marathi)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-petrol mb-1">Default mode</label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-mist border border-mist-border rounded-full">
                  <button
                    type="button"
                    onClick={() => setActiveMode('passenger')}
                    className={`py-2 text-xs font-bold rounded-full transition-colors ${
                      activeMode === 'passenger' ? 'bg-petrol text-white' : 'text-petrol-muted hover:text-petrol'
                    }`}
                  >
                    Passenger
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMode('driver')}
                    className={`py-2 text-xs font-bold rounded-full transition-colors ${
                      activeMode === 'driver' ? 'bg-petrol text-white' : 'text-petrol-muted hover:text-petrol'
                    }`}
                  >
                    Driver
                  </button>
                </div>
              </div>
            </div>

            {savedNotice && <p className="text-xs text-mobility font-semibold">{savedNotice}</p>}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-full bg-mobility text-white text-xs font-bold hover:bg-mobility-hover transition-colors"
              >
                {saving ? 'Saving...' : 'Save preferences'}
              </button>
              <button
                type="button"
                onClick={onSwitchToDriverWorkspace}
                className="px-5 py-2.5 rounded-full border border-mist-border text-xs font-bold text-petrol hover:bg-mist transition-colors"
              >
                Driver verification & vehicles
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Trust, Help & Legal Centre */}
      <div className="bg-white border border-mist-border rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-mist-border pb-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-mobility" />
            <h2 className="font-display text-lg font-extrabold text-petrol">Trust, help & legal centre</h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['how', 'How it works'],
                ['about', 'About us'],
                ['safety', 'Safety'],
                ['help', 'Help centre'],
                ['cancellation', 'Cancellation'],
                ['terms', 'Terms'],
                ['privacy', 'Privacy'],
              ] as Array<[InfoSection, string]>
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setInfoTab(k)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  infoTab === k ? 'bg-petrol text-white' : 'bg-mist text-petrol-muted hover:text-petrol'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {infoTab === 'how' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-petrol-muted">
            <div>
              <p className="font-display font-bold text-petrol mb-1">01. Planned route publishing</p>
              <p className="leading-relaxed">
                Drivers travelling between Maharashtra cities or daily IT parks publish their planned departure, pickup
                points, available seats, and per-seat cost contribution.
              </p>
            </div>
            <div>
              <p className="font-display font-bold text-petrol mb-1">02. Seat selection & approval</p>
              <p className="leading-relaxed">
                Passengers request 1 or more shared seats—or reserve the full vehicle privately—and coordinate pickup
                details via in-booking chat.
              </p>
            </div>
            <div>
              <p className="font-display font-bold text-petrol mb-1">03. Verified travel & ratings</p>
              <p className="leading-relaxed">
                Seat availability updates automatically on approval and cancellation. Post-trip 1–5 star ratings keep
                the RUVYQO community accountable.
              </p>
            </div>
          </div>
        )}

        {infoTab === 'about' && (
          <div className="space-y-2 text-sm text-petrol-muted max-w-3xl leading-relaxed">
            <p className="font-display font-bold text-petrol">RUVYQO Mobility Pvt. Ltd. — Your ride. Your way.</p>
            <p>
              Launching in Maharashtra and built for expansion across India, RUVYQO connects drivers and passengers
              heading in the same direction. By sharing vacant seats on already-planned journeys, commuters save costs
              and reduce highway congestion.
            </p>
          </div>
        )}

        {infoTab === 'safety' && (
          <div className="space-y-2 text-sm text-petrol-muted max-w-3xl leading-relaxed">
            <p className="font-display font-bold text-petrol">Safety & community guidelines</p>
            <p>1. Drivers submit driving licence, vehicle RC, insurance, and permit details for verification.</p>
            <p>2. Always confirm the vehicle registration plate and driver profile before boarding.</p>
            <p>3. Use RUVYQO in-booking chat and report any safety or lost-and-found issue immediately.</p>
          </div>
        )}

        {infoTab === 'cancellation' && (
          <div className="space-y-2 text-sm text-petrol-muted max-w-3xl leading-relaxed">
            <p className="font-display font-bold text-petrol">Cancellation & refund policy</p>
            <p>
              Passengers may cancel pending or confirmed bookings anytime prior to trip start; confirmed seats are
              released back to the ride immediately and prepaid contributions are marked for refund. Drivers cancelling
              confirmed rides trigger automatic passenger notifications.
            </p>
          </div>
        )}

        {infoTab === 'terms' && (
          <div className="space-y-2 text-sm text-petrol-muted max-w-3xl leading-relaxed">
            <p className="font-display font-bold text-petrol">Terms & conditions</p>
            <p>
              RUVYQO is a planned ride-sharing and cost-contribution platform, not an on-demand taxi dispatch or
              licensed transport operator. Drivers must hold valid Indian driving licences, active vehicle insurance,
              and eligible permits under Maharashtra and Indian motor vehicle regulations.
            </p>
          </div>
        )}

        {infoTab === 'privacy' && (
          <div className="space-y-2 text-sm text-petrol-muted max-w-3xl leading-relaxed">
            <p className="font-display font-bold text-petrol">Privacy policy</p>
            <p>
              Personal identity fields such as mobile numbers, email addresses, and driving licence numbers are
              isolated in owner-only private user records and never exposed on public ride listings. Booking chat
              messages are accessible solely to the booked passenger, ride driver, and authorized safety administrators.
            </p>
          </div>
        )}

        {infoTab === 'help' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center gap-2 text-petrol font-display font-bold text-sm">
                <HelpCircle className="w-4 h-4 text-mobility" />
                Contact RUVYQO support desk
              </div>
              <p className="text-xs text-petrol-muted">
                Email: support@ruvyqo.in · Registered Office: Pune, Maharashtra, India
              </p>
              {currentUser ? (
                <form onSubmit={handleSupportSubmit} className="space-y-3 pt-2">
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value as SafetyReport['category'])}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mist-border text-xs text-petrol bg-white focus:outline-none focus:border-mobility"
                  >
                    <option value="other">General help / booking question</option>
                    <option value="lost_and_found">Lost & found</option>
                    <option value="payment">Payment / refund</option>
                    <option value="safety">Safety escalation</option>
                  </select>
                  <textarea
                    rows={3}
                    required
                    minLength={5}
                    maxLength={600}
                    value={ticketDesc}
                    onChange={(e) => setTicketDesc(e.target.value)}
                    placeholder="Describe how our team can help..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-mist-border text-sm text-petrol focus:outline-none focus:border-mobility"
                  />
                  {ticketNotice && <p className="text-xs text-mobility font-semibold">{ticketNotice}</p>}
                  <button
                    type="submit"
                    disabled={ticketBusy}
                    className="px-5 py-2.5 rounded-full bg-petrol text-white text-xs font-bold hover:bg-petrol-dark transition-colors"
                  >
                    {ticketBusy ? 'Sending...' : 'Submit support ticket'}
                  </button>
                </form>
              ) : (
                <p className="text-xs text-petrol-muted">Sign in above to submit or track support tickets.</p>
              )}
            </div>

            <div className="lg:col-span-6 space-y-2">
              <p className="text-xs font-bold text-petrol">Your support & safety tickets</p>
              {myReports.length === 0 ? (
                <p className="text-xs text-petrol-muted">No support tickets submitted.</p>
              ) : (
                <div className="divide-y divide-mist-divider border-y border-mist-border">
                  {myReports.map((rep) => (
                    <div key={rep.id} className="py-3 text-xs">
                      <div className="flex justify-between font-semibold text-petrol">
                        <span className="capitalize">{rep.category.replace('_', ' ')}</span>
                        <span className="capitalize text-mobility">{rep.status}</span>
                      </div>
                      <p className="text-petrol-muted mt-1">{rep.description}</p>
                      {rep.adminNotes && (
                        <p className="text-petrol mt-1 font-medium">Admin note: {rep.adminNotes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
