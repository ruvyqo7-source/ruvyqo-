import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
  onSnapshot,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { buildSampleRides, SAMPLE_DRIVER_PROFILES } from '../data/maharashtraRoutes.ts';
import type {
  AppMode,
  Booking,
  BookingType,
  ChatMessage,
  DriverPublicProfile,
  LanguageCode,
  PaymentMethod,
  Review,
  Ride,
  SafetyReport,
  UserProfile,
  Vehicle,
} from '../types/ruvyqo.ts';

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '_');
}

function generateBookingRef(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `RVQ-2026-${num}`;
}

export function calculateFareBreakdown(
  ride: Ride,
  bookingType: BookingType,
  seats: number,
): {
  seatsBooked: number;
  pricePerSeat: number;
  contributionAmount: number;
  platformFee: number;
  gstAmount: number;
  totalAmount: number;
} {
  const actualSeats = bookingType === 'private' ? Math.max(1, ride.availableSeats) : Math.max(1, seats);
  const contributionAmount =
    bookingType === 'private' && ride.privateBookingEnabled && ride.privateBookingPrice > 0
      ? ride.privateBookingPrice
      : ride.contributionPerSeat * actualSeats;
  const pricePerSeat =
    bookingType === 'private' ? Math.round(contributionAmount / actualSeats) : ride.contributionPerSeat;
  const platformFee = Math.max(15, Math.round(contributionAmount * 0.05));
  const gstAmount = Math.round(platformFee * 0.18);
  const totalAmount = contributionAmount + platformFee + gstAmount;
  return {
    seatsBooked: actualSeats,
    pricePerSeat,
    contributionAmount,
    platformFee,
    gstAmount,
    totalAmount,
  };
}

