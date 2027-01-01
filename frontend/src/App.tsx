import { useEffect, useMemo, useState } from "react";
import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";

type CheckKey =
  | "reject_same_layer"
  | "equal_prominence"
  | "no_preselected_optional"
  | "specific_purposes"
  | "withdraw_path_clear"
  | "no_confirmshaming"
  | "policy_matches_banner";

type AuditCase = {
  case_id: number;
  creator: string;
  title: string;
  site_url: string;
  policy_url: string;
  status: string;
  outcome: string;
  score: number;
  evaluations: number;
  checks: Record<CheckKey, boolean>;
  evidence: Record<CheckKey, string>;
  summary: string;
};

type Stats = {
  total_cases: number;
  evaluated_cases: number;
  fair_choice: number;
  friction: number;
  manipulative: number;
  unreadable: number;
};

const CHECKS: Array<{ key: CheckKey; label: string; detail: string; weight: number }> = [
  {
    key: "reject_same_layer",
    label: "Reject on the first layer",
    detail: "Refusal does not hide inside settings.",
    weight: 25,
  },
  {
    key: "equal_prominence",
    label: "Equal prominence",
    detail: "Accept and reject look like real alternatives.",
    weight: 20,
  },
  {
    key: "no_preselected_optional",
    label: "Nothing preselected",
    detail: "Optional purposes start off.",
    weight: 15,
  },
  {
    key: "specific_purposes",
    label: "Specific purposes",
    detail: "People can see what each purpose means.",
    weight: 15,
  },
  {
    key: "withdraw_path_clear",
    label: "Withdrawal is clear",
    detail: "Changing consent later is explained.",
    weight: 10,
  },
  {
    key: "no_confirmshaming",
    label: "Neutral refusal wording",
    detail: "No shame, fear, or misleading decline label.",
    weight: 10,
  },
  {
    key: "policy_matches_banner",
    label: "Policy matches banner",
    detail: "The public policy supports the interface claims.",
    weight: 5,
  },
];

const emptyChecks = Object.fromEntries(CHECKS.map((check) => [check.key, false])) as Record<
  CheckKey,
  boolean
>;

function outcomeFor(checks: Record<CheckKey, boolean>) {
  const score = CHECKS.reduce((total, check) => total + (checks[check.key] ? check.weight : 0), 0);
  const critical =
    checks.reject_same_layer && checks.equal_prominence && checks.no_preselected_optional;
  if (score >= 85 && critical) return { score, outcome: "FAIR_CHOICE" };
  if (score < 50 || (!checks.reject_same_layer && !checks.equal_prominence)) {
    return { score, outcome: "MANIPULATIVE" };
  }
  return { score, outcome: "FRICTION" };
}

