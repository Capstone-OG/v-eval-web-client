## [09/12/2026] - Redesign Diagnostic Result & History Cards (4-Part Popup, WeakSkills Tabs & SubjectMapCard)

- **4-Domain Overview + Detail Popup (`DiagnosticSkillOverviewCard.jsx`)**: Kept only the 4 spacious domain summary cards (`Phần 1`–`Phần 4`) inline on the report page and moved detailed 2-column subject-grouped skill rows + mastery filters into `DomainDetailModal` on click.
- **Compact Weak-Skill Tabs (`WeakSkills.jsx`)**: Grouped weak skills into 4 prominent gradient/tinted domain tabs with compact 2-column rows, increased vertical spacing (`mt-7 mb-3`, `gap-4`, `px-4 py-4`), and per-part expand/collapse past 6 items.
- **Subject Competency Map (`DiagnosticSubjectMapCard.jsx`, `DiagnosticAssessmentPage.jsx`)**: Replaced uneven subject cards with an aligned horizontal comparison list sorted weakest-first with domain icons.
- **Prominent Headers & Outer Shadows**: Upgraded all 3 report cards with full-bleed tinted header banners (`5px` left accent, `48x48` icons, `22px` headings) and layered outer shadows.
- **Verification**: `npx oxlint` on modified files passed (0 warnings, 0 errors); `node --test tests/*.test.js` passed 191/191; `npm run build` (`vite build`) passed in 2.64s. Live browser validation pending.
