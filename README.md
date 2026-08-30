# SentryFeed

An AI-moderated community platform — the reference implementation for the
SentryFeed FYP proposal. Reddit/Discourse-style posts, threaded comments,
voting, and sub-communities ("hives"), with an AI moderation pipeline
(toxicity detection, duplicate/spam detection, auto-tagging) sitting in
front of every post and comment, plus a moderator dashboard for the
human-in-the-loop review loop.

## Architecture

```
frontend/           Next.js (React) - feed, hive pages, post detail, moderator dashboard
platform-service/   Node.js/Express + PostgreSQL (Prisma) + Redis + Socket.io
ml-service/         Python/FastAPI - toxicity, duplicate detection, auto-tagging
docker-compose.yml  Runs all four services (+ Postgres, Redis) together
```

This matches proposal section 6.2: the Platform Service calls the ML
Moderation Service synchronously at post-creation time, over an internal
HTTP API, and the React/Next.js frontend consumes the Platform Service API.

## Theme-reactive dragon watermark

A large, low-opacity serpentine dragon (`components/DragonWatermark.js`)
sits fixed behind all page content on every route — it doesn't scroll
with the page, so it stays put behind the feed as you scroll past it.

**This is hand-drawn original SVG line art, not an image file.** A user
request to use a specific stock-photo asset here was declined — the
filename pattern of that upload matched a stock photography site's URL
convention, and baking a possibly-unlicensed stock asset into a
redistributable project is a real copyright risk worth avoiding. The SVG
approach also does the actual job better: its gradient stops reference
the same `--flame-1`/`--flame-2`/`--flame-3` CSS variables the rest of
the theme uses, so it recolors *instantly and correctly* across all four
dragon elements (Inferno/Emerald/Void/Frost) — something a static raster
image can't do cleanly without looking muddy.

Notifications also moved from the bottom nav up to the top navbar, to
the left of the Messages icon — both now live together as a pair of
top-right icon buttons, separate from primary tab navigation in the
bottom bar.

## Real icon system + messages moved to top bar

- **Messages moved from the bottom bar to the top navbar** (top right,
  next to the brand mark) — a circular icon button with the unread badge,
  matching how most apps place the one-off "inbox" action separately
  from primary tab navigation.
- **"Find people" now uses an actual search icon** instead of a person
  icon, since that page is a search/discovery surface, not a "people"
  destination in the profile sense.
- **Every navigation and action icon was swapped from emoji to real SVG
  icons** via `lucide-react` — bottom nav, the top-bar messages button,
  like/comment buttons on posts and Reels, the Reels mute toggle, and the
  Settings gear on your profile page. Emoji render inconsistently across
  operating systems and don't take a stroke-width/color the way these do;
  the new icons inherit the current accent color automatically (active
  bottom-nav tab, liked-heart red, etc.) and get a small pop animation on
  like.
- New `.icon-pill` component style — a circular bordered button (used for
  the top-bar messages icon and the profile settings gear) — for a
  consistent "stylized" icon-button look outside the bottom nav.

## Navigation restructure: bottom nav bar + slimmer top bar

The top navbar was getting crowded (nine-plus icons crammed in a row), so
navigation moved to a fixed bottom bar (`components/BottomNav.js`) —
mobile-app style, matching Instagram's own layout more closely than a
top icon row does:

- **Top navbar** (`components/Navbar.js`) is now just the brand mark,
  plus Log in/Sign up for logged-out visitors. Nothing else.
- **Bottom bar**: Home, Reels, New post, Find people, Messages
  (with unread badge), Notifications (with unread badge), Moderation
  (moderators/admins only), and your own avatar → profile. The active
  route is highlighted using the current accent color.
- **Theme toggle moved into Settings**, styled as an actual sliding
  switch (`.theme-switch` in `globals.css`) instead of a plain button —
  sun/moon icons with a flame-gradient thumb that slides between them.
- **Settings itself** is reachable via a gear icon next to "Edit profile"
  on your own profile page, since it no longer has a dedicated top-bar
  icon.
