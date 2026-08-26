<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Workspace Architecture & Isolation Rules

## 1. Demo Mode (`isDemo = true`)
- **Session-Only Isolation**: Demo workspace uses purely in-memory / `sessionStorage` state. Never persist data or call Supabase write endpoints in demo mode.
- **Gemini API Key**: Stored temporarily in `sessionStorage("decdo-demo-gemini-key")`. Automatically cleared when the browser tab/session closes or on exit. Sent as `clientApiKey` to `/api/chat`.
- **Focus Streak Section**: Displays full-size identical layout with an opaque overlay and **"Need Sign Up"** badge. All sections in `SettingsDrawer` must retain `flex-shrink-0` so flexbox never crushes the card into a slit.
- **Logout / Exit**: Clicking the Logout icon in demo mode dispatches `decdo-exit-demo`, setting `isDemoMode(false)` and immediately returning the user to the Landing Page.

## 2. Registered / Authenticated Workspace (`isDemo = false`)
- **Cloud Synchronization**: User tasks, chat history (`user_profiles.chat_messages`), Pomodoro settings, and custom media links sync to Supabase `user_profiles`.
- **API Key Storage**: Stored with AES-256 encryption in Supabase `user_profiles.gemini_key` via `/api/key`.
- **Focus Streak Dashboard**: Fully active, unhindered, and dynamic live streak tracking with weekly activity charts. No "Clear / Reset Streak" button.
- **Logout**: Signs out of Supabase session and returns to the Landing Page.

