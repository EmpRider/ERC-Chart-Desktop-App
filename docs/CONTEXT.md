---
kind: directory-context
scope: docs
---

# Project documentation

## Purpose

Maintain the canonical product, architecture, implementation, quality,
governance, roadmap, release, and historical documentation.

## Inputs and authority

- Start with `docs/README.md`. Its source-of-truth order controls how documents
  are reconciled; this context file does not override that order.
- Read the owning section index (`architecture/README.md`,
  `implementation/README.md`, `roadmap/README.md`, or `history/README.md`)
  before adding or changing a page.
- `docs/history/` preserves dated decisions and snapshots. Do not edit history
  to make it appear current or use it as current implementation authority.
- Keep dated validation evidence and its limitations intact. Do not rewrite
  historical results as if they were rerun on current `main`.

## Process and outputs

- Put documents in the existing purpose-based section and update that section's
  index when adding, renaming, or removing a page.
- Prefer editing the canonical current document over creating parallel guides.
- Keep links relative and verify that every changed link resolves.
- Update implementation/workspace documentation when source contracts change;
  preserve the original date and scope of evidence records.

## Checks

- Run `npm run format:check` for the documentation paths covered by the root
  formatter.
- Run the delivery-governance Markdown check when governance/Markdown policy
  files change.
- Walk every added/changed relative link and inspect `git diff --check`.
