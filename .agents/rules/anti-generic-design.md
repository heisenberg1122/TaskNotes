---
trigger: always_on
---
# TaskNote — Permanent Anti-Generic Design Policy & Engineering Guardrails

Approved visual direction: **White-First iOS Editorial Productivity**.

## Strict Visual Anti-Patterns (Rejected by Default)
- Generic AI-generated purple-blue gradients or dark neon dashboards.
- Excessively plain white screens lacking hierarchy or craftsmanship.
- Repetitive bento grids or wrapping every component/task inside a rounded rectangle card.
- Excessive pills, badges, decorative circles, or random pastel backgrounds.
- Oversized hero sections or generic motivational banners consuming vertical space.
- Fake productivity statistics, decorative nonfunctional buttons, or placeholder charts.
- Excessive glassmorphism, heavy drop shadows, or unmodified shadcn / Material defaults.
- Stock-template authentication screens, inconsistent icon styles, or any emojis in UI copy.
- Designs optimized only for one static iPhone viewport instead of responsive adaptive layouts.

## Core Design Standards
- Dominant white (`#FFFFFF`) and cloud grey (`#F5F6F8`) neutral surfaces (~80%), Midnight Ink (`#222B45`) typography/primary actions, and purposeful restrained accents (~20%): Soft Sage (`#B9DCC5`), Muted Lavender (`#E2DCF5`), Warm Oat (`#F4E4C8`), Powder Blue (`#D8E7F5`) — always with WCAG AA-verified dark foregrounds on pastel surfaces.
- Minimum interactive touch targets: 44x44 pt on iOS, 48x48 dp on Android.
- Full support for Dynamic Type / font scaling (up to 200%), safe-area insets, reduced motion, VoiceOver, and TalkBack.
- Protect the deployed AWS backend (`tasknote-dev` in `ap-southeast-2`); never fabricate data or weaken auth/isolation.
