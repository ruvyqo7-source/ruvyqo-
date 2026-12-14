/**
 * RUVYQO Firestore Security Rules Verification Spec (Phase 0 TDD)
 * Documents the 12 adversarial payloads tested against firestore.rules.
 */
export const DIRTY_DOZEN_CASES = [
  { name: 'Unverified user profile write', path: 'users/uid1', expected: 'PERMISSION_DENIED' },
  { name: 'Self-approve driver verification on create', path: 'users/uid1', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow field injection on ride', path: 'rides/ride1', expected: 'PERMISSION_DENIED' },
  { name: 'ID poisoning exceeding 128 chars or invalid chars', path: 'bookings/bad.id!', expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user PII read on users/{uid}', path: 'users/uid1', expected: 'PERMISSION_DENIED' },
  { name: 'Unfiltered bookings list scraping', path: 'bookings', expected: 'PERMISSION_DENIED' },
  { name: 'Client timestamp spoofing on ride create', path: 'rides/ride1', expected: 'PERMISSION_DENIED' },
  { name: 'Unauthorized seat tampering by non-driver', path: 'rides/ride1', expected: 'PERMISSION_DENIED' },
  { name: 'Self-confirming booking status on create', path: 'bookings/b1', expected: 'PERMISSION_DENIED' },
  { name: 'Mutating completed ride after terminal state', path: 'rides/ride1', expected: 'PERMISSION_DENIED' },
  { name: 'Eavesdropping on booking chat by third party', path: 'bookings/b1/messages/m1', expected: 'PERMISSION_DENIED' },
  { name: 'Submitting review for non-completed booking', path: 'reviews/r1', expected: 'PERMISSION_DENIED' },
] as const;
