# AeroCast — Frontend

## Overview
React (Vite) frontend for **AeroCast**, a real-time OB Van Control Room Simulator. Directors create productions, add video sources, switch between Preview (PVW) and Program (PGM), and share a QR code so the audience can watch the live Program feed on their phones.

## Live Application
- **Frontend:** https://aerocast-frontend.onrender.com
- **Backend API:** https://aerocast-backend.onrender.com
- **Backend Repository:** https://github.com/SjaafarAliKh/AeroCast-backend

## Screenshots
- **Sign In:** [Insert Screenshot]
- **Dashboard:** [Insert Screenshot]
- **Control Room:** [Insert Screenshot]
- **Viewer (Phone):** [Insert Screenshot]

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
- User registration and login (JWT in localStorage)
- Protected routes (ProtectedRoute component)
- Production CRUD UI (create, list, delete)
- Source CRUD UI (add, update status, delete)
- Control Room: PVW + PGM monitors, CUT, AUTO, T-Bar, Audio toggle, 4-CAM thumbnails, Timecode (SMPTE), Hotkeys (1-9 / Space / A / M)
- Viewer page: PGM only, tap-to-unmute, late-joiner sync via serverTime
- Color bars for `down` sources (both Control Room and Viewer)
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
- The backend API must be running: [https://aerocast-backend.onrender.com](https://aerocast-backend.onrender.com) (or local `http://localhost:3000`)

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
| `*` | Redirect to `/` | Public |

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
| 9 | Director | use AUTO (1s crossfade) | transitions look smooth |
| 10 | Director | view the TakeLog | I can review show history |
| 11 | Director | show a QR code | viewers can join quickly |
| 12 | Viewer | scan QR and see PGM only | I can watch on my phone |
| 13 | Viewer | tap to enable audio | I can hear the broadcast |
| 14 | Viewer | join late and see current PGM | I don't miss the live shot |
| 15 | Director | see my role in the UI | I know who I am signed in as |

## Future Enhancements (Stretch Goals)
- Replay Operator UI (EVS slow-motion controls)
- Engineer UI (link failure / transmission status)
- DSK / Scorebug overlay (Canvas)
- Web Audio API (PFL + VU meters)
- T-Bar manual crossfade (full implementation)

## Author
Sayed Jaafar ([SjaafarAliKh](https://github.com/SjaafarAliKh)).

## Credits
Built as the final project of the Software Engineering Bootcamp at General Assembly Middle East.
