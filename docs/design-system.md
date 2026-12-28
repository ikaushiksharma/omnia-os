# Omnia design engineering

Omnia is a workspace people return to throughout the day. The design should feel calm,
readable and immediate. The Corbel reference informs surface hierarchy, generous panel
shapes and clear metrics. Emil Kowalski's design engineering principles guide behavior.

## Shared foundations

Use `@repo/ui/components/*` for controls and panels. The monorepo's configured shadcn UI
directory is `packages/ui/src/components`; global tokens and interaction rules are in
`packages/ui/src/styles/globals.css`. Page content uses `PageHeader` and `pageGutter` so
headings, actions and body content share the same edges. Keep Geist, semantic theme tokens,
the existing theme presets and the validated visualization palette.

Solid surfaces are the default. The optional ambient appearance remains available as a
still picture (animating it slowed scrolling) and stored preferences still apply. Use rounded controls, larger panel corners, hairline
borders and `shadow-card` to communicate elevation: sidebar, then panel, then card. Avoid
adding glass, movement or extra colors to individual features without a functional reason.

## Review and implementation

| Before                                                | After                                                                  | Why                                                                 |
| ----------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------- |
| Inertial scrolling across the workspace               | Native scrolling                                                       | Wheel, trackpad, keyboard and virtualized content respond directly. |
| Animated search and command palette                   | Instant opening and closing                                            | A frequently used tool should never make the user wait.             |
| 500ms sheet entrance                                  | 300ms entrance, 200ms exit                                             | Opening explains location; closing gets out of the way.             |
| Immediate tooltips                                    | 350ms first delay; adjacent tooltips skip delay and entrance animation | Avoids accidental hints while keeping toolbar exploration fast.     |
| `transition-all` on tabs and switches                 | Explicit color, shadow and transform transitions                       | Prevents unrelated layout changes from animating.                   |
| Dense navigation and inconsistent panels              | 40px desktop navigation rows and consistent panel corners              | Makes the app easier to scan without sacrificing space.             |
| Metric tiles lift on hover                            | Quiet surface and outline changes                                      | Frequently used data controls should feel stable.                   |
| Notes and Email split at 768px beside the app sidebar | Split at 1024px; Notes folder pane appears at 1280px                   | Preserves usable reading and editing widths.                        |
| Small touch controls                                  | 44px shared touch targets and 16px inputs                              | Improves accuracy and prevents iOS input zoom.                      |
| Hidden mobile navigation close control                | Visible close control, Escape, overlay dismissal                       | Provides an obvious way back.                                       |
| Dialog title outside its content in `CommandDialog`   | Title and description inside the dialog                                | Gives the dialog a reliable accessible name.                        |

## Interaction contract

- Pointer press feedback: scale to 0.98 over 150ms; no movement for keyboard presses.
- Popovers, selects and menus: 180ms entrance, 120ms exit, anchored to their trigger.
- Dialogs: 200ms entrance, 150ms exit. Centered on desktop; bottom aligned on phones.
- Drawers: 300ms entrance, 200ms exit using `--ease-drawer`.
- Keyboard-triggered shared layers, switches and tabs update instantly. `InteractionMode`
  records input method on the document so portal content follows the same rule.
- Both the operating system's reduced-motion preference and Omnia's setting suppress
  movement in shared layers. Keep content visible in the final state.
- Keep Sonner's own gesture and transition behavior rather than adding a second toast system.
- Controlled dialogs and sheets remember the focused opener even when there is no Radix
  trigger component. Capture focus before React `autoFocus` moves it into an input.
  Preserve custom autofocus callbacks and skip disconnected openers.
- No loading animation should block interaction. Loading, empty, error and populated states
  must keep the same page structure and an actionable recovery path.

## Responsive contract

- Phones: one primary pane, wrapped actions, readable controls and scrolling content.
  Wide grids may scroll within their own region; the page itself must not overflow.
- Tablets: keep the application sidebar from squeezing multi-pane features. Notes and
  Email show one pane at a time below 1024px and expose back navigation.
- Desktop: use multiple panes where each has usable space. Preserve local scroll areas
  for editors, lists, boards and message threads.
- Panels and dialogs respect dynamic viewport height. Mobile dialogs and sheet footers
  include safe-area padding; mobile navigation stays narrower than the viewport.
- Keyboard users reach a skip link first. Focus rings remain visible and closing a layer
  returns focus through Radix's existing behavior.

## Continuing the redesign

New screens should compose the shared components rather than introduce new timing,
spacing or surface systems. Review populated, empty, loading and error states; then check
390px, 768px, 1024px and 1440px layouts in light and dark. Test keyboard opening, Escape,
focus restoration, touch targets and reduced motion. Validate persistence and real API
mutations separately from browser fixtures used for visual review.

## Verification for this pass

- TypeScript check passes. All 58 web tests pass, including controlled dialog and sheet
  focus restoration. A test-only DOM range shim supplies jsdom's missing geometry method.
