# Architecture and trust model

## Goal

ChoiceReceipt records whether a public consent interface gives people a fair choice at the moment validators inspect it.

It does not certify legal compliance. Consent interfaces vary by region, device, account state, previous choices, experiments, and time. A receipt is evidence about one observed interface, not a permanent claim about a company.

## Flow

1. A creator pins a title, website URL, and optional policy URL with `create_case`.
2. The creator calls `evaluate_case`.
3. The leader validator renders the website as text.
4. The leader validator renders the website as a screenshot.
5. The leader validator renders the policy as text when a policy URL was supplied.
6. A vision capable model returns readability, seven booleans, short evidence quotes, and a neutral summary.
7. Every validator independently repeats the render and judgment.
8. Validators agree only when readability and all seven booleans match.
9. Deterministic contract code computes the score and outcome.
10. The contract stores the checks, evidence quotes, summary, score, outcome, and evaluation count.

## Why partial field matching

Two honest validators may describe the same banner with different words. Requiring identical summaries would make consensus fragile without improving the decision.

The decision-bearing fields are the seven booleans. Those must match exactly. Evidence quotes and summaries are stored for audit, but they do not decide whether the leader result is accepted.

## Deterministic outcome

The model does not return `FAIR_CHOICE`, `FRICTION`, or `MANIPULATIVE`. It returns observable checks. Contract code applies published weights and rules.

This separation makes the result explainable:

- A high score cannot hide a failed critical check.
- A missing policy cannot receive the policy point.
- An unreadable page cannot become a fair choice receipt.
- Re-evaluation creates a new latest receipt and increments the evaluation count.

## Prompt injection defenses

Websites and policies are untrusted input.

- Rendered text is placed between explicit evidence markers.
- Marker sequences are removed from fetched text.
- The prompt instructs validators to treat page content as data.
- The output schema is closed and normalized in code.
- Non-boolean check values become false.
- Evidence quotes are discarded when they do not appear in rendered evidence.
- Summaries are length capped and cannot change the score.

A malicious page can still try to influence a model. Independent validator repetition and exact boolean agreement reduce, but do not eliminate, that risk.

## URL restrictions

The contract accepts only public https domains. It rejects:

- non-https URLs;
- localhost and private-looking suffixes;
- IP hosts;
- credentials embedded in the URL;
- whitespace and oversized URLs.

These checks reduce accidental private-network targets. They are not a complete SSRF defense because DNS behavior belongs to the GenLayer web module and validator environment.

## Known limitations

- A banner may not appear to validators because of geography, consent state, bot controls, or experiments.
- A screenshot shows the first visible interface, not every settings layer.
- Preselection can be hard to establish from a screenshot when controls are small or custom drawn.
- Policy pages can be long. The contract caps policy text to keep prompts bounded.
- Evidence quotes based only on screenshot layout are stored as empty strings.
- Re-evaluation overwrites the latest receipt while preserving the evaluation count. A future version can append immutable revision records.
- The contract holds no funds and does not enforce remediation.

## Future work

- Append-only receipt revisions with timestamps.
- Mobile and desktop screenshot pairs.
- Region-labelled evaluations.
- Signed remediation attestations from site owners.
- A public leaderboard by outcome and score.
- Integration hooks for grant, procurement, or accessibility acceptance workflows.
