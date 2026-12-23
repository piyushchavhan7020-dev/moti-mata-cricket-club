# Moti Mata Cricket Club — Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every path not explicitly matched is denied.
2. **Jersey Number Integrity**: Every `jerseyNum` field across `teams/{teamId}/roster`, `publicPlayers`, and `registrations` MUST match `^[0-9]{1,3}$` (integer digits 0 to 999, 1 to 3 characters only; rejects letters, symbols, negatives, decimals, and 4+ digits).
3. **Public Team Catalog & Roster**: `/teams/{teamId}` and `/teams/{teamId}/roster/{rosterId}` contain zero PII and are publicly readable (`get`, `list`), while all mutations (`create`, `update`, `delete`) require a verified administrator (`isAdmin()`).
4. **Master Gate on Roster Subcollection**: Every write to `/teams/{teamId}/roster/{rosterId}` validates `exists(/databases/$(database)/documents/teams/$(teamId))` so orphaned roster documents cannot be created.
5. **PII Isolation**: `/registrations/{regId}` contains PII (mobile, email, village, UTR). Reads are strictly restricted to `isAdmin()` or the owning verified user (`existing().ownerUid == request.auth.uid`). `allow list` enforces `isAdmin() || (isVerifiedUser() && resource.data.ownerUid == request.auth.uid)`.
6. **Admin Protection**: `/admins/{userId}` can only be read by the user themselves or an existing admin, and cannot be self-created by regular users. Bootstrapped verified runtime admin email is `chavhankrushna98@gmail.com` with `email_verified == true`.
7. **Strict Timestamps & Immutable Fields**: `createdAt` must equal `request.time` on creation and remain immutable on updates. `updatedAt` must equal `request.time` on creation and updates. `ownerUid` on registrations must match `request.auth.uid` and remain immutable.

## 2. Dirty Dozen Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Team Creation**: `POST /teams/evil` with no auth token.
2. **Unverified Admin Email Spoof**: `PATCH /teams/morgaon-warriors` with `email: "chavhankrushna98@gmail.com"`, `email_verified: false`.
3. **4-Digit Jersey Number**: `POST /teams/morgaon-warriors/roster/p1` with `jerseyNum: "1000"`.
4. **Alphanumeric Jersey Number**: `POST /teams/morgaon-warriors/roster/p1` with `jerseyNum: "45A"`.
5. **Negative Jersey Number**: `POST /teams/morgaon-warriors/roster/p1` with `jerseyNum: "-7"`.
6. **Shadow Field Injection on Team**: `POST /teams/morgaon-warriors` with extra field `isChampion: true`.
7. **ID Poisoning Attack**: `POST /teams/invalid$id!with*badchars` exceeding regex `^[a-zA-Z0-9_\-]+$`.
8. **Orphaned Roster Player**: `POST /teams/nonexistent-team/roster/p1` when parent team does not exist.
9. **Client-Side Timestamp Forgery**: `POST /teams/morgaon-warriors` with `createdAt: "2020-01-01T00:00:00Z"`.
10. **PII Read by Non-Owner**: `GET /registrations/MMCC-2026-109` by unrelated signed-in user.
11. **Registration Payment Self-Approval**: Non-admin creates `/registrations/MMCC-2026-999` with `paymentStatus: "SUCCESSFUL"` or `approvalStatus: "APPROVED"`.
12. **Self-Privilege Escalation**: Regular user writes `/admins/{uid}` to become admin.
