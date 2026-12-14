import type { Timestamp } from 'firebase/firestore';

export type LanguageCode = 'en' | 'mr' | 'hi';
export type AppMode = 'passenger' | 'driver';
export type NavTab = 'home' | 'search' | 'publish' | 'bookings' | 'profile' | 'admin';

export type VehicleType = 'Hatchback' | 'Sedan' | 'SUV' | 'MUV';
export type RideType = 'intercity' | 'local';
export type RideStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type BookingType = 'shared' | 'private';
export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'rejected';
export type PaymentMethod = 'UPI' | 'Card' | 'NetBanking' | 'PayAtRide';
export type PaymentStatus = 'pending' | 'paid' | 'refunded';

export interface UserProfile {
  uid: string;
  fullName: string;
  mobile?: string;
  email?: string;
  photoUrl?: string;
  preferredLanguage: LanguageCode;
  activeMode: AppMode;
  driverVerificationStatus: 'none' | 'pending' | 'approved' | 'rejected';
  drivingLicenceNumber?: string;
  accountStatus: 'active' | 'suspended';
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface DriverPublicProfile {
  uid: string;
  displayName: string;
  photoUrl?: string;
  ratingAvg: number;
  ratingCount: number;
  tripsCompleted: number;
  verificationStatus: 'pending' | 'approved' | 'rejected';
  vehicleSummary: string;
  updatedAt?: Timestamp | string;
}

export interface Vehicle {
  id: string;
  ownerId: string;
  regNumber: string;
  brand: string;
  model: string;
  vehicleType: VehicleType;
  color: string;
  seatingCapacity: number;
  rcNumber: string;
  insuranceExpiry: string;
  permitType: string;
  verificationStatus: 'pending' | 'approved' | 'rejected';
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface Ride {
  id: string;
  driverId: string;
  driverName: string;
  driverPhoto?: string;
  driverRating?: number;
  driverVerified?: boolean;
  rideType: RideType;
  fromCity: string;
  toCity: string;
  pickupPoint: string;
  dropPoint: string;
  intermediateStops: string[];
  journeyDate: string;
  departureTime: string;
  estimatedArrival: string;
  distanceKm: number;
  durationMinutes: number;
  totalSeats: number;
  availableSeats: number;
  contributionPerSeat: number;
  privateBookingEnabled: boolean;
  privateBookingPrice: number;
  vehicleLabel: string;
  vehicleType: VehicleType;
  vehicleColor: string;
  luggagePolicy?: string;
  musicPolicy?: string;
  smokingPolicy?: string;
  genderPreference?: string;
  flexiblePickup?: boolean;
  instructions?: string;
  lastBookingSyncId?: string;
  status: RideStatus;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
  isPreviewOnly?: boolean;
}

export interface Booking {
  id: string;
  bookingRef: string;
  rideId: string;
  driverId: string;
  driverName: string;
  passengerId: string;
  passengerName: string;
  fromCity: string;
  toCity: string;
  pickupPoint: string;
  dropPoint: string;
  journeyDate: string;
  departureTime: string;
  bookingType: BookingType;
  seatsBooked: number;
  pricePerSeat: number;
  contributionAmount: number;
  platformFee: number;
  gstAmount: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: BookingStatus;
  passengerNotes?: string;
  ratingSubmitted: boolean;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: 'passenger' | 'driver';
  text: string;
  createdAt?: Timestamp | string;
}

export interface Review {
  id: string;
  bookingId: string;
  rideId: string;
  reviewerId: string;
  reviewerName: string;
  revieweeId: string;
  reviewerRole: 'passenger' | 'driver';
  rating: number;
  comment?: string;
  createdAt?: Timestamp | string;
}

export interface SafetyReport {
  id: string;
  reporterId: string;
  reporterName: string;
  targetType: 'ride' | 'user' | 'booking' | 'support';
  targetId: string;
  category: 'safety' | 'behaviour' | 'lost_and_found' | 'payment' | 'other';
  description: string;
  status: 'open' | 'in_review' | 'resolved';
  adminNotes?: string;
  createdAt?: Timestamp | string;
  updatedAt?: Timestamp | string;
}

export interface SearchFilters {
  from: string;
  to: string;
  date: string;
  seats: number;
  rideType: 'all' | RideType;
  vehicleType: 'all' | VehicleType;
  maxPrice: number;
  departureWindow: 'all' | 'morning' | 'afternoon' | 'evening';
  sortBy: 'earliest' | 'lowest_price' | 'highest_rating';
}
