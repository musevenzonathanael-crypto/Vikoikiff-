# Atelier Vow — Firestore Security Specification

## 1. Data Invariants
1. **Identity Isolation**: Users may only read or write their own `/users/{userId}` and `/users/{userId}/private/{docId}` documents (`request.auth.uid == userId`). Email PII is never placed on `/providers/{providerId}`.
2. **Provider Ownership**: A `/providers/{providerId}` document can only be created, modified, or deleted by the authenticated, email-verified owner (`ownerId == request.auth.uid`).
3. **Booking Integrity**: A `/bookings/{bookingId}` document can only be created by the Booker (`bookerId == request.auth.uid`) with initial `status == 'Requested'`, and must reference an existing `/providers/{providerId}` whose `ownerId` matches `providerOwnerId`.
4. **Terminal State Locking**: Once a booking moves from `'Requested'` to `'Confirmed'`, `'Declined'`, or `'Cancelled'`, its status cannot be modified again.
5. **Master Gate Messaging**: Messages under `/bookings/{bookingId}/messages/{messageId}` are strictly accessible only to the parent booking's `bookerId` or `providerOwnerId`, and `senderRole` must match their role on the parent booking.

## 2. Dirty Dozen Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Identity Spoofing on User Create**: `{ uid: "other_uid", role: "booker", ... }` written to `/users/attacker_uid`.
2. **Shadow Field Injection on Provider**: `{ ownerId: "attacker", ..., isVerified: true }` (extra field rejected by `hasOnly`).
3. **Unverified Email Write**: Creating a provider listing when `request.auth.token.email_verified == false`.
4. **ID Poisoning**: Creating `/providers/aaaa... (1500 chars)` (rejected by `isValidId`).
5. **Timestamp Forgery**: Creating a booking with client-supplied past `createdAt` instead of `request.time`.
6. **Provider Hijack**: Updating `/providers/{id}` to reassign `ownerId` to another UID.
7. **Status Shortcutting**: Creating a booking directly with `status: "Confirmed"`.
8. **Booker Self-Confirming**: Booker updating `/bookings/{id}` status to `"Confirmed"`.
9. **Post-Terminal Reopen**: Provider updating a `"Cancelled"` booking back to `"Confirmed"`.
10. **Orphaned Booking**: Creating a booking referencing a non-existent `providerId` or mismatched `providerOwnerId`.
11. **Message Eavesdropping**: Third-party user reading `/bookings/{id}/messages/{msgId}`.
12. **Unbounded Interests Array**: Writing 50 items into `users/{uid}.interests` (rejected by `.size() <= 8`).
