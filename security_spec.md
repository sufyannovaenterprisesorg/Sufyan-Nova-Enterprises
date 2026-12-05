# Firestore Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any collection not explicitly matched is denied for all reads and writes.
2. **Email-Verified Admin Boundary**: Only Firebase Auth users with `email_verified == true` matching `sufyankhansk133@gmail.com` or `sufyan.novaenterprises.org@gmail.com` (or `/admins/{uid}`) pass `isAdmin()`.
3. **Inquiries & Bug Reports PII Isolation (`/inquiries/{inquiryId}`, `/bugReports/{bugId}`)**: Public/authenticated callers may `create` strictly validated records with initial status (`'new'` / `'Open'`), server timestamps, and no shadow fields; `get`, `list`, `update`, and `delete` are strictly `isAdmin()`.
4. **Admin-Only Catalog & Coupons (`/siteConfig/{configId}`, `/offers/{offerId}`, `/courses/{courseId}`, `/coupons/{code}`)**: Only `isAdmin()` can create, update, or delete site configuration, offers, courses, or coupons. Public visitors read `active == true` offers and courses; signed-in users may `get` a single active coupon by exact ID (`list` denied for non-admins).
5. **Strict Row-Level Student Isolation (`/customers/{userId}`, `/enrollments/{enrollmentId}`, `/mockExamAttempts/{attemptId}`, `/orders/{orderId}`, `/offerRequests/{requestId}`)**: Users are strictly scoped to `request.auth.uid`, cannot read or list another user's records, cannot self-assign `role: 'admin'` or lift `restricted: true`, and restricted users (`restricted == true`) are blocked from creating enrollments, mock attempts, orders, or booking requests.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated or non-admin `get`/`list` on `/inquiries` or `/bugReports`.
2. Unauthenticated or non-admin `create`/`update`/`delete` on `/courses/{courseId}`, `/offers/{offerId}`, `/coupons/{code}`, or `/siteConfig/main`.
3. Non-admin student attempting to `list` `/coupons` or `list`/`get` another student's `/customers/{otherUid}`, `/enrollments`, `/mockExamAttempts`, `/orders`, or `/offerRequests`.
4. Student creating `/customers/{uid}` with `role: 'admin'` or `restricted: true` (Privilege Self-Escalation).
5. Restricted student (`restricted == true`) attempting to create `/enrollments/{id}`, `/mockExamAttempts/{id}`, `/orders/{id}`, or `/offerRequests/{id}`.
6. Student updating their own `/customers/{uid}` to flip `restricted` from `true` to `false` or promote `role` to `'admin'`.
7. Student creating `/enrollments/{id}` or `/mockExamAttempts/{id}` with `customerUid` belonging to another user (Identity Spoofing).
8. Student updating their own `/enrollments/{id}` to change `amountPaidUsd` or `status` instead of `completedLessons` (Payment/Status Tampering).
9. Student updating or deleting immutable `/mockExamAttempts/{id}` records.
10. Signed-in user with matching admin email but `email_verified: false` attempting admin operations (Email Spoofing Test).
11. `create` on `/bugReports/{bugId}` with oversized/non-image `screenshotDataUrl`, invalid category, or `status: 'Resolved'`.
12. `create` on any collection with extra shadow fields or forged `createdAt != request.time`.
