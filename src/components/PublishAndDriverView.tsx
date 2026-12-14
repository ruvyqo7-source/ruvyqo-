import { useState, type FormEvent } from 'react';
import {
  Car,
  CheckCircle2,
  MessageSquare,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  estimateRouteMetrics,
  getTomorrowDateStr,
  MAHARASHTRA_HUBS,
} from '../data/maharashtraRoutes.ts';
import type {
  Booking,
  Ride,
  RideType,
  UserProfile,
  Vehicle,
  VehicleType,
} from '../types/ruvyqo.ts';
import {
  createBookingRequest,
  deleteUserVehicle,
  markBookingCompleted,
  publishRide,
  registerVehicle,
  respondToBookingRequest,
  submitDriverApplication,
  updateRideStatusByDriver,
} from '../services/ruvyqoService.ts';
import { RouteMapSvg } from './RouteMapSvg.tsx';

interface PublishAndDriverViewProps {
  currentUser: UserProfile | null;
  vehicles: Vehicle[];
  driverRides: Ride[];
  driverBookings: Booking[];
  isAdmin: boolean;
  onRequireAuth: () => void;
  onRefreshAll: () => Promise<void>;
  onOpenChat: (booking: Booking) => void;
}

export function PublishAndDriverView({
  currentUser,
  vehicles,
  driverRides,
  driverBookings,
  isAdmin,
  onRequireAuth,
  onRefreshAll,
  onOpenChat,
}: PublishAndDriverViewProps) {
  const [subTab, setSubTab] = useState<'publish' | 'manage' | 'vehicles'>('publish');

  // Driver Verification Form State
  const [dlNumber, setDlNumber] = useState(currentUser?.drivingLicenceNumber || '');
  const [mobileNum, setMobileNum] = useState(currentUser?.mobile || '');
  const [verifyingBusy, setVerifyingBusy] = useState(false);

  // Vehicle Registration Form State
  const [regNumber, setRegNumber] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>('Sedan');
  const [color, setColor] = useState('');
  const [seatingCapacity, setSeatingCapacity] = useState(3);
  const [rcNumber, setRcNumber] = useState('');
  const [insuranceExpiry, setInsuranceExpiry] = useState('2027-08-15');
  const [permitType, setPermitType] = useState('Private Carpool Eligible');
  const [vehBusy, setVehBusy] = useState(false);

  // Publish Ride Form State
  const [rideType, setRideType] = useState<RideType>('intercity');
  const [fromCity, setFromCity] = useState('Pune');
  const [toCity, setToCity] = useState('Mumbai');
  const [pickupPoint, setPickupPoint] = useState('Wakad Flyover');
  const [dropPoint, setDropPoint] = useState('Dadar TT');
  const [stopsRaw, setStopsRaw] = useState('Lonavala, Panvel, Vashi');
  const [journeyDate, setJourneyDate] = useState(getTomorrowDateStr(1));
  const [departureTime, setDepartureTime] = useState('07:30');
  const [estimatedArrival, setEstimatedArrival] = useState('10:45');
  const [totalSeats, setTotalSeats] = useState(3);
  const [contributionPerSeat, setContributionPerSeat] = useState(420);
  const [privateBookingEnabled, setPrivateBookingEnabled] = useState(true);
  const [privateBookingPrice, setPrivateBookingPrice] = useState(1180);
  const [selectedVehicleId, setSelectedVehicleId] = useState('');
  const [customVehicleLabel, setCustomVehicleLabel] = useState('Hyundai Creta SX');
  const [customVehicleType, setCustomVehicleType] = useState<VehicleType>('SUV');
  const [customVehicleColor, setCustomVehicleColor] = useState('White');
  const [luggagePolicy, setLuggagePolicy] = useState('1 medium cabin bag per seat');
  const [musicPolicy, setMusicPolicy] = useState('Soft music / conversation');
  const [smokingPolicy, setSmokingPolicy] = useState('Strictly non-smoking');
  const [genderPreference, setGenderPreference] = useState('All passengers welcome');
  const [flexiblePickup, setFlexiblePickup] = useState(true);
  const [instructions, setInstructions] = useState('');

  const [busyMsg, setBusyMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  if (!currentUser) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-4 max-w-2xl mx-auto">
        <Car className="w-10 h-10 text-[#0D9488] mx-auto" />
        <h1 className="text-2xl font-bold text-slate-900">Driver Mode & Ride Publishing</h1>
        <p className="text-sm text-slate-600">
          Sign in to register your vehicle, submit driving licence details, publish planned rides across Maharashtra,
          and accept passenger seat requests.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-6 py-3 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E]"
        >
          Sign In to Continue
        </button>
      </div>
    );
  }

  const metrics = estimateRouteMetrics(fromCity, toCity);
  const intermediateStops = stopsRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);

  const selectedVeh = vehicles.find((v) => v.id === selectedVehicleId);

  const handleDriverVerify = async (e: FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    setBusyMsg('');
    setVerifyingBusy(true);
    try {
      const summary = vehicles[0]
        ? `${vehicles[0].brand} ${vehicles[0].model} · ${vehicles[0].vehicleType}`
        : `${customVehicleLabel} · ${customVehicleType}`;
      await submitDriverApplication(
        currentUser.uid,
        currentUser.fullName,
        mobileNum,
        dlNumber,
        currentUser.photoUrl || '',
        summary,
      );
      setBusyMsg('Driver verification application submitted for RUVYQO Admin review.');
      await onRefreshAll();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to submit driver verification.');
    } finally {
      setVerifyingBusy(false);
    }
  };

  const handleRegisterVehicle = async (e: FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    setBusyMsg('');
    setVehBusy(true);
    try {
      await registerVehicle(currentUser.uid, {
        regNumber,
        brand,
        model,
        vehicleType,
        color,
        seatingCapacity,
        rcNumber,
        insuranceExpiry,
        permitType,
      });
      setRegNumber('');
      setBrand('');
      setModel('');
      setColor('');
      setRcNumber('');
      setBusyMsg('Vehicle registered and queued for verification.');
      await onRefreshAll();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to register vehicle.');
    } finally {
      setVehBusy(false);
    }
  };

  const handlePublishRide = async (e: FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    setBusyMsg('');
    setActionBusy(true);
    try {
      const vehLabel = selectedVeh ? `${selectedVeh.brand} ${selectedVeh.model}` : customVehicleLabel;
      const vehType = selectedVeh ? selectedVeh.vehicleType : customVehicleType;
      const vehColor = selectedVeh ? selectedVeh.color : customVehicleColor;

      await publishRide(currentUser, {
        rideType,
        fromCity,
        toCity,
        pickupPoint,
        dropPoint,
        intermediateStops,
        journeyDate,
        departureTime,
        estimatedArrival,
        distanceKm: metrics.distanceKm,
        durationMinutes: metrics.durationMinutes,
        totalSeats,
        contributionPerSeat,
        privateBookingEnabled,
        privateBookingPrice: privateBookingEnabled ? privateBookingPrice : 0,
        vehicleLabel: vehLabel,
        vehicleType: vehType,
        vehicleColor: vehColor,
        luggagePolicy,
        musicPolicy,
        smokingPolicy,
        genderPreference,
        flexiblePickup,
        instructions,
      });
      setBusyMsg('Ride published! Passengers can now discover and request seats.');
      setSubTab('manage');
      await onRefreshAll();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to publish ride.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDecision = async (bookingId: string, decision: 'confirmed' | 'rejected') => {
    setErrMsg('');
    setActionBusy(true);
    try {
      await respondToBookingRequest(bookingId, decision);
      await onRefreshAll();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Failed to process booking request.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRideStatus = async (ride: Ride, nextStatus: Ride['status']) => {
    setErrMsg('');
    setActionBusy(true);
    try {
      await updateRideStatusByDriver(ride.id, nextStatus);
      if (nextStatus === 'completed') {
        const confirmed = driverBookings.filter((b) => b.rideId === ride.id && b.status === 'confirmed');
        for (const b of confirmed) {
          await markBookingCompleted(b.id);
        }
      }
      await onRefreshAll();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to update ride status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSimulateRequest = async (ride: Ride) => {
    setErrMsg('');
    setActionBusy(true);
    try {
      await createBookingRequest(currentUser, ride, {
        bookingType: 'shared',
        seatsRequested: 1,
        paymentMethod: 'UPI',
        passengerNotes: 'Joining from pickup landmark with 1 cabin bag.',
        overridePassenger: {
          uid: `demo_pax_${Date.now().toString().slice(-4)}`,
          name: 'Ananya Patil',
        },
      });
      await onRefreshAll();
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to create test request.');
    } finally {
      setActionBusy(false);
    }
  };

  const totalEarned = driverBookings
    .filter((b) => b.status === 'confirmed' || b.status === 'completed')
    .reduce((sum, b) => sum + b.contributionAmount, 0);

  return (
    <div className="space-y-6">
      {/* Header & Driver Mode Sub-Nav */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500">
            Driver Verification:{' '}
            <span className="font-semibold text-slate-900 capitalize">
              {currentUser.driverVerificationStatus}
            </span>{' '}
            · Contributions Earned:{' '}
            <span className="font-mono-tabular font-semibold text-[#0D9488]">₹{totalEarned}</span>
          </p>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">Driver Workspace</h1>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setSubTab('publish')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              subTab === 'publish' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Publish Ride
          </button>
          <button
            type="button"
            onClick={() => setSubTab('manage')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              subTab === 'manage' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            My Rides & Requests ({driverBookings.filter((b) => b.status === 'pending').length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('vehicles')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              subTab === 'vehicles' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Vehicles & DL ({vehicles.length})
          </button>
        </div>
      </div>

      {busyMsg && (
        <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-sm text-teal-900">{busyMsg}</div>
      )}
      {errMsg && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">{errMsg}</div>
      )}

      {/* TAB 1: PUBLISH A RIDE */}
      {subTab === 'publish' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handlePublishRide}
            className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold text-slate-900">Publish a Planned Ride</h2>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(['intercity', 'local'] as RideType[]).map((rt) => (
                  <button
                    key={rt}
                    type="button"
                    onClick={() => setRideType(rt)}
                    className={`px-3 py-1 text-xs font-semibold rounded-md ${
                      rideType === rt ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {rt === 'intercity' ? 'Intercity' : 'Local City'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Starting Location</label>
                <input
                  list="publish-hubs"
                  required
                  value={fromCity}
                  onChange={(e) => setFromCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Destination</label>
                <input
                  list="publish-hubs"
                  required
                  value={toCity}
                  onChange={(e) => setToCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <datalist id="publish-hubs">
                {MAHARASHTRA_HUBS.map((h) => (
                  <option key={h.name} value={h.name} />
                ))}
              </datalist>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Pickup Point</label>
                <input
                  required
                  value={pickupPoint}
                  onChange={(e) => setPickupPoint(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Drop Point</label>
                <input
                  required
                  value={dropPoint}
                  onChange={(e) => setDropPoint(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Intermediate Stops (comma-separated, up to 6)
              </label>
              <input
                value={stopsRaw}
                onChange={(e) => setStopsRaw(e.target.value)}
                placeholder="e.g., Lonavala, Panvel, Vashi"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Journey Date</label>
                <input
                  type="date"
                  required
                  value={journeyDate}
                  onChange={(e) => setJourneyDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Departure Time</label>
                <input
                  type="time"
                  required
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Est. Arrival</label>
                <input
                  type="time"
                  required
                  value={estimatedArrival}
                  onChange={(e) => setEstimatedArrival(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Available Passenger Seats</label>
                <select
                  value={totalSeats}
                  onChange={(e) => setTotalSeats(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-tabular bg-white"
                >
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <option key={n} value={n}>
                      {n} Seats
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Contribution Per Seat (INR)
                </label>
                <input
                  type="number"
                  min={20}
                  max={20000}
                  required
                  value={contributionPerSeat}
                  onChange={(e) => setContributionPerSeat(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-tabular"
                />
              </div>
            </div>

            {/* Private Vehicle Booking Option */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={privateBookingEnabled}
                  onChange={(e) => setPrivateBookingEnabled(e.target.checked)}
                  className="w-4 h-4 accent-[#0D9488]"
                />
                Allow Private Full-Vehicle Booking Option
              </label>
              {privateBookingEnabled && (
                <div>
                  <label className="block text-xs text-slate-600 mb-1">Private Full-Vehicle Contribution (INR)</label>
                  <input
                    type="number"
                    min={100}
                    max={50000}
                    value={privateBookingPrice}
                    onChange={(e) => setPrivateBookingPrice(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-mono-tabular"
                  />
                </div>
              )}
            </div>

            {/* Vehicle Selection */}
            {vehicles.length > 0 ? (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select Registered Vehicle</label>
                <select
                  value={selectedVehicleId}
                  onChange={(e) => setSelectedVehicleId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  <option value="">Use custom vehicle details below</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.brand} {v.model} ({v.regNumber} · {v.verificationStatus})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {!selectedVehicleId && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Vehicle Brand & Model</label>
                  <input
                    required
                    value={customVehicleLabel}
                    onChange={(e) => setCustomVehicleLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
                  <select
                    value={customVehicleType}
                    onChange={(e) => setCustomVehicleType(e.target.value as VehicleType)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="Hatchback">Hatchback</option>
                    <option value="Sedan">Sedan</option>
                    <option value="SUV">SUV</option>
                    <option value="MUV">MUV</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Colour</label>
                  <input
                    required
                    value={customVehicleColor}
                    onChange={(e) => setCustomVehicleColor(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
            )}

            {/* Ride Rules */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Luggage Policy</label>
                <input
                  value={luggagePolicy}
                  onChange={(e) => setLuggagePolicy(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Music Preference</label>
                <input
                  value={musicPolicy}
                  onChange={(e) => setMusicPolicy(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Smoking Policy</label>
                <input
                  value={smokingPolicy}
                  onChange={(e) => setSmokingPolicy(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Co-Traveller Preference</label>
                <input
                  value={genderPreference}
                  onChange={(e) => setGenderPreference(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={flexiblePickup}
                onChange={(e) => setFlexiblePickup(e.target.checked)}
                className="w-4 h-4 accent-[#0D9488]"
              />
              Allow flexible pickup/drop along highway corridor
            </label>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Additional Instructions (Optional)
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Meeting landmark, toll halt info, or trunk space notes..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={actionBusy}
              className="w-full min-h-[46px] px-5 py-3 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-semibold transition-colors"
            >
              {actionBusy ? 'Publishing Ride...' : 'Publish Planned Ride'}
            </button>
          </form>

          {/* Right Live Route Preview */}
          <div className="lg:col-span-5 space-y-4">
            <RouteMapSvg
              fromCity={fromCity}
              toCity={toCity}
              intermediateStops={intermediateStops}
              distanceKm={metrics.distanceKm}
              durationMinutes={metrics.durationMinutes}
              pickupPoint={pickupPoint}
              dropPoint={dropPoint}
            />
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2 text-xs text-slate-600">
              <p className="font-semibold text-sm text-slate-900">Driver Publishing Checklist</p>
              <p>1. Planned rides must be published prior to departure.</p>
              <p>2. Per-seat contributions share fuel & toll costs transparently.</p>
              <p>3. Seat counts update automatically when you accept passenger requests.</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MANAGE RIDES & REQUESTS */}
      {subTab === 'manage' && (
        <div className="space-y-6">
          {driverRides.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
              <p className="text-base font-semibold text-slate-900">No rides published yet</p>
              <p className="text-sm text-slate-600">Publish your next Maharashtra intercity or city commute to receive seat requests.</p>
              <button
                type="button"
                onClick={() => setSubTab('publish')}
                className="px-4 py-2 rounded-xl bg-[#0D9488] text-white text-xs font-semibold"
              >
                Publish Your First Ride
              </button>
            </div>
          ) : (
            driverRides.map((ride) => {
              const rideBookings = driverBookings.filter((b) => b.rideId === ride.id);
              return (
                <div key={ride.id} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <p className="text-xs text-slate-500">
                        {ride.journeyDate} · {ride.departureTime} · Status:{' '}
                        <span className="font-semibold text-slate-900 capitalize">{ride.status}</span>
                      </p>
                      <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                        {ride.fromCity} → {ride.toCity}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {ride.pickupPoint} to {ride.dropPoint} ·{' '}
                        <span className="font-mono-tabular font-semibold text-[#0D9488]">
                          {ride.availableSeats}/{ride.totalSeats} seats open
                        </span>{' '}
                        · <span className="font-mono-tabular">₹{ride.contributionPerSeat}/seat</span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isAdmin && ride.status === 'scheduled' && ride.availableSeats > 0 && (
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => handleSimulateRequest(ride)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          Simulate Passenger Request
                        </button>
                      )}
                      {ride.status === 'scheduled' && (
                        <>
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => handleRideStatus(ride, 'in_progress')}
                            className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                          >
                            Start Trip
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => handleRideStatus(ride, 'cancelled')}
                            className="px-3.5 py-1.5 rounded-lg border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50"
                          >
                            Cancel Ride
                          </button>
                        </>
                      )}
                      {ride.status === 'in_progress' && (
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => handleRideStatus(ride, 'completed')}
                          className="px-3.5 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E]"
                        >
                          Mark Trip Completed
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Bookings for this ride */}
                  {rideBookings.length === 0 ? (
                    <p className="text-xs text-slate-500">No passenger booking requests received yet for this ride.</p>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs font-semibold text-slate-700">Passenger Requests & Confirmed Travellers</p>
                      <div className="divide-y divide-slate-100">
                        {rideBookings.map((b) => (
                          <div key={b.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {b.passengerName}{' '}
                                <span className="text-xs font-normal text-slate-500">
                                  · {b.seatsBooked} {b.bookingType} seat(s) · ₹{b.contributionAmount} contribution
                                </span>
                              </p>
                              <p className="text-xs text-slate-500 font-mono-tabular mt-0.5">
                                {b.bookingRef} · Status: <span className="capitalize font-sans font-medium text-slate-800">{b.status}</span>
                                {b.passengerNotes ? ` · "${b.passengerNotes}"` : ''}
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              {b.status === 'pending' && (
                                <>
                                  <button
                                    type="button"
                                    disabled={actionBusy}
                                    onClick={() => handleDecision(b.id, 'confirmed')}
                                    className="px-3 py-1.5 rounded-lg bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] flex items-center gap-1"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Accept
                                  </button>
                                  <button
                                    type="button"
                                    disabled={actionBusy}
                                    onClick={() => handleDecision(b.id, 'rejected')}
                                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 flex items-center gap-1"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    Reject
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => onOpenChat(b)}
                                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-800 text-xs font-medium hover:bg-slate-50 flex items-center gap-1"
                              >
                                <MessageSquare className="w-3.5 h-3.5" />
                                Chat
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 3: VEHICLES & DRIVING LICENCE VERIFICATION */}
      {subTab === 'vehicles' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Driver Licence Verification */}
          <form
            onSubmit={handleDriverVerify}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Driver Verification</h2>
              <ShieldCheck className="w-5 h-5 text-[#0D9488]" />
            </div>
            <p className="text-xs text-slate-600">
              Current Status:{' '}
              <span className="font-semibold text-slate-900 capitalize">
                {currentUser.driverVerificationStatus}
              </span>
            </p>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number</label>
              <input
                required
                value={mobileNum}
                onChange={(e) => setMobileNum(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Driving Licence Number</label>
              <input
                required
                value={dlNumber}
                onChange={(e) => setDlNumber(e.target.value)}
                placeholder="MH12 20190012345"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono-tabular uppercase"
              />
            </div>
            <button
              type="submit"
              disabled={verifyingBusy}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center justify-center gap-2"
            >
              <UserCheck className="w-4 h-4" />
              {verifyingBusy ? 'Submitting...' : 'Submit Licence for Verification'}
            </button>
          </form>

          {/* Vehicle Registration & Fleet */}
          <div className="lg:col-span-7 space-y-6">
            <form
              onSubmit={handleRegisterVehicle}
              className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-900">Register a Vehicle</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Registration Number</label>
                  <input
                    required
                    value={regNumber}
                    onChange={(e) => setRegNumber(e.target.value)}
                    placeholder="MH-12-AB-4821"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-mono-tabular uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Vehicle Type</label>
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="Hatchback">Hatchback</option>
                    <option value="Sedan">Sedan</option>
                    <option value="SUV">SUV</option>
                    <option value="MUV">MUV</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Brand</label>
                  <input
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="Tata / Maruti / Hyundai"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Model</label>
                  <input
                    required
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    placeholder="Nexon / Virtus / Ertiga"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Colour</label>
                  <input
                    required
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="Pearl White"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Passenger Seat Capacity</label>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    required
                    value={seatingCapacity}
                    onChange={(e) => setSeatingCapacity(Number(e.target.value))}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">RC Number</label>
                  <input
                    required
                    value={rcNumber}
                    onChange={(e) => setRcNumber(e.target.value)}
                    placeholder="RC-MH12-90812"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-mono-tabular uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Insurance Expiry</label>
                  <input
                    type="date"
                    required
                    value={insuranceExpiry}
                    onChange={(e) => setInsuranceExpiry(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm font-mono-tabular"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Applicable Permit Details</label>
                <input
                  required
                  value={permitType}
                  onChange={(e) => setPermitType(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={vehBusy}
                className="px-5 py-2.5 rounded-xl bg-[#0D9488] text-white text-xs font-semibold hover:bg-[#0F766E] flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                {vehBusy ? 'Saving Vehicle...' : 'Add Vehicle for Admin Verification'}
              </button>
            </form>

            {vehicles.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">Your Registered Vehicles</h3>
                <div className="divide-y divide-slate-100">
                  {vehicles.map((v) => (
                    <div key={v.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {v.brand} {v.model} · <span className="font-mono-tabular">{v.regNumber}</span>
                        </p>
                        <p className="text-xs text-slate-500">
                          {v.vehicleType} · {v.color} · {v.seatingCapacity} seats · Verification:{' '}
                          <span className="font-semibold capitalize text-slate-800">{v.verificationStatus}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteUserVehicle(v.id);
                          await onRefreshAll();
                        }}
                        aria-label="Remove vehicle"
                        className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
