# TRACE-KG · Knowledge graphs for enterprise AI

**Can an agent approve a payment if the contract matches but the underlying work item was revoked?** This portfolio traces the decision from a procurement agreement to a construction milestone, then tests which facts agents must share to avoid unsafe approvals.

[Interactive portfolio](https://szabolotnii.github.io/TRACE-KG-demo/) · [Three-minute walkthrough](docs/tour.mp4) · [Neo4j script](docs/example.cypher) · [Experiment results](benchmarks/states.csv)

## Try it in two minutes

1. Open Graph Explorer. Select **Revoked work item** and inspect BOQ-3. The design revision blocks payment even though the supplier matches.
2. Switch to **Unknown supplier**. The work is valid, but an alias cannot establish legal identity. **Verified payment** satisfies both checks.
3. In Trust Lab, select **Reserve funds**. Add identity equality, freshness and available capacity one at a time. Try the second action to see why two equality checks suffice to link three entities with stable identifiers.

The static site runs locally in the browser. It never connects to production systems or submits a payment. All identifiers and relationships in the downloadable examples are synthetic. Aggregate audit figures on the site describe a separate historical sample.

## Data model

```mermaid
graph LR
 C[Contract] -->|AWARDED_TO| S[Supplier]
 C -->|COVERS| M[Milestone]
 M -->|USES| B[Versioned work item]
 B -->|SUPPORTS| R[Reservation]
 S -. RESEARCH_ONLY .-> T[Research record]
```

Procurement owns contracts and supplier identities. AEC owns the work schedule and bill of quantities. POLITDATA supplies a separate analytical relationship. The payment query has no dependency on political finance records. Each scenario is a separate snapshot.

## Reproduce the demo

Use Python 3.10+, Node.js 20+ and, for the database exercise, Docker Compose v2. Run from the repository root.

```sh
python3 pipelines/build.py
python3 -m unittest discover -s tests
node --test tests/model.test.js
node trust-lab/run.js
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Open http://127.0.0.1:8080 in your browser. The Python pipeline validates [three input rows](data/cases.csv) and regenerates the downloadable Cypher fixture. The browser uses the same three illustrative cases. Changing the CSV alone does not update the UI.

### Local Neo4j sandbox

```sh
export GRAPH_PASSWORD="$(openssl rand -hex 20)"
sh neo4j/check.sh
```

The script starts Neo4j Community on loopback, loads the fixture twice and checks for one BLOCKED, one UNKNOWN and one ELIGIBLE decision on each run. In [Neo4j Browser](http://localhost:7474) use the neo4j account and the generated password. Run the following graph query.

```cypher
MATCH p=(c:DemoContract {scenario: 2})-[*1..3]->(n)
RETURN p
```

Use a dedicated disposable database. Run `docker compose down -v` to remove the demo and its local volumes. Recreate the sandbox after changing fixtures. The query assumes complete links. A missing path returns no row and must never be treated as an approval.

## Why the local votes matter

Each voter observes its own identifier and local permission plus a selected subset of shared signals. A vote passes if that view occurs in any mandatory state. Unanimity grants the action. The experiment enumerates nine binary variables and every subset of the allowed signals.

| Action | States | Required | Unsafe without exchange | Unsafe at minimum cost | Feasible sets |
|---|---:|---:|---:|---:|---:|
| Reserve | 512 | 16 | 112 | 0 | 1 of 8 |
| Link | 512 | 4 | 60 | 0 | 4 of 32 |

These are counts of possible states under explicit assumptions. They do not estimate a production failure rate. The [browser model](docs/model.js) and [CLI](trust-lab/run.js) share the same implementation. The concurrency test separately enumerates six schedules of two reservations of 60 against a balance of 100.

## Scope and research

The [semantic vocabulary](ontology/demo.ttl) describes the demo. The [Neptune evaluation plan](neptune/README.md) describes a future comparison. No live cloud database, language model or throughput benchmark is needed to run this release.

- [TRACE · Frontiers in Artificial Intelligence](https://doi.org/10.3389/frai.2026.1981557)
- [RAC · preprint](https://arxiv.org/abs/2609.39717)
- [GitHub profile](https://github.com/SZabolotnii)

The bundled Inter fonts are distributed under the [SIL Open Font License](docs/OFL.txt).
