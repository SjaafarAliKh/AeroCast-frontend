# AeroCast Frontend

## Overview
React frontend for **AeroCast**, a simulator of a TV broadcast control room (OB Van). Directors register, sign in, manage their live productions from a dashboard, and add the video sources (CAM1, CAM2, EVS Replay) for each broadcast. The control room and audience view are planned on top of it.

## Related Links
- **Live App:** [Insert Render URL]
- **Backend Repository:** [Insert Backend GitHub Link]

## Screenshots
- Sign In: [Insert Image]
- Dashboard: [Insert Image]
- Production Sources: [Insert Image]

## Technologies Used
- React (Vite)
- React Router v7
- Axios
- Context API
- Custom CSS

## Features
- JWT authentication with the token stored in `localStorage`
- Protected routes
- Production dashboard with full CRUD
- Source form to add, edit and delete the sources of a production

## Project Structure
```text
src/
├── components/      # ProtectedRoute and shared UI
├── context/         # AuthContext
├── pages/           # Sign in, Sign up, Dashboard, Production details
├── services/        # Axios API calls
├── App.jsx
└── main.jsx
```

## Getting Started

### Prerequisites
- Node.js
- The backend API running locally or deployed

### Installation
1. Clone the repository
```bash
git clone [Insert Frontend GitHub Link]
cd aerocast-frontend
```
2. Install dependencies
```bash
npm install
```
3. Create a `.env` file in the root directory
```env
VITE_BACK_END_SERVER_URL=http://localhost:3000
```
Do not add a trailing slash.

4. Start the development server
```bash
npm run dev
```
Open `http://localhost:5173`.

## Application Routes
| Route | Page | Access |
| :--- | :--- | :--- |
| /sign-up | Registration | Public |
| /sign-in | Login | Public |
| /dashboard | My productions | Authenticated |
| /productions/:id | Production details and sources | Owner |

## Authentication Flow
1. The user signs in and the API returns a JWT.
2. The token is saved in `localStorage` and `AuthContext` stores the user.
3. An Axios interceptor attaches the token to every request.
4. Protected routes redirect unauthenticated users to the sign-in page.
5. On refresh, the app restores the session from the saved token.

## User Stories
| ID | As a... | I want to... | So that... | Priority |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Visitor | sign up with a username, email, password and role | I can access the control room | MVP |
| 2 | User | sign in and sign out securely | my productions stay protected | MVP |
| 3 | Director | create a production with a title | I can prepare a live broadcast | MVP |
| 4 | Director | view my dashboard and edit or delete my productions | I can manage and clean up my shows | MVP |
| 5 | Engineer | add a camera source with a name, video URL and type | the director has material to switch between | MVP |
| 6 | Engineer | update a source status (ok or down) | the director knows which sources are usable | MVP |
| 7 | Replay Operator | add an EVS replay source | the director can cut to instant replays | MVP |
| 8 | Director | put any source on Preview (PVW) without airing it | I can prepare the next shot safely | MVP |
| 9 | Director | cut a source from PVW to Program (PGM) | the audience sees the new shot instantly | MVP |
| 10 | Director | have every cut recorded in a take log | I can review how the show was run | MVP |
| 11 | Director | generate a share link and QR code for my production | the audience can join from their phones | MVP |
| 12 | Viewer | watch only the PGM output with no controls | I can follow the live show on my phone | MVP |
| 13 | Viewer | see the current program immediately when I join late | I do not miss what is on air | MVP |
| 14 | Director | use an AUTO crossfade between PVW and PGM | transitions look smooth and professional | Stretch |
| 15 | Engineer | simulate a link failure and re-route to a backup source | the broadcast continues without interruption | Stretch |

## Future Enhancements
- Socket.io client for real-time control room and audience sync
- HTML5 video player for the PVW and PGM monitors
- Web Audio API for the audio mixer and PFL
- Dark mode

## Author
Sayed Jaafar ([SjaafarAliKh](https://github.com/SjaafarAliKh)). Final project of the Software Engineering Bootcamp at General Assembly.