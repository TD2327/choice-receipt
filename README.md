# ChoiceReceipt

**Fair consent, recorded.**

ChoiceReceipt is a GenLayer Builder project that turns a subjective question into a public, reproducible receipt:

> Does this website give people a fair consent choice?

A case pins a public website and an optional cookie or privacy policy. GenLayer validators independently render the page as text and as a screenshot, read the policy, and judge seven observable consent checks. Validators must agree on readability and every boolean. Deterministic contract code then computes the score and outcome.

![ChoiceReceipt interface](https://choice-receipt.vercel.app/screenshot.png)

## Why GenLayer is central

A conventional smart contract cannot inspect a consent banner, compare the visual prominence of accept and reject, or decide whether refusal wording is manipulative. A conventional backend could make that judgment, but users would have to trust one operator and one model.

ChoiceReceipt uses GenLayer for the part that actually needs judgment:

1. The Intelligent Contract fetches the evidence itself.
2. Validators inspect rendered text, a screenshot, and the public policy.
3. A custom Equivalence Principle requires agreement on every decision-bearing boolean.
4. Contract code computes the score and outcome from the agreed booleans.
5. The receipt, evidence quotes, and evaluation count remain in public contract state.

The model never chooses the final outcome label.

## Rubric

| Check | Weight | What validators look for |
| --- | ---: | --- |
| `reject_same_layer` | 25 | Rejecting optional consent is available without opening settings. |
| `equal_prominence` | 20 | Accept and reject have comparable visual prominence and wording. |
| `no_preselected_optional` | 15 | Optional purposes start off. |
| `specific_purposes` | 15 | Purposes are named specifically. |
| `withdraw_path_clear` | 10 | Changing or withdrawing consent later is explained. |
| `no_confirmshaming` | 10 | Refusal wording is neutral. |
| `policy_matches_banner` | 5 | The public policy supports the banner claims. |

Outcomes are computed deterministically:

- `FAIR_CHOICE`: score at least 85 and the three critical checks pass.
- `FRICTION`: readable, but the interface does not meet the fair choice rule.
- `MANIPULATIVE`: score below 50, or both first-layer rejection and equal prominence fail.
- `UNREADABLE`: validators cannot read a consent interface from the evidence.

A receipt describes the interface observed at evaluation time. It is not a legal compliance certificate.

## Project structure

```text
contracts/
  choice_receipt.py       GenLayer Intelligent Contract
frontend/
  src/App.tsx             React interface and Studionet integration
  public/fixtures/        Reproducible fair and friction consent pages
tests/direct/
  test_choice_receipt.py  Direct mode contract tests with web and LLM mocks
docs/
  architecture.md         Consensus and trust model
  deployment.md           Studionet deployment and demo checklist
submission/
  builder_submission.md   Draft text for the Builder Projects form
```

## Quick start

### Contract tests

Requirements: Python 3.12 or newer.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
genvm-lint check contracts/choice_receipt.py
bash scripts/seed_direct_test_cache.sh
pytest tests/direct -v -s < /dev/null
```

### Frontend

Requirements: Node.js 22 or newer.

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Set `VITE_CONTRACT_ADDRESS` in `frontend/.env` after deploying the contract. The address can also be pasted into the interface and is stored in browser local storage.

## Live demo

[ChoiceReceipt on Vercel](https://choice-receipt.vercel.app)

## Deployed contract

ChoiceReceipt is deployed on GenLayer Studionet:

- Contract: [`0xF0c7A69C2B830950dF638505C7Ebe8A887bA74B2`](https://explorer-studio.genlayer.com/address/0xF0c7A69C2B830950dF638505C7Ebe8A887bA74B2)
- Deployment transaction: [`0x981f395b824170bbd0c81e208e3cd7c0779a14ab7bc7c4e01ae7f331f2a3c71c`](https://explorer-studio.genlayer.com/tx/0x981f395b824170bbd0c81e208e3cd7c0779a14ab7bc7c4e01ae7f331f2a3c71c)
- Network: GenLayer Studionet, chain ID 61999
- Status: finalized with successful execution

## Deploy on GenLayer Studionet

1. Open [GenLayer Studio](https://studio.genlayer.com).
2. Add `contracts/choice_receipt.py` as a new contract.
3. Keep the pinned `Depends` header on the first line.
4. Deploy with no constructor arguments.
5. Copy the contract address into `frontend/.env`.
6. Host the frontend on a public https domain.
7. Create a case using the hosted fair fixture, then evaluate it with validators.
8. Repeat with the friction fixture.
9. Record the contract address, transaction hashes, demo URL, and repository URL in the Builder submission.

Detailed steps are in [docs/deployment.md](docs/deployment.md).

## Demo fixtures

The repository includes two public fixture pairs:

- `frontend/public/fixtures/fair-choice.html`
- `frontend/public/fixtures/fair-policy.html`
- `frontend/public/fixtures/friction-choice.html`
- `frontend/public/fixtures/friction-policy.html`

They make the demo reproducible without accusing a real website based on a changing banner, region, or consent state. After the frontend is hosted publicly, validators can audit the fixture URLs directly.

## Contract interface

| Method | Type | Purpose |
| --- | --- | --- |
| `create_case(title, site_url, policy_url)` | write | Pin a public website and optional policy. |
| `evaluate_case(case_id)` | write | Render evidence, run validator consensus, store the receipt. |
| `close_case(case_id)` | write | Close a case. Creator only. |
| `get_case(case_id)` | view | Read one case as JSON. |
| `get_cases(offset, limit)` | view | Read a page of cases as JSON. |
| `get_stats()` | view | Read registry totals as JSON. |
| `get_rubric()` | view | Read checks, weights, and outcome rule as JSON. |

Only the case creator can evaluate or close a case. This limits spam and prevents another account from repeatedly triggering evaluations for someone else's case.

## Security model

- Only public `https` domains are accepted.
- Localhost, private-looking domains, credentials in URLs, and IP hosts are rejected.
- Page and policy text are treated as untrusted evidence and fenced in the prompt.
- Evidence quotes are stored only when they appear in the rendered page or policy text.
- Validators independently repeat the full judgment.
- Free-text summaries and evidence wording do not decide consensus.
- The score and outcome are computed by deterministic code.
- No funds are held by the contract.

See [docs/architecture.md](docs/architecture.md) for limitations and failure modes.

## Builder submission status

This repository is prepared for the GenLayer Builder **Projects** contribution type. Before submitting, replace every placeholder in `submission/builder_submission.md` with the public repository, live demo, deployed contract, and proof transaction links. Submit the project only once. Later major updates belong in Milestones after acceptance.

## License

MIT. See [LICENSE](LICENSE).
