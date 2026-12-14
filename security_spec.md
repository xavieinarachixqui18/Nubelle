# Security Specification: Academia Arcoiris Multiplayer

## 1. Data Invariants
1. **Authenticated & Verified Access Only**: Every read and write requires a signed-in user with `request.auth.token.email_verified == true`.
2. **Room Ownership & Membership**:
   - A `Room` (`/rooms/{roomId}`) can only be created with `hostUid == request.auth.uid` and `participantUids == [request.auth.uid]`.
   - `hostUid`, `code`, and `createdAt` are immutable after creation.
   - Once `status == 'ended'`, the room document is locked against further updates.
   - Maximum 4 participants per room (`participantUids.size() <= 4`).
3. **Master Gate on Subcollections**:
   - Access to `/rooms/{roomId}/players/{playerId}` and `/rooms/{roomId}/events/{eventId}` requires `request.auth.uid in get(/databases/$(database)/documents/rooms/$(roomId)).data.participantUids`.
   - A `RoomPlayer` document can only be created/updated/deleted by the user whose `request.auth.uid == playerId` and `uid == request.auth.uid`.
   - A `RoomEvent` document is immutable (`allow update: if false`) and must set `senderUid == request.auth.uid` and `createdAt == request.time`.
4. **Strict Boundaries & No Shadow Fields**:
   - Every document enforces exact `hasAll` + `hasOnly` key checks, `.size()` bounds on every string, map, and list, and server timestamps (`request.time`).

## 2. The "Dirty Dozen" Attack Payloads
1. **Unauthenticated Room Create**: `auth = null`, create `/rooms/ABCD` -> `PERMISSION_DENIED`.
2. **Unverified Email Room Create**: `email_verified = false`, create `/rooms/ABCD` -> `PERMISSION_DENIED`.
3. **Host UID Spoofing**: `auth.uid = 'user1'`, create `/rooms/ABCD` with `hostUid: 'user2'` -> `PERMISSION_DENIED`.
4. **Ghost / Shadow Field Injection**: Create `/rooms/ABCD` with extra field `isAdmin: true` -> `PERMISSION_DENIED`.
5. **ID Poisoning (Oversized / Invalid Room ID)**: Create `/rooms/bad$id!` or 200-char ID -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: Create `/rooms/ABCD` with fake past `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
7. **Unauthorized Room List Scraping**: `list /rooms` without `isOpen == true` or `participantUids` filter -> `PERMISSION_DENIED`.
8. **Host Immutability Bypass**: Guest attempts to update `hostUid` or `code` on `/rooms/ABCD` -> `PERMISSION_DENIED`.
9. **Terminal State Bypass**: Update `/rooms/ABCD` after `status` is set to `'ended'` -> `PERMISSION_DENIED`.
10. **Non-Participant Subcollection Read/Write**: Outsider not in `participantUids` writes `/rooms/ABCD/players/outsider` or reads `/rooms/ABCD/events` -> `PERMISSION_DENIED`.
11. **Player Identity Impersonation**: `user1` writes to `/rooms/ABCD/players/user2` or sets `uid: 'user2'` -> `PERMISSION_DENIED`.
12. **Event Tampering / Mutability**: Any user attempts `update` on `/rooms/ABCD/events/evt1` or sets `senderUid` to another user -> `PERMISSION_DENIED`.
