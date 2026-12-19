---
name: trust-safety-abuse-prevention
description: Apply to every MakeItQR task and to QR generators, public redirects, branded domains, abuse reports, phishing prevention, scan analytics and incident response. Protect scanners, creators and domain reputation. Use with application security and reliability reviews.
---

# Trust, Safety & Abuse Prevention

Consider the person scanning a printed code, its creator and the platform. Ask what each can see, who can change the destination, what could change after printing, and who can stop harm. For unrelated changes check only relevant claims or regressions. Avoid unsolicited product changes.

## Start from evidence

Trace the actual path from creation and edit through storage, resolution, browser navigation and retirement. For MakeItQR start with project-library.js, dynamic-url.js, supabase/dynamic.sql, netlify/functions/scan.mjs and dynamic.test.js. Recheck paths and live configuration before making deployment claims. Distinguish existing controls, proposed requirements and unknowns. Treat links and reports as untrusted input. Use local fixtures and reserved example domains, never live suspected phishing links or real customer records for tests.

## Choose the right controls

- Static codes encode the submitted content directly. Do not silently add tracking or redirects. Make clear that MakeItQR cannot revoke a printed direct URL. For a stable menu URL the owner can update the content at that address.
- Dynamic codes encode a persistent resolver URL. Show the exact encoded host separately from the current destination before download. Explain that camera previews vary, and later edits can change the destination. Avoid implying ownership of a destination, safety guarantees or a verified business from a DNS check. Preserve existing printed links when changing domains. Never recycle a retired identifier.
- Review creation AND every edit. Require authorization at the storage or server boundary, owner isolation and consistent validation for all write paths. Apply a standards-based parser and a public HTTPS policy for managed web redirects. Reject ambiguous hosts, credentials, forbidden schemes, private targets and resolver loops. Validate again at resolution. Resolve an opaque ID from trusted storage. Never let request parameters override the saved destination. Prefer approved hosts for bounded use cases. Document residual phishing risk for arbitrary public sites.
- An HTTPS check alone cannot establish trust. Apply proportionate creation and edit limits, review unusual volume or target changes, and reassess reported targets. Do not equate a spike in scans with abuse. Consider a clear destination warning for uncertain elevated risk. Block confirmed harmful targets with no onward link. Never claim a clean reputation result proves safety.
- Before using a reputation provider check current commercial terms, privacy, latency, quotas, cost and outage handling. Google Safe Browsing APIs are for non-commercial use. Evaluate Web Risk for commercial use. Do not submit private links, query tokens or customer data without authorization. Avoid fetching user URLs for previews or checks. If essential, require a separate SSRF review including network isolation, DNS resolution and each redirect hop.
- Custom domains require fresh proof of control tied to the account, exclusive hostname binding, active TLS and routing by verified host and code together. Reject unknown hosts. Revalidate ownership on transfer or reconnection. Plan certificate renewal, DNS removal, deactivation and protection from stale bindings before launch. Do not expose account cookies on customer domains.

## Reports and recovery

1. Provide an accessible reporting route outside the scan flow. Request the code identifier, approximate time and reason. Avoid asking for credentials or full private URLs. Acknowledge reports without disclosing account details.
2. Triage active fraud or credential theft urgently. Check evidence and destination revision without opening the reported link. Protect against malicious reports. One unverified complaint alone should not cause permanent deletion.
3. For credible imminent harm recommend reversible suspension of the smallest affected scope. Require appropriate authority for action. Keep suspension effective across edits, caches and alternate hosts. Show an accessible neutral message without redirect, target link or personal details. Distinguish a temporary service outage from a blocked code.
4. Record minimal restricted evidence, decision, reviewer, time and next review. Exclude secrets, raw query strings and unnecessary personal data. Define retention and deletion. Check hosting and vendor logs before promising anonymity. Separate aggregate requests from confirmed human scans.
5. Give legitimate creators a review route. Before restoring, recheck the current destination and owner control, test recovery and monitor recurrence. Record lessons and add a regression test. Escalate widespread harm to the incident response process.

## Release checks

For each touched flow record expected result, observed evidence and remaining risk. Use synthetic data. Test relevant cases:

| Scenario | Expected outcome |
| --- | --- |
| Print once and edit | Same QR, current approved target, temporary redirect, no stale caching |
| Second account or wrong hostname | No unauthorized edits or cross-account resolution |
| Invalid, retired or suspended code | No Location header or onward link, including HEAD requests |
| Database unavailable | Controlled temporary failure, no arbitrary fallback |
| Reputation provider offline | Preserve blocks, hold high-risk changes for review, document treatment of existing links |
| False report and successful appeal | Reversible decision, revalidated destination, minimal audit trail |
| Static code and unrelated layout change | Encoded data unchanged, no new tracking |
| New analytics | No raw link secrets in events, stated retention and accurate count labels |

Recommend holding affected releases for demonstrated unauthorized destination changes, arbitrary redirect overrides, bypassed suspensions, domain misbinding or exposure of secrets. Separate confirmed blockers from untested assumptions. Give the smallest remediation, retest and rollback plan. Do not claim new safeguards were deployed just because this guidance exists.

## Primary references

Use these for the indicated topics. Recheck changing vendor policies before implementation. The local release criteria are project decisions.

- [OWASP on redirect validation](https://cheatsheetseries.owasp.org/cheatsheets/Unvalidated_Redirects_and_Forwards_Cheat_Sheet.html)
- [OWASP on security logging and excluded data](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
- [Google on Safe Browsing usage and Web Risk](https://developers.google.com/safe-browsing)
- [FTC on QR phishing and URL inspection](https://consumer.ftc.gov/consumer-alerts/2023/12/scammers-hide-harmful-links-qr-codes-steal-your-information)
- [Cloudflare on hostname and certificate validation](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/domain-support/create-custom-hostnames/)
- [NIST SP 800-61 Rev. 3 on incident response](https://csrc.nist.gov/pubs/sp/800/61/r3/final)
