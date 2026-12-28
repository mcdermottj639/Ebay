ran_at: 2026-12-27T22:31:00-05:00

Card Vault lab, Dec 27: held bookkeeper check passes here; two likely causes found

| Measure | Tonight |
|---|---|
| Stale values / asks 20%+ off | 0 of 37 / 4 of 7 (was 0 of 37 / 4 of 7) |
| Paper snapshots, graded | 37, 0 graded (was 37, 0) |
| Screen checks on the bookkeeper's held update, run here | 607 of 607 (GitHub's own run fails 1) |
| Real-data fields the test sample still reads | 6 found (was thought 0) |

No change kept tonight, nothing reverted. The lab only looked at why the bookkeeper's latest update is stuck: the check passes on this machine, and the test sample borrows 6 fields from your real data, so a new day or new bookkeeping can tip it on GitHub's newer browser.

Not in your real app yet. Say 'ship it' for the Card Vault lab in a Claude chat to put it live.

Open items:
- Out of your control: the bookkeeper's update stays off the app until a Claude chat fixes that test and merges it (notes for it are in LAB-PLAN item 19).
- Waiting on Jack: the bookkeeper's open question from last night.
- Waiting on Jack: 3 of 4 high asks drew offers at or above the saved value; values low or asks high?
- Out of your control: first paper grades come due Jan 13.
