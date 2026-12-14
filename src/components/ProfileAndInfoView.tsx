import { useState, type FormEvent } from 'react';
import { HelpCircle, LogOut, Shield, User } from 'lucide-react';
import type { AppMode, LanguageCode, SafetyReport, UserProfile } from '../types/ruvyqo.ts';
import { submitSafetyReport, updateUserPreferences } from '../services/ruvyqoService.ts';
import { AvatarImg } from './AvatarImg.tsx';

interface ProfileAndInfoViewProps {
  currentUser: UserProfile | null;
  language: LanguageCode;
  myReports: SafetyReport[];
  onChangeLanguage: (lang: LanguageCode) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onRefresh: () => Promise<void>;
  onSwitchToDriverWorkspace: () => void;
}

type InfoSection = 'about' | 'how' | 'safety' | 'help' | 'terms' | 'privacy' | 'cancellation';

export function ProfileAndInfoView({
  currentUser,
  language,
  myReports,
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

  const [infoTab, setInfoTab] = useState<InfoSection>('how');
  const [ticketCategory, setTicketCategory] = useState<SafetyReport['category']>('other');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketBusy, setTicketBusy] = useState(false);
  const [ticketNotice, setTicketNotice] = useState('');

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
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        {!currentUser ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">Your RUVYQO Account</h1>
                <p className="text-sm text-slate-600">
                  Sign in with Google to manage Passenger & Driver modes, bookings, and preferences.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSignIn}
              className="px-5 py-2.5 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]"
            >
              Sign In with Google
            </button>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
              <div className="flex items-center gap-4">
                <AvatarImg src={currentUser.photoUrl} name={currentUser.fullName} sizeClass="w-14 h-14" />
                <div>
                  <h1 className="text-xl font-bold text-slate-900">{currentUser.fullName}</h1>
                  <p className="text-xs text-slate-500">
                    {currentUser.email} · Account: <span className="capitalize font-medium text-slate-800">{currentUser.accountStatus}</span> ·
                    Driver Check: <span className="capitalize font-medium text-slate-800">{currentUser.driverVerificationStatus}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number</label>
                <input
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Preferred Language</label>
                <select
                  value={language}
                  onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="en">English</option>
                  <option value="mr">मराठी (Marathi)</option>
                  <option value="hi">हिन्दी (Hindi)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Active Application Mode</label>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setActiveMode('passenger')}
                    className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                      activeMode === 'passenger' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Passenger Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMode('driver')}
                    className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                      activeMode === 'driver' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Driver Mode
                  </button>
                </div>
              </div>
            </div>

            {savedNotice && <p className="text-xs text-[#0D9488] font-medium">{savedNotice}</p>}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
              >
                {saving ? 'Saving...' : 'Save Account Preferences'}
              </button>
              <button
                type="button"
                onClick={onSwitchToDriverWorkspace}
                className="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50"
              >
                Open Driver Verification & Vehicles
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Website Information, Safety Guidelines & Policies (PRD §17 & §22) */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-[#0D9488]" />
            <h2 className="text-lg font-bold text-slate-900">RUVYQO Trust, Help & Legal Centre</h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['how', 'How It Works'],
                ['about', 'About Us'],
                ['safety', 'Safety Guidelines'],
                ['help', 'Help Centre'],
                ['cancellation', 'Cancellation'],
                ['terms', 'Terms'],
                ['privacy', 'Privacy'],
              ] as Array<[InfoSection, string]>
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setInfoTab(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  infoTab === k ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {infoTab === 'how' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-600">
            <div>
              <p className="font-bold text-slate-900 mb-1">01. Planned Route Publishing</p>
              <p>Drivers travelling between Maharashtra cities or daily IT parks publish their planned departure, pickup points, available seats, and per-seat cost contribution.</p>
            </div>
            <div>
              <p className="font-bold text-slate-900 mb-1">02. Seat Selection & Approval</p>
              <p>Passengers request 1 or more shared seats—or reserve the full vehicle privately—and coordinate pickup details via authorized in-booking chat.</p>
            </div>
            <div>
              <p className="font-bold text-slate-900 mb-1">03. Verified Travel & Ratings</p>
              <p>Seat availability updates transactionally on approval and cancellation. Post-trip 1–5 star ratings keep the RUVYQO community accountable.</p>
            </div>
          </div>
        )}

        {infoTab === 'about' && (
          <div className="space-y-2 text-sm text-slate-600 max-w-3xl leading-relaxed">
            <p className="font-bold text-slate-900">RUVYQO Mobility Pvt. Ltd. — YOUR RIDE. YOUR WAY.</p>
            <p>
              Launching in Maharashtra and engineered for expansion across India, RUVYQO connects drivers and passengers heading in the same direction. By sharing vacant seats on already-planned journeys, commuters save costs and reduce highway congestion.
            </p>
          </div>
        )}

        {infoTab === 'safety' && (
          <div className="space-y-2 text-sm text-slate-600 max-w-3xl leading-relaxed">
            <p className="font-bold text-slate-900">Safety & Community Guidelines</p>
            <p>1. Drivers submit Driving Licence, Vehicle RC, Insurance, and Permit details for admin verification.</p>
            <p>2. Always confirm the vehicle registration plate and driver profile before boarding.</p>
            <p>3. Use RUVYQO in-booking chat and report any safety or lost-and-found issue immediately.</p>
          </div>
        )}

        {infoTab === 'cancellation' && (
          <div className="space-y-2 text-sm text-slate-600 max-w-3xl leading-relaxed">
            <p className="font-bold text-slate-900">Cancellation & Refund Policy</p>
            <p>
              Passengers may cancel pending or confirmed bookings anytime prior to trip start; confirmed seats are released back to the ride immediately and prepaid contributions are marked for refund. Drivers cancelling confirmed rides trigger automatic passenger notifications.
            </p>
          </div>
        )}

        {infoTab === 'terms' && (
          <div className="space-y-2 text-sm text-slate-600 max-w-3xl leading-relaxed">
            <p className="font-bold text-slate-900">Terms & Conditions (Planned Carpooling Compliance)</p>
            <p>
              RUVYQO is a planned ride-sharing and cost-contribution platform, not an on-demand taxi dispatch or licensed transport operator. Drivers must hold valid Indian driving licences, active vehicle insurance, and eligible permits under Maharashtra and Indian motor vehicle regulations.
            </p>
          </div>
        )}

        {infoTab === 'privacy' && (
          <div className="space-y-2 text-sm text-slate-600 max-w-3xl leading-relaxed">
            <p className="font-bold text-slate-900">Privacy Policy</p>
            <p>
              Personal identity fields such as mobile numbers, email addresses, and driving licence numbers are isolated in owner-only private user records and never exposed on public ride listings. Booking chat messages are accessible solely to the booked passenger, ride driver, and authorized safety administrators.
            </p>
          </div>
        )}

        {infoTab === 'help' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <HelpCircle className="w-4 h-4 text-[#0D9488]" />
                Contact RUVYQO Support Desk
              </div>
              <p className="text-xs text-slate-600">
                Email: support@ruvyqo.in · Registered Office: Pune, Maharashtra, India
              </p>
              {currentUser ? (
                <form onSubmit={handleSupportSubmit} className="space-y-3 pt-2">
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value as SafetyReport['category'])}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    <option value="other">General Help / Booking Question</option>
                    <option value="lost_and_found">Lost & Found</option>
                    <option value="payment">Payment / Refund</option>
                    <option value="safety">Safety Escalation</option>
                  </select>
                  <textarea
                    rows={3}
                    required
                    minLength={5}
                    maxLength={600}
                    value={ticketDesc}
                    onChange={(e) => setTicketDesc(e.target.value)}
                    placeholder="Describe how our team can help..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  />
                  {ticketNotice && <p className="text-xs text-[#0D9488] font-medium">{ticketNotice}</p>}
                  <button
                    type="submit"
                    disabled={ticketBusy}
                    className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                  >
                    {ticketBusy ? 'Sending...' : 'Submit Support Ticket'}
                  </button>
                </form>
              ) : (
                <p className="text-xs text-slate-500">Sign in above to submit or track support tickets.</p>
              )}
            </div>

            <div className="lg:col-span-6 space-y-2">
              <p className="text-xs font-bold text-slate-900">Your Support & Safety Tickets</p>
              {myReports.length === 0 ? (
                <p className="text-xs text-slate-500">No support tickets submitted.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl px-4">
                  {myReports.map((rep) => (
                    <div key={rep.id} className="py-3 text-xs">
                      <div className="flex justify-between font-medium text-slate-900">
                        <span className="capitalize">{rep.category.replace('_', ' ')}</span>
                        <span className="capitalize text-[#0D9488]">{rep.status}</span>
                      </div>
                      <p className="text-slate-600 mt-1">{rep.description}</p>
                      {rep.adminNotes && (
                        <p className="text-slate-800 mt-1 font-medium">Admin Note: {rep.adminNotes}</p>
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
