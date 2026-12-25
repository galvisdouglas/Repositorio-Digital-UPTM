# Security Specification — Repositorio Digital UPTM (Firestore)

## 1. Data Invariants

1. **Global Default-Deny**: Every unspecified path in Firestore is denied (`match /{document=**} { allow read, write: if false; }`).
2. **Referential Integrity**: Every `/proyectos/{projectId}` document MUST reference an existing `/carreras/{careerId}` document (`exists(/databases/$(database)/documents/carreras/$(incoming().careerId))`) upon creation and editor updates.
3. **Strict RBAC & No Custom Claims**: Administrative and editorial privileges are verified exclusively via `/users/{uid}` in Firestore (`role == 'admin'` or `role == 'editor'`) plus the verified bootstrapped admin email (`request.auth.token.email_verified == true`), never trusting client-supplied fields or unverified email tokens.
4. **No Privilege Escalation**: A non-admin creating their own `/users/{uid}` profile MUST only set `role == 'viewer'` and `email == request.auth.token.email`. A non-admin updating their own profile cannot modify `role`, `email`, or `createdAt`.
5. **PII Isolation**: `/users/{userId}` and `/auditoria/{logId}` contain PII (`email`, `fullName`) and MUST NOT allow blanket `isSignedIn()` reads or unscoped list queries. Reads are restricted strictly to `isOwner` or `isAdmin()`.
6. **Temporal & Ownership Immutability**: `createdAt` (and `uploadedBy` on projects) are immutable after creation; `createdAt`, `updatedAt`, and `timestamp` MUST equal `request.time` on writes. Audit logs are append-only (`allow update: if false`).
7. **Resource Exhaustion & Shadow Field Protection**: All single-document operations validate document IDs via `isValidId()`, enforce `.size()` bounds on every string and array (`authors.size() >= 1 && authors.size() <= 20`), and enforce `hasAll` + `hasOnly` on creates and `affectedKeys().hasOnly(...)` on updates.

## 2. The "Dirty Dozen" Attack Payloads (Must All Return PERMISSION_DENIED)

1. **Shadow Field Injection on Project Create**:
   ```json
   {
     "path": "/proyectos/proj-shadow",
     "auth": { "uid": "editor1", "email_verified": true },
     "op": "create",
     "payload": {
       "title": "Proyecto Malicioso",
       "authors": ["Autor"],
       "year": 2025,
       "careerId": "pnf-informatica",
       "abstract": "Resumen",
       "type": "Proyecto",
       "academicLevel": "TSU",
       "provenance": "Ejido",
       "uploadedBy": "editor1",
       "uploadedByName": "Editor",
       "isApproved": true
     }
   }
   ```
2. **Self-Assigned Admin Role on User Profile Create**:
   ```json
   {
     "path": "/users/attackerUid",
     "auth": { "uid": "attackerUid", "email": "attacker@gmail.com", "email_verified": true },
     "op": "create",
     "payload": {
       "email": "attacker@gmail.com",
       "fullName": "Atacante",
       "role": "admin"
     }
   }
   ```
3. **Role Privilege Escalation on User Self-Update**:
   ```json
   {
     "path": "/users/viewerUid",
     "auth": { "uid": "viewerUid", "email": "viewer@gmail.com", "email_verified": true },
     "op": "update",
     "payload": { "role": "admin" }
   }
   ```
4. **Email Spoofing Attack (Unverified Admin Email)**:
   ```json
   {
     "path": "/autoridades/auth-spoof",
     "auth": { "uid": "spoofUid", "email": "galvisdouglas@gmail.com", "email_verified": false },
     "op": "update",
     "payload": { "gradoAcademico": "Dr.", "cedula": "V-00000000", "nombres": "Spoofed", "cargo": "Rector" }
   }
   ```
5. **PII Blanket Read on Another User's Profile**:
   ```json
   {
     "path": "/users/victimUid",
     "auth": { "uid": "viewerUid", "email": "viewer@gmail.com", "email_verified": true },
     "op": "get"
   }
   ```
6. **PII Blanket List on `/users` by Non-Admin**:
   ```json
   {
     "path": "/users",
     "auth": { "uid": "editor1", "email": "editor@gmail.com", "email_verified": true },
     "op": "list"
   }
   ```
7. **Orphaned Project Create (Non-Existent `careerId`)**:
   ```json
   {
     "path": "/proyectos/proj-orphan",
     "auth": { "uid": "editor1", "email_verified": true },
     "op": "create",
     "payload": {
       "title": "Proyecto Huerfano",
       "authors": ["Autor"],
       "year": 2025,
       "careerId": "carrera-inexistente",
       "abstract": "Resumen",
       "type": "Proyecto",
       "academicLevel": "TSU",
       "provenance": "Ejido",
       "uploadedBy": "editor1",
       "uploadedByName": "Editor"
     }
   }
   ```
8. **Identity Spoofing on Project Create (`uploadedBy != auth.uid`)**:
   ```json
   {
     "path": "/proyectos/proj-spoof",
     "auth": { "uid": "editor1", "email_verified": true },
     "op": "create",
     "payload": {
       "title": "Proyecto Suplantado",
       "authors": ["Autor"],
       "year": 2025,
       "careerId": "pnf-informatica",
       "abstract": "Resumen",
       "type": "Proyecto",
       "academicLevel": "TSU",
       "provenance": "Ejido",
       "uploadedBy": "someoneElseUid",
       "uploadedByName": "Otro"
     }
   }
   ```
9. **ID Poisoning Attack (Invalid Characters / Oversized Document ID)**:
   ```json
   {
     "path": "/proyectos/bad$id..with spaces",
     "auth": { "uid": "adminUid", "email": "galvisdouglas@gmail.com", "email_verified": true },
     "op": "create",
     "payload": { "title": "Bad ID" }
   }
   ```
10. **Value Poisoning on Project Update (Oversized String / Invalid Authors Array)**:
    ```json
    {
      "path": "/proyectos/umpzk1o8s",
      "auth": { "uid": "editor1", "email_verified": true },
      "op": "update",
      "payload": { "authors": [12345] }
    }
    ```
11. **Temporal Forgery (Client-Provided Backdated Timestamp)**:
    ```json
    {
      "path": "/carreras/pnf-fake-time",
      "auth": { "uid": "adminUid", "email": "galvisdouglas@gmail.com", "email_verified": true },
      "op": "create",
      "payload": {
        "name": "PNF Test",
        "description": "Desc",
        "active": true,
        "createdAt": "2020-01-01T00:00:00Z",
        "updatedAt": "2020-01-01T00:00:00Z"
      }
    }
    ```
12. **Audit Log Tampering (Attempting to Update an Immutable Audit Log)**:
    ```json
    {
      "path": "/auditoria/log-1",
      "auth": { "uid": "adminUid", "email": "galvisdouglas@gmail.com", "email_verified": true },
      "op": "update",
      "payload": { "role": "viewer" }
    }
    ```
