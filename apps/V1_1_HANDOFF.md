# Wooplio v1.1 Handoff (branch v1.1-tv-glass)
Do NOT touch main / live v1.0. Verify with: node --check server.js && ./node_modules/.bin/tsc --noEmit && npm run build

## Remaining P1
- Replace raw `{player.avatar}` with <PlayerAvatar>: TVHostView (~L1582 buzzer, ~L1774 tambola), MobileHostRemote ~L995, ScheduleAndPrepModal ~L1254/1292, InviteLobbyView ~L261.
- TV Lobby: remove duplicate legacy nc-rail (move Region/Phone/Sign-In into header rightSlot); drop extra padding wrapper around WooplioTVHeader.
- Mobile: modeSwitcher consistently under WooplioMobileHeader; remove duplicate player strip in connected PhoneControllerView (keep Test Sound).
- Remove legacy colors: rg -n "#6ee7b7|#10b981|#34d399|#FF7F9F|#FFB1C4|#fbbf24|#d1fae5|#fef3c7|#f59e0b|#059669" src  (must be empty); replace btn-amber/btn-success usages.
- Roku gameList focusedColor -> 0xFFFFFFFF.
- tvOS ContentView: .yellow -> platinum, Color.green -> pureWhite.opacity(0.22), colorSchemeContrast, reduceMotion, monospacedDigit, remove coral/mint aliases.
- ARIA: ProfileAvatarPicker Add Photo outside radiogroup; label htmlFor/id; tambola grid roles; remove capture="user"; logo alt=""; PlayerAvatar onError.
- cg-tabular on timers/scores; clean setTimeouts in MobileHostRemote; compressProfilePhoto zero-size guard + 24KB cap; remove dead state in TVHostView; JSDoc.
## Then
Re-run 2 review subagents (Architect/Security, HIG/UX), fix until 0 P0/P1. Final report. No merge/deploy without approval.