- `main` gets dynamic bottom padding (`pages/_app.js`) so page content
  never sits underneath the fixed bottom bar; the Reels page's full-height
  calculation was adjusted for the same reason.

## Dragon elements + layout polish

**Dragon elements**: the flame palette is now a selectable theme, not a
fixed color — pick it in **Settings → Dragon element**:
- **Inferno** (default) — gold → orange → red
- **Emerald** — lime → green → jade
- **Void** — lilac → violet → indigo
- **Frost** — ice-white → sky blue → deep blue

Swapped via a `data-dragon` attribute on `<html>` (same mechanism as the
light/dark `data-theme` toggle), persisted to `localStorage`
(`frontend/lib/theme.js`). It changes the primary button gradient, avatar
fallback, story rings, brand mark, and every other place `--flame-gradient`
is used — all in one place. The AI moderation signal colors and the
like/error red are deliberately **not** part of this system — those stay
constant across every element choice since they're semantic, not
decorative.

**Layout polish**: added proper elevation (`--shadow-sm`/`--shadow-md`
tokens) to cards and post cards with a hover lift, a molten two-tone
seam line under the navbar, a real shimmer sweep on loading skeletons
(replacing the old flat pulse), better-defined empty states (dashed
border treatment), and a gradient profile banner behind the avatar/bio
header.

## Direct messages



Real 1:1 messaging, not just a placeholder icon:

- `Message` model (`platform-service/prisma/schema.prisma`) — no separate
  "Conversation" entity; a thread is just every message between two user
  IDs, grouped in the application layer.
- `GET /messages/conversations`, `GET /messages/:username` (thread, marks
  incoming messages as read as a side effect), `POST /messages/:username`
  (`platform-service/src/routes/messages.js`).
- **Toxic messages are rejected outright at send time** (`422`, not sent,
  not stored) rather than queued into the moderator review queue —
  routing private DMs into a human review queue would be a privacy
  overreach beyond what a moderation feature should need, unlike public
  posts/comments where that queue makes sense.
- Delivered live over the same per-user Socket.io room (`user:${id}`)
  already used for notifications — no new real-time plumbing needed.
- `/messages` (inbox, unread counts) and `/messages/[username]` (thread
  view with bubbles) on the frontend; a 💬 icon with an unread badge in
  the navbar (`components/MessageBell.js`); a **Message** button on
  everyone else's profile page.
- No follow requirement to message someone (matches typical DM behavior
  elsewhere) — this is a deliberately different visibility rule than
  posts/stories, which *are* follow-gated.

## Stories + button restyle

**Stories** (Instagram-style, 24-hour ephemeral posts):
- `Story`/`StoryView` models (`platform-service/prisma/schema.prisma`);
  expiry is enforced by filtering `expiresAt > now()` on every read, not a
  background cleanup job.
- Follow-gated the same way posts are — you only see stories from people
  you follow, plus your own.
- `POST /stories`, `GET /stories` (grouped by author, with a `hasUnseen`
  flag), `POST /stories/:id/view` (`platform-service/src/routes/stories.js`).
- `components/StoriesBar.js` — the row at the top of the feed; unseen
  authors get a flickering flame-gradient ring, seen ones a plain gray
  ring, matching Instagram's convention.
- `components/StoryViewer.js` — full-screen viewer with per-story
  progress bars, tap-left/tap-right navigation, and auto-advance (fixed
  5s per story regardless of media type — matching video duration exactly
  is a reasonable follow-up).
- `/create-story` — upload flow (reuses the same `/uploads` endpoint as
  posts).

**Buttons** were restyled to be pill-shaped with a layered glow and a
diagonal shimmer sweep that plays across the button on hover.

## Dragon-fire theme + profile editing

**Theme**: the whole visual identity was reskinned around a molten-ember
palette — a "dragon's lair" dark mode and a "daylight embers" light mode
(`frontend/styles/globals.css`). Highlights:
- Flame-gradient (`--flame-gradient`, gold → orange → red) on the primary
  button, avatar fallback, and the brand mark, which also has a subtle
  flicker animation on the logo dot.
