## [06/12/2026]

- Merged 81ee1af into TNhan/branch, retaining the incoming tuition redesign and local student PLAR fixes from e5bef7e.
- Student PLAR: no read checkbox; practice-entry buttons report 80/100 through the original API before switching to Apply. BR-03 loads questions on the server trigger and supports scrolling, question navigation and retry/error recovery.
- Student/parent tuition: removed skill-based 85% exemptions and 20% video-record charges; new courses keep their full price and ongoing courses deduct passed sessions. Retained closed-enrollment behavior and aligned course dates, session counts, prices and card layout.
- Preserved existing Admin changes, server-issued family-link codes, linking-code loading feedback and parent dashboard fixes.
- Validation: production build and 185/185 tests passed; no conflict markers remain. Authenticated browser/payment checks pending.
- Scope: V-Eval-Web_Client only; no backend or lowercase-repository changes. No push.

- Submission history layout: moved radar/AI/domain accuracy and detailed skill assessment above weak skills and the subject map. Production build and section-order checks passed; deployment/browser confirmation pending.

- Detailed skill assessment: initially show six measured skills; add accessible show-more/show-less control for longer lists. Production build passed; browser interaction pending.

- Student profile: removed the official exam score/progress panel from AccountSettingsPage. Production build passed; no backend or data changes. Browser verification pending.

- Student worksheets: added a dedicated tab under the roadmap menu and removed the group worksheet listing from the timetable. Reused real worksheet API/modal with loading/empty/error/retry/refresh states. Production build and 186/186 tests passed; authenticated browser verification pending.

- History: renamed the practice category and related labels to worksheet history. Production build passed; no backend or data changes.

- Worksheet badge: changed completed wording to correct-answer wording while retaining correctCount/totalQuestions. Copy-only change verified.

- Worksheet modal: fixed responsive outer height, non-shrinking header/navigation/footer and internally scrolling question/review content. Reset scroll when changing questions. Production build passed; browser visual verification pending.

- Worksheet modal height refined to 80dvh, capped at 560px, to reduce empty space while keeping a stable scrollable frame.

- Worksheet modal: Escape now invokes the existing close action while open; listener cleans up on close. Production build passed; browser keyboard verification pending.

- Student schedule UI: refined the compact single-row summary strip (status icons, late/absent dots, right-aligned present count and slim progress bar), filter bar (width-capped selects with custom chevrons, active tint, reset button), and compact `LỊCH HỌC CỦA BẠN` header (current-week badge, session/hour icons, segmented week switcher). `oxlint` (0 errors), 11/11 schedule tests, and production build passed; browser visual verification pending.

- Web account settings: display actual linked parent names from parent-link-overview instead of only manual contact data. Build passed; authenticated browser check pending. No backend changes.

- Parent dashboard: separate add-child action and labeled child switcher above the linking form and selected child header. Production build passed; browser verification pending. No backend changes.

- Parent child switching: explicit named buttons, shared selection across history/results/warnings/tuition, child-specific remounts and cleared dashboard detail state. Build passed; two-child browser verification pending. No backend changes.

- Full web regression suite: 228/228 tests passed.

- [06/12/2026] Parent dashboard: always show named child selection buttons, including one-child families; selected child stays highlighted. Production build passed.
