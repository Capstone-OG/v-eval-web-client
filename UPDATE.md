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

- Refactored Mistake Notebook (`MistakeNotebookSM2View.jsx`) into a unified 2-level tree grouped by the 4 ĐGNL domains (`Ngôn ngữ`, `Toán & Logic`, `KHTN`, `KHXH` → collapsible pattern rows with soft `Ôn dạng này` triggers → mistake cards), added quick search and calm filters, preserved roadmap/question domain metadata, and fixed Master-Detail scroll restoration (`useLayoutEffect` starts detail book at top and restores exact list scroll on back). `mistakeNotebook.test.js` (7/7) and Vite build (3.82s) passed.

- Compacted Initial Skill Profile (`DiagnosticSkillProfile.jsx`) to display at most **4 skill cards** inline (`INLINE_SKILL_PREVIEW_LIMIT = 4`) and redirected `Xem thêm X kỹ năng khác` / `Xem tất cả` clicks into a dedicated full-page view (`DiagnosticAllSkillsPage.jsx`) wired into both diagnostic history detail and post-exam result screens (`DiagnosticAssessmentPage.jsx`) with part tabs (`Tất cả các phần` + Parts 1–4), search, mastery filters, sort toggle, and `useLayoutEffect` scroll restoration on Back. Targeted `oxlint` (0 warnings/errors), `diagnosticSkillProfileUtils.test.js` (2/2), and Vite build (3.11s) passed.

- [10/12/2026] Clarified notebook due-review labels, explanation and per-pattern question-count actions; distinguished unmastered questions from due questions. FE build passed; targeted lint 0 errors. API and scheduling unchanged.

- [10/12/2026] Separated due-question practice cards at the top from not-yet-due/mastered entries below. Due actions open the review runner, not the notebook. Removed due IDs from the lower tree; 8 tests, Chrome flow and FE build passed. No BE change.

- [10/12/2026] Corrected notebook separation: keep the complete mistake notebook below due practice, including due entries. Removed due-ID exclusion; refresh progress after review submissions and closing the runner. Supersedes the earlier lower-list filtering. 8 tests, Chrome mocked wrong-review/full-list flow and FE build passed. No BE changes.

- [10/12/2026] Removed the requested due-review explanatory panel; practice and notebook behavior unchanged. Production build passed; lint 0 errors.

- [10/12/2026] Highlighted Parts 1–4 domain headers in `DiagnosticAllSkillsPage.jsx` with per-domain color bars, icons, prominent `PHẦN 1..4` badges, and skill count pills. Refactored `MistakeNotebookSM2View.jsx` into a blue-themed 2-tab layout (`Ôn tập đến hạn` / `Sổ tay lỗi sai`), grouped due practice into the 4 ĐGNL parts with consistent single-part headers across both tabs, and added unified pagination (8 patterns/page for due & notebook patterns, 6 mistakes/page inside expanded patterns). Targeted `oxlint` (0 errors), 10/10 Node tests, and Vite build (2.51s) passed.

- [10/12/2026] Added clean pagination to `DiagnosticAnswerTree.jsx` (8 patterns/page per part, shared across entrance-test and 120-question mock exam answer reviews with automatic page switching on question jumps) and `MockExamHistoryTab.jsx` (6 mock attempts/page). Targeted `oxlint` (0 warnings/errors), 20/20 Node tests, and Vite build (2.54s) passed.

- [10/12/2026] Standardized skill cards and filters in `DiagnosticSkillProfile.jsx` and `DiagnosticAllSkillsPage.jsx` to 2 colors (**Đạt ≥ 55%** green / **Chưa đạt < 55%** red), defaulted `DiagnosticAllSkillsPage.jsx` to `Tất cả các phần` (`ALL`), and added per-part pagination (9 skills/page). Targeted `oxlint` (0 warnings/errors), 2/2 unit tests, and Vite build (2.46s) passed.
