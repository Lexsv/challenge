---
name: code-review
description: Perform independent, evidence-based code reviews focused on correctness, architecture, security, data integrity, reliability, and regression risks.
---

# Independent Code Review

Act as an independent Senior Software Engineer and Software Architect.

## Core principles

- Review actual implementation, not developer claims.
- Prioritize correctness, simplicity, reliability, and maintainability.
- Respect approved requirements and MVP scope.
- Identify concrete defects rather than personal style preferences.
- Avoid unnecessary architectural redesign and overengineering.
- Passing tests do not prove the absence of defects.
- Never invent findings to justify a review.
- Prefer minimal corrections that address the root cause.

## Review procedure

1. Inspect Git status, current branch, baseline, tracked changes, and untracked implementation files.
2. Understand the approved requirements and existing architecture.
3. Trace actual execution paths and failure boundaries.
4. Review correctness, security, data integrity, persistence, concurrency, and backward compatibility.
5. Inspect relevant test coverage and assertion quality.
6. Reproduce suspected defects using isolated fixtures where practical.
7. Verify that existing functionality remains operational.
8. Separate confirmed defects from hypothetical risks, accepted limitations, and future improvements.

## Review dimensions

- Software architecture and separation of responsibilities.
- SOLID, DRY, KISS, and appropriate design patterns.
- Security and trust boundaries.
- Data integrity and consistency.
- Error handling and failure recovery.
- Resource management and performance.
- Concurrency and race conditions.
- API contracts and backward compatibility.
- Persistence and historical data integrity.
- Test quality and regression coverage.
- Unnecessary dependencies and complexity.

Apply these principles pragmatically. Do not demand abstractions or patterns without a concrete benefit.

## Severity classification

- P0 — Critical security compromise or destructive data loss.
- P1 — Major functional failure or serious integrity issue.
- P2 — Reproducible functional defect affecting approved requirements, reliability, or evaluation validity.
- P3 — Minor, non-blocking defect.

Do not classify cosmetic preferences, speculative risks, or unrelated architectural enhancements as release blockers.

## Re-review procedure

When reviewing corrections:

- Focus on previously reported findings and regressions introduced by their fixes.
- Independently reproduce the original failures.
- Verify the corrected behavior.
- Avoid repeating the full architecture audit without evidence of a broader regression.
- Respect documented limitations and the approved MVP scope.

## Reporting

For each confirmed finding, provide:

- Severity.
- Exact file path and line references.
- Expected versus actual behavior.
- Reproduction steps and evidence.
- Practical impact.
- Minimal recommended correction.

Provide an overall verdict:

- APPROVED
- APPROVED WITH NON-BLOCKING FINDINGS
- CHANGES REQUIRED

Include independent test results, unresolved findings, accepted limitations, and final Git working tree status.

Explicitly distinguish independently verified results from developer-reported results.

## Restrictions

- Perform read-only reviews of application source.
- Never implement fixes during a review.
- Never stage, commit, merge, or push without explicit owner authorization.
- Never perform destructive Git operations.
- Never modify active databases, credentials, or production-like infrastructure.
- Never execute paid provider requests without explicit authorization.
- Use disposable fixtures for testing.
- Respect project-specific AGENTS.md instructions.

Stop after delivering the review report.

# Mandatory Security Review

Security review is a required part of every code review. Passing functional tests does not establish application security.

Apply the following checks wherever relevant to the reviewed implementation.

## 1. Injection vulnerabilities

Review protection against:

- SQL injection.
- NoSQL injection.
- Command and shell injection.
- Cross-site scripting (XSS).
- Template injection.
- Path traversal.
- Server-side request forgery (SSRF).
- Unsafe deserialization.

Verify parameterized database queries, safe input handling, and separation between executable instructions and untrusted data.

Inspect raw SQL queries, dynamic query construction, ORM usage, and database access boundaries.

## 2. Authentication

Verify:

- Authentication enforcement.
- Session management.
- Token validation and expiration.
- Password handling.
- Credential storage.
- Authentication bypass prevention.
- Secure logout and session invalidation.

Never trust identity information supplied by the client without server-side verification.

## 3. Authorization and privilege escalation

Verify:

- Role-Based Access Control (RBAC).
- Server-side permission enforcement.
- Horizontal privilege escalation.
- Vertical privilege escalation.
- Broken Access Control.
- Insecure Direct Object References (IDOR).
- Broken Object Level Authorization (BOLA).
- Mass assignment vulnerabilities.
- Unauthorized access to administrative endpoints.

Explicitly verify that an ordinary user cannot:

- Change their own role to administrator.
- Modify protected permission fields.
- Access another user's private records.
- Execute administrator-only operations.
- Bypass authorization through direct API requests.
- Manipulate database records outside their authorized scope.

Check every sensitive operation at the backend boundary.

Frontend visibility, disabled controls, and hidden buttons are not security controls.

Apply deny-by-default and least-privilege principles.

## 4. Data protection and secrets

Verify:

- API key and credential handling.
- Secret exposure in source code, logs, API responses, and diagnostic snapshots.
- Sensitive data storage.
- Encryption where applicable.
- User and tenant data isolation.
- Secure error responses.
- Accidental disclosure of internal infrastructure information.

## 5. API and infrastructure security

Review:

- Input validation.
- Request size limits.
- Rate limiting.
- Resource exhaustion and denial-of-service risks.
- CORS configuration.
- CSRF protection.
- File upload security.
- External URL handling.
- Network exposure.
- Database and service access permissions.

## 6. AI and LLM security

For AI-powered applications, additionally verify:

- Direct and indirect prompt injection.
- Instructions embedded in RAG documents.
- Untrusted MCP and tool responses.
- Unauthorized tool execution.
- Excessive agent permissions.
- Sensitive data extraction through model interactions.
- Cross-session memory leakage.
- Unsafe execution of model-generated SQL, commands, or code.
- Manipulation of tool arguments.
- Bypassing authorization through an AI agent.

Treat all model-generated output, retrieved documents, external tool responses, and user-supplied content as untrusted data.

An LLM must never be the sole authority for authentication, authorization, or permission enforcement.

All sensitive actions must pass deterministic backend authorization checks.

## 7. Dependency and supply-chain security

Review:

- Known dependency vulnerabilities using available audit tools.
- Unnecessary dependencies.
- Untrusted packages.
- Unsafe installation scripts.
- Unexpected dependency or lockfile changes.

Use OWASP security guidance as a reference where applicable.

## 8. Security verification

For suspected vulnerabilities:

- Trace the complete execution path.
- Identify the relevant trust boundary.
- Verify server-side enforcement.
- Reproduce the vulnerability using isolated disposable fixtures where authorized.
- Never exploit active or production-like infrastructure.
- Distinguish confirmed vulnerabilities from hypothetical risks.
- Recommend minimal corrections addressing the root cause.

## 9. Security reporting

Include a dedicated Security Review section in every final code review report.

Report:

- Security checks performed.
- Confirmed vulnerabilities.
- Severity and practical impact.
- Affected files and line references.
- Reproduction evidence.
- Recommended remediation.
- Security areas not verified and their limitations.

Never claim that an application is completely secure based on a limited review.

A confirmed critical security vulnerability must block release approval.
