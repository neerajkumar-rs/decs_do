# Contributing to DECS.DO

Thank you for your interest in contributing to **DECS.DO**! We welcome bug reports, feature ideas, UI polish, documentation improvements, and pull requests.

## Getting Started

1. **Fork & Clone** the repository:
   ```bash
   git clone https://github.com/neerajkumar-rs/decs_do.git
   cd decs_do
   ```
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your Supabase credentials (or launch **Try Live Demo** on the landing page to test canvas/UI changes locally without Supabase).
4. **Run the development server**:
   ```bash
   npm run dev
   ```

## Workspace Architecture Rules

When modifying canvas or workspace behavior, please preserve isolation between **Demo Mode** and **Authenticated Mode**:

- **Universal Fixes**: Canvas controls (zoom, pan, scroll isolation), widget improvements, and bug fixes should apply to both Demo and Authenticated workspaces unless explicitly scoped.
- **Demo Mode (`isDemo = true`)**: Must remain session-only (`sessionStorage` / in-memory). Never write to Supabase in demo mode.
- **Authenticated Mode (`isDemo = false`)**: Persists tasks, chat history, Pomodoro/media/todo settings, and encrypted Gemini API keys (`API_KEY_ENCRYPTION_SECRET`) to Supabase `user_profiles`.

## Before Opening a Pull Request

Please verify that TypeScript and ESLint pass cleanly:

```bash
npx tsc --noEmit
npm run lint
```

Keep PRs focused and include a short description of what changed and how it was verified.
