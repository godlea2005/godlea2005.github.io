# Scroll-converging glass header

Approved in chat on 2026-11-23. Local implementation only, no publication.

- Retain the three separated capsules at the top; at scrollY >= 120 converge them into a compact centered group. Expand again at <=72px to avoid threshold flicker.
- Measure real control widths and available header space; preserve heights, identity assets, clickable targets, native keyboard and menu behavior.
- Translate the sides and offset the middle without creating a transformed ancestor for the mobile fixed navigation drawer.
- Freeze docking state while navigation/settings/search/announcements is open. Resynchronize after closing. Do not remount controls.
- Collapsed capsules share translucent glass, highlight edge, backdrop blur and subtle shadow; retain readable light/dark text, and a stronger fallback without backdrop-filter.
- Narrow screens use available room rather than hard-coded desktop travel. Reduced-motion changes state without a travel animation.
- Check initial scrolled entry, threshold hysteresis, menu freeze, resize, cleanup, all existing tests, production build and real desktop/mobile geometry.
