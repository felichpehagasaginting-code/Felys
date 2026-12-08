# Felys Design Direction

Dial: ENERGY 1 / RHYTHM 2 / MOTION 2

## Identity & Visual Language
- **Product:** Felys, a Tri-Mode student productivity workspace (Akademik, Keuangan, Career & Portofolio) powered by Fio AI as its core operational interface.
- **Visual Language:** Warm Editorial / Soft Structuralism. Calm, focused surfaces designed for long study and planning sessions without eye strain.
- **Identity Motif:** Warm stone neutral surfaces with hairline `1px` borders, subtle nested double-bezel focal containers, `tabular-nums` telemetry, and one disciplined accent color per active workspace mode.

## Color System (WCAG AA Verified >= 4.5:1)
- **Light Mode Neutrals:**
  - Canvas: `#F7F5F0`
  - Surface: `#FFFFFF`
  - Subtle Surface: `#EFECE6`
  - Border: `#E5E0D7`
  - Primary Ink: `#1C191F`
  - Muted Ink: `#5A5563` (contrast 6.7:1 on `#F7F5F0`, 7.1:1 on `#FFFFFF`)
- **Dark Mode Neutrals:**
  - Canvas: `#131211`
  - Surface: `#1C1A18`
  - Subtle Surface: `#25221F`
  - Border: `#2E2B27`
  - Primary Ink: `#F2EFEA`
  - Muted Ink: `#ABA59C` (contrast 7.0:1 on `#1C1A18`)
- **Single Active Mode Accent (never mixed into multi-mode gradients):**
  - Akademik: `#6D4AFF` (soft `#EFEAFF`, dark `#A78BFA`)
  - Finance: `#157A57` (soft `#E2F6EE`, dark `#34D399`)
  - Career: `#2563EB` (soft `#E8F0FE`, dark `#60A5FA`)

## Typography
- **Font Family:** `Plus Jakarta Sans` (clear Indonesian legibility, warm geometric proportions).
- **Numeric Precision:** `tabular-nums` on all currency figures, timers, percentages, and urgency scores.
- **Selection:** Standard text remains selectable (`user-select: text`), reserved `select-none` only on interactive buttons and navigation tabs.

## Radii, Elevation & Motion Guardrails
- **Radius Scale:** Focal outer bezel `18px`, inner card/input `12px`, control/button `10px`, pill (`9999px`) reserved strictly for status chips and avatars.
- **Glass Dose Cap:** `backdrop-blur` limited strictly to fixed/sticky Top Bar and Mobile Bottom Nav (max 2 surfaces).
- **Motion:** Fluid cubic-bezier `cubic-bezier(0.32, 0.72, 0, 1)`. No endless `animate-ping`, no decorative `animate-pulse`, no gratuitous 180-degree icon spins.
- **Zero Redundancy:** One Mode Switcher per viewport, one primary creation CTA in the top bar, desktop sub-navigation exclusively in the collapsible Sidebar, and idle companion tools docked cleanly inside the Sidebar Utility Dock.
