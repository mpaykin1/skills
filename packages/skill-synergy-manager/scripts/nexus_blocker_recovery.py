"""Offline evidence-gated blocker triage. Never invokes a connector or changes schedules."""
import json
import sys

def diagnose(s):
    if not isinstance(s, dict):
        raise ValueError("expected object")
    for key in ("running","native_available","source_verified","read_ok","write_attempted",
                "write_ok","branch_exists","goal_verified_new","goal_duplicate","receipt_verified",
                "page_available","page_saved","deadline_elapsed","restart_authorized","paused"):
        if key in s and type(s[key]) is not bool:
            raise ValueError("invalid boolean: "+key)
    ci=s.get("ci","unknown")
    if ci not in ("unknown","pending","success","failure"):
        raise ValueError("invalid CI state")
    actions=[]
    def add(kind, step, acceptance):
        actions.append(dict(kind=kind, step=step, acceptance=acceptance))
    if s.get("running"):
        return {"action":"WAIT", "blockers":[], "can_resume":False}
    if s.get("native_available") is False:
        add("NATIVE_UNAVAILABLE","READ_PINNED_SOURCE" if not s.get("source_verified") else "USE_VERIFIED_SOURCE",
            "Read exact source SHA; do not claim native execution")
    if s.get("goal_duplicate"):
        add("DUPLICATE_GOAL","SELECT_UNIQUE_GOAL","Verify prior goal and diff; assign new nonoverlapping target")
    elif s.get("goal_verified_new") is not True:
        add("GOAL_UNVERIFIED","VERIFY_GOAL","Compare prior verified goals and actual code")
    if s.get("api_error"):
        add("API_REFUSAL","DIAGNOSE_EXACT_ERROR","Retain actual operation and error code; do not bypass permissions")
    elif s.get("read_ok") and not s.get("write_attempted") and not s.get("goal_duplicate"):
        add("READ_WITHOUT_WRITE","EXECUTE_BOUNDED_WRITE","New unique branch, exact blob SHA, file write and PR receipts")
    elif s.get("write_attempted") and not s.get("write_ok"):
        add("WRITE_UNVERIFIED","RECONCILE_WRITE","Read back exact ref and files; no blind replay")
    if s.get("branch_exists") and not s.get("receipt_verified"):
        add("PARTIAL_BRANCH","RECONCILE_BRANCH","Check existing branch head, contents and PR; never overwrite blindly")
    if ci=="failure":
        add("CI_FAILURE","REPAIR_FROM_VERIFIED_BASE","Read failed job log, fix exact error in a new branch, run CI")
    elif ci=="pending":
        add("CI_PENDING","CHECK_OR_WAIT","Verify exact SHA CI; no duplicate until deadline")
    elif ci=="success" and not s.get("receipt_verified"):
        add("CI_UNVERIFIED","VERIFY_RECEIPT","Read exact head, diff and actual executed job log")
    if s.get("page_available") is False:
        add("PAGE_UNAVAILABLE","SAVE_TASK_REPORT","Persist result; recover page entry by cohort ID when available")
    elif s.get("page_saved") is False:
        add("REPORT_NOT_PERSISTED","WRITE_AND_READ_BACK_PAGE","Preserve history; verify unique cohort entry")
    if s.get("delivery")=="unknown":
        add("DELIVERY_UNKNOWN","KEEP_PRIVATE_JOURNAL","Do not claim push delivered; user settings are outside scope")
    blocking=any(x["kind"] not in ("NATIVE_UNAVAILABLE","DELIVERY_UNKNOWN","PAGE_UNAVAILABLE","REPORT_NOT_PERSISTED") for x in actions)
    source_ok=s.get("native_available") is True or s.get("source_verified") is True
    can_resume=(s.get("paused") is True and s.get("restart_authorized") is True
                and s.get("goal_verified_new") is True and source_ok and not blocking
                and s.get("receipt_verified") is True)
    return {"action":"READY_FOR_ONE_SLOT" if can_resume else "REPAIR_OR_HOLD" if actions else "HOLD",
            "blockers":actions,"can_resume":can_resume}

if __name__=="__main__":
    try:
        print(json.dumps(diagnose(json.load(sys.stdin)),ensure_ascii=False,indent=2))
    except (ValueError,TypeError,KeyError):
        raise SystemExit("Invalid blocker snapshot")
