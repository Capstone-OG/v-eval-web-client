# [03/12/2026]

- Removed group names and the unassigned-group fallback from weekly timetable cards.
- Production build and component Oxlint passed; existing bundle-size and JSXGraph eval warnings remain.
- Updated daily, process and architecture acceptance documentation.

- Grouped mistake notebook cards by subject metadata, with an unknown-subject fallback. Show six per subject and reveal six more per click until exhausted; skill groups also expand incrementally.
- Removed first-page/40-question truncation: follow notebook API pages and hydrate question details in batches of ten.
- Validation: 3 focused tests and production build passed; targeted lint has no errors and five existing warnings. Live browser/API checks pending.
