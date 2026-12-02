# Design system

How the BLWZONEG site and the Cell Ministry app look and behave. Tokens live in
`app/globals.css` (app) and `components/site/front/front.css` (public site); this file says
what they mean. Structure and behaviour follow Apple's Human Interface Guidelines, ported to
the web. Identity comes from the zone's own material: the blue-lit auditorium, the flyers'
royal blue and gold, the cream of the flyer paper.

## Palette

Three brand colours with fixed jobs, on midnight and cream:

| Colour | Hex | Job |
|---|---|---|
| Stage blue | `#1E40D8` | Actions on hover, links, the selected icon, focus rings, the headline figure |
| Gold | `#E9B949` | The pill button's chip, the progress bar, the one figure that needs a person to act |
| Magenta | `#C2187A` | Small markers only: "Coming up", one chart series |
| Midnight | `#070B24` | The frame around the app, the hero and the landing footer |
| Cream / paper | `#F6EBDE` / `#FBF6EF` | Reading surfaces |
| Ink | `#0B1030` | Text, and the fill of every pill button |

Text on gold is always ink. Colour never carries meaning alone.

## The public site

1. One opening: a gold ring draws around "ZONE G" on midnight, then opens past the screen
   edges onto the page. Smooth scrolling starts when it finishes.
2. Hero: the stage photo, "ZONE G" in outline edge to edge across it, the headline bottom
   left in the display face with "meaning." in gold, then the badge and section pills.
3. Sections on cream. The page colour shifts per section (cream, cool blue, warm gold,
   magenta blush, cream). Section headings scramble then settle as they arrive.
4. Excerpts: swing-stack panels. Each slide set is a full-screen panel that tilts in and
   lands on the one before it; a midnight panel closes the stack.
5. The footer rises over the gallery as a full-screen midnight finish, ending on "ZONE G".

Reduced motion: no opening, no scrubbing, panels stack flat, headings do not scramble.

## The app

In light mode the frame is warm grey and the panel off-white, after the reference dashboard
Jadon chose on 2 Dec: near-black ink is the only strong colour, gold stays for small marks,
and cards separate by tone and a soft shadow rather than borders. Dark mode keeps #242834.
A frame holds the sidebar and one paper panel with 28px corners; the page sits in
the panel. On phones a brand row sits on the frame above the panel, the panel's top corners
round, and the tab bar sits on the frame at the bottom. Login uses the same frame: a paper
card with the form on the left and a service photo on the right; on phones the photo runs
across the top and the form rises over it as a sheet.

Each page has one focal line (the title, in the display face) with everything else small and
quiet. Figures sit in one strip with hairlines between them rather than separate cards.

### Colour tokens

| Token | Light | Dark | Role |
|---|---|---|---|
| `--frame` | `#F3F2F0` | `#1B1E27` | Around the panel, sidebar, tab bar |
| `--background` | `#F7F7F5` | `#242834` | The panel |
| `--card` | `#FFFFFF` | `#2C3140` | Content groups |
| `--popover` | `#FFFFFF` | `#343A4B` | Menus |
| `--foreground` | `#1C1B1A` | `#F6EBDE` | Label |
| `--label-2` | `#6F6C6A` | `#BAC0D8` | Secondary label |
| `--label-3` | `#8A8785` | `#A3A9C4` | Tertiary label |
| `--border` | `#E9E7E4` | white 10% | Separator |
| `--input` | `#D9CFC0` | white 16% | Control boundary |
| `--primary` | `#0B1030` | `#F6EBDE` | Button fill |
| `--band` | `#1E40D8` | `#7B93FF` | Stage blue |
| `--gold` | `#E9B949` | `#E9B949` | Gold |
| `--destructive` | `#B3261E` | `#F0645A` | Irreversible or failed |

Contrast, measured: ink on paper 17.3:1, secondary 7.9:1, tertiary 5.3:1 on paper and 4.7:1
on muted, blue on paper 7.0:1, white on blue 7.6:1, cream on ink 15.8:1, red on paper 6.1:1,
ink on gold 10.2:1, sidebar text (cream at 72%) on the frame 8.7:1. Dark: cream on panel
12.5:1, secondary 8.1:1, tertiary 5.6:1 on card and 4.9:1 on muted, blue on panel 5.2:1, red on
panel 4.7:1.

