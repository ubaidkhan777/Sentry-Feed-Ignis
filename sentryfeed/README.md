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
