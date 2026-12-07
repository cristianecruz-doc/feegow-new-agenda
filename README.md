# Feegow · Nova Agenda (prototype)

Interactive prototype of the redesigned Feegow agenda, exported from the
[Claude Design project "Feegow Agenda redesign"](https://claude.ai/design/p/1cf7c9d1-0074-4aa1-a0e9-e94a5ffead33).

## Live versions

| URL | What it is | Owner |
|-----|-----------|-------|
| https://cristianecruz-doc.github.io/feegow-new-agenda/ | **Default (Watson edition).** 100% Watson tokens and Watson icons, time grid on real FullCalendar 6.1.21 with the production config. It is the most recent version and the only one that receives new work. | design (Product Designer agent) |
| https://cristianecruz-doc.github.io/feegow-new-agenda/pre-watson/ | **Pre-Watson version.** The default until 07/12/2026. It mirrors the Claude Design project (last sync: waitlist / Lista de espera). Kept for reference. | design, synced by the `design-to-github-pages` skill |
| https://cristianecruz-doc.github.io/feegow-new-agenda/designer/ | Dev build with the docked/minimizable booking side panel (PR #2) | dev (@rafalziolek) |

On 07/12/2026 the Watson edition moved from `/watson/` to the root, and the previous
root moved to `/pre-watson/`. `/watson/` and `/watson/legado.html` are now redirect
pages only. They keep the query string and the `#edition`, so old links still open
the right screen.

### Root (Watson + FullCalendar edition)

- Started as a copy of the pre-Watson version (13/11/2026, includes local patches 1–8)
  re-skinned on `@dp-watson-web/tokens` 2.0.1 (customer/web/light). Every hex in `src` and
  `index.html` exists in `watson-design-tokens.json`; the only derived value is the
  approved 18% card tint (tag colour + alpha `2e`).
- Icons: Watson iconography sprite (`assets/watson-icons.svg`, from
  `DocPlanner/iconography`). `WIcon` maps the old Lucide names (`LUCIDE_TO_WATSON` in
  `src/primitives.jsx`). Status icons are the ones production uses.
- Grid: `src/fc-grid.jsx`. Dia / Equipamentos / Salas = `resourceTimeGridDay`,
  Semana = `timeGridWeek`, 30-min rows of 60 px at 100%, snap 5 min, no resize,
  `slotEventOverlap: false`, blocks/breaks/working hours as background events. Mês and
  Programação use the free `dayGridMonth` / `list` plugins and carry a
  "Não está em produção" badge (production does not install them).
- Review links: `?view=semana|mes|equip|sala|programacao`, `?pros=all`, `?free=1`.
- A design sync must never touch the root (`index.html`, `legado.html`, `src/`,
  `transicao/`, `assets/`). Port changes from the design project into it by hand.

The pre-Watson version and the dev build diverged in August 2026: the side panel
exists only in the dev build, the waitlist only in the design project (see PR #3).

**Syncing rules**

- A design sync writes to `pre-watson/` only (`pre-watson/index.html`,
  `pre-watson/src/`, `pre-watson/transicao/`, `pre-watson/assets/`). It must never
  touch the root, `designer/` or `olddesign/`.
- `designer/` is a frozen copy of the dev version. To refresh it, copy the dev
  files into the folder deliberately. It has no automatic updates.

**Local patches (re-apply after every sync)**

These apply to `pre-watson/` (the paths below are relative to that folder). Upstream
copies overwrite them, so each sync must put them back. The root already contains all 8.

1. `transicao/legacy-shell.jsx` — edition hrefs `New Agenda.html#…` → `index.html#…`
   (one per edition: `#final`, `#expansion`, `#mvp`).
2. `src/shell.jsx` — Legado href → `legado.html`.
3. `src/recurrence.jsx` line 30 — `(rule.dow || []).slice()` →
   `(Array.isArray(rule.dow) ? rule.dow : []).slice()`. **Crash fix**: the monthly
   preset passes `dow` as a number (`{freq:'month', nth, dow: 3}`) while `rcLabel`
   unconditionally treats it as an array, so picking "Mensal na(o) …" white-screens
   the whole prototype. Fix it in the Claude Design project to retire this patch.
4. **Permissions simulator** (29/10/2026, question from the devs: "what does the
   agenda do when the user lacks `agenda:read` / `agenda:create`…?"). Pill
   "Permissões n/5" in the top bar toggles the 5 New Agenda permissions (view,
   book, edit, fit-in, blocks) plus the Clinic Admin profile; stored in
   `localStorage` (`na-perms-v1`). New file `src/perms.jsx` (survives a sync) +
   hooks that a sync overwrites: `index.html` (script tag), `src/rules.jsx`
   (`permOf`/`rulePerm`, gates in `ruleEdit`/`ruleStatus`/`ruleNoDrag`),
   `src/app.jsx` (state, `onCreate`/`onSlotClick`/`doRetorno`/`startWlFit`
   guards, `NoAgendaAccess`, hidden sidebar), `src/shell.jsx` (`PermsMenu` in
   `TopNavbar`, `CreateButton` filtered), `src/booking.jsx` (kind bar filtered),
   `src/ops.jsx` (blocks read-only), `src/card.jsx` (context card read-only),
   `src/views.jsx` (hover ghost hidden). Port it to the Claude Design project to
   retire this patch.
5. `src/card.jsx` (context card, "convênio · cobrança" block) — in the Final
   edition (`window.__ed.conv`) an insurance booking (`a.plano`) shows only the
   insurance name; the R$ value row is hidden. Particular bookings and the MVP
   edition still show the value (04/11/2026, Cris). Same patch fixes `src/data.jsx`
   `A()`: `plano` now follows the booking's own `conv` (before, a booking passed
   as 'Particular' got `plano: true` whenever the patient had an insurance). Port it to the Claude Design
   project to retire this patch.
6. `src/views.jsx` (`ColHeader`) — the professional's name in the column header is a link
   to their Feegow profile, `https://app.feegow.com/main/?P=profissionais&Pers=1&I=<id>`,
   opened in a new tab, underline on hover, tooltip "Abrir perfil do profissional". Only for
   professional columns (entity found in `PROS`); rooms/equipment stay plain text. The mock
   ids (`p1`…) become `I=1`… (04/11/2026, Cris). Port it to the Claude Design project to
   retire this patch.
7. `src/booking.jsx` (`legacyPatientUrl` / `PatientTabBar`, MVP edition) — the drawer's
   Ficha / Histórico / Conta buttons each open their own Feegow tab instead of the same
   generic patient page: Ficha `?P=Pacientes&Pers=1&I=<id>`, Histórico
   `…&ToArea=menu-aba-pacientes-agendamentos`, Conta `…&ToArea=menu-aba-pacientes-conta`
   (CON-1946, 04/11/2026). Port it to the Claude Design project to retire this patch.
8. `src/data.jsx` `GRADES` — Renata A. (p1), Camila S. (p3) and Felipe M. (p4)
   have different start/end times every weekday instead of one Mon–Fri block
   (10/11/2026, Cris). Shared by every edition (Final and MVP). Port it to the
   Claude Design project to retire this patch.

## Running locally

Static site — serve the folder over HTTP (Babel loads the JSX modules via fetch,
so opening `index.html` directly from the filesystem won't work):

```bash
python3 -m http.server 4173
# → http://localhost:4173 (Watson edition) · http://localhost:4173/pre-watson/
```

## Structure

- `index.html` is the entry point of the Watson edition
- `src/*.jsx` are the React modules, compiled in-browser by Babel standalone
- `assets/` has the Feegow / Doctoralia logos, the Watson icon sprite and the Inter fonts
- `legado.html` + `transicao/` are the legacy agenda settings screen (transition)
- `pre-watson/` is the previous default, with the same layout (`New Agenda.html` in the design project is its `index.html`)
- `watson/` has redirect pages only
- `SPEC.md` is the design spec the prototype implements

Mock data is generated relative to the real current date, so the agenda is
always "alive" whenever it's opened. Follows the Watson design system
(customer / web / light).
