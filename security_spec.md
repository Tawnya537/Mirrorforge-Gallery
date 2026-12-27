# Firestore Security Specification — 造境画廊

## 1. Data Invariants
1. **Strict Ownership**: Every document in `/artworks/{artworkId}` MUST have `authorId == request.auth.uid` on creation, and `authorId` and `createdAt` are immutable after creation.
2. **Verified Identity**: All writes (`create`, `update`, `delete`) require `request.auth != null && request.auth.token.email_verified == true`.
3. **Public vs Draft Visibility**: Unauthenticated or non-owner visitors may only `get` or `list` artworks where `resource.data.visibility == 'public'`. Drafts (`visibility == 'draft'`) are readable only by their owner or admin.
4. **Zero PII Exposure**: `/creators/{creatorId}` stores only public curatorial bio fields (no email, phone, or residential address). Listing `/creators` is denied.
5. **Volumetric Bounds & No Base64 Blobs**: All strings and arrays enforce strict `.size()` limits matching `firebase-blueprint.json` (`mediaUrl <= 1000`, `prompt <= 4000`, `workflowCode <= 16000`, `workflowSteps <= 12`, `tags <= 10`).
6. **Temporal Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
7. **ID Poisoning Guard**: Every single-document path variable (`artworkId`, `creatorId`) is validated with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `size <= 128`).
8. **Admin Isolation**: `/admins/{adminId}` is read/write denied from clients to prevent privilege self-escalation.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Create**: Create artwork with `authorId: "other-user-uid"` while authenticated as `user-a` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection**: Create artwork including an unexpected ghost field `isVerified: true` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: Attempt create/update with `email_verified: false` -> `PERMISSION_DENIED`.
4. **Private Draft Leak**: Unauthenticated or non-owner `get` / `list` on artwork with `visibility: "draft"` -> `PERMISSION_DENIED`.
5. **Owner Hijack on Update**: Update an existing artwork changing `authorId` -> `PERMISSION_DENIED`.
6. **Timestamp Forgery**: Create artwork with a client-forged `createdAt` not equal to `request.time` -> `PERMISSION_DENIED`.
7. **Media URL Base64 Stuffing**: Create artwork with `mediaUrl` length > 1000 characters -> `PERMISSION_DENIED`.
8. **Workflow Array Flood**: Create artwork with `workflowSteps` containing 13+ items -> `PERMISSION_DENIED`.
9. **Tag Array Type Poisoning**: Create artwork with `tags: [12345]` (non-string first element) -> `PERMISSION_DENIED`.
10. **Path ID Poisoning**: Create `/artworks/bad..id$with/chars` -> `PERMISSION_DENIED`.
11. **Value Poisoning on Allowed Update Field**: Update `featured` to `"yes"` (string instead of boolean) -> `PERMISSION_DENIED`.
12. **Admin Privilege Self-Escalation**: Attempt `setDoc` on `/admins/{uid}` -> `PERMISSION_DENIED`.
