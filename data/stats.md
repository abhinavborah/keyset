# Derived numbers

Computed by build_data.py from table_a_keys.csv (32 keys), as of 2026-12-21. Estimates scale a share to 600 keys only when it rests on 5 or more keys (estimate, not a count); smaller counts are sample counts.

| Number | Formula | Count | Share | Estimate at 600 |
|---|---|---|---|---|
| no_purpose | count(keys with empty purpose) / 32 | 16 of 32 | 50.0% | about 300 (estimate) |
| no_owner | count(keys with empty owner) / 32 | 15 of 32 | 46.9% | about 281 (estimate) |
| no_purpose_and_no_owner | count(keys with empty purpose and empty owner) / 32 | 12 of 32 | 37.5% | about 225 (estimate) |
| creator_left | count(keys whose creator_status is left) / 32 | 10 of 32 | 31.2% | about 188 (estimate) |
| unused_over_90d | count(keys with last_used_at more than 90 days before 2026-12-21) / 32 | 10 of 32 | 31.2% | about 188 (estimate) |
| unused_over_180d | count(keys with last_used_at more than 180 days before 2026-12-21) / 32 | 6 of 32 | 18.8% | about 112 (estimate) |
| admin_keys | count(keys with access_level admin (all)) / 32 | 2 of 32 | 6.2% | not scaled (under 5 keys) |
| admin_overprivileged | count(admin keys where the purpose needs less (flag starts OVER-PRIVILEGED)) / 32 | 1 of 32 | 3.1% | not scaled (under 5 keys) |
| depends_no_owner | count(keys with a known dependency and empty owner) / 32 | 3 of 32 | 9.4% | not scaled (under 5 keys) |
| tier_3 | count(keys in tier 3) / 32 | 12 of 32 | 37.5% | about 225 (estimate) |
| healthy | count(keys with a purpose and an owner and used within 90 days) / 32 | 13 of 32 | 40.6% | about 244 (estimate) |
| duplicate_pairs | distinct duplicate_of values | 1 | | not scaled (under 5 keys) |
| no_owner_or_no_purpose | count(owner empty OR purpose empty) / 32 | 19 of 32 | 59.4% | about 356 (estimate) |

Tier mix in Table A: tier 1 6, tier 2 14, tier 3 12.
Monthly load at 40 requests (estimate, uses the Table A tier mix as the assumption): 8 auto-approved, 32 tool admin decisions (tier 2 and tier 3 first step), 15 security reviews (tier 3 second step). Emergency grants and their next-day review are not counted.
People who left: 6 of 39.

R-003 duplicate matches: K-002, K-004. Org-wide keys: 4 of 32.

Required rows: creator_left: K-002, K-003, K-008, K-012, K-014, K-017, K-020, K-024, K-027, K-032; unused_over_180d: K-003, K-008, K-012, K-017, K-023, K-032; duplicate_pair: K-002, K-004; over_privileged_admin: K-010; important_dependency_no_owner: K-020, K-024, K-027.

Limit: the 32 keys are a mock sample built to look like a 500-person company. Scaling to 600 assumes the sample is representative. This is a guess, not a measurement.
