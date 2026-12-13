<div align="center">

# DECS.DO

**An open-source productivity workspace built on an infinite canvas.**

[![License: MIT](https://img.shields.io/badge/License-MIT-teal.svg)](./LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149eca?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%26%20Sync-3ecf8e?logo=supabase)](https://supabase.com/)

[Source Code](https://github.com/neerajkumar-rs/decs_do) · [Issues & Feature Requests](https://github.com/neerajkumar-rs/decs_do/issues) · [Contributing](./CONTRIBUTING.md)

</div>

---

## Overview

**DECS.DO** is a zoomable productivity workspace built with Next.js, React, Tailwind CSS, and Supabase. It brings together an AI assistant, Pomodoro timer, Eisenhower priority board, and ambient media player on a modular infinite canvas.

Choose **Try Live Demo** on the landing page to explore the workspace without an account. Demo data is session-scoped. To use an authenticated workspace and cloud sync, configure a Supabase project. AI features use a Gemini API key supplied by the user.

---

## Key Features

- **Infinite 2D Canvas Cockpit**
  - Cursor-anchored wheel/pinch zooming, spacebar/pointer panning, recentering, and drag-and-drop modular tiles.
  - Scroll-isolated widgets so wheel events inside lists, chats, and drawers scroll naturally without panning the canvas.
- **Autonomous AI Workspace Agent**
  - Natural language control via text or browser speech-to-text (`FloatingChatInput`).
  - Multi-step workspace actions: add/toggle/delete/pin tasks, auto-classify tasks into the Eisenhower Matrix, control Pomodoro timers, switch themes/accents, queue YouTube audio links, and pan/zoom to widgets.
  - Bring Your Own Key (BYOK) Gemini integration with available-model discovery and a preferred-model selector.
- **Reactive Pomodoro & Focus Streaks**
  - Liquid hydration, growing tree, and circular ring visualizers.
  - Task-linked focus sessions, customizable focus/short-break/long-break durations, synthesized Web Audio alert chimes, voice/desktop notifications, and 7-day activity streak tracking.
- **Priority Todo & Eisenhower Matrix**
  - Toggle seamlessly between compact List View and 4-Quadrant Eisenhower Matrix (*Do First*, *Delegate / Quick*, *Schedule*, *Eliminate*), with AI auto-tagging informed by your personal bio & priorities.
- **Ambient Media & Custom Streams**
  - Curated binaural lofi, brown noise, rainy study beats, and synthwave playlists, plus saved custom YouTube links.
- **Theme Engine & Workspace Isolation**
  - Multiple dark/light themes and live accent customization synced across the workspace.
  - **Demo mode:** Session-only workspace state and no Supabase writes.
  - **Authenticated mode:** Supabase cloud sync and server-side AES-GCM encryption for stored Gemini API keys (`/api/key`). Existing version 1 AES-CBC key records remain readable.

---

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, Turbopack) + [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Styling & Animation:** [Tailwind CSS v4](https://tailwindcss.com/) + [Framer Motion](https://www.framer.com/motion/) + [Lucide Icons](https://lucide.dev/)
- **Backend & Auth:** [Supabase](https://supabase.com/) (`@supabase/supabase-js`, `@supabase/ssr`)
- **AI Integration:** Google Gemini REST API (`generativelanguage.googleapis.com`)

---

## Getting Started (Self-Hosting / Local Development)

### 1. Prerequisites

- Node.js 20 or newer and npm
- A [Supabase](https://supabase.com/) project (required for authenticated cloud sync; optional if you only want to explore Demo Mode)
- A Google [Gemini API key](https://aistudio.google.com/apikey) (entered by users inside the workspace Control Center drawer)

### 2. Clone and install

```bash
git clone https://github.com/neerajkumar-rs/decs_do.git
cd decs_do
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Update `.env.local` with your values:

```env
# Supabase (required for sign-in and cloud sync; optional for demo mode)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here

# Random 32-byte secret, encoded as 64 hexadecimal characters
API_KEY_ENCRYPTION_SECRET=your_32_byte_hex_secret_here
```

Generate `API_KEY_ENCRYPTION_SECRET` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Keep `.env.local` private and never commit it. Use the same encryption secret across deployments that share a database. Changing it makes previously stored Gemini keys unreadable unless you migrate them first. The Supabase publishable/anon key is used by the client; protect your database with the Row Level Security policies below.

### 4. Set Up Supabase Database Tables

Run the following SQL in your Supabase **SQL Editor** to create the `user_profiles` and `newsletter_subscribers` tables and enable Row Level Security (RLS). The newsletter table is only needed if you want to use the landing page subscription form. This setup is provided inline; the repository does not currently include versioned database migrations.

```sql
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  gemini_key text,
  user_bio text,
  theme text default 'teal',
  accent text default '#78CDD7',
  tasks jsonb default '[]'::jsonb,
  widgets jsonb default '[]'::jsonb,
  focus_stats jsonb default '{"streak":0,"lastActiveDate":"","dailyMinutes":{}}'::jsonb,
  pomo_settings jsonb,
  media_settings jsonb,
  saved_media_links jsonb default '[]'::jsonb,
  todo_settings jsonb,
  chat_messages jsonb default '[]'::jsonb,
  updated_at timestamptz default now()
);

alter table public.user_profiles enable row level security;

drop policy if exists "Users can view own profile" on public.user_profiles;
create policy "Users can view own profile"
  on public.user_profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.user_profiles;
create policy "Users can insert own profile"
  on public.user_profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.user_profiles;
create policy "Users can update own profile"
  on public.user_profiles for update
  using (auth.uid() = id);

create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz default now()
);

alter table public.newsletter_subscribers enable row level security;

drop policy if exists "Anyone can subscribe to newsletter" on public.newsletter_subscribers;
create policy "Anyone can subscribe to newsletter"
  on public.newsletter_subscribers for insert
  with check (true);
```

In your Supabase Auth URL settings, add your local callback URL (`http://localhost:3000/auth/callback`) and your deployed app's callback URL. To deliver confirmation, OTP, password reset, and invite emails reliably, configure SMTP in the Supabase dashboard. SMTP is optional for local demo mode.

### 5. Run the App

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and select **Try Live Demo** to explore the workspace. Sign-in and cloud sync require the Supabase configuration above. AI features also require a Gemini API key entered in the Control Center.

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts         # Gemini AI agent & Eisenhower Matrix endpoint
│   │   ├── models/route.ts       # Tests available Gemini models with a short prompt
│   │   └── key/route.ts          # AES-GCM encrypted BYOK Gemini key API
│   ├── auth/callback/route.ts    # Supabase PKCE auth callback handler
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx                  # Landing page, promo video modal, auth gate & workspace shell
├── components/
│   ├── landing/
│   │   ├── landing-footer.tsx    # Footer, GitHub/open-source links & newsletter form
│   │   ├── motion-background.tsx # Interactive landing background
│   │   └── widget-slideshow.tsx  # Interactive 1:1 widget showcase
│   ├── canvas-tile.tsx           # Modular Pomodoro, Todo, Chat & Media widgets
│   ├── floating-chat-input.tsx   # Floating AI prompt bar with voice input
│   ├── infinite-canvas.tsx       # 2D zoom/pan grid, action executor & cloud sync
│   ├── settings-drawer.tsx       # Control center (streaks, themes, API key, bio)
│   ├── theme-provider.tsx        # Dynamic CSS variable theme engine
│   └── workspace-loader.tsx      # Multi-stage workspace loading overlay
└── lib/
    ├── auth.ts                   # Server-side Supabase auth helpers
    ├── encryption.ts             # Versioned AES-GCM key encryption and legacy decryption
    ├── sound-notifications.ts    # Web Audio chimes, speech & browser notifications
    ├── streak.ts                 # Focus streak computation
    ├── supabase.ts               # Browser Supabase client singleton
    ├── theme-context.tsx         # Theme definitions & context
    └── workspace-capabilities.ts # Dynamic capability manifest for AI assistant
```

---

## Checks

```bash
npm run lint      # ESLint
npx tsc --noEmit  # TypeScript type check
npm run build     # Production build
```

There is currently no automated test suite.

---

## Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before submitting a pull request.

Bug reports and feature requests can be filed in the [GitHub issue tracker](https://github.com/neerajkumar-rs/decs_do/issues). Please do not include credentials, API keys, or private user data in issues. For sensitive security reports, contact the repository owner privately through GitHub rather than opening a public issue.

## License

This project is open source and available under the [MIT License](./LICENSE).