- All 144 existing theme contrast checks pass across the 12 presets in light and dark.
- Browser layout checks cover Dashboard, Tasks, Projects, Calendar, Focus, Notes, Email,
  Habits, Watchlist, Appearance and sign-in at 390, 768, 1024 and 1440px. None produced
  document or main-content horizontal overflow in the checked states.
- Visually reviewed populated dashboard in light and dark, phone layout, mobile navigation,
  search focus and keyboard opening. Search reports no entrance animation. Browser checks
  also confirm focus returns after closing an autofocus dialog and the app's Reduce motion
  setting suppresses dialog animation for pointer use.
- Browser checks use temporary local response fixtures because the API server is unavailable.
  Real account data, sends, edits, persistence and physical-device gestures need a connected
  backend and device verification before release.

## Orbit pass

The logo is an O with one body on its orbit, and the app's signature moments repeat that idea.
The mark is flat and one color: no gradients, shadows or outlines on it. The body keeps its own
notch, so it stays separate from the ring at 16px. `BrandMark` draws it in the theme's accent;
`app/icon.svg`, `favicon.ico` and `apple-icon.png` hold the same shape in the default cobalt.

- **Home** opens on `DaySky`: the sky follows the hour, and the day is one arc with real
  meetings and timed tasks on it. The sun or moon is now. It rises once per visit.
- **Focus** has a body riding the end of the remaining time. Full screen adds `AccentAurora`.
- **Sign-in** shows the logo at full size with the app's sections going around it.

Motion answers something the user did, or shows what changed. The shared pieces, all in the
STATE MOTION block of `globals.css` unless named:

| Piece                       | Use                                                                     |
| --------------------------- | ----------------------------------------------------------------------- |
| `ActivePill`                | One highlight that slides between tabs, segments and sidebar links      |
| `.ui-check` and `CheckTick` | A check fills and its tick draws; the row leaves after it has been seen |
| `Burst`                     | One ring of dots when a habit or the whole day is finished              |
| `useListMotion`             | Rows close up when one leaves. Off for filtering and lists over 30 rows |
| `RollingNumber`             | Digits roll when a count changes                                        |
| `.ui-grow-x`, `.ui-grow-y`  | Bars grow from their baseline once                                      |
| `AreaTrend`                 | Our own SVG chart. Draws in once, then the line moves to its new shape  |
| `ScrollPanel`               | A new section settles in over 220ms, already rendered, pointer only     |
| `crossFade`                 | The window cross-fades when the theme or color mode changes             |

Rules for all of them: animate only transform, opacity, clip-path or a stroke; keyboard
actions stay instant; both reduced-motion settings switch movement off (`canAnimate()` in
scripts). React Bits files live in `components/react-bits`, copied unchanged apart from the
first line. Load canvases with `next/dynamic`, and give every `dynamic` part of a page a
`loading` option: without one Next adds no Suspense boundary and the whole page waits.

## Subtle motion pass

The motion layer follows `better-motion` while keeping Omnia's existing 0.98 press
convention and easing tokens. Disabled controls never scale; `Button static` opts out.

- `IconSwap` keeps both decorative icons mounted in one grid cell. Pointer-driven state
  changes cross-fade opacity, scale 0.25–1 and blur 4–0px over 300ms using
  `cubic-bezier(0.2, 0, 0, 1)`. It is used for password visibility, focus play/pause and
  email starring. Labels, pressed state or filled icons provide static feedback too.
- Keyboard-driven icon swaps are instant. The app and OS reduced-motion settings retain
  only a 150ms opacity fade. Icons do not animate when first rendered.
- The persistent workspace header and content enter once when the layout mounts: 300ms,
  12px upward settling and 4px blur, with the content starting 100ms later. Route and tab
  changes inside the workspace do not replay it. Reduced motion uses an unstaggered fade.
- Large dialogs now enter at scale 0.98 and exit at 0.99. Small anchored popups use 0.97
  and keep their library-provided origin. Existing short timings remain consistent.
- Dropdowns open over 140ms and keep their brief exit. Command/search stays instant.
- Accent-palette changes temporarily suppress CSS transitions, matching the existing
  `next-themes` guard for light/dark mode changes.

Use CSS transitions for reversible state changes. The timer keeps one primary button mounted through start, pause and resume so
its icon can reverse smoothly and keyboard focus stays on the same control.

Motion verification: inspected icon frames at 0, 75, 150 and 300ms, reversed transitions
mid-flight, and confirmed stable control dimensions. Replayed the workspace entrance and
dialog enter/exit at 0.1 playback rate, checked reduced motion from both OS and app settings,
confirmed instant search/account-menu opening, and observed the palette transition guard
apply (`0s`) and remove itself. Exiting Radix layers now hold their final animation frame
until unmount to avoid a last-frame flash.

Not verified: physical-device touch performance and motion around real API persistence.
Local browser checks use intercepted fixture responses.
