# Light default and system-theme welcome

Approved in chat on 2026-11-11.

- First visit defaults to light, including the initial HTML. Keep existing explicit light/dark/system preferences.
- A nonmodal, keyboard-accessible welcome card asks whether to follow the system. No overlay or focus theft.
- “是，跟随系统” saves system mode, hides the card permanently, and tracks OS changes.
- “暂不” retains the current theme and hides the card for this browser tab session. Checking “不再提示” instead persists dismissal.
- Header settings remain authoritative; choosing a theme there also closes the current prompt.
- Browser storage failures must not crash the page. In that case choices last for the current mount only.
- No dependencies, backend work, publishing or changes outside the existing local worktree.
- Verify defaults, legacy preferences, accept, temporary/permanent dismissal, system updates, manual override, and storage failure.
