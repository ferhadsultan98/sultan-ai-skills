# Query Playbook

Use this reference when a question requires more than a single authoritative lookup.

## Contents

- [Build a query map](#build-a-query-map)
- [Run the search ladder](#run-the-search-ladder)
- [Use operators deliberately](#use-operators-deliberately)
- [Pivot rules](#pivot-rules)
- [Special corpora](#special-corpora)

## Build a query map

Turn the request into independent query lanes before searching:

- **entity:** exact company, person, product, standard, law, paper, or event;
- **claim:** the proposition that must be verified, including synonyms and likely official terminology;
- **time:** event date, publication date, version, release, or historical cutoff;
- **scope:** geography, population, platform, jurisdiction, market, or language;
- **evidence type:** official documentation, regulation, filing, dataset, paper, changelog, benchmark, interview, or current reporting;
- **challenge:** correction, retraction, limitation, criticism, counterexample, or competing explanation.

Search lanes separately when one long query would mix intents. Combine results only after each lane has useful evidence.

## Run the search ladder

1. **Vocabulary discovery:** a broad natural-language query to learn exact names, spellings, acronyms, and competing terms.
2. **Primary-source targeting:** exact entity plus the desired document type; constrain to the owner, regulator, standards body, publisher, repository, or dataset host.
3. **Precision pass:** quote an exact phrase, add a version/date, or exclude a dominant irrelevant meaning.
4. **Coverage pass:** search synonyms, former names, local-language terms, alternative spellings, and adjacent expert vocabulary.
5. **Challenge pass:** search for corrections, retractions, known limitations, contrary findings, incident reports, or official responses.
6. **Gap pass:** query only the claims still missing evidence. Do not rerun the original broad query unchanged.

Open promising primary results early. Search result pages are optimized for discovery and ranking, not for preserving the source's full context.

## Use operators deliberately

When the search engine supports them:

- `"exact phrase"` for error messages, quotations, titles, clauses, or named features;
- `site:domain.example` for an official domain or known corpus;
- `filetype:pdf` for reports, standards, filings, and papers;
- `-term` to remove a dominant irrelevant meaning;
- `before:` and `after:` to constrain a time window.

Operators have indexing and retrieval limits. Failure to appear in a `site:` query does not prove that a page or fact does not exist. Verify through the site's own search, sitemap, repository, API, or document index when completeness matters.

## Pivot rules

Change strategy when:

- three results repeat the same secondary claim without exposing the original source;
- queries return the wrong meaning of an entity or acronym;
- the expected primary source uses different vocabulary;
- results are dominated by SEO pages, affiliate content, scraped copies, or undated summaries;
- a source cites a named report, law, dataset, or paper that can be opened directly;
- the answer depends on a table, figure, appendix, footnote, changelog, or archived version not visible in snippets.

Useful pivots include title search, quoted fragments, author/organization search, DOI or identifier lookup, reverse citation search, repository search, archived pages, and local-language queries.

## Special corpora

- **Software:** official docs, source repository, release notes, issue tracker, package registry, then expert secondary material. Match the actual version.
- **Scholarly work:** bibliographic index for discovery, publisher or repository for the paper, DOI metadata for identity, and correction/retraction records before relying on conclusions.
- **Law and policy:** enacted text, regulator/court/agency publication, jurisdiction and effective date; commentary explains but does not replace the governing text.
- **Companies and markets:** filings, investor relations, regulator data, official pricing/terms, then independent reporting. Separate company claims from verified outcomes.
- **News:** compare event date with publication/update date; prioritize direct records and reporting closest to the event, then use later synthesis for context.
- **Products and recommendations:** current official specifications and support policy plus independent tests, long-term reliability evidence, total cost, regional availability, and user constraints.