Charts: calls and the headline series blue, messages gold, a third series magenta, the
baseline warm grey. Hierarchy colours (a cell inherits its team's hue): blue, gold, magenta,
teal, violet (`--team-1` to `--team-5`), always beside the unit's name.

## Type

Public Sans for the interface, Archivo (wide axis) for the display face, both loaded with
`next/font` and served from this site. `display` sets Archivo at 900, width 108, uppercase,
tracking -0.03em, line-height 0.9: page titles at 2.125rem (1.75rem on phones), section
titles on the site.

| Role | Size | Line height | Weight |
|---|---|---|---|
| Title 1 (page focal line) | 2.125rem | 0.9 (display) | 900 |
| Title 3 (group, dialog title) | 1.1875rem | 1.13 | 600 |
| Body | 1rem | 1.16 (UI) / 1.5 (prose) | 400 |
| Caption 2 (controls) | 0.875rem | 1.18 | 500 |
| Footnote 1 (labels, hints) | 0.8125rem | 1.19 | 400 |
| Footnote 2 (floor) | 0.75rem | 1.21 | 400 |

Figures are tabular. Hierarchy comes from weight and colour before size.

## Spacing

One rhythm on a 4px base: `4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96` px, nothing in between.
In Tailwind units that is `1 2 3 4 6 8 12 16 24`; half steps and 5, 7, 9, 10 are not used.

- Inside a control or a row: 4 to 12 (icon to label 8, label to caption 4).
- Between items in a group (rows, tiles, fields): 12 or 16.
- Card padding: 16 on phones, 24 from tablet up.
- Between groups on a page: 24 on phones, 32 from tablet up.
- Between page regions (header to content, content to a band): 48 or 64.
- 16px is the phone edge margin, combined with the safe-area inset.

The step grows as the relationship loosens, so closeness reads as belonging.

## Targets

44 x 44px minimum hit region for anything tappable: buttons, pills, chips, inputs, tabs, nav
items, icon buttons. At least 8px between adjacent targets.

## Controls

- Buttons are the namite-kit pill (`components/ui/kit/PillButton`): ink fill, stage blue on
  hover with the gold chip sliding left. Use it for the main action on a view. The shadcn
  `Button` shares the same shape (`rounded-full`, 44px) for secondary actions.
- Inputs are pills: 44 to 48px, card fill, `--input` boundary, blue focus ring.
- Select menus float: white, 16px corners, roomy 44px rows, soft shadow.
- Tabs are a segmented pill; the selected segment is a white pill.
- Dialogs: a 28px paper card centred on midnight at 50% with a 6px blur; title at Title 3.
- Icons are Phosphor through `components/icons`: fill for pictures, bold for arrows,
  carets and marks.

## Radius

| Step | Value | Used for |
|---|---|---|
| md | 12px | Media inside a panel |
| lg | 16px | Menus |
| xl | 20px | Figure strip, small groups |
| 3xl | 28px | Panels, cards, dialogs |
| full | 9999px | Buttons, inputs, chips, nav items |

## Elevation

Content sits flat: hairline borders, no shadows. Shadows only for things that float: menus
(`--lift-2`) and dialogs (`--lift-3`). Glass only on navigation over photos.

## Glass and depth

Liquid Glass sits only on the layer that floats above content: the sidebar, the phone dock and
header, pop-ups, and floating controls (theme toggle, Overview pills and attention bar). It is
Liquid Glass, not glassmorphism: `glass` is a clear 22% fill with a light 6px blur, raised
saturation, a bright rim on the top-left edge and a softer one bottom-right, and a three-layer
shadow; `glass-thick` (pop-ups) is 58% with 24px so text holds contrast. Chrome on a flat backdrop
(the desktop sidebar) is `raised`, a solid panel with a soft drop, because glass over flat colour
only reads as grey. The phone dock carries a deeper lift to separate from white rows.
Both turn solid when blur is unsupported, with reduced transparency, or with more contrast.
Content cards never take glass; they sit one step up on `--lift-1` (hairline plus a soft drop).

## Motion

120ms for colour feedback and 200ms for small state changes. Anything that arrives glides in
from where it came from, on `cubic-bezier(0.16, 1, 0.3, 1)`: pages rise in block by block
(about 1s, 70ms apart), pop-ups grow out of the control that opened them (640ms) and shrink
back into it on close (320ms), the nav pill slides between items (700ms), figures count up.
Wheel scrolling is smoothed by Lenis on the GSAP clock; touch keeps native scrolling. The
theme switch reveals the new theme as a circle from the toggle (900ms). No springs: nothing
bounces or snaps. Reduced motion
collapses durations globally and each animated component branches on it.

## Feedback and link pages

- **Status popup** (`components/status/status-popup.tsx`): one dialog for a big action's three
  moments. Working shows the badge inside a turning gold ring and can't be dismissed; done adds a
  gold tick; failed adds a red mark and the reason, with a way back to the form where there is
  one. Used for creating or editing events, deleting a contact, changing the admin code, sending
  a broadcast, saving contacts and registering or removing callers. Quick, repeated actions
  (logging one call, reassigning a caller) keep their inline feedback.
- **Call deck** (`/contacts/calls`): one person per card, the top card flips for details and
  swipes right to log or left to skip. A list view is one tap away. Under reduced motion the
  flip and swipe are instant.
- **Link pages** (`/i/`, `/f/`): the login's layout (paper card, photo, sheet on phones) for
  people who are not signed in.
- **404**: the frame, an outline "404" in the display face, one line, a cream pill back.

## Accessibility sweep, before anything ships

Keyboard path through every control, visible `:focus-visible` rings, 200% zoom without
breakage, reduced motion and transparency honoured, accessible names on every non-text
control.
