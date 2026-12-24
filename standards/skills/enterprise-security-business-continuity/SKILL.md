---
name: enterprise-security-business-continuity
description: Apply proportionately to every MakeItQR task. For business accounts, printed codes, multi-user access, critical changes, vendors, outages, recovery, offboarding and security claims, identify impact, protect ownership and verify continuity. Use alongside application security, DevOps and abuse prevention.
---

# Enterprise Security & Business Continuity

Protect the organisation relying on a code, its staff and the person scanning it. For a small change, check whether it affects access, data, promises or continuity. If none are affected, continue without expanding scope. For a material change use the relevant steps below. Do not require enterprise features to ship an unrelated improvement.

## Establish impact and evidence

- Identify the business owner, operator, affected people, critical action, records, dependencies and consequence of failure. Distinguish an incorrect destination from temporary downtime. For printed material record expected lifetime and replacement difficulty.
- Check current implementation, permissions, tests and actual provider settings where authorised. Mark each material safeguard verified, missing, unverified or not applicable. Distinguish local evidence from production observations and planned features. Do not infer a subscription, availability target, team role or certification.
- For MakeItQR trace project ownership in supabase/projects.sql, edits in supabase/dynamic.sql, suspension in supabase/moderation.sql and resolution in netlify/functions/scan.mjs. Reconfirm current files. Check account deletion cascades and retention before promising recovery. Treat client controls as presentation only.
- Agree the maximum acceptable outage and data loss with the owner. Define a recovery time objective (RTO) and a recovery point objective (RPO) per critical workflow. If unknown label them undecided, describe impact and suggest a measured test. Never advertise an untested SLA.

## Protect business ownership

1. Map who may view, edit, export, redirect, lock, suspend, restore, delete, invite and transfer. Separate platform moderation from business administration. For teams use individual accounts, explicit membership and least privilege. Deny by default and enforce permissions on every server and database path. Test unrelated owners, departed members and stale sessions using synthetic accounts.
2. For high-impact actions require proportionate fresh authentication and MFA for privileged access. Include recovery, role changes, unlocking and bulk operations. Consider independent approval for high-impact changes where staffing permits. Keep recovery available to a verified sole operator without weakening identity checks.
3. Before changing a printed destination show the old and new hosts and affected copies. Recheck ownership, revision, lock, suspension and destination policy at commit time. A lock must still allow emergency suspension. Restoring a historical target requires a fresh safety check. Never silently reactivate blocked links.
4. For significant changes notify verified contacts through an independent channel. Record minimal protected evidence of actor, action, object, time, revision and outcome. Restrict access and define retention. Avoid secrets, raw query strings, form answers and unnecessary scanner identifiers. Treat rollback data separately from audit metadata.
5. For staff departure or business transfer, verify the successor, transfer dependencies and revoke prior sessions, credentials and access. Check continuity before removing the last owner. Document recovery of registrar, DNS, hosting, identity, database and billing access without storing credentials in project instructions.

## Plan failure and recovery

For each affected dependency record owner, failure signal, safe degraded behaviour, fallback, recovery test and cost. Include domain renewal, certificates, quotas, vendor outages and unexpected spending. Prefer low-cost controls proportional to impact.

| Event | Decision and verification |
| --- | --- |
| Identity or editor outage | Restrict changes. Check whether existing public scans still resolve independently. |
| Resolver or database unavailable | Return a temporary error without a destination if current authorisation or suspension cannot be established. Never redirect to a stale target merely to improve uptime. |
| Reputation service unavailable | Preserve blocks. Hold unverified changes. Apply the agreed policy for existing reviewed links. |
| Bad deployment | Check frontend, function and schema compatibility. Roll back only to a compatible version. Verify suspended and active codes after rollback. |
| Account takeover | Contain affected codes, revoke access, preserve evidence and notify the verified owner. Revalidate ownership and target before resuming. |
| Customer exit or service closure | Plan notice, authorised export, domain transfer and deletion. Explain which printed URLs depend on MakeItQR and when reprinting is unavoidable. Never reassign retired codes to new customers. |

For a recovery exercise use isolated synthetic fixtures and disable outbound notifications, charges and live redirects. No production restore or customer data transfer without explicit authority.

- Inventory database, files, identity configuration, policies, functions, DNS, certificates and secrets recovery separately. Verify backup scope, frequency, retention, access separation and ability to restore. A redeploy alone cannot recover lost records.
- Simulate an active printed code, a changed destination, a suspension, a deleted code and a revoked administrator after the backup point. Restore in isolation. Reconcile later changes from independently protected evidence. Keep uncertain entries unavailable pending review if trustworthy history is missing.
- Verify that the original printed ID resolves only to the latest approved target, blocked or deleted codes have no onward location for GET or HEAD, revoked access stays revoked and tenants remain isolated. Check object availability separately. Measure elapsed recovery time and lost changes against the agreed objectives. Record gaps, responsible person and retest date.
- For future forms check who can read responses, retention, exports and whether anonymity claims match logging. For menus check availability of the last approved version and an accessible fallback. Do not assume either feature is deployed.

## Decisions and evidence

For substantial reviews report the affected workflow, evidence, remaining business impact, priority, smallest mitigation, owner and test for acceptance. Recommend holding the affected release for demonstrated unauthorised control, unsafe reactivation or irreversible loss of critical records without recovery. Separate proposed improvements from blockers. During incidents record scope, containment, verified facts, customer communication needs, recovery criteria and lessons. Never send messages or change production under this guidance alone.

## Primary references

Use ISO summaries for orientation only. The project rules above are engineering decisions. Do not claim certification, a SOC 2 report or legal compliance from using this checklist. Recheck current vendor documentation and plan limits before deployment.

- [NIST CSF 2.0](https://www.nist.gov/publications/nist-cybersecurity-framework-csf-20) for Governance, asset ownership and supplier risk.
- [NIST SP 800-34 Rev. 1](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final) for Impact analysis and contingency exercises, adapted from federal guidance.
- [NIST SP 800-61 Rev. 3](https://csrc.nist.gov/pubs/sp/800/61/r3/final) for Preparation, response and recovery.
- [OWASP Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) for Default denial and permission checks on every request.
- [OWASP Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) for Reauthentication for sensitive actions.
- [Supabase backup guidance](https://supabase.com/docs/guides/platform/backups) for Verify plan, restore scope and separate object backups.
- [Netlify deploy management](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/) for Verify rollback options and deploy retention.
- [ISO/IEC 27001 overview](https://www.iso.org/standard/27001) for Information security management.
- [ISO 22301 overview](https://www.iso.org/standard/75106.html) for Business continuity management.
- [AICPA Trust Services Criteria](https://www.aicpa-cima.com/resources/download/2017-trust-services-criteria-with-revised-points-of-focus-2022) for Organise evidence for future SOC 2 discussions.
