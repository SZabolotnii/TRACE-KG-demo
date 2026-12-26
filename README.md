# TRACE-KG · Procurement knowledge graph for AI agents

An interactive portfolio by [Serhii Zabolotnii](https://szabolotnii.site). Two ERP exports and seven contract documents become one Neo4j graph. An agent asks a question, gets the quote behind the answer, and is told when the evidence is too weak to act on.

**[Open the site](https://kg.traces.solutions/)** · [Procurement demo](https://kg.traces.solutions/procurement/) · [Procedures demo](https://kg.traces.solutions/sop/) · [Catalog demo](https://kg.traces.solutions/catalog/) · [Graph as a Neo4j script](docs/procurement.cypher) · [Payment case script](docs/example.cypher) · [Trust Lab results](benchmarks/states.csv)

## What is on the procurement page

1. **Ask the graph.** Five questions at two dates. The answers were recorded from the tools of `procurement-kg`, a separate closed repository, running on Neo4j 5. The page shows the Cypher each tool ran.
2. **Pipeline.** How differently spelled ERP records are matched, sent to a person or kept apart.
3. **Payment check.** Three-valued logic: a missing fact must give `UNKNOWN`, never `ELIGIBLE`.
4. **Trust Lab.** Which signals two or three systems must share so that no unsafe action is approved.

A second page, **[Procedures](https://kg.traces.solutions/sop/)**, shows a graph of ten public FDA laboratory procedures: which places to check when one procedure changes, recorded answers with quoted provisions, and a comparison with plain text search. Its source is in [docs/sop](docs/sop).

A third page, **[Catalog](https://kg.traces.solutions/catalog/)**, is not a graph. It shows how rules and a language model match purchase lines to public FDA device records, one scored test on held-out lines, and the release check that stopped this version. The example lines were written for the page and the answers are recorded. Its source is in [docs/catalog](docs/catalog).

On the procurement page, all companies, contracts and identifiers are fictional. The page is static and calls no database, model or production system.

## Procurement graph

```mermaid
graph LR
 PO[PurchaseOrderLine] -->|ORDERED_FROM| R[SupplierRecord]
 R -->|RESOLVED_TO| S[Supplier]
 C[Contract] -->|WITH_SUPPLIER| S
 C -->|HAS_PRICE| P[PriceTerm]
 C -->|HAS_CLAUSE| L[Clause]
 P -->|FOR_MATERIAL| M[Material]
 PO -->|FOR_MATERIAL| M
 P -->|EXTRACTED_FROM| D[Document]
 L -->|EXTRACTED_FROM| D
```

Load [docs/procurement.cypher](docs/procurement.cypher) into an empty Neo4j 5 database to run the queries shown on the page. Set `$mid` to `'MAT-001'` and `$d` to `'2026-12-14'` for the first question.

[export_snapshot.py](pipelines/export_snapshot.py) records the graph and answers and needs the closed repository. [layout.mjs](pipelines/layout.mjs) then fixes the node positions.

## Payment case

```mermaid
graph LR
 C[Contract] -->|AWARDED_TO| S[Supplier]
 C -->|COVERS| M[Milestone]
 M -->|USES| B[Work item]
 B -->|SUPPORTS| R[Reservation]
```

The Python pipeline validates [three input rows](data/cases.csv) and generates [docs/example.cypher](docs/example.cypher). A missing path returns no row and must never be treated as an approval.

## Run it

Python 3.10+, Node.js 20+ and, for the database checks, Docker Compose v2.

```sh
python3 pipelines/build.py
python3 -m unittest discover -s tests
node --test tests/*.test.js
node trust-lab/run.js
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

```sh
export GRAPH_PASSWORD="$(openssl rand -hex 20)"
sh neo4j/check.sh
```

The second block starts Neo4j on loopback, loads the payment case twice, checks for one BLOCKED, one UNKNOWN and one ELIGIBLE decision, and compares the page's logic with Neo4j on all 18 combinations of true, false and NULL. Run `docker compose down -v` to remove the database.

## Trust Lab

| Action | States | Required | Unsafe without exchange | Unsafe at minimum cost | Feasible sets |
|---|---:|---:|---:|---:|---:|
| Reserve | 512 | 16 | 112 | 0 | 1 of 8 |
| Link | 512 | 4 | 60 | 0 | 4 of 32 |

Each voter sees its own identifier and local permission plus the shared signals. It passes if that view occurs in any mandatory state, and the action needs every vote. These are counts of possible states under explicit assumptions, not a production failure rate. The [browser model](docs/model.js) and the [command line](trust-lab/run.js) share one implementation.

## Limits

This is a personal project. There is no commercial graph in production, no load test and no run on Amazon Neptune; the [comparison plan](neptune/README.md) describes what that would take.

## Papers

- [From Open-World Ontologies to Runtime Assurance Contracts](https://arxiv.org/abs/2612.37956), arXiv, 2026
- [TRACE](https://doi.org/10.3389/frai.2026.1981557), Frontiers in Artificial Intelligence, 2026
- [Trust Is Not a Score](https://arxiv.org/abs/2609.39717), arXiv, 2026

IBM Plex fonts are distributed under the [SIL Open Font License](docs/fonts/OFL.txt).
