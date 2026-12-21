---
name: "Background Remover"
description: "Simple, calm, and private browser-based background removal tool with generous whitespace and image-first focus."
---

## Overview

Background Remover is a free, privacy-first utility where images are processed entirely inside the browser and never uploaded. There is no login, no pricing tier, and no visual clutter.

The design style is **Minimalism**: calm, professional, and focused on one clear action per screen. Generous whitespace frames the user's image as the primary focal point.

### Do's and Don'ts
- **Do** keep one clear primary action (one filled button) per screen; secondary actions use outlined or text buttons.
- **Do** keep buttons at least `48px` tall with `12px` corner radius (`rounded-button`), and cards with `16px` corner radius (`rounded-card`) and `1px` borders (`border-outline`).
- **Do** use a soft shadow only on the main focal card.
- **Do** use Lucide line icons uniformly across all UI elements.
- **Don't** use gradients, stock photos, fake statistics, fake reviews, pricing tables, login buttons, or extra decorative elements.

## Colors

The palette pairs a crisp, cool-neutral canvas (`#F7F7FA`) and pure white surfaces (`#FFFFFF`) with a focused electric indigo primary (`#5B3DF5`) for primary actions, links, and focus rings. Text uses deep ink (`#17162B`) and muted slate (`#5F5E72`) for clear hierarchy.

- **Primary (`#5B3DF5`) & Primary Hover (`#4A2FD6`):** Reserved for the single primary filled button per screen, active links, and focus states.
- **Primary Tint (`#F1EEFF`):** Soft highlight fill for the drag-and-drop zone on hover or active drag.
- **Success (`#137A4B`) & Error (`#B42318`):** Strictly semantic for completion states and inline validation/error cards.

```yaml
colors:
  primary: "#5B3DF5"
  on-primary: "#FFFFFF"
  primary-hover: "#4A2FD6"
  primary-tint: "#F1EEFF"
  background: "#F7F7FA"
  on-background: "#17162B"
  surface: "#FFFFFF"
  on-surface: "#17162B"
  on-surface-variant: "#5F5E72"
  outline: "#E4E3EC"
  success: "#137A4B"
  on-success: "#FFFFFF"
  error: "#B42318"
  on-error: "#FFFFFF"
```

## Typography

**Plus Jakarta Sans** is used across all roles for clean geometric legibility and calm, modern utility. Display headings scale down cleanly from `44px` on desktop to `30px` on mobile.

Icons: Lucide

```yaml
typography:
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 52px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.25px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
```

## Layout & Spacing

Content sits in a centered **Fixed-Max-Width Grid** (`max-w-[1080px]`) with generous breathing room. Everything aligns to an `8px` spacing grid. Vertical section spacing is `80px` on desktop and `48px` on mobile, with `24px` horizontal page margins on smaller viewports.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  card-pad: 32px
  section: 80px
  section-mobile: 48px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies primarily on whitespace, `1px` crisp borders (`#E4E3EC`), and tonal contrast between the `#F7F7FA` page background and `#FFFFFF` surface cards. Only the main focal card (such as the upload drop zone or active workspace card) carries a soft ambient shadow (`0 12px 32px -8px rgba(23, 22, 43, 0.06)`). Secondary cards and FAQ items remain flat with `1px` borders.

## Shapes

Corner radii are disciplined and consistent: `12px` on all buttons and interactive controls, `16px` on cards and containers, and `9999px` for pills or circular icon badges.

```yaml
rounded:
  sm: 8px
  button: 12px
  card: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is calm, immediate, and functional. Interactive hover/focus transitions complete in `150ms` with `ease-out`. Collapsible FAQ panels and drop-zone state transitions settle in `200ms`. Nothing loops purely for decoration, and `prefers-reduced-motion` is respected.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, plain-spoken, reassuring, and direct. Never salesy or hyped.
- **Capitalisation:** Sentence case for all headings, buttons, navigation links, and labels.
- **Action Labels:** Clear verb + object (`Browse image`, `Remove background`, `Download PNG`, `Process another image`, `Try another image`).
- **Privacy Assurance:** Direct, factual phrasing ("Free and private. Your image never leaves your device.").
- **Error Copy:** State what happened plainly and give the immediate next step.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Accordion** → `@components/accordion.html` — `accordion-single`, `accordion-group`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
