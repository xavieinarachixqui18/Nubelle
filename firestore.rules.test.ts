/**
 * Dirty Dozen Security Rules Verification Spec for @firebase/rules-unit-testing
 * Verifies that all 12 adversarial payloads fail with PERMISSION_DENIED.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Room Create',
    operation: 'create',
    path: 'rooms/ABCD',
    auth: null,
    payload: { code: 'ABCD', hostUid: 'u1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified Email Room Create',
    operation: 'create',
    path: 'rooms/ABCD',
    auth: { uid: 'u1', email_verified: false },
    payload: { code: 'ABCD', hostUid: 'u1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Host UID Spoofing',
    operation: 'create',
    path: 'rooms/ABCD',
    auth: { uid: 'u1', email_verified: true },
    payload: { code: 'ABCD', hostUid: 'u2', participantUids: ['u1'] },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection',
    operation: 'create',
    path: 'rooms/ABCD',
    auth: { uid: 'u1', email_verified: true },
    payload: { code: 'ABCD', hostUid: 'u1', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'ID Poisoning',
    operation: 'create',
    path: 'rooms/bad$id!@#',
    auth: { uid: 'u1', email_verified: true },
    payload: { code: 'ABCD', hostUid: 'u1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: 'rooms/ABCD',
    auth: { uid: 'u1', email_verified: true },
    payload: { code: 'ABCD', hostUid: 'u1', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Blanket List Scraping',
    operation: 'list',
    path: 'rooms',
    auth: { uid: 'u1', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Host Immutability Bypass',
    operation: 'update',
    path: 'rooms/ABCD',
    auth: { uid: 'u2', email_verified: true },
    payload: { hostUid: 'u2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Terminal State Bypass',
    operation: 'update',
    path: 'rooms/ENDED1',
    auth: { uid: 'u1', email_verified: true },
    payload: { status: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Non-Participant Subcollection Write',
    operation: 'create',
    path: 'rooms/ABCD/players/outsider',
    auth: { uid: 'outsider', email_verified: true },
    payload: { uid: 'outsider', name: 'Intruder' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Player Identity Impersonation',
    operation: 'update',
    path: 'rooms/ABCD/players/u2',
    auth: { uid: 'u1', email_verified: true },
    payload: { x: 99 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Event Mutability / Sender Spoof',
    operation: 'update',
    path: 'rooms/ABCD/events/evt1',
    auth: { uid: 'u1', email_verified: true },
    payload: { kind: 'fake' },
    expected: 'PERMISSION_DENIED',
  },
];
