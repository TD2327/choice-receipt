# Deployment and demo checklist

## 1. Verify locally

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
genvm-lint check contracts/choice_receipt.py
bash scripts/seed_direct_test_cache.sh
pytest tests/direct -v -s < /dev/null

cd frontend
npm install
npm run build
```

## 2. Deploy the Intelligent Contract

1. Open https://studio.genlayer.com.
2. Connect the wallet that will own the demo deployment.
3. Confirm the network is GenLayer Studionet.
4. Add `contracts/choice_receipt.py` from file.
5. Confirm the first line still contains the pinned `Depends` header.
6. Open Run and Debug.
7. Deploy with no constructor arguments.
8. Wait for finalization.
9. Copy the contract address and deployment transaction hash.

Do not paste a seed phrase or private key into the repository, frontend, or submission.

## 3. Configure and host the frontend

Create `frontend/.env`:

```bash
VITE_CONTRACT_ADDRESS=0xYourDeployedContractAddress
```

Build and host `frontend/dist` on a public https domain such as GitHub Pages, Vercel, Netlify, or Cloudflare Pages.

The fixture URLs must be public before validators can audit them. A localhost fixture can be previewed in the browser, but GenLayer validators cannot use it as evidence.

## 4. Seed proof cases

Use the hosted frontend and the same wallet that creates each case.

### Fair fixture

- Title: `Fair consent fixture`
- Website: `https://YOUR_DOMAIN/fixtures/fair-choice.html`
- Policy: `https://YOUR_DOMAIN/fixtures/fair-policy.html`
- Create the case.
- Evaluate with validators.
- Record the case ID, outcome, score, and transaction hash.

### Friction fixture

- Title: `Friction consent fixture`
- Website: `https://YOUR_DOMAIN/fixtures/friction-choice.html`
- Policy: `https://YOUR_DOMAIN/fixtures/friction-policy.html`
- Create the case.
- Evaluate with validators.
- Record the case ID, outcome, score, and transaction hash.

If validators return `UNREADABLE`, check that the hosted fixture is public, uses https, and does not require authentication. Do not edit the stored outcome manually.

## 5. Publish the repository

Before submitting to GenLayer Builder:

- Push the repository publicly.
- Confirm GitHub Actions passes.
- Add the live demo URL and contract address to the README.
- Add proof transaction links to the README or submission draft.
- Confirm the screenshot matches the hosted interface.
- Remove local environment files and private keys.
- Check that no placeholder remains in the submission text.

## 6. Submit once

Use the GenLayer Builder **Projects** contribution type:

https://portal.genlayer.foundation/contribution-type/41

Submit the project once. If it is accepted and later receives a major update, use Milestones for the update instead of submitting the same project again.