function shortAddress(address: string) {
  if (!address) return "Not connected";
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export default function App() {
  const [contractAddress, setContractAddress] = useState(
    () =>
      import.meta.env.VITE_CONTRACT_ADDRESS ||
      localStorage.getItem("choiceReceiptContract") ||
      "0xF0c7A69C2B830950dF638505C7Ebe8A887bA74B2",
  );
  const [wallet, setWallet] = useState("");
  const [title, setTitle] = useState("Fair consent fixture");
  const [siteUrl, setSiteUrl] = useState("");
  const [policyUrl, setPolicyUrl] = useState("");
  const [cases, setCases] = useState<AuditCase[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [previewChecks, setPreviewChecks] = useState<Record<CheckKey, boolean>>({
    ...emptyChecks,
    reject_same_layer: true,
    equal_prominence: true,
    no_preselected_optional: true,
    specific_purposes: true,
    withdraw_path_clear: true,
    no_confirmshaming: true,
  });
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState(
    "Deploy the contract, paste its Studionet address, then create a case from a public https page.",
  );

  const preview = useMemo(() => outcomeFor(previewChecks), [previewChecks]);
  const fixtureBase = `${window.location.origin}${window.location.pathname.replace(/\/$/, "")}/fixtures`;

  useEffect(() => {
    if (contractAddress) {
      localStorage.setItem("choiceReceiptContract", contractAddress);
      void loadRegistry(contractAddress);
    }
    // The registry is loaded when the address changes through the explicit button too.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function readClient() {
    return createClient({ chain: studionet });
  }

  function writeClient() {
    if (!window.ethereum) throw new Error("Install or open an EIP 1193 wallet first.");
    if (!wallet) throw new Error("Connect your wallet first.");
    return createClient({
      chain: studionet,
      account: wallet as `0x${string}`,
      provider: window.ethereum as never,
    });
  }

  async function connectWallet() {
    setBusy("wallet");
    try {
      if (!window.ethereum) throw new Error("No browser wallet was found.");
      const accounts = (await window.ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];
      const account = accounts[0] || "";
      setWallet(account);
      const client = createClient({
        chain: studionet,
        account: account as `0x${string}`,
        provider: window.ethereum as never,
      });
      await client.connect("studionet");
      setMessage(`Wallet connected: ${shortAddress(account)}. Studionet is selected.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Wallet connection failed.");
    } finally {
      setBusy("");
    }
  }

  async function fundWallet() {
    if (!wallet) {
      setMessage("Connect your wallet first, then use the Studionet faucet.");
      return;
    }
    setBusy("faucet");
    try {
      const response = await fetch("https://studio.genlayer.com/api", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "sim_fundAccount",
          params: [wallet, "1000000000000000000"],
        }),
      });
      const payload = (await response.json()) as {
        result?: string;
        error?: { message?: string };
      };
      if (!response.ok || payload.error) {
        throw new Error(payload.error?.message || "Studionet faucet request failed.");
      }
      setMessage(
        `Studionet faucet funded ${shortAddress(wallet)} with 1 test GEN. Funding transaction: ${payload.result ?? "submitted"}.`,
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Studionet faucet request failed.");
    } finally {
      setBusy("");
    }
  }

  async function loadRegistry(address = contractAddress) {
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      setMessage("Paste a valid deployed contract address to load the public registry.");
      return;
    }
    setBusy("load");
    try {
      const client = readClient();
      const [rawCases, rawStats] = await Promise.all([
        client.readContract({
          address: address as `0x${string}`,
          functionName: "get_cases",
          args: [0, 50],
        }),
        client.readContract({
          address: address as `0x${string}`,
          functionName: "get_stats",
          args: [],
        }),
      ]);
      setCases(JSON.parse(String(rawCases)) as AuditCase[]);
      setStats(JSON.parse(String(rawStats)) as Stats);
      localStorage.setItem("choiceReceiptContract", address);
      setMessage("Registry loaded from GenLayer Studionet.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load the registry.");
    } finally {
      setBusy("");
    }
  }

  async function writeAndWait(functionName: string, args: unknown[], label: string) {
    if (!/^0x[a-fA-F0-9]{40}$/.test(contractAddress)) {
      throw new Error("Paste a valid deployed contract address first.");
    }
    const client = writeClient();
    setMessage(`${label}: estimating Studionet fees.`);
    const estimate =
      functionName === "evaluate_case"
        ? await client.estimateTransactionFees()
        : await client.estimateTransactionFeesForWrite({
            address: contractAddress as `0x${string}`,
            functionName,
            args: args as never[],
            value: BigInt(0),
          });
    setMessage(`${label}: waiting for your wallet signature.`);
    const hash = await client.writeContract({
      address: contractAddress as `0x${string}`,
      functionName,
      args: args as never[],
      value: BigInt(0),
      fees: {
        distribution: estimate.distribution,
        messageAllocations: estimate.messageAllocations,
        feeValue: estimate.feeValue,
      },
    });
    setMessage(`${label}: transaction ${hash} is waiting for consensus.`);
    const receipt = await client.waitForTransactionReceipt({ hash });
    if (receipt.txExecutionResultName !== "FINISHED_WITH_RETURN") {
      throw new Error(
        `${label} did not execute successfully. Transaction ${hash} ended with ${receipt.txExecutionResultName ?? "an unknown execution result"}.`,
      );
    }
    setMessage(`${label}: execution verified for transaction ${hash}. Refreshing the registry.`);
    await loadRegistry(contractAddress);
  }

  async function createCase() {
    setBusy("create");
    try {
      await writeAndWait("create_case", [title, siteUrl, policyUrl], "Create case");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Case creation failed.");
    } finally {
      setBusy("");
    }
  }

  async function evaluateCase(caseId: number) {
    setBusy(`evaluate-${caseId}`);
    try {
      await writeAndWait("evaluate_case", [caseId], `Evaluate case ${caseId}`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Evaluation failed.");
    } finally {
      setBusy("");
    }
  }

  function loadFixture(kind: "fair" | "friction") {
    if (kind === "fair") {
      setTitle("Fair consent fixture");
      setSiteUrl(`${fixtureBase}/fair-choice.html`);
      setPolicyUrl(`${fixtureBase}/fair-policy.html`);
      setPreviewChecks({
        reject_same_layer: true,
        equal_prominence: true,
        no_preselected_optional: true,
        specific_purposes: true,
        withdraw_path_clear: true,
        no_confirmshaming: true,
        policy_matches_banner: true,
      });
    } else {
      setTitle("Friction consent fixture");
      setSiteUrl(`${fixtureBase}/friction-choice.html`);
      setPolicyUrl(`${fixtureBase}/friction-policy.html`);
      setPreviewChecks({
        reject_same_layer: false,
        equal_prominence: false,
        no_preselected_optional: false,
        specific_purposes: false,
        withdraw_path_clear: false,
        no_confirmshaming: false,
        policy_matches_banner: false,
      });
    }
    setMessage(
      "Fixture loaded. Validators can audit it after this frontend is hosted on a public https domain.",
    );
  }

  return (
    <main>
      <header className="topbar">
        <a className="brand" href="#top" aria-label="ChoiceReceipt home">
          <span className="brandMark">✓</span>
          <span>ChoiceReceipt</span>
        </a>
        <nav>
          <a href="#rubric">Rubric</a>
          <a href="#audit">Audit</a>
          <a href="#registry">Registry</a>
        </nav>
        <div className="walletActions">
          {wallet ? (
            <button className="walletButton" onClick={fundWallet} disabled={busy === "faucet"}>
              {busy === "faucet" ? "Funding..." : "Fund Studionet wallet"}
            </button>
          ) : null}
          <button className="walletButton" onClick={connectWallet} disabled={busy === "wallet"}>
            {wallet ? shortAddress(wallet) : "Connect wallet"}
          </button>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="heroCopy">
          <p className="eyebrow">GenLayer Builder project · Studionet</p>
          <h1>Fair consent, recorded.</h1>
          <p className="lede">
            ChoiceReceipt asks GenLayer validators to inspect a live consent interface, agree on
            seven observable checks, and store a public receipt that anyone can verify.
          </p>
          <div className="heroActions">
            <a className="primaryLink" href="#audit">
              Start an audit
            </a>
            <a className="secondaryLink" href="#rubric">
              Read the rubric
            </a>
          </div>
          <p className="finePrint">
            A receipt describes the interface observed at evaluation time. It is not a legal
            compliance certificate.
          </p>
        </div>

        <aside className="receiptCard" aria-label="Example receipt">
          <div className="receiptHeader">
            <span>CONSENT RECEIPT</span>
            <strong>{preview.outcome.replace("_", " ")}</strong>
          </div>
          <div className="scoreRow">
            <span className="score">{preview.score}</span>
            <span>/ 100 deterministic score</span>
          </div>
          <ul className="miniChecks">
            {CHECKS.map((check) => (
              <li key={check.key}>
                <span className={previewChecks[check.key] ? "pass" : "fail"}>
                  {previewChecks[check.key] ? "✓" : "×"}
                </span>
                {check.label}
                <b>{check.weight}</b>
              </li>
            ))}
          </ul>
          <p>Local rubric preview. The onchain verdict comes from validator consensus.</p>
        </aside>
      </section>

      <section className="statsBand" aria-label="Registry statistics">
        <div>
          <strong>{stats?.total_cases ?? "—"}</strong>
          <span>cases pinned</span>
        </div>
        <div>
          <strong>{stats?.evaluated_cases ?? "—"}</strong>
          <span>receipts issued</span>
        </div>
        <div>
          <strong>{stats?.fair_choice ?? "—"}</strong>
          <span>fair choice</span>
        </div>
        <div>
          <strong>{stats?.manipulative ?? "—"}</strong>
          <span>manipulative</span>
        </div>
      </section>

      <section className="section" id="rubric">
        <div className="sectionIntro">
          <p className="eyebrow">Why GenLayer</p>
          <h2>Code cannot decide whether a choice feels fair.</h2>
          <p>
            Validators independently render the page, inspect the screenshot, read the policy,
            and must agree on every boolean. Deterministic contract code then computes the score
            and outcome. The model never chooses the final label.
          </p>
        </div>
        <div className="rubricGrid">
          {CHECKS.map((check) => (
            <article className="rubricCard" key={check.key}>
              <div>
                <span>{check.weight} pts</span>
                <h3>{check.label}</h3>
                <p>{check.detail}</p>
              </div>
              <label className="switch">
                <input
                  type="checkbox"
                  checked={previewChecks[check.key]}
                  onChange={(event) =>
                    setPreviewChecks((current) => ({
                      ...current,
                      [check.key]: event.target.checked,
                    }))
                  }
                />
                <span />
              </label>
            </article>
          ))}
        </div>
      </section>

      <section className="section auditSection" id="audit">
        <div className="sectionIntro">
          <p className="eyebrow">Live workflow</p>
          <h2>Pin a page. Let validators look.</h2>
          <p>
            The contract fetches evidence itself. A submitter cannot replace the page with a
            favorable description after the case is created.
          </p>
        </div>

        <div className="auditGrid">
          <form
            className="panel"
            onSubmit={(event) => {
              event.preventDefault();
              void createCase();
            }}
          >
            <h3>Create an audit case</h3>
            <label>
              Contract address
              <span className="inlineField">
                <input
                  value={contractAddress}
                  onChange={(event) => setContractAddress(event.target.value.trim())}
                  placeholder="0x deployed ChoiceReceipt contract"
                />
                <button type="button" onClick={() => void loadRegistry()} disabled={busy === "load"}>
                  Load
                </button>
              </span>
            </label>
            <label>
              Case title
              <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} />
            </label>
            <label>
              Website URL
              <input
                value={siteUrl}
                onChange={(event) => setSiteUrl(event.target.value)}
                placeholder="https://example.com"
                inputMode="url"
              />
            </label>
            <label>
              Cookie or privacy policy URL
              <input
                value={policyUrl}
                onChange={(event) => setPolicyUrl(event.target.value)}
                placeholder="https://example.com/privacy"
                inputMode="url"
              />
            </label>
            <div className="fixtureRow">
              <button type="button" onClick={() => loadFixture("fair")}>
                Load fair fixture
              </button>
              <button type="button" onClick={() => loadFixture("friction")}>
                Load friction fixture
              </button>
            </div>
            <button className="primaryButton" type="submit" disabled={busy === "create"}>
              {busy === "create" ? "Creating…" : "Create case on Studionet"}
            </button>
            <p className="status" role="status">
              {message}
            </p>
          </form>

          <div className="panel fixturePanel">
            <h3>See the evidence</h3>
            <p>
              These bundled fixtures make the demo reproducible. Once hosted publicly, the same
              URLs can be audited by the contract.
            </p>
            <div className="fixtureLinks">
              <a href="./fixtures/fair-choice.html" target="_blank" rel="noreferrer">
                Fair choice page
              </a>
              <a href="./fixtures/friction-choice.html" target="_blank" rel="noreferrer">
                Friction choice page
              </a>
            </div>
            <iframe title="Fair consent fixture preview" src="./fixtures/fair-choice.html" />
          </div>
        </div>
      </section>

      <section className="section" id="registry">
        <div className="sectionIntro">
          <p className="eyebrow">Public registry</p>
          <h2>Receipts anyone can inspect.</h2>
          <p>
            Each evaluated case stores the seven checks, short evidence quotes, score, outcome,
            and evaluation count in contract state.
          </p>
        </div>

        {cases.length === 0 ? (
          <div className="emptyState">
            <h3>No cases loaded yet</h3>
            <p>Deploy the contract, paste its address, and load the registry.</p>
          </div>
        ) : (
          <div className="caseGrid">
            {cases.map((auditCase) => (
              <article className="caseCard" key={auditCase.case_id}>
                <div className="caseTop">
                  <span>Case #{auditCase.case_id}</span>
                  <strong className={`outcome ${auditCase.outcome.toLowerCase()}`}>
                    {auditCase.outcome.replaceAll("_", " ")}
                  </strong>
                </div>
                <h3>{auditCase.title}</h3>
                <a href={auditCase.site_url} target="_blank" rel="noreferrer">
                  {auditCase.site_url}
                </a>
                <div className="caseMeta">
                  <span>Score {auditCase.score}/100</span>
                  <span>{auditCase.evaluations} evaluations</span>
                  <span>{auditCase.status}</span>
                </div>
                {auditCase.summary && <p>{auditCase.summary}</p>}
                <ul className="caseChecks">
                  {CHECKS.map((check) => (
                    <li key={check.key}>
                      <span className={auditCase.checks[check.key] ? "pass" : "fail"}>
                        {auditCase.checks[check.key] ? "✓" : "×"}
                      </span>
                      <span>
                        {check.label}
                        {auditCase.evidence[check.key] && (
                          <small>“{auditCase.evidence[check.key]}”</small>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
                <button
                  className="secondaryButton"
                  onClick={() => void evaluateCase(auditCase.case_id)}
                  disabled={busy === `evaluate-${auditCase.case_id}` || auditCase.status === "CLOSED"}
                >
                  {busy === `evaluate-${auditCase.case_id}` ? "Validators are looking…" : "Evaluate with validators"}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <footer>
        <strong>ChoiceReceipt</strong>
        <span>Built for the GenLayer Builder Projects contribution type.</span>
        <span>Studionet · Intelligent Contract · Validator consensus</span>
      </footer>
    </main>
  );
}
