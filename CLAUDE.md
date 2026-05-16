# Mirror — AI Self-Analysis App

## What this project is

**Mirror** is a React + Vite + TypeScript app that uses the Mistral AI API to analyze a user's text/voice input, detect a psychological archetype, and give them a "quest" to complete. The UX is game-like: archetypes, bosses, XP, badges, streaks, leaderboard.

## Stack

- **React 18** + **TypeScript** + **Vite**
- **Mistral AI** (`@mistralai/mistralai`) — the only AI backend
- **CSS Modules** — every component has a `.module.css` file beside it
- No backend, no database — all state is in `localStorage` via custom hooks

## Project structure

```
src/
  App.tsx                  — root component, all main state lives here
  components/              — one .tsx + one .module.css per component
    Mirror.tsx             — central animated mirror UI
    ArchetypeCard.tsx      — shows detected archetype
    BossScene.tsx          — boss battle after archetype reveal
    ChatScene.tsx          — follow-up chat with the archetype
    QuestCard/Dashboard    — quest management
    ResultFlow.tsx         — post-analysis flow
    OnboardingScreen.tsx   — first-run nickname setup
    ProfileScreen.tsx      — user stats, badges, history
    ...
  hooks/
    useMirrorAPI.ts        — calls Mistral for archetype + quest analysis
    useMirrorChat.ts       — chat continuation with Mistral
    useProgress.ts         — XP and level tracking
    useStreak.ts           — daily streak, badges, victories
    useUser.ts             — nickname, localStorage persistence
    useHistory.ts          — past sessions
    useElevenLabs.ts       — text-to-speech (ElevenLabs)
  config/                  — prompts and constants
  types/                   — shared TypeScript types
```

## Key flows

1. User opens app → OnboardingScreen (if no nickname)
2. User speaks/types → Mirror animates → Mistral analyzes → ArchetypeCard shown
3. BossScene → ChatScene (dialogue with archetype) → QuestCard assigned
4. XP awarded → badge checks → history saved

## Dev commands

```bash
npm run dev      # start dev server (Vite)
npm run build    # tsc + vite build
npm run preview  # preview production build
```

## Important notes

- Russian-language UI throughout (loading messages, prompts, UI copy)
- All AI prompts are in Russian, targeting Russian-speaking users
- ElevenLabs integration is optional/additive for voice output
- No auth, no server — purely client-side
