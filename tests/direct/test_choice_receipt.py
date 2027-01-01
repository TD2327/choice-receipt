import json


CONTRACT = "contracts/choice_receipt.py"
CHECK_KEYS = [
    "reject_same_layer",
    "equal_prominence",
    "no_preselected_optional",
    "specific_purposes",
    "withdraw_path_clear",
    "no_confirmshaming",
    "policy_matches_banner",
]


def judge_response(value: bool, summary: str) -> str:
    return json.dumps(
        {
            "readable": True,
            "checks": {key: value for key in CHECK_KEYS},
            "evidence": {key: "Reject optional" for key in CHECK_KEYS},
            "summary": summary,
        }
    )


def test_create_case_and_views(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice

    case_id = contract.create_case(
        "Fair consent fixture",
        "https://example.com/consent",
        "https://example.com/privacy",
    )

    assert int(case_id) == 1
    audit_case = json.loads(contract.get_case(case_id))
    assert audit_case["title"] == "Fair consent fixture"
    assert audit_case["status"] == "OPEN"
    assert audit_case["outcome"] == "NOT_EVALUATED"
    assert json.loads(contract.get_stats())["total_cases"] == 1
    assert len(json.loads(contract.get_rubric())["checks"]) == 7


def test_rejects_non_public_urls(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice

    with direct_vm.expect_revert("public https URL"):
        contract.create_case("Local page", "http://example.com", "")

    with direct_vm.expect_revert("public domain"):
        contract.create_case("Local page", "https://localhost/consent", "")


def test_evaluate_fair_choice(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    case_id = contract.create_case(
        "Fair consent fixture",
        "https://example.com/consent",
        "https://example.com/privacy",
    )

    direct_vm.mock_web(
        r"example\.com",
        {
            "status": 200,
            "body": (
                "Reject optional. Accept selected. Optional analytics count visits. "
                "Optional marketing measures campaigns. Change or withdraw consent "
                "at any time from Cookie settings."
            ),
        },
    )
    direct_vm.mock_llm(
        r"fair consent choice",
        judge_response(True, "Reject and accept are both visible with neutral wording."),
    )

    assert contract.evaluate_case(case_id) == "FAIR_CHOICE"
    audit_case = json.loads(contract.get_case(case_id))
    assert audit_case["score"] == 100
    assert audit_case["evaluations"] == 1
    assert all(audit_case["checks"].values())
    assert json.loads(contract.get_stats())["fair_choice"] == 1


def test_evaluate_manipulative_choice(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    case_id = contract.create_case(
        "Friction consent fixture",
        "https://example.org/consent",
        "https://example.org/privacy",
    )

    direct_vm.mock_web(
        r"example\.org",
        {
            "status": 200,
            "body": (
                "Accept everything. Personalization already enabled. Partner offers "
                "already enabled. Manage choices."
            ),
        },
    )
    direct_vm.mock_llm(
        r"fair consent choice",
        judge_response(False, "Optional purposes are preselected and refusal is hidden."),
    )

    assert contract.evaluate_case(case_id) == "MANIPULATIVE"
    audit_case = json.loads(contract.get_case(case_id))
    assert audit_case["score"] == 0
    assert json.loads(contract.get_stats())["manipulative"] == 1


def test_only_creator_can_evaluate_or_close(
    direct_vm, direct_deploy, direct_alice, direct_bob
):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    case_id = contract.create_case(
        "Creator protected case",
        "https://example.net/consent",
        "",
    )

    direct_vm.sender = direct_bob
    with direct_vm.expect_revert("Only the case creator"):
        contract.evaluate_case(case_id)
    with direct_vm.expect_revert("Only the case creator"):
        contract.close_case(case_id)

    direct_vm.sender = direct_alice
    contract.close_case(case_id)
    assert json.loads(contract.get_case(case_id))["status"] == "CLOSED"
