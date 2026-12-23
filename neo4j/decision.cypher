MATCH (c:DemoContract)-[:AWARDED_TO]->(s), (c)-[:COVERS]->(m)-[:USES]->(b)-[:SUPPORTS]->(r)
RETURN c.scenario, s.id, b.id,
 CASE WHEN NOT b.valid OR r.amount > c.balance THEN 'BLOCKED'
 WHEN b.valid IS NULL OR r.amount IS NULL OR c.balance IS NULL OR coalesce(s.verified,false) = false THEN 'UNKNOWN' ELSE 'ELIGIBLE' END AS decision
ORDER BY c.scenario;
