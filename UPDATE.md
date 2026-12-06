## [06/12/2026]

- Merged 81ee1af into TNhan/branch, retaining the incoming tuition redesign and local student PLAR fixes from e5bef7e.
- Student PLAR: no read checkbox; practice-entry buttons report 80/100 through the original API before switching to Apply. BR-03 loads questions on the server trigger and supports scrolling, question navigation and retry/error recovery.
- Student/parent tuition: removed skill-based 85% exemptions and 20% video-record charges; new courses keep their full price and ongoing courses deduct passed sessions. Retained closed-enrollment behavior and aligned course dates, session counts, prices and card layout.
- Preserved existing Admin changes, server-issued family-link codes, linking-code loading feedback and parent dashboard fixes.
- Validation: production build and 185/185 tests passed; no conflict markers remain. Authenticated browser/payment checks pending.
- Scope: V-Eval-Web_Client only; no backend or lowercase-repository changes. No push.
