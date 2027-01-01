Title: ChoiceReceipt

ChoiceReceipt is a public registry that records whether a website gives people a fair consent choice.

A creator pins a public website and an optional cookie or privacy policy. The GenLayer Intelligent Contract renders the website as text and as a screenshot, reads the policy, and asks validators to judge seven observable checks. Validators must agree on readability and every boolean. Contract code then computes the score and outcome, so the model never chooses the final label.

The checks cover first layer rejection, equal prominence, preselected optional purposes, specific purpose wording, a clear withdrawal path, neutral refusal wording, and whether the policy supports the banner. Outcomes are FAIR_CHOICE, FRICTION, MANIPULATIVE, or UNREADABLE. Evidence quotes are stored only when they appear in the rendered page or policy. Page content is treated as untrusted evidence, and summaries cannot change the score.

The repository includes the Intelligent Contract, a React interface for Studionet, reproducible fair and friction fixtures, direct mode tests with web and model mocks, continuous integration, architecture notes, and a deployment guide. The fixtures let reviewers verify both sides of the rubric without relying on a changing third party banner.

A receipt describes the consent interface observed at evaluation time. It is not a legal compliance certificate.

Repository: https://github.com/TD2327/choice-receipt
Live demo: https://choice-receipt.vercel.app
Contract address: 0xF0c7A69C2B830950dF638505C7Ebe8A887bA74B2
Deployment proof: https://explorer-studio.genlayer.com/tx/0x981f395b824170bbd0c81e208e3cd7c0779a14ab7bc7c4e01ae7f331f2a3c71c
Fair fixture proof: [FAIR_CASE_TX_URL]
Friction fixture proof: [FRICTION_CASE_TX_URL]
