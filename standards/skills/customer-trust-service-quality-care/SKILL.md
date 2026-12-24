---
name: customer-trust-service-quality-care
description: Apply to MakeItQR product decisions, customer journeys, pricing, support, service changes and releases. Check that promises match actual behaviour and that creators, scanners and business customers can understand consequences, get help and recover from problems.
---

# Customer Trust, Service Quality & Customer Care

Start with the customer’s goal. A restaurant needs its printed menus to keep working. A diner needs to know where a scan leads and how to report a problem. The operator needs enough information to help without asking anyone to revisit a suspicious site.

## Review a change

1. Identify who relies on the outcome, what they expect and what a failure would cost them. Include people without an account and people using a previously printed code. Separate an observed need from an assumption. For an important unknown, propose a small test with a realistic task and a clear success condition.
2. Follow the journey from the first promise through use, failure, help and exit. Check the actual interface, stored behaviour, support route and relevant terms. Look for discrepancies between the deployed version and local work.
3. Apply the five principles below to the affected steps. For a wording change, check the claim and the next action. For a material change, test the normal path and at least one realistic failure. Use synthetic data.
4. Fix a mismatch at its source within the agreed scope. Explain any remaining customer impact, who can resolve it and how to verify the resolution. Never send messages, publish, spend money or change customer records under this guidance alone.

## Five principles

### Credibility

- Link every material promise to evidence. Distinguish implemented, locally tested, verified in production and planned. Describe what a control actually prevents. Avoid absolute safety, uptime, permanent availability or support guarantees without evidence and capacity.
- Show costs, quotas, renewal terms and any dependence on an account before commitment. Keep optional purchases explicit. Flag hidden charges, disguised advertising and misleading urgency.
- Keep the same product name and contact details throughout. Use a human contact route the operator can maintain. Avoid implying staffing, certification or a legal status the project does not have.

### Transparency

- Explain the consequence where the decision happens. Before download or printing, distinguish a static code with fixed content from a dynamic code using the MakeItQR service. Explain what can change, what needs to remain available and what deletion means for printed copies.
- Say what is processed locally, what leaves the device, who receives it and why. Include image uploads, third-party processing and report emails when relevant. Compare the wording with actual requests. Avoid claims that a destination has been vetted just because it uses HTTPS.
- Make the next action explicit. Distinguish a draft from a sent email, a submitted report from a decision and a saved design from a working printed code.

### Safety

- Check the interests of the creator, scanner and anyone affected by misuse. Use the existing abuse and enterprise procedures for technical controls, permission checks, urgent suspension and safe restoration.
- Let a scanner decline or report without opening the target. Avoid requests for a rescan, passwords, tokens, private URLs, payment details or personal documents in ordinary support. Never expose the owner’s identity or another customer’s records.
- Explain why a sensitive action needs confirmation. Preserve the last known approved state when a write fails. If the result is uncertain, provide a safe way to check it before retrying.

### Customer care

- Keep help in a consistent place on mobile and desktop. Test access without signing in, keyboard navigation and a fallback for people without a configured email app. Preserve non-sensitive input after recoverable errors.
- Use plain language. State what happened, what still works, what to do next and where to get help. Give a retry time only when reliable. Never show raw database errors to customers.
- For a complaint, acknowledge verified receipt, describe the impact in the customer’s words, request only missing essentials and assign a responsible person. Offer a review route for moderation decisions. Verify entitlement before disclosing account information or changing access.
- Prioritise active fraud and account compromise, then broken printed links and blocked access, then routine questions. Adjust priority to actual harm. Agree an achievable next update and follow through. Keep unknown causes and repair times explicit. Do not invent a response deadline.
- Close the case after checking the affected outcome. Explain the decision and remaining options, invite correction and record a minimal, non-identifying lesson for repeated problems. Handle sensitive evidence under the project’s access and retention procedures.

### Reliability and responsibility

- Assess existing users before changing redirects, access, pricing, quotas or account closure. Consider printed stock, old links and service dependencies. Provide advance notice and a practical transition where possible. Explain unavoidable reprinting before the customer commits.
- For incidents, separate verified impact, unaffected functions, workarounds and the next update. Restore only after checking the original customer journey, including suspended codes. Use the continuity procedure for rollback and recovery.
- Review recurring complaints, failed tasks, time to first useful response and reopened cases when data is available. Use aggregate evidence with a defined period. Avoid adding tracking by default. Choose a concrete improvement and retest it.

## Acceptance examples

| Situation | Evidence to look for |
|---|---|
| A café prints 500 menus | The owner can explain the dependency, test one print and change the destination without invalidating the printed ID. |
| A visitor suspects fraud | The preview shows the domain. Reporting carries the ID forward. A visitor without the ID has a contact route. No external visit is required. |
| An edit hits a limit | The form keeps the address, explains the delay and avoids an unsupported countdown. Check the last saved destination independently. |
| A legitimate code is suspended | The owner can request review. The scanner sees a neutral page. The operator checks the current revision before restoration. |
| A customer loses access | Help is reachable while signed out. The response protects account ownership and explains what happens to existing scans. |
| A dependent service fails | The message distinguishes temporary failure from deletion. The team can explain recovery and test both active and blocked links. |

For a significant review, summarise the affected customer, promise, observed evidence, gap, smallest corrective action and acceptance test. Recommend holding the affected change if it would mislead customers about a material cost, expose private information or break existing printed links without a viable recovery plan. Do not turn unrelated future improvements into blockers.

## Reference guidance

Use these as design and operating guidance. The acceptance examples are MakeItQR decisions. They imply no accreditation, regulatory conclusion or guaranteed service level.

- [GOV.UK Service Standard 2](https://www.gov.uk/service-manual/service-standard/point-2-solve-a-whole-problem) for the complete customer journey.
- [GOV.UK Service Standard 14](https://www.gov.uk/service-manual/service-standard/point-14-operate-a-reliable-service) for monitoring and reliable operation.
- [GOV.UK Service Manual on user support](https://www.gov.uk/service-manual/helping-people-to-use-your-service/set-up-and-manage-user-support) for planning capacity, channels and feedback.
- [W3C WCAG 2.2, Consistent Help](https://www.w3.org/WAI/WCAG22/Understanding/consistent-help.html) for predictable placement of recurring help.
- [W3C WCAG 2.2, Error Suggestion](https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion.html) for useful corrective guidance when safe.