- A soft ember glow behind the landing page hero, plus a flickering flame
  emoji on each feature card.
- A faint dragon-scale dot pattern in the navbar background.
- The AI moderation "signal" colors (green/amber/red) were kept as their
  own semantic system, just warmed slightly to sit naturally in the new
  palette — that's still the part of the UI that should never be
  ambiguous.

**Profile editing** (`/profile/edit`): upload an avatar (reuses the same
`/uploads` endpoint posts use), set a display name, and write a bio —
shown on your profile page and next to your username throughout the app
via a shared `Avatar` component (`frontend/components/Avatar.js`) that
falls back to gradient initials when there's no photo. Backend: `User`
gained `displayName`/`bio`/`avatarUrl` fields and a `PATCH /users/me`
endpoint (`platform-service/src/routes/users.js`).

## Full page map + notifications

Beyond the feed, post detail, and moderator dashboard, the app now has:

- **`/`** — feed for logged-in users; a proper landing page (hero, feature
  cards, sign-up/login CTAs) for logged-out visitors instead of a blank
  redirect.
- **`/people`** — directory of all users with a search box, for finding
  people to follow.
- **`/profile/[username]`** — post grid, follower/following counts, follow
  button; posts hidden behind a "follow to see their posts" message if
  you don't follow them.
- **`/profile/[username]/followers`** and **`/following`** — clickable
  lists off the counts on a profile.
- **`/notifications`** — follows, likes, and comments on your posts,
  pushed live over the same Socket.io connection used for the feed
  (`platform-service/src/lib/notify.js` + the `Notification` model).
  The 🔔 icon in the navbar shows an unread badge.
- **`/settings`** — account info, theme toggle, log out.
- **`/reels`** — vertical video feed (unchanged from before, now under
  the follow-gated model too).
- **`/404`** — custom not-found page instead of the Next.js default.

Also added a general visual pass: hover/press states and transitions on
buttons, cards, and icons; skeleton loading placeholders for the feed
(`components/PostCardSkeleton.js`) instead of plain "loading…" text.

## Profiles & follow-gated visibility (replaces hives)

The original "hive" (sub-community) model has been fully replaced with a
profile + follow model, matching how Instagram actually works:

- **No more topic communities.** Posting no longer requires selecting a
  hive — `POST /posts` just takes title/caption/media.
- **`Follow` model** (`platform-service/prisma/schema.prisma`): a simple
  follower/following graph between users.
- **Follow-gated visibility**: `GET /posts` (the main feed) only returns
  posts from people you follow, plus your own posts — enforced server-side,
  not just hidden in the UI. `GET /posts/:id` returns `403` if you view
  someone's post without following them (unless you're the author or a
  moderator).
- **Profile pages** (`pages/profile/[username].js`): shows a user's post
  grid, follower/following counts, and a follow/unfollow button. If you
  don't follow someone, their post grid is replaced with a "follow to see
  their posts" message instead of leaking content.
- **`/people`**: a simple directory to find and follow other users, since
  without one there'd be no way to discover anyone in a follow-gated app.
- **`/users/:username` endpoint** (`platform-service/src/routes/users.js`)
  powers both the profile page and follow/unfollow actions.

The `Hive`/`HiveMembership` tables still exist in the schema (harmless,
unused) rather than being dropped, to avoid a destructive migration —
feel free to remove them for a cleanup pass if you want a fully minimal
schema.

## Instagram-style redesign (frontend)

The AI moderation core (toxicity/duplicate detection/tagging, moderator
dashboard, precision/recall metrics) is unchanged — only the frontend's
look and interaction model changed to a photo-centric, Instagram-style UI:

- **Photo posts**: posts can now optionally include an image, uploaded via
  `POST /uploads` (multipart, `platform-service/src/routes/uploads.js`,
  stored on a Docker volume at `/app/uploads` and served statically at
  `/uploads/*`). The `Post` model has a new `imageUrl` field.
