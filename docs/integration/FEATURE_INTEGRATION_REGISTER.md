# Feature integration register

The canonical worktree at D:/Remi-Unified contains the following reviewed implementation heads in ancestry order. Each line is part of the same candidate. No cherry-picking or replacement of the historical workspaces was required.

| PR | Head | Scope and evidence |
|---|---|---|
| [39](https://github.com/RemiProject/Remi/pull/39) | 1e4da653f72bc2ea827df2eb23bcd7369d90c10d | Merged Google exchange. Android registration reviewed separately in GOOGLE_AUTH_ACCEPTANCE.md. |
| [40](https://github.com/RemiProject/Remi/pull/40) | b497c412021f69dff0fb82b0ca1c107679de54fd | UI and product refinements. Kitchen, inventory, nutrition, recipes, search, shopping, meal planning and original visual assets remain present. |
| [41](https://github.com/RemiProject/Remi/pull/41) | fb90d07b451235ee8f4135601d313801e79bbd87 | combined security and stabilization history. Receipt, replay, support, privacy and authentication changes require the database plan. |
| [42](https://github.com/RemiProject/Remi/pull/42) | 88f6641d9d5d2d9ed32bb3264796abae9f368fd3 | delivery workers, schedules, scoped device ownership, detailed and private previews. |
| [43](https://github.com/RemiProject/Remi/pull/43) | fe7870d90b75dc0a3543470bfc2b930a8c57e790 | Extended by ea580c26862ecbe2b4e866551fc3d9e2fed7b051 for Shopping contrast. Native Water, Shopping, Kitchen, Meals and Nutrition, including local pending feedback, retry, replay protection, theme, RTL, sizing and session corrections. |

The integrated ancestors include versions 2–4, Bloom, nutrition, Add Studio, personal recipes, bilingual search and hardware history. Three remote heads remain outside this ancestry. The old Google branch at 1ba7c34 was superseded by #39. The obsolete mobile WIP at 4a3c29c is separate. The admin foundation at 3754f03 contains a distinct 41-file admin-portal directory absent from this checkout. Backend staff hardening is included. The separate administrator frontend and its workflow are outside the approved mobile integration stack. Preserve that branch for independent review.

The prior Phase 2 report at docs/phase2/CORRECTIONS_AND_INTEGRATION.md covers a different QA package and project. It recorded two Water instances, Arabic layout, 48 dp Undo, privacy clearing, shopping toggles, theme changes, delayed recovery and replay protection. It does not prove equivalent timing or behavior on this APK or the Samsung. Automated coverage and source ancestry cannot establish a complete physical walkthrough of historical features.

## Consolidation record

The owner authorized merging before hardware acceptance. GitHub merge commits 767fe7fbe9ab58c81178888410f62bc44fa85a91, fd51a91e6f84945990bac0da871bbf70a6567ab5 and 27e4c2bbc212f9a71693824135acfd2b1c4f70e3 integrate #40, #41 and #42 respectively. The closing #43 includes this register. Each merge must preserve both parents and match its PR head tree. Use main in D:/Remi-Unified for future work. The delivery record and evidence are generated after the final commit to avoid a self-referential hash.
