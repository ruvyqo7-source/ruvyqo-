import { useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, ShieldAlert, ShieldCheck, XCircle } from 'lucide-react';
import type { Booking, Ride, SafetyReport, UserProfile, Vehicle } from '../types/ruvyqo.ts';
import {
  adminCancelRide,
  adminResolveReport,
  adminUpdateAccountStatus,
  adminUpdateDriverVerification,
  adminUpdateVehicleStatus,
  fetchAdminSnapshot,
  seedSampleMaharashtraData,
} from '../services/ruvyqoService.ts';

interface AdminDashboardViewProps {
  isAdmin: boolean;
  onRefreshPublicRides: () => Promise<void>;
}

export function AdminDashboardView({ isAdmin, onRefreshPublicRides }: AdminDashboardViewProps) {
  const [tab, setTab] = useState<'overview' | 'verifications' | 'rides' | 'users' | 'reports'>('overview');
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [rides, setRides] = useState<Ride[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reports, setReports] = useState<SafetyReport[]>([]);
  const [notice, setNotice] = useState('');
  const [userSearch, setUserSearch] = useState('');

  const loadSnapshot = async () => {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const snap = await fetchAdminSnapshot();
      setUsers(snap.users);
      setVehicles(snap.vehicles);
      setRides(snap.rides);
      setBookings(snap.bookings);
      setReports(snap.reports);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSnapshot();
  }, [isAdmin]);

  if (!isAdmin) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-xl mx-auto space-y-3">
        <ShieldAlert className="w-10 h-10 text-slate-400 mx-auto" />
        <h1 className="text-xl font-bold text-[#101D35]">Administrator Access Required</h1>
        <p className="text-sm text-slate-600">
          This governance console is restricted to authorized RUVYQO administrator accounts.
        </p>
      </div>
    );
  }

  const verifiedDriversCount = users.filter((u) => u.driverVerificationStatus === 'approved').length;
  const completedTripsCount = bookings.filter((b) => b.status === 'completed').length;
  const cancelledTripsCount = bookings.filter((b) => b.status === 'cancelled' || b.status === 'rejected').length;
  const totalVolume = bookings
    .filter((b) => b.status === 'confirmed' || b.status === 'completed')
    .reduce((sum, b) => sum + b.totalAmount, 0);

  const handleSeed = async () => {
    setNotice('');
    const count = await seedSampleMaharashtraData();
    setNotice(`Seeded ${count} live Maharashtra rides and 3 verified driver profiles into Firestore.`);
    await Promise.all([loadSnapshot(), onRefreshPublicRides()]);
  };

  const filteredUsers = users.filter((u) =>
    `${u.fullName} ${u.email || ''} ${u.mobile || ''}`.toLowerCase().includes(userSearch.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">RUVYQO Operations Governance</p>
          <h1 className="text-2xl font-bold text-[#101D35] tracking-tight">Admin Dashboard</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSeed}
            className="px-4 py-2 rounded-xl bg-[#13B8A6] text-[#091326] text-xs font-bold hover:bg-[#19CBB7]"
          >
            Seed Sample Maharashtra Rides
          </button>
          <button
            type="button"
            onClick={() => void loadSnapshot()}
            className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {notice && <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-sm text-teal-900">{notice}</div>}

      {/* Admin Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-fit max-w-full overflow-x-auto">
        {(
          [
            ['overview', 'Overview'],
            ['verifications', `Approvals (${vehicles.filter((v) => v.verificationStatus === 'pending').length + users.filter((u) => u.driverVerificationStatus === 'pending').length})`],
            ['rides', `Rides & Bookings (${rides.length})`],
            ['users', `Users (${users.length})`],
            ['reports', `Reports (${reports.filter((r) => r.status !== 'resolved').length})`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`px-4 py-2 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
              tab === k ? 'bg-white text-[#101D35] shadow-sm' : 'text-slate-600 hover:text-[#101D35]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            ['Total Users', users.length],
            ['Verified Drivers', verifiedDriversCount],
            ['Published Rides', rides.length],
            ['Total Bookings', bookings.length],
            ['Completed Trips', completedTripsCount],
            ['Cancelled / Rejected', cancelledTripsCount],
            ['Open Reports', reports.filter((r) => r.status === 'open').length],
            ['Gross Booking Volume', `₹${totalVolume}`],
          ].map(([label, val]) => (
            <div key={String(label)} className="bg-white border border-slate-200 rounded-2xl p-5">
              <p className="text-xs text-slate-500">{label}</p>
              <p className="text-2xl font-extrabold font-mono-tabular text-[#101D35] mt-1">{val}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'verifications' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#101D35]">Driver Applications</h2>
            {users.filter((u) => u.driverVerificationStatus !== 'none').length === 0 ? (
              <p className="text-xs text-slate-500">No driver verification applications submitted yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {users
                  .filter((u) => u.driverVerificationStatus !== 'none')
                  .map((u) => (
                    <div key={u.uid} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#101D35]">{u.fullName}</p>
                        <p className="text-xs text-slate-500 font-mono-tabular">
                          DL: {u.drivingLicenceNumber || 'N/A'} · Status:{' '}
                          <span className="capitalize font-sans font-semibold text-slate-800">
                            {u.driverVerificationStatus}
                          </span>
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateDriverVerification(u.uid, 'approved');
                            await loadSnapshot();
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#13B8A6] text-[#091326] text-xs font-bold flex items-center gap-1"
                        >
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateDriverVerification(u.uid, 'rejected');
                            await loadSnapshot();
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#101D35]">Vehicle Verification Queue</h2>
            {vehicles.length === 0 ? (
              <p className="text-xs text-slate-500">No vehicles submitted yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {vehicles.map((v) => (
                  <div key={v.id} className="py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#101D35]">
                        {v.brand} {v.model} · <span className="font-mono-tabular">{v.regNumber}</span>
                      </p>
                      <p className="text-xs text-slate-500">
                        RC: {v.rcNumber} · Ins. Exp: {v.insuranceExpiry} · Status:{' '}
                        <span className="capitalize font-semibold text-slate-800">{v.verificationStatus}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateVehicleStatus(v.id, 'approved');
                          await loadSnapshot();
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#13B8A6] text-[#091326] text-xs font-bold"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminUpdateVehicleStatus(v.id, 'rejected');
                          await loadSnapshot();
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'rides' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-3 font-medium">Route</th>
                <th className="pb-3 font-medium">Driver</th>
                <th className="pb-3 font-medium">Date & Time</th>
                <th className="pb-3 font-medium text-right">Seats</th>
                <th className="pb-3 font-medium text-right">Share</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rides.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="py-3 font-semibold text-[#101D35]">
                    {r.fromCity} → {r.toCity}
                  </td>
                  <td className="py-3 text-slate-700">{r.driverName}</td>
                  <td className="py-3 font-mono-tabular text-slate-600">
                    {r.journeyDate} {r.departureTime}
                  </td>
                  <td className="py-3 text-right font-mono-tabular">
                    {r.availableSeats}/{r.totalSeats}
                  </td>
                  <td className="py-3 text-right font-mono-tabular">₹{r.contributionPerSeat}</td>
                  <td className="py-3 capitalize font-medium text-slate-800">{r.status}</td>
                  <td className="py-3 text-right">
                    {r.status !== 'cancelled' && r.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={async () => {
                          await adminCancelRide(r.id);
                          await Promise.all([loadSnapshot(), onRefreshPublicRides()]);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-red-200 text-red-700 font-semibold hover:bg-red-50"
                      >
                        Cancel Ride
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'users' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <input
            type="text"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search users by name, email, or mobile..."
            className="w-full sm:max-w-sm px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
          />
          <div className="divide-y divide-slate-100">
            {filteredUsers.map((u) => (
              <div key={u.uid} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#101D35]">{u.fullName}</p>
                  <p className="text-xs text-slate-500">
                    {u.email || 'No email'} · Mode: {u.activeMode} · Account:{' '}
                    <span className="font-semibold text-slate-800 capitalize">{u.accountStatus}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await adminUpdateAccountStatus(
                      u.uid,
                      u.accountStatus === 'active' ? 'suspended' : 'active',
                    );
                    await loadSnapshot();
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                    u.accountStatus === 'active'
                      ? 'border border-red-200 text-red-700 hover:bg-red-50'
                      : 'bg-[#13B8A6] text-[#091326] font-bold'
                  }`}
                >
                  {u.accountStatus === 'active' ? (
                    <>
                      <XCircle className="w-3.5 h-3.5" />
                      Suspend
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Reactivate
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
          {reports.length === 0 ? (
            <p className="text-xs text-slate-500">No safety reports or support tickets in queue.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {reports.map((rep) => (
                <div key={rep.id} className="py-4 flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 max-w-xl">
                    <p className="text-xs text-slate-500">
                      {rep.reporterName} · {rep.targetType} ({rep.targetId}) ·{' '}
                      <span className="capitalize font-semibold text-slate-800">{rep.category}</span> ·{' '}
                      <span className="capitalize font-semibold text-[#0D8A7C]">{rep.status}</span>
                    </p>
                    <p className="text-sm text-[#101D35]">{rep.description}</p>
                  </div>
                  {rep.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await adminResolveReport(rep.id, 'resolved', 'Reviewed and closed by RUVYQO Safety Desk.');
                        await loadSnapshot();
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#101D35] text-white text-xs font-semibold hover:bg-[#18294A]"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