export async function ensureUserProfile(firebaseUser: User): Promise<UserProfile> {
  const path = `users/${firebaseUser.uid}`;
  try {
    const ref = doc(db, 'users', firebaseUser.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const newProfile: UserProfile = {
      uid: firebaseUser.uid,
      fullName: (firebaseUser.displayName || 'RUVYQO Member').slice(0, 80),
      mobile: '',
      email: firebaseUser.email || '',
      photoUrl: firebaseUser.photoURL || '',
      preferredLanguage: 'en',
      activeMode: 'passenger',
      driverVerificationStatus: 'none',
      accountStatus: 'active',
    };
    await setDoc(ref, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  payload: {
    fullName: string;
    mobile: string;
    photoUrl: string;
    preferredLanguage: LanguageCode;
    activeMode: AppMode;
  },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      fullName: payload.fullName.trim().slice(0, 80),
      mobile: payload.mobile.trim().slice(0, 20),
      photoUrl: payload.photoUrl.trim().slice(0, 500),
      preferredLanguage: payload.preferredLanguage,
      activeMode: payload.activeMode,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitDriverApplication(
  uid: string,
  fullName: string,
  mobile: string,
  drivingLicenceNumber: string,
  photoUrl: string,
  vehicleSummary: string,
): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      fullName: fullName.trim().slice(0, 80),
      mobile: mobile.trim().slice(0, 20),
      drivingLicenceNumber: drivingLicenceNumber.trim().slice(0, 40),
      driverVerificationStatus: 'pending',
      updatedAt: serverTimestamp(),
    });
    const dpRef = doc(db, 'driverProfiles', uid);
    const existingDp = await getDoc(dpRef);
    if (existingDp.exists()) {
      batch.update(dpRef, {
        displayName: fullName.trim().slice(0, 80),
        photoUrl: photoUrl.trim().slice(0, 500),
        vehicleSummary: vehicleSummary.trim().slice(0, 100),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(dpRef, {
        uid,
        displayName: fullName.trim().slice(0, 80),
        photoUrl: photoUrl.trim().slice(0, 500),
        ratingAvg: 5,
        ratingCount: 0,
        tripsCompleted: 0,
        verificationStatus: 'pending',
        vehicleSummary: vehicleSummary.trim().slice(0, 100) || 'Pending Vehicle Assignment',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function registerVehicle(
  ownerId: string,
  input: Omit<Vehicle, 'id' | 'ownerId' | 'verificationStatus' | 'createdAt' | 'updatedAt'>,
): Promise<Vehicle> {
  const id = generateId('veh');
  const path = `vehicles/${id}`;
  try {
    const vehicle: Vehicle = {
      id,
      ownerId,
      regNumber: input.regNumber.trim().toUpperCase().slice(0, 24),
      brand: input.brand.trim().slice(0, 40),
      model: input.model.trim().slice(0, 40),
      vehicleType: input.vehicleType,
      color: input.color.trim().slice(0, 30),
      seatingCapacity: Math.min(7, Math.max(1, Number(input.seatingCapacity))),
      rcNumber: input.rcNumber.trim().toUpperCase().slice(0, 40),
      insuranceExpiry: input.insuranceExpiry.trim().slice(0, 20),
      permitType: input.permitType.trim().slice(0, 40),
      verificationStatus: 'pending',
    };
    await setDoc(doc(db, 'vehicles', id), {
      ...vehicle,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return vehicle;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listUserVehicles(ownerId: string): Promise<Vehicle[]> {
  const path = 'vehicles';
  try {
    const q = query(collection(db, path), where('ownerId', '==', ownerId), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Vehicle);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteUserVehicle(vehicleId: string): Promise<void> {
  const path = `vehicles/${vehicleId}`;
  try {
    await deleteDoc(doc(db, 'vehicles', vehicleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function publishRide(
  driverProfile: UserProfile,
  input: Omit<
    Ride,
    'id' | 'driverId' | 'driverName' | 'driverPhoto' | 'driverRating' | 'driverVerified' | 'availableSeats' | 'status' | 'createdAt' | 'updatedAt'
  >,
): Promise<Ride> {
  const id = generateId('ride');
  const path = `rides/${id}`;
  try {
    const totalSeats = Math.min(7, Math.max(1, Number(input.totalSeats)));
    const ride: Ride = {
      id,
      driverId: driverProfile.uid,
      driverName: driverProfile.fullName.slice(0, 80),
      driverPhoto: (driverProfile.photoUrl || '').slice(0, 500),
      driverRating: 4.9,
      driverVerified: driverProfile.driverVerificationStatus === 'approved',
      rideType: input.rideType,
      fromCity: input.fromCity.trim().slice(0, 80),
      toCity: input.toCity.trim().slice(0, 80),
      pickupPoint: input.pickupPoint.trim().slice(0, 120),
      dropPoint: input.dropPoint.trim().slice(0, 120),
      intermediateStops: input.intermediateStops.slice(0, 6).map((s) => s.trim().slice(0, 80)),
      journeyDate: input.journeyDate.slice(0, 10),
      departureTime: input.departureTime.slice(0, 10),
      estimatedArrival: input.estimatedArrival.slice(0, 10),
      distanceKm: Math.max(1, Number(input.distanceKm)),
      durationMinutes: Math.max(5, Number(input.durationMinutes)),
      totalSeats,
      availableSeats: totalSeats,
      contributionPerSeat: Math.max(20, Number(input.contributionPerSeat)),
      privateBookingEnabled: Boolean(input.privateBookingEnabled),
      privateBookingPrice: input.privateBookingEnabled ? Math.max(0, Number(input.privateBookingPrice)) : 0,
      vehicleLabel: input.vehicleLabel.trim().slice(0, 80),
      vehicleType: input.vehicleType,
      vehicleColor: input.vehicleColor.trim().slice(0, 30),
      luggagePolicy: (input.luggagePolicy || '1 medium bag').slice(0, 60),
      musicPolicy: (input.musicPolicy || 'Soft music').slice(0, 60),
      smokingPolicy: (input.smokingPolicy || 'Non-smoking').slice(0, 60),
      genderPreference: (input.genderPreference || 'All passengers welcome').slice(0, 40),
      flexiblePickup: Boolean(input.flexiblePickup),
      instructions: (input.instructions || '').slice(0, 300),
      status: 'scheduled',
    };
    await setDoc(doc(db, 'rides', id), {
      ...ride,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ride;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRideStatusByDriver(
  rideId: string,
  status: Ride['status'],
): Promise<void> {
  const path = `rides/${rideId}`;
  try {
    await updateDoc(doc(db, 'rides', rideId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listPublicRides(): Promise<Ride[]> {
  const path = 'rides';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', ['scheduled', 'in_progress']),
      limit(60),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Ride);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listDriverRides(driverId: string): Promise<Ride[]> {
  const path = 'rides';
  try {
    const q = query(collection(db, path), where('driverId', '==', driverId), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Ride);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createBookingRequest(
  passenger: UserProfile,
  ride: Ride,
  options: {
    bookingType: BookingType;
    seatsRequested: number;
    paymentMethod: PaymentMethod;
    passengerNotes?: string;
    overridePassenger?: { uid: string; name: string };
  },
): Promise<Booking> {
  const bookingId = generateId('bkg');
  const path = `bookings/${bookingId}`;
  try {
    const passengerId = options.overridePassenger?.uid ?? passenger.uid;
    const passengerName = (options.overridePassenger?.name ?? passenger.fullName).slice(0, 80);

    // Prevent duplicate active bookings for same passenger & ride
    const dupQuery = query(
      collection(db, 'bookings'),
      where('passengerId', '==', passengerId),
      where('rideId', '==', ride.id),
      limit(5),
    );
    const dupSnap = await getDocs(dupQuery);
    const activeDup = dupSnap.docs.find((d) => {
      const s = (d.data() as Booking).status;
      return s === 'pending' || s === 'confirmed';
    });
    if (activeDup) {
      throw new Error('You already have an active booking request for this ride.');
    }

    const result = await runTransaction(db, async (tx) => {
      const rideRef = doc(db, 'rides', ride.id);
      const rideSnap = await tx.get(rideRef);
      if (!rideSnap.exists()) {
        throw new Error('This ride is no longer available.');
      }
      const liveRide = rideSnap.data() as Ride;
      if (liveRide.status !== 'scheduled') {
        throw new Error('This ride is no longer accepting bookings.');
      }
      const fare = calculateFareBreakdown(liveRide, options.bookingType, options.seatsRequested);
      if (liveRide.availableSeats < fare.seatsBooked) {
        throw new Error(`Only ${liveRide.availableSeats} seat(s) remaining on this ride.`);
      }

      const booking: Booking = {
        id: bookingId,
        bookingRef: generateBookingRef(),
        rideId: liveRide.id,
        driverId: liveRide.driverId,
        driverName: liveRide.driverName,
        passengerId,
        passengerName,
        fromCity: liveRide.fromCity,
        toCity: liveRide.toCity,
        pickupPoint: liveRide.pickupPoint,
        dropPoint: liveRide.dropPoint,
        journeyDate: liveRide.journeyDate,
        departureTime: liveRide.departureTime,
        bookingType: options.bookingType,
        seatsBooked: fare.seatsBooked,
        pricePerSeat: fare.pricePerSeat,
        contributionAmount: fare.contributionAmount,
        platformFee: fare.platformFee,
        gstAmount: fare.gstAmount,
        totalAmount: fare.totalAmount,
        paymentMethod: options.paymentMethod,
        paymentStatus: options.paymentMethod === 'PayAtRide' ? 'pending' : 'paid',
        status: 'pending',
        passengerNotes: (options.passengerNotes || '').trim().slice(0, 250),
        ratingSubmitted: false,
      };

      tx.set(doc(db, 'bookings', bookingId), {
        ...booking,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return booking;
    });

    return result;
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function respondToBookingRequest(
  bookingId: string,
  decision: 'confirmed' | 'rejected',
): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await runTransaction(db, async (tx) => {
      const bookingRef = doc(db, 'bookings', bookingId);
      const bookingSnap = await tx.get(bookingRef);
      if (!bookingSnap.exists()) {
        throw new Error('Booking not found.');
      }
      const booking = bookingSnap.data() as Booking;
      if (booking.status !== 'pending') {
        throw new Error('Booking has already been processed.');
      }

      const rideRef = doc(db, 'rides', booking.rideId);
      const rideSnap = await tx.get(rideRef);
      if (!rideSnap.exists()) {
        throw new Error('Associated ride not found.');
      }
      const ride = rideSnap.data() as Ride;

      if (decision === 'confirmed') {
        if (ride.availableSeats < booking.seatsBooked) {
          throw new Error(`Not enough seats remaining (${ride.availableSeats} left).`);
        }
        tx.update(rideRef, {
          availableSeats: ride.availableSeats - booking.seatsBooked,
          lastBookingSyncId: bookingId,
          updatedAt: serverTimestamp(),
        });
      }

      tx.update(bookingRef, {
        status: decision,
        paymentStatus:
          decision === 'rejected' && booking.paymentStatus === 'paid'
            ? 'refunded'
            : booking.paymentStatus,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelBookingByPassenger(bookingId: string): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await runTransaction(db, async (tx) => {
      const bookingRef = doc(db, 'bookings', bookingId);
      const bookingSnap = await tx.get(bookingRef);
      if (!bookingSnap.exists()) {
        throw new Error('Booking not found.');
      }
      const booking = bookingSnap.data() as Booking;
      if (booking.status !== 'pending' && booking.status !== 'confirmed') {
        throw new Error('Only pending or confirmed bookings can be cancelled.');
      }

      if (booking.status === 'confirmed') {
        const rideRef = doc(db, 'rides', booking.rideId);
        const rideSnap = await tx.get(rideRef);
        if (rideSnap.exists()) {
          const ride = rideSnap.data() as Ride;
          const restoredSeats = Math.min(ride.totalSeats, ride.availableSeats + booking.seatsBooked);
          tx.update(rideRef, {
            availableSeats: restoredSeats,
            lastBookingSyncId: bookingId,
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.update(bookingRef, {
        status: 'cancelled',
        paymentStatus: booking.paymentStatus === 'paid' ? 'refunded' : booking.paymentStatus,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function markBookingCompleted(bookingId: string): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      status: 'completed',
      paymentStatus: 'paid',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function payForBooking(bookingId: string, method: PaymentMethod): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      paymentMethod: method,
      paymentStatus: 'paid',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listPassengerBookings(passengerId: string): Promise<Booking[]> {
  const path = 'bookings';
  try {
    const q = query(collection(db, path), where('passengerId', '==', passengerId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Booking);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listDriverBookings(driverId: string): Promise<Booking[]> {
  const path = 'bookings';
  try {
    const q = query(collection(db, path), where('driverId', '==', driverId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Booking);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeBookingMessages(
  bookingId: string,
  onMessages: (msgs: ChatMessage[]) => void,
): Unsubscribe {
  const path = `bookings/${bookingId}/messages`;
  const q = query(collection(db, 'bookings', bookingId, 'messages'), orderBy('createdAt', 'asc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onMessages(snap.docs.map((d) => d.data() as ChatMessage));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function sendBookingMessage(
  bookingId: string,
  senderId: string,
  senderName: string,
  senderRole: 'passenger' | 'driver',
  text: string,
): Promise<void> {
  const msgId = generateId('msg');
  const path = `bookings/${bookingId}/messages/${msgId}`;
  try {
    await setDoc(doc(db, 'bookings', bookingId, 'messages', msgId), {
      id: msgId,
      senderId,
      senderName: senderName.slice(0, 80),
      senderRole,
      text: text.trim().slice(0, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function submitTripReview(
  booking: Booking,
  reviewerId: string,
  reviewerName: string,
  reviewerRole: 'passenger' | 'driver',
  rating: number,
  comment: string,
): Promise<void> {
  const reviewId = generateId('rev');
  const path = `reviews/${reviewId}`;
  try {
    const revieweeId = reviewerRole === 'passenger' ? booking.driverId : booking.passengerId;
    const batch = writeBatch(db);
    batch.set(doc(db, 'reviews', reviewId), {
      id: reviewId,
      bookingId: booking.id,
      rideId: booking.rideId,
      reviewerId,
      reviewerName: reviewerName.slice(0, 80),
      revieweeId,
      reviewerRole,
      rating: Math.min(5, Math.max(1, Math.round(rating))),
      comment: comment.trim().slice(0, 400),
      createdAt: serverTimestamp(),
    });
    if (reviewerRole === 'passenger') {
      batch.update(doc(db, 'bookings', booking.id), {
        ratingSubmitted: true,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listDriverReviews(driverId: string): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), where('revieweeId', '==', driverId), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Review);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitSafetyReport(
  reporterId: string,
  reporterName: string,
  input: {
    targetType: SafetyReport['targetType'];
    targetId: string;
    category: SafetyReport['category'];
    description: string;
  },
): Promise<void> {
  const id = generateId('rep');
  const path = `reports/${id}`;
  try {
    await setDoc(doc(db, 'reports', id), {
      id,
      reporterId,
      reporterName: reporterName.slice(0, 80),
      targetType: input.targetType,
      targetId: input.targetId.slice(0, 128),
      category: input.category,
      description: input.description.trim().slice(0, 600),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listMyReports(uid: string): Promise<SafetyReport[]> {
  const path = 'reports';
  try {
    const q = query(collection(db, path), where('reporterId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SafetyReport);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// -----------------------------------------------------------------------------
// Admin Governance Operations
// -----------------------------------------------------------------------------
export async function fetchAdminSnapshot(): Promise<{
  users: UserProfile[];
  vehicles: Vehicle[];
  rides: Ride[];
  bookings: Booking[];
  reports: SafetyReport[];
}> {
  try {
    const [usersSnap, vehiclesSnap, ridesSnap, bookingsSnap, reportsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users'), limit(50))),
      getDocs(query(collection(db, 'vehicles'), limit(50))),
      getDocs(query(collection(db, 'rides'), limit(50))),
      getDocs(query(collection(db, 'bookings'), limit(50))),
      getDocs(query(collection(db, 'reports'), limit(50))),
    ]);
    return {
      users: usersSnap.docs.map((d) => d.data() as UserProfile),
      vehicles: vehiclesSnap.docs.map((d) => d.data() as Vehicle),
      rides: ridesSnap.docs.map((d) => d.data() as Ride),
      bookings: bookingsSnap.docs.map((d) => d.data() as Booking),
      reports: reportsSnap.docs.map((d) => d.data() as SafetyReport),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_snapshot');
  }
}

export async function adminUpdateDriverVerification(
  uid: string,
  status: 'approved' | 'rejected',
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', uid), {
      driverVerificationStatus: status,
      updatedAt: serverTimestamp(),
    });
    const dpRef = doc(db, 'driverProfiles', uid);
    const dpSnap = await getDoc(dpRef);
    if (dpSnap.exists()) {
      batch.update(dpRef, {
        verificationStatus: status,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateAccountStatus(
  uid: string,
  accountStatus: 'active' | 'suspended',
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      accountStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateVehicleStatus(
  vehicleId: string,
  verificationStatus: 'approved' | 'rejected',
): Promise<void> {
  const path = `vehicles/${vehicleId}`;
  try {
    await updateDoc(doc(db, 'vehicles', vehicleId), {
      verificationStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminCancelRide(rideId: string): Promise<void> {
  const path = `rides/${rideId}`;
  try {
    await updateDoc(doc(db, 'rides', rideId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminResolveReport(
  reportId: string,
  status: 'in_review' | 'resolved',
  adminNotes: string,
): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      adminNotes: adminNotes.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedSampleMaharashtraData(): Promise<number> {
  const path = 'rides';
  try {
    const batch = writeBatch(db);
    for (const dp of SAMPLE_DRIVER_PROFILES) {
      batch.set(doc(db, 'driverProfiles', dp.uid), {
        ...dp,
        updatedAt: serverTimestamp(),
      });
    }
    const rides = buildSampleRides();
    for (const r of rides) {
      const { isPreviewOnly: _omit, ...ridePayload } = r;
      batch.set(doc(db, 'rides', r.id), {
        ...ridePayload,
        availableSeats: ridePayload.totalSeats,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return rides.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
