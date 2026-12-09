## [10/12/2026] - Mock exam history: four-part answer tree

- Reused DiagnosticAnswerTree for mock exam history: Language, Math and Logic, Natural Sciences, Social Sciences. Questions are grouped by taxonomy and skill, retain original numbering, and support type/question navigation plus expand/collapse. Removed seven-question chunk navigation from this history view; other shared review consumers retain their current mode. Preserved domain/subject/skill metadata from API and legacy snapshots. Existing local UI changes were retained.
- FE production build passed using --configLoader runner; targeted lint passed; 20/20 Node tests passed. Chrome fixture with 120 questions passed four-part grouping, expand all, original question 120 visibility, mobile overflow and runtime error checks. Browser fixture is synthetic; authenticated live attempt was not inspected.
- Local runtime: Practice API rebuilt with 0 warnings/errors, restarted on port 5261, Swagger returned HTTP 200. Refresh the mock history detail to load updated taxonomy.

- Fixed legacy 30-answer reviews: load all 120 exam questions, mark missing records separately, preserve saved grading. Live API verified 120 total / 30 recorded / 90 missing; FE checks passed and backend tests 88/88 passed.

- Removed type-picker and expand-all toolbar buttons from both entrance-test and mock-exam answer reviews via shared DiagnosticAnswerTree; retained per-type and per-question navigation. FE build and targeted lint passed.

- Made all four domain sections (`Phần 1`..`Phần 4`) in `DiagnosticAnswerTree` collapsed by default and elevated their single-row headers (`6px` accent bar, `36×36px` icon, `PHẦN 1..4` tag, accuracy `%` badge, chevron box, nested guide line) so clicking each section header or outline pill expands its pattern list on demand; scroll-spy now highlights only expanded sections. Targeted oxlint (0 warnings/errors), 20/20 Node tests, and Vite production build (3.28s) passed.

- Fixed shared review outline scroll tracking for parts 3/4, collapsed sections and page end in entrance and mock reviews. Chrome nested/document scrolling regression and FE build/lint passed.

- Corrected outline tracking: no forced jump to part 4 at page end; track only expanded answer content and preserve selection in the fully collapsed overview. Chrome four-part and collapsed-overview regressions, build and lint passed.

- Fixed the mixed-viewport outline bug: the largest visible expanded answer section determines selection, so trailing part 2 rows no longer hide part 3 activation. Chrome reported-layout regression, build and lint passed.

- Fixed review jumping upward when selecting an empty unanswered filter by retaining viewport space below the filter bar. Chrome verified scroll and filter coordinates in nested/document scrolling; build and lint passed.

- Removed aggregate rapid-answer summary; added visible suspected-guessing label beside the clock on rapid answers, matching entrance-review wording. Build and lint passed.

- Redesigned Foundation Knowledge (`StudentFoundationKnowledgeView.jsx`) into a two-screen flow: outer catalog with white chapter accordions collapsed by default and clean numbered lesson cards (`01`, `02`, ...) with flush pattern lists; clicking a lesson or pattern opens a dedicated full-width detail reader with soft subject pastel accents, shadowed pattern switcher chips, underline tabs, duplicate heading cleanup, and prev/next lesson navigation. Targeted oxlint (0 errors) and Vite production build (2.62s) passed.
