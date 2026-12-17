# HANDOFF.md — transitional memory between sessions

Purpose: carry only what the NEXT session needs to continue — current state,
in-flight work, decisions made this session that aren't documented elsewhere,
and the immediate next step.

Rules:

- **Leave this file empty (just this header) when there is nothing to hand
  over.** A fresh session reads it and moves on.
- No git commit history, no settled rules/decisions — those live in `AGENTS.md`
  and `docs/`. Task lists live in `TODO.md`.
- Update it on the fly when starting significant work, not only at session end.

---

**Current state:** Step 6 done — reviewed `src/components/ui/{message,bubble,message-scroller}.tsx`
against the shadcn skill rules; **no fixes needed**:

- Imports OK: `cn` from `"cn"` (matches every existing registry file here;
  `src/lib/utils.ts` re-exports it), `@/components/ui/button` alias OK,
  `ArrowDownIcon` from `lucide-react` matches `iconLibrary: lucide`.
- `@shadcn/react/message-scroller` verified at runtime: exports
  `MessageScroller.{Provider,Root,Viewport,Content,Item,Button}` + the three
  hooks; `Button` has the `icon-sm` size variant the scroller button defaults to.
- CSS utilities all resolve: `scroll-fade-b`/`shimmer` come from
  `shadcn/tailwind.css` (already imported in `index.css`); `scrollbar-thin` /
  `scrollbar-gutter-stable` / `scrollbar-thumb-*` are native Tailwind 4.3
  utilities. No `index.css` changes needed.
- Composition matches `rules/chat.md` (base-ui `render` pattern, not `asChild`;
  semantic color tokens throughout).

tsc clean, `bun test` 96 pass.

**Next step:** TODO.md step 7 — chat thread component: fetch `GET /api/audio`,
reverse to oldest-first, render alternating `Message` rows (user text +
model/voice/time meta; reply row still placeholder). Follow `rules/chat.md`:
`MessageScrollerItem` per row, `MessageScrollerButton`.