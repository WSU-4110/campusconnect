## CampusConnect

CampusConnect is a two-tier (React + PHP) marketplace that lets students post, browse, and manage listings tied to their campus community. The project uses Firebase Authentication/Storage on the client, a PHP API layer with MySQL, and a custom bookmark/messaging system.

### Tech stack
- **Frontend:** React (create-react-app), React Router, Firebase SDK
- **Backend:** PHP 8+, PDO/MySQL, REST-style endpoints under `backend/api`
- **Auth/Storage:** Firebase Authentication, Firebase Storage
- **Database:** MySQL 8 (schema in `database/init.sql`)

### Prerequisites
1. Node.js 18+ and npm/yarn
2. PHP 8+ with PDO/MySQL extensions
3. MySQL instance (Docker or local) seeded with `database/init.sql`
4. Firebase project (copy the web credentials into `frontend/.env`)

### Local setup
1. **Install dependencies**
   ```bash
   cd frontend && npm install
   ```
   Backend uses plain PHP, so no composer install is required.

2. **Configure environment**
   - Frontend: duplicate `frontend/.env.example` → `.env` (or edit `.env`) with your Firebase keys.
   - Backend: update database credentials in `backend/config/database.php` to match your MySQL instance.

3. **Seed the database**
   ```bash
   mysql -u <user> -p < database/init.sql
   ```

4. **Run the dev servers**
   ```bash
   # Terminal 1 - frontend
   cd frontend
   npm start

   # Terminal 2 - backend
   php -S localhost:8080 -t backend
   ```
   By default the React app runs on `http://localhost:3000` and proxies requests to `http://localhost:8080/api/*`.

### Current features
- Create, edit, and delete listings (with Firebase image uploads).
- Bookmark listings and view them under the Bookmarks page.
- Moderator flag adds elevated UI controls (delete, badge in profile).
- Profile page supports avatar uploads and shows listing/message stats.

### Useful scripts
- `build.sh` – convenience script (if present) for building/deploying. Review before running.
- `frontend/src/firebase.js` – centralizes Firebase initialization; throws if required env vars are missing.

### Testing
No automated test harness is included yet. Recommended next steps:
- Add Jest/React Testing Library smoke tests for key pages.
- Add PHP unit/integration tests (e.g., Pest or PHPUnit) once Composer support is added.

### Known limitations
- Backend endpoints currently trust the `user_id` provided by the client; move to verified Firebase ID tokens before any production use.
- Styling relies heavily on inline styles, so shared theming/responsiveness is limited.
- There is no CI or lint/test automation configured out of the box.

### Contributing
1. Fork and create a feature branch.
2. Make sure ESLint/prettier (if configured) pass locally.
3. Put frontend changes under `frontend/`, backend API changes in `backend/api/`.
4. Include screenshots or testing notes in PR descriptions, especially for UX changes or new API endpoints.

### Support
Open an issue or contact the maintainers if you run into setup problems. Include logs, OS details, and steps to reproduce.
