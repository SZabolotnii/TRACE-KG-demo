#!/bin/sh
set -eu
docker compose up -d --wait graph
run() {
  docker compose exec -T graph sh -c 'cypher-shell -u neo4j -p "$GRAPH_PASSWORD" --format plain -f /demo/example.cypher'
}
for attempt in 1 2; do
  result=$(run)
  echo "$result"
  for state in BLOCKED UNKNOWN ELIGIBLE; do
    test "$(printf '%s\n' "$result" | grep -c "$state")" -eq 1
  done
done
docker compose exec -T graph sh -c 'cypher-shell -u neo4j -p "$GRAPH_PASSWORD" --format plain' < neo4j/gate.cypher > /tmp/gate.txt
node neo4j/gate_expected.js | diff - /tmp/gate.txt
echo 'The page and Neo4j agree on all 18 combinations.'
