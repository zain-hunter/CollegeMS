# Security review

## Scope and limitations

This review covers the backend code currently present in this repository. It is
not a penetration test or a claim that the application is secure. Database-backed
flows and production infrastructure have not been independently exercised.

## Finding

| # | Severity | File | Vulnerability | Status |
|---|---|---|---|---|
| 1 | Medium | `src/middleware/auth.js` | Authentication explicitly selected the password hash and passed it through `/auth/me`; `.lean()` bypasses the Mongoose `toJSON` transform. | Fixed: authentication relies on the schema's default exclusion of the hash; regression test added. |

### Impact

An authenticated user could retrieve their own bcrypt hash. This can aid offline
password cracking if the response is captured or otherwise exposed, particularly
when passwords are reused.

### Remediation

Authentication no longer explicitly selects `passwordHash`. The `User` schema
marks it `select: false`, and the `/auth/me` regression test checks that the
response excludes it.

## Additional hardening

- Refresh-token and CSRF cookies now force the `Secure` attribute in production,
  even if `COOKIE_SECURE=false` is accidentally configured.
- The test suite does not yet run database-backed authentication or test refresh
  rotation/reuse, password reset completion, or role/permission decisions against
  persisted users.
- Password reset has no email/SMS delivery integration; the reset flow cannot be
  completed by users until a trusted delivery service is added.
- Upload handling, financial operations, academic results, and audit-log
  functionality are not implemented in the current repository and therefore
  could not be assessed.
- Production deployment, TLS termination, secrets management, database access
  controls, and dependency vulnerabilities require separate review.

## Verification

Run `npm test` for the available automated regression tests. Passing those tests
does not establish that the unimplemented or untested areas are secure.
