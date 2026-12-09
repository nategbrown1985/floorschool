# Rules for working in this repository

- Floor School is the free, Preshift-branded AI training feed for hotel managers. Its job is marketing: a funnel for Preshift.
- The canvas is the design contract: https://claude.ai/artifact/SyPz7UwETA82Qufu4EUCP3. Floor School look (text-first cards, channel pills, dated "Today's preshift" header, floating labeled nav; Instagram-style scrolling and swiping but none of its signature marks), live preshift.app brand (Inter, #0F172A ink, #3B82F6/#2563EB blue).
- Every word a member reads comes from `content/feed.json`. Every fact, frame and thumbnail is real; nothing invented, no stand-in text, no fake members or testimonials.
- Light theme only. Never follow the device's dark setting.
- Motion: stagger 50ms, menus 150–250ms, exits shorter than entrances, scale from 0.95, ease-in-out, no bounce. Entrances are transform-only.
- Manager artifacts post as pending; nothing a member posts is public until an admin approves it.
- Backend is the VideoBookclub Supabase project; Floor School tables are prefixed fs_ and never touch the VideoBookclub tables.
- No build step and no dependencies.
