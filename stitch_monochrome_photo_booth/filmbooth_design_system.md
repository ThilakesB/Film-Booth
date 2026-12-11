---
name: "FILMBOOTH"
description: "Tactile analog black-and-white split-frame photo booth design system blending warm archival paper, bold script editorial typography, and vintage collage strip frames."
---

## Overview

**FILMBOOTH** is a remote, two-person analog photo booth web application where friends in different cities capture four split-frame poses to the same song, rendered strictly in high-contrast black-and-white film. The aesthetic pairs the quiet, tactile restraint of warm archival paper (`#EFECE6`) and crisp ink-black typography (`#141413`) with expressive script display headlines and selectable vintage collage paper strip backgrounds.

The interface evokes a physical silver-gelatin photo booth and handwritten keepsake letters: unhurried, intimate, and free of digital clutter. Photography is always monochrome—no color filters exist anywhere in the capture or preview pipeline—so every portrait feels timeless and cohesive against both classic torn-edge cream paper and richly textured vintage collage frames.

## Colors

The palette anchors on a warm archival cream paper surface (`#EFECE6`) and deep carbon ink (`#141413`) for maximum typographic clarity, with warm taupe-gray secondary tones (`#625E58`) and a muted crimson-rose tertiary (`#8A1B1E`) reserved for heart motifs and active recording states.

- **Primary (`#141413`):** Carbon ink used for primary pill CTAs, display headlines, and active controls.
- **Surface (`#EFECE6`):** Warm matte paper ground that lets black-and-white photography and vintage collage strips take center stage.
- **Tertiary (`#8A1B1E`):** Deep archival rose used sparingly for live recording indicators and heart accents.

```yaml
colors:
  light:
    primary: "#141413"
    on-primary: "#FFFFFF"
    primary-container: "#1C1C1A"
    on-primary-container: "#E5E2E0"
    secondary: "#625E58"
    on-secondary: "#FFFFFF"
    secondary-container: "#E8E1D9"
    on-secondary-container: "#33302B"
    tertiary: "#8A1B1E"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFDAD7"
    on-tertiary-container: "#410004"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#EFECE6"
    on-background: "#141413"
    surface: "#EFECE6"
    surface-dim: "#E0D9CF"
    surface-bright: "#FAF7F2"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F7F4EE"
    surface-container: "#EAE5DC"
    surface-container-high: "#E2DDD3"
    surface-container-highest: "#D8D2C7"
    on-surface: "#141413"
    surface-variant: "#E3DFD7"
    on-surface-variant: "#4A4641"
    outline: "#76736C"
    outline-variant: "#C7C2B8"
    inverse-surface: "#1E1B17"
    inverse-on-surface: "#F7F0E6"
    inverse-primary: "#C9C6C4"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#E5E2E0"
    on-primary: "#141413"
    primary-container: "#31302F"
    on-primary-container: "#F3F0EE"
    secondary: "#CCC5BE"
    on-secondary: "#33302B"
    secondary-container: "#4A4641"
    on-secondary-container: "#E8E1D9"
    tertiary: "#FFB3AE"
    on-tertiary: "#68000C"
    tertiary-container: "#68000C"
    on-tertiary-container: "#FFDAD7"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#161412"
    on-background: "#EFECE6"
    surface: "#161412"
    surface-dim: "#100E0C"
    surface-bright: "#2D2A26"
    surface-container-lowest: "#0E0C0A"
    surface-container-low: "#1E1B18"
    surface-container: "#24211D"
    surface-container-high: "#2E2A25"
    surface-container-highest: "#39352F"
    on-surface: "#EFECE6"
    surface-variant: "#46433E"
    on-surface-variant: "#CCC6BC"
    outline: "#959089"
    outline-variant: "#4A4641"
    inverse-surface: "#EFECE6"
    inverse-on-surface: "#141413"
    inverse-primary: "#5F5E5D"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

A three-voice typographic hierarchy pairs **Dancing Script** (bold calligraphic script) for expressive display statements and keepsake titles, **Proza Libre** for warm, readable editorial copy and controls, and **Source Code Pro** for film frame numbers, city stamps, and beat countdowns.

```yaml
typography:
  display-lg:
    fontFamily: "Dancing Script"
    fontSize: 64px
    fontWeight: 700
    lineHeight: 68px
    letterSpacing: 0px
  display-lg-mobile:
    fontFamily: "Dancing Script"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: 0px
  display-md:
    fontFamily: "Dancing Script"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 50px
    letterSpacing: 0px
  display-md-mobile:
    fontFamily: "Dancing Script"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: 0px
  headline-lg:
    fontFamily: "Dancing Script"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: 0px
  headline-lg-mobile:
    fontFamily: "Dancing Script"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: 0px
  headline-md:
    fontFamily: "Dancing Script"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Proza Libre"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Proza Libre"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Proza Libre"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Proza Libre"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Proza Libre"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.5px
  label-sm:
    fontFamily: "Proza Libre"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.5px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.5px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.5px
```

## Layout & Spacing

Desktop screens use a centered max-width canvas (`1200px`–`1280px`) with generous outer margins (`48px` on desktop, `20px` on mobile) and a two-column editorial split that keeps the vertical photo strip as an unobstructed focal anchor. Spacing adheres to a strict `4px`/`8px` grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 48px
```

## Elevation & Depth

Hierarchy is established primarily through flat tonal contrast and physical paper layering rather than heavy drop shadows. Photo strips and mounted keepsake cards cast a subtle, diffused paper shadow (`0 12px 32px rgba(20, 20, 19, 0.08)`) over the matte cream ground, while interactive controls rely on crisp `1px` `outline-variant` borders or solid `#141413` fills. Glassmorphism and backdrop blurs are never used.

## Shapes

Interactive buttons and status pills use full pill rounding (`9999px`) to echo the `START ♥` call-to-action, while photo strip frames, camera viewfinders, and collage paper swatches use crisp, minimal corners (`0px`–`8px`) that honor physical darkroom prints.

```yaml
rounded:
  none: 0px
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion mimics a mechanical shutter and analog film advance: crisp, immediate feedback (`100ms`–`150ms`) on shutter clicks and filter toggles, with a gentle `250ms` deceleration when advancing to the next pose frame. Respect `prefers-reduced-motion` and animate only `transform` and `opacity`.

```yaml
motion:
  shutter-snap:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  frame-advance:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Warm, understated, and poetic without being precious. Short sentences, direct invitations ("Take your half of every photo to the song, then send the link.").
- **Capitalisation:** Display headlines use uppercase (`4 POSES / 1 SONG / 2 CITIES`); buttons and pill actions use uppercase or crisp title case; body copy uses sentence case.
- **Photography rule:** Every camera preview, captured frame, and completed strip photo is strictly monochrome black-and-white (`grayscale`). Color filters are never offered.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
