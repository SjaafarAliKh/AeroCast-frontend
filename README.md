# AeroCast — Frontend

## Overview
React (Vite) frontend for **AeroCast**, a real-time OB Van Control Room Simulator. Directors create productions, add video sources, switch between Preview (PVW) and Program (PGM), control instant replay on Program, and share a QR code so the audience can watch the live Program feed on their phones.

## Live Application
- **Frontend:** https://aerocast-frontend.onrender.com
- **Backend API:** `https://aerocast-backend.onrender.com`
- **Backend Repository:** https://github.com/SjaafarAliKh/AeroCast-backend

## Technologies Used
- React 19
- Vite
- React Router v7
- Axios (with request + response interceptors)
- Context API (AuthContext)
- Socket.io-client (`/viewer` + `/control`)
- qrcode.react (audience QR)
- Custom CSS (Design System — dark broadcast studio theme)

## Features
- User registration and login (JWT in `localStorage`)
- Protected routes (`ProtectedRoute` component)
- Production CRUD UI (create, list, delete, inline rename)
- Source CRUD UI (add, toggle `OK`/`DOWN` status, delete)
- Control Room: PVW + PGM monitors, `CUT`, `AUTO` (server-driven fade duration with `T-Bar`), Audio toggle, 4-CAM thumbnails, SMPTE Timecode, Hotkeys (`1-9` select PVW, `Space` CUT, `A` AUTO, `M` Audio)
- Instant Replay controls on PGM (`-5s Replay`, `Play / Pause`, `0.5x / 1x`, and `Live Edge` via `pgm_sync`)
- PVW playback time preservation across source switches (`sourceTimesRef`)
- Viewer page: PGM only, tap-to-unmute + volume slider, fullscreen with auto-hiding chrome, Screen Wake Lock, periodic drift correction (`0.35s` threshold), seek blocking, and late-joiner sync via `serverTime`
- Layered CSS crossfade (`viewerCrossfade`, `--fade-ms`) for `AUTO` transitions with `prefers-reduced-motion` support
- Color bars (`NO SIGNAL`) for `down` sources (both Control Room and Viewer)
- Invalid link handling (`room_error`)
- Auto-logout on 401 (axios response interceptor)
- Dark broadcast studio design (Tally, UMD bar, glow effects)
- AeroCast logo, favicons, OG meta tags, Montserrat brand font

## Project Structure
```text
src/
├── assets/          # AeroCast logos (SVG)
├── components/      # Navbar, ProtectedRoute
├── context/         # AuthContext
├── pages/           # Signin, Signup, Dashboard, ProductionDetails, ViewerPage
├── services/        # api, authService, productionService, socketService
├── App.jsx
├── index.css        # Design System (Broadcast Studio)
└── main.jsx
```

## Getting Started

### Prerequisites
- Node.js
- The backend API must be running: `https://aerocast-backend.onrender.com` (or local `http://localhost:3000`)

### Installation
1. Clone the repository
```bash
git clone https://github.com/SjaafarAliKh/AeroCast-frontend.git
cd AeroCast-frontend
```

2. Install dependencies
```bash
npm install
```

3. Create the environment file

Create `.env` in the root directory:
```env
VITE_BACK_END_SERVER_URL=http://localhost:3000
```

*(Do not add a trailing slash).*

4. Start the development server
```bash
npm run dev
```

Go to: `http://localhost:5173`

## Application Routes
| Route | Page | Access |
|-------|------|--------|
| `/` | Home (redirects to sign-in or dashboard) | Public |
| `/sign-up` | Registration page | Public |
| `/sign-in` | Login page | Public |
| `/watch/:shareToken` | Viewer (PGM only) | Public |
| `/dashboard` | My Productions | Authenticated |
| `/productions/:id` | Control Room | Authenticated (owner) |
| `*` | 404 Not Found page (`NotFoundPage`) | Public |

## User Stories
| # | As a... | I want to... | So that... |
|---|---------|--------------|------------|
| 1 | Visitor | sign up (username, email, password, role) | I can use the control room |
| 2 | User | sign in and sign out securely | my productions are protected |
| 3 | Director | create a production | I can prepare a broadcast |
| 4 | Director | see my productions list | I can open the one I need |
| 5 | Director | edit or delete a production I own | I can fix mistakes / remove old shows |
| 6 | Director | add sources (CAM1, CAM2, EVS) | I have material to switch between |
| 7 | Director | set a source to PVW | I can prepare the next shot safely |
| 8 | Director | cut PVW → PGM with CUT | the audience sees the new shot |
| 9 | Director | use AUTO crossfade | transitions look smooth |
| 10 | Director | view the TakeLog | I can review show history |
| 11 | Director | show a QR code | viewers can join quickly |
| 12 | Viewer | scan QR and see PGM only | I can watch on my phone |
| 13 | Viewer | tap to enable audio | I can hear the broadcast |
| 14 | Viewer | join late and see current PGM | I don't miss the live shot |
| 15 | Director | run instant replay and return to Live Edge | I can review moments without polluting TakeLog |

## Future Enhancements (Stretch Goals)
- Multi-user room invite tokens and role-enforced RBAC (currently owner-scoped in `/control`)
- DSK / Scorebug overlay (Canvas)
- Web Audio API (PFL + VU meters)
- Automated frontend tests

## Author
Sayed Jaafar ([SjaafarAliKh](https://github.com/SjaafarAliKh)).

## Credits
Built as the final project of the Software Engineering Bootcamp at General Assembly Middle East.
