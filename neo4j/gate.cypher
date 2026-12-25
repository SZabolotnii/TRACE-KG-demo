// Every combination of true, false and NULL: the NULL-safe decision next to the shortcut that only tests for failures.
UNWIND [true, false, null] AS valid UNWIND [true, false, null] AS verified UNWIND [60, 150] AS amount
WITH {valid: valid} AS b, {verified: verified} AS s, {amount: amount} AS r, {balance: 100} AS c
RETURN toString(b.valid) AS valid, toString(s.verified) AS verified, r.amount AS amount,
 CASE WHEN NOT b.valid OR r.amount > c.balance THEN 'BLOCKED'
 WHEN b.valid IS NULL OR r.amount IS NULL OR c.balance IS NULL OR coalesce(s.verified,false) = false THEN 'UNKNOWN' ELSE 'ELIGIBLE' END AS safe,
 CASE WHEN NOT b.valid OR r.amount > c.balance THEN 'BLOCKED' WHEN NOT s.verified THEN 'UNKNOWN' ELSE 'ELIGIBLE' END AS shortcut;
