# Security Spec — Rupa Studio Cloud Library

## 1. Data Invariants
1. Every custom template in `/users/{userId}/templates/{templateId}` belongs exclusively to `userId`; `ownerId` must equal `request.auth.uid` and `userId`, and the user must have `email_verified == true`.
2. Every saved element in `/users/{userId}/elements/{elementId}` belongs exclusively to `userId`; `inlineSrc` is capped at `260000` bytes and `chunkCount` is bounded (`0..8`).
3. Every chunk in `/users/{userId}/elements/{elementId}/chunks/{chunkId}` requires the parent element document to exist (checked via `existsAfter`/`getAfter` for atomic batched creates, `exists`/`get` on reads/deletes) and must belong to the same `userId`.
4. All document IDs (`userId`, `templateId`, `elementId`, `chunkId`) must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters long.
5. `createdAt` and `updatedAt` must strictly equal `request.time` on create; `updatedAt` must equal `request.time` on update; `id`, `ownerId`, and `createdAt` are immutable after creation.
6. No blanket reads (`allow read: if isSignedIn();`) exist anywhere. All `list` queries enforce `resource.data.ownerId == request.auth.uid`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Cross-user read**: User B attempts `get` on `/users/userA/templates/tpl-1` → `PERMISSION_DENIED`.
2. **Unverified email write**: Signed-in user with `email_verified: false` creates a template → `PERMISSION_DENIED`.
3. **Owner spoofing**: User A creates element with `ownerId: "userB"` → `PERMISSION_DENIED`.
4. **Shadow field injection**: User A creates template with extra key `isAdmin: true` → `PERMISSION_DENIED`.
5. **Oversized ID poisoning**: User A writes to `/users/userA/templates/<200-char-id>` → `PERMISSION_DENIED`.
6. **Unbounded layers array**: User A creates template with `41` layers → `PERMISSION_DENIED`.
7. **Client-forged timestamp**: User A creates template with `createdAt: "2020-01-01T00:00:00Z"` → `PERMISSION_DENIED`.
8. **Immutable owner tampering**: User A updates existing element to change `ownerId` → `PERMISSION_DENIED`.
9. **Oversized inlineSrc**: User A creates element with `inlineSrc` > `260000` chars → `PERMISSION_DENIED`.
10. **Orphan chunk creation**: User A writes chunk for non-existent parent element → `PERMISSION_DENIED`.
11. **Oversized chunk payload**: User A writes chunk with `data` > `240000` chars → `PERMISSION_DENIED`.
12. **Blanket cross-tenant list**: User B executes list query on `/users/userA/elements` → `PERMISSION_DENIED`.

## 3. Public Admin Library Invariants
1. `/publicTemplates/{templateId}`, `/publicElements/{elementId}`, `/publicElements/{elementId}/chunks/{chunkId}`, `/publicTextPresets/{presetId}`, and `/publicFontPairings/{pairingId}` are readable (`get`/`list`) by all visitors including guests because they contain strictly non-PII design catalog assets.
2. Only the verified admin (`request.auth != null && request.auth.token.email_verified == true && request.auth.token.email == 'rizaldyramadhan@gmail.com'`) can `create`, `update`, or `delete` documents in any `public*` collection.
3. Unverified email spoofing matching the admin email string is strictly denied via `isVerifiedUser()`.
4. Regular authenticated users attempting to publish or delete items in `/publicTemplates`, `/publicElements`, `/publicTextPresets`, or `/publicFontPairings` receive `PERMISSION_DENIED`.
5. `publicTextPresets` stores `fillGradient`, `effect3d`, `blurConfig`, and `grainEffect` as bounded native maps (no JSON strings), enforces `hasAll`/`hasOnly` keys, `isValidId()`, and server timestamps (`request.time`).
6. `publicFontPairings` enforces strict `category`/`headingTransform` enums, bounded lengths/weights/spacing/line-heights, `isValidId()`, immutable ownership/creation timestamps, and server timestamps (`request.time`).
7. Chunks in `/publicElements/{elementId}/chunks/{chunkId}` require parent existence (`existsAfter` on create, `exists` on delete) and forbid updates (`allow update: if false;`).