- **Feed**: single-column card feed with heart-to-like and double-tap-to-like
  on the image (`frontend/components/PostCard.js`), matching Instagram's
  home feed.
- **Hive pages**: switched to a 3-column photo grid (`pages/hive/[slug].js`),
  matching Instagram's profile/explore grid.
- **Post detail**: split image + comments layout (`pages/post/[id].js`).
- **Stories row**: hives are shown as a horizontally-scrolling "stories" bar
  at the top of the feed (`pages/index.js`) — purely a visual/navigation
  affordance, no ephemeral-content backend behind it (out of scope; see
  "known limitations").
- The AI moderation "signal" badge (clean/pending/flagged + score) still
  appears on every post/comment exactly as before, so the model's
  decisions stay visible in the new visual style.

Voting UI now only exposes "like" (upvote) to match the Instagram metaphor;
the backend still supports downvotes at the API level if you want to bring
that back for the trending algorithm's sake.

## Firebase Authentication setup (required for sign-up/login)

Auth now runs through Firebase (email/password + email verification) on
the frontend, with the backend verifying every token server-side via the
Firebase Admin SDK before trusting it — Postgres stays the source of
truth for everything else (posts, hives, moderation, etc).

**1. Create a Firebase project**
- Go to https://console.firebase.google.com → **Add project** → follow the wizard.
- In the new project: **Build → Authentication → Get started → Sign-in method → Email/Password → Enable**.

**2. Get your web app config (for the frontend)**
- **Project settings → General → Your apps → Add app → Web (`</>`)**.
- Register the app (no need for Firebase Hosting).
- Copy the `firebaseConfig` values shown.

**3. Get a service account key (for the backend)**
- **Project settings → Service accounts → Generate new private key** — downloads a JSON file.
- Base64-encode it:
  ```bash
  # macOS/Linux
  base64 -i serviceAccountKey.json | tr -d '\n'
  ```
  ```powershell
  # Windows PowerShell
  [Convert]::ToBase64String([IO.File]::ReadAllBytes("serviceAccountKey.json"))
  ```

**4. Fill in your `.env`**
- Copy `.env.example` (project root) to `.env` and fill in all six values —
  four `NEXT_PUBLIC_FIREBASE_*` from step 2, plus `FIREBASE_SERVICE_ACCOUNT_BASE64` from step 3.
- `NEXT_PUBLIC_*` values are inlined into the frontend at **build time**, so
  after editing `.env` you need `docker compose build frontend` (or
  `docker compose up --build`), not just a restart.

**5. Rebuild and run**
```bash
docker compose down -v
docker compose up --build
```

**Notes**
- The old email/password endpoints (`/auth/register`, `/auth/login`) still
  exist in the backend for the seeded demo accounts, but the frontend's
  login/register pages now go through Firebase exclusively. The seeded
  demo accounts (`admin@sentryfeed.dev` etc.) won't be able to log in via
  the UI unless you create matching users with those same emails directly
  in the Firebase console.
- Duplicate accounts with the same email are rejected by Firebase itself
  during sign-up (`auth/email-already-in-use`), independent of the
  Postgres unique constraint on `User.email`.
- New users aren't blocked from using the app before verifying their
  email — a banner just prompts them to verify. If you want posting/
  commenting to be gated on `user.emailVerified`, add that check in
  `platform-service/src/routes/posts.js` / `comments.js`.

## Quick start (Docker)

```bash
docker compose up --build
```

- Frontend: http://localhost:3000
- Platform API: http://localhost:4000
- ML service: http://localhost:8000 (docs at /docs)

Then seed demo data:

```bash
docker compose exec platform-service npm run prisma:seed
```

Demo logins (password `password123`): `admin@sentryfeed.dev`,
`mod@sentryfeed.dev` (moderator role — can access `/moderator`),
`alice@sentryfeed.dev`.

## Running services individually (no Docker)

**Postgres + Redis**: install locally or run just those two from
`docker-compose.yml` (`docker compose up postgres redis`).

