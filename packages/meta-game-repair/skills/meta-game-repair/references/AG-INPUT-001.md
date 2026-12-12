# AG-INPUT-001 — ABYSS GLOW touch ownership

Owner input: ABYSS GLOW.zip, SHA-256 e421a6a2e55680358ff9eed1ca69956a9d7953d2b57cb513e645257c51000026. The original archive remains unchanged. This is recovery from owner source, not a reconstruction from a Playgama wrapper.

Before, using native Chromium multi-touch on the owner game: hold at x=320, put another finger at x=60. The fish target jumped from 320 to 60; releasing the second contact stopped steering despite the first finger remaining down. After: the first contact owns steering until its own pointerup, cancel, or capture loss. A second finger neither retargets nor releases it. Cancel clears the owner. Mouse hover is preserved when no finger owns input. Blur, visibility, platform pause and ad interruptions clear pending input. The regression test injects a read-only pointer snapshot in the locally served HTML only, then uses real Chromium/CDP touch.

Acceptance command: from the reconstruction directory, node triage/input.cjs. It runs the before and after against the owner and candidate. Local Browser test also uses normal touch for the initial swim and Office return button. Its existing __abyssEnd fixture advances to the cinematic threshold; this is not an unassisted full playthrough or physical iPhone test.

Recovery: owner models/assets all 12 byte-identical. Bridge progress keeps abyss_glow_save and best/nights/pearls with unknown fields intact; a failed first read never gets overwritten with empty state. Local Bridge round trip is separate from hosted cloud storage. Private candidate only until official Build Check and observed hosted acceptance; no release receipt yet.
