# RUVYQO Security Specification (Phase 0)

## 1. Data Invariants
1. **User PII Isolation**: `users/{userId}` documents contain mobile numbers, emails, and driving licence numbers and are readable/writable ONLY by `userId == request.auth.uid` or verified admins (`isAdmin()`). Self-assignment of `accountStatus: 'suspended'` or `driverVerificationStatus: 'approved'` on create is forbidden.
2. **Vehicle Ownership & Verification**: `vehicles/{vehicleId}` must have `ownerId == request.auth.uid` on create, `verificationStatus: 'pending'` on create, and only `isAdmin()` can approve or reject vehicles.
3. **Ride Seat Integrity**: `rides/{rideId}` must have `driverId == request.auth.uid`, `availableSeats >= 0 && availableSeats <= totalSeats`, and `totalSeats >= 1 && totalSeats <= 7`. Seat updates by non-drivers are ONLY permitted atomically alongside a valid booking status transition (`confirmed` -> `cancelled`) verified via `get()` and `getAfter()`.
4. **Booking Integrity**: `bookings/{bookingId}` must have `passengerId == request.auth.uid` on create, reference an existing `rideId`, start with `status == 'pending'`, and prevent self-booking (`passengerId != driverId`) or invalid state jumps.
5. **Authorized Chat**: `bookings/{bookingId}/messages/{messageId}` requires parent `get()` verification so only the booking's `passengerId` or `driverId` (or admin) can read or send messages.
6. **Verified Reviews**: `reviews/{reviewId}` requires an existing `completed` booking where `reviewerId == request.auth.uid` is a party to that booking, and `rating` is between 1 and 5.
7. **Admin Governance**: Only verified admins (`ruvyqo7@gmail.com` with `email_verified == true` or doc in `admins/{uid}`) can verify drivers/vehicles, suspend accounts, or resolve safety reports.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unverified User Write**: Write to `/users/uid1` when `email_verified == false`.
2. **Self-Approve Driver**: Create `/users/uid1` with `driverVerificationStatus: 'approved'`.
3. **Shadow Field Injection**: Create `/rides/ride1` with extra ghost field `isPromoted: true`.
4. **ID Poisoning**: Create `/bookings/..1500_char_junk_id` violating `isValidId()`.
5. **PII Cross-Read**: User `uid2` attempts `get` on `/users/uid1`.
6. **Blanket List Scraping**: User `uid2` lists `/bookings` without filtering by `passengerId` or `driverId`.
7. **Client Timestamp Spoof**: Create `/rides/ride1` with `createdAt` not equal to `request.time`.
8. **Seat Tampering**: Non-driver updates `/rides/ride1.availableSeats` without an atomic booking cancellation.
9. **Overbooking / Self-Confirm**: Passenger creates `/bookings/b1` directly with `status: 'confirmed'`.
10. **Terminal State Mutation**: Driver updates `/rides/ride1` after `status == 'completed'`.
11. **Unauthorized Chat Eavesdrop**: User `uid3` reads `/bookings/b1/messages/m1` when `uid3` is neither passenger nor driver.
12. **Fake Review Injection**: User `uid2` creates `/reviews/r1` for a booking with `status: 'pending'`.