**ML service**
```bash
cd ml-service
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**Platform service**
```bash
cd platform-service
cp .env.example .env   # point DATABASE_URL/REDIS_URL at your local instances
npm install
npx prisma migrate dev --name init
npm run prisma:seed
npm run dev
```

**Frontend**
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev
```

## What's implemented, mapped to the proposal's objectives (section 3)

1. **Full-stack platform** — auth (JWT), hives, threaded posts/comments,
   voting-based reputation → `platform-service/src/routes/{auth,hives,posts,comments,votes}.js`
2. **Toxicity classification** → `ml-service/moderation/toxicity.py`.
   Tries `detoxify` (transformer-based) first; falls back to a TF-IDF +
   logistic-regression classifier trained on a small bundled seed set so
   the service is fully functional without a model-weight download. Swap
   note is documented in the module docstring.
3. **Duplicate/spam detection** → `ml-service/moderation/duplicate.py`,
   TF-IDF + cosine similarity per hive (documented stand-in for
   Sentence-BERT embeddings, same interface either way).
4. **Auto-tagging** → `ml-service/moderation/tagging.py`, TF-IDF keyword
   extraction (documented stand-in for an LLM tagging call).
5. **Engagement-aware trending** → `platform-service/src/lib/trending.js`,
   Hacker-News-style gravity decay plus a comment-velocity term and a
   toxicity-score penalty, not raw vote count.
6. **Moderator dashboard** — review queue, approve/remove decisions →
   `frontend/pages/moderator/index.js` + `platform-service/src/routes/moderation.js`.
7. **Quantitative evaluation** — every AI decision is logged to
   `ModerationLog`; `GET /moderation/metrics` computes precision, recall,
   F1, and human-AI agreement rate directly from reviewed logs. A
   standalone script (`ml-service/eval/evaluate.py`) evaluates the
   toxicity classifier against a labelled CSV — run it now:

   ```bash
   cd ml-service && python eval/evaluate.py eval/sample_test_set.csv
   ```

   Replace `eval/sample_test_set.csv` with a real held-out labelled
   dataset (e.g. a slice of the Jigsaw Toxic Comment Classification
   dataset) before reporting numbers in your final report.

## Where the sprints map to this codebase

Per the proposal's timeline (section 8):

- **Weeks 4–8 (Core Platform)**: already scaffolded — auth, hives, posts,
  comments, voting.
- **Weeks 9–12 (Real-Time Feed & Dashboard Skeleton)**: Socket.io wiring
  is in `src/index.js` (`hive:join`/`post:join` rooms) and the frontend
  subscribes in `pages/index.js` and `pages/post/[id].js`; moderator
  dashboard shell is in `pages/moderator/index.js`.
- **Weeks 13–16 (ML Moderation Microservice)**: `ml-service/` — swap the
  fallback classifiers for `detoxify` / `sentence-transformers` / an LLM
  tagging call once you have unrestricted internet access, per the
  docstring notes in each module.
- **Weeks 17–19 (Human-in-the-Loop)**: `ModerationLog`, `/moderation/queue`,
  `/moderation/*/decision` are in place; extend with reviewer notes,
  audit trail UI, etc.
- **Weeks 20–22 (Testing & Evaluation)**: `/moderation/metrics` and
  `eval/evaluate.py` give you the precision/recall/F1/agreement numbers
  objective 7 asks for — build out a larger labelled test set here.

## Known limitations to swap out before your final submission

- **Toxicity/embeddings**: fallback models are TF-IDF-based (documented
  in each module). Swap for `detoxify` and `sentence-transformers` once
  you have full internet access — the function signatures don't change.
- **Tagging**: keyword-extraction stand-in for an LLM call. Swap
  `extract_tags()` for a real LLM prompt when ready.
- **Duplicate detection corpus** is in-memory per hive; move to a
  persistent vector index (pgvector/FAISS) for production.
- Native mobile apps and multi-language moderation are explicitly out of
  scope per the proposal (section 4.2).
