# WorkSync

WorkSync is a team and project management web application built with **React**, **Django REST Framework**, and **SQLite**. This README explains how to set it up on another Windows, macOS, or Linux computer.

## 1. Features

- User registration, login, logout, and personal profile editing
- Personal workspace for each registered user
- Project creation, editing, listing, and deletion
- Team creation and member management
- Team roles: Owner, Admin, and Member
- Task creation, assignment, priorities, statuses, and due dates
- Optional resource URL attached directly to a task
- Dashboard search for projects and tasks
- SQLite database for local development

## 2. Technology stack

| Component | Technology |
|---|---|
| Frontend | React + Vite |
| Backend | Python + Django |
| API | Django REST Framework |
| Database | SQLite |
| Authentication | Django session authentication |
| Styling | CSS |

## 3. Requirements

Install these on the new computer:

- Python **3.12 or 3.13** (recommended)
- Node.js LTS and npm
- Git (only if cloning from GitHub)
- A code editor such as Visual Studio Code

Check the installations:

```bash
python --version
node --version
npm --version
```

On some systems, use `python3` instead of `python`.

## 4. Get the project

### Option A: Copy or download

1. Copy the complete WorkSync project folder to the new computer, or download and extract its ZIP.
2. Open the extracted project folder in Visual Studio Code.

### Option B: Clone from GitHub

```bash
git clone https://github.com/Shubham-Bendre/WorkSync.git
cd WorkSync
```

Replace `https://github.com/Shubham-Bendre/WorkSync.git` with the actual repository URL.

The project has separate `frontend` and `backend` folders. The backend should contain `manage.py` and `requirements.txt`; the frontend should contain `package.json`.

## 5. Set up the backend

Open a terminal in the project root and enter the backend folder:

```bash
cd backend
```

### Windows PowerShell

Create a virtual environment:

```powershell
py -3.12 -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation in the current terminal session:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

For Windows Command Prompt, use:

```cmd
.venv\Scripts\activate.bat
```

### macOS / Linux

```bash
python3 -m venv .venv
source .venv/bin/activate
```

### Install dependencies

With the virtual environment activated:

```bash
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### Prepare the database

```bash
python manage.py migrate
```

This applies the project's database migrations to the local SQLite database.

Optional: create a Django administrator account:

```bash
python manage.py createsuperuser
```

Follow the prompts.

### Start Django

```bash
python manage.py runserver
```

The backend normally runs at `http://127.0.0.1:8000/`. Keep this terminal open.

## 6. Set up the frontend

Open a **second terminal**. From the project root, enter the frontend folder:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Vite prints the frontend address in the terminal. It is commonly `http://localhost:5173/`. Open the exact address printed by Vite in your browser. Keep this terminal open too.

## 7. Run the complete application

Both servers must run at the same time:

| Service | Command | Usual address |
|---|---|---|
| Django backend | `python manage.py runserver` | `http://127.0.0.1:8000/` |
| React frontend | `npm run dev` | `http://localhost:5173/` |

1. Start Django in the backend terminal.
2. Start Vite in the frontend terminal.
3. Open the Vite URL in your browser.
4. Register a new account or log in.
5. Create a team, project, and tasks to explore the application.

**Important:** Use the frontend Vite URL in your browser. Django provides the API consumed by React.

## 8. Database and existing data

The local SQLite database is normally stored at:

```text
backend/db.sqlite3
```

- If you transfer the project with `db.sqlite3`, its existing development data may also be transferred.
- If the database file is absent, run `python manage.py migrate` to create the database structure.
- Do not delete `db.sqlite3` if you need to preserve existing users, teams, projects, and tasks.
- Do not publish a database containing real or sensitive user information.
- Migration files must be included when sharing the source code.

## 9. Common problems

### `python` is not recognised

On Windows, try:

```powershell
py --version
```

If it works, use `py` instead of `python`, or install Python and enable the PATH option.

### `pip` is not recognised

Use:

```bash
python -m pip install -r requirements.txt
```

### `npm` is not recognised

Install Node.js LTS, reopen the terminal, and check:

```bash
node --version
npm --version
```

### `ModuleNotFoundError` when starting Django

Make sure the virtual environment is activated and install the backend dependencies:

```bash
pip install -r requirements.txt
```

Also make sure the terminal is in the `backend` folder when running `manage.py`.

### Missing database tables

From the `backend` folder, run:

```bash
python manage.py migrate
```

### Frontend cannot connect to the backend

- Confirm Django is running at `http://127.0.0.1:8000/`.
- Confirm Vite is running at the URL shown in its terminal.
- Check the API base URL in the frontend and the CORS/CSRF settings in Django.
- Open the frontend URL, then inspect the browser console and Django terminal for errors.

Do not change API, CORS, or CSRF settings randomly; the configured frontend origin and backend address must match.

### Login or CSRF errors

- Open the frontend using the configured Vite address.
- Refresh the page and try again.
- Check that the frontend API client sends session credentials and the CSRF token.
- Check that Django allows the frontend origin in its CORS and CSRF trusted-origin settings.

### A port is already in use

Run Django on another port:

```bash
python manage.py runserver 8001
```

If you change the backend port, update the frontend API base URL to match. If Vite chooses another port, open the URL printed in its terminal.

## 10. Useful commands

Run these from `backend` with the virtual environment activated:

```bash
# Apply migrations
python manage.py migrate

# Create migrations after changing models
python manage.py makemigrations

# Run Django tests
python manage.py test

# Create an admin account
python manage.py createsuperuser

# Start Django
python manage.py runserver
```

Run these from `frontend`:

```bash
# Install frontend dependencies
npm install

# Start the frontend
npm run dev

# Build the frontend for production
npm run build
```

## 11. Before sharing the project

- Include the source code, migration files, `requirements.txt`, and `package.json`.
- Do not include `.venv/` or `node_modules/`; they can be recreated on the new computer.
- Include `db.sqlite3` only if you intentionally want to transfer development data and it contains no sensitive information.
- Never share secret keys, passwords, API tokens, or private user data.
- Test the setup on a clean computer before your demonstration or submission.

## 12. Quick-start checklist

- [ ] Install Python 3.12/3.13 and Node.js LTS.
- [ ] Copy or clone the WorkSync project.
- [ ] Open a terminal in `backend`.
- [ ] Create and activate the Python virtual environment.
- [ ] Run `pip install -r requirements.txt`.
- [ ] Run `python manage.py migrate`.
- [ ] Start Django with `python manage.py runserver`.
- [ ] Open a second terminal in `frontend`.
- [ ] Run `npm install`.
- [ ] Start React with `npm run dev`.
- [ ] Open the Vite URL and register or log in.

---

**WorkSync — Organise teams, manage projects, and keep tasks moving.**

## 13. Security hardening and production configuration

WorkSync now uses Django/DRF's parameterized ORM query path (avoid raw SQL and string-built query fragments), session authentication, CSRF protection, authenticated-by-default API permissions, JSON-only API responses, and DRF request throttling. Anonymous API traffic is limited to 60 requests/minute and authenticated users to 300 requests/minute; login attempts are limited to 5/minute and registration to 3/hour. These application throttles are an abuse-control layer, not a substitute for edge-level DDoS protection.

For production, configure the following environment variables before starting Django:

- `DJANGO_SECRET_KEY`: a unique, high-entropy secret; never commit it.
- `DJANGO_DEBUG=false`
- `DJANGO_ALLOWED_HOSTS`: comma-separated production hostnames.
- `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`: exact HTTPS frontend origins only.
- `SECURE_SSL_REDIRECT=true` when TLS is terminated/configured correctly at the deployment edge.
- `SECURE_HSTS_SECONDS=31536000` only after HTTPS is fully working.

Production mode enables secure session/CSRF cookies and HSTS defaults. Keep the session cookie HttpOnly; the frontend reads the CSRF cookie to send the CSRF header. Use HTTPS everywhere, a production database, a shared cache-backed rate-limit store (for multi-worker deployments), and reverse-proxy/WAF limits for volumetric attacks. Rotate any credentials that may have been committed or shared. Run `python manage.py check --deploy` in the production environment and resolve all warnings before release.

React escapes rendered text by default; continue avoiding `dangerouslySetInnerHTML` for user-generated content. Keep state-changing requests behind CSRF validation and authorization checks. Django ORM filters/updates are parameterized; do not concatenate user input into raw SQL.


---

## Group video meetings (local testing)

This build adds an initial group-meeting feature using WebRTC for media and Django Channels for signaling.

### What is included
- Create a meeting under a team you belong to.
- Join active meetings from the Meetings page.
- Session-authenticated WebSocket signaling.
- Browser camera and microphone preview.
- Small-group peer-to-peer WebRTC mesh calling.
- Mute/unmute microphone, camera on/off, leave meeting and host end-meeting controls.
- Meeting and participant records in SQLite.

### Important limitations of this first version
- This is an early LAN-testing implementation, not a production conferencing service.
- Mesh WebRTC sends a separate media connection to every participant. Keep tests to a small group (2–4 participants); larger meetings should use an SFU such as LiveKit.
- The development channel layer is in-memory and intended for one ASGI server process.
- A public STUN server is configured for connection discovery. A TURN relay is not included yet, so restrictive networks may fail to connect.
- Browsers require a secure context for camera/microphone access. `http://localhost` is permitted, but a second PC opening `http://192.168.x.x` generally cannot use its camera. Use HTTPS for the Vite LAN address.
- The host PC must remain on and both PCs must be able to reach it on the same Wi-Fi.

### Install and run

Backend (PowerShell terminal 1):

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver 0.0.0.0:8000
```

Frontend (PowerShell terminal 2):

```powershell
cd frontend
npm install
npm run dev -- --host 0.0.0.0
```

For a single-PC smoke test, open `http://localhost:5173`, sign in, create a team, open **Meetings**, and start a meeting. Open another browser profile on the same PC and sign in as another member of that team to test joining. A second user account must be a member of the meeting's team.

### Two-PC same-Wi-Fi test (HTTPS required for camera)

1. On the host PC, find its Wi-Fi IPv4 address with `ipconfig` (example: `192.168.1.10`).
2. Install `mkcert` on the host and run `mkcert -install`.
3. From the frontend folder, create a certificate for the host IP (replace the example IP):

```powershell
mkdir certs
mkcert -key-file certs/worksync-key.pem -cert-file certs/worksync.pem localhost 127.0.0.1 192.168.1.10
```

4. In the same frontend terminal, set the certificate paths before starting Vite:

```powershell
$env:WORKSYNC_TLS_CERT="certs/worksync.pem"
$env:WORKSYNC_TLS_KEY="certs/worksync-key.pem"
npm run dev -- --host 0.0.0.0
```

5. On the host PC, set the Django host and CSRF settings in that backend terminal before running Django. Replace the IP:

```powershell
$env:DJANGO_ALLOWED_HOSTS="localhost,127.0.0.1,192.168.1.10"
$env:CSRF_TRUSTED_ORIGINS="https://localhost:5173,https://127.0.0.1:5173,https://192.168.1.10:5173"
python manage.py runserver 0.0.0.0:8000
```

6. Allow the host PC's private-network firewall access for ports 5173 and 8000 (Vite proxies API and WebSocket traffic to Django).
7. The second PC must trust the mkcert root CA certificate generated on the host. Find the CA folder with `mkcert -CAROOT`; securely transfer `rootCA.pem` to the second PC and import it into **Trusted Root Certification Authorities** for the current user. Never share `rootCA-key.pem`.
8. On the second PC, open `https://192.168.1.10:5173`, sign in with a user account that belongs to the same team, open **Meetings**, and join the active room.

If the WebSocket fails, verify the host IP is in `DJANGO_ALLOWED_HOSTS`, both PCs are on the same Wi-Fi, Windows Firewall permits the host, and the Vite `/ws` proxy is running. Keep one Django server process running because this build uses an in-memory channel layer.

### Migration note

After replacing the project files, run:

```powershell
python manage.py migrate
```

This applies the new `meetings` app migration. It does not require deleting or resetting `db.sqlite3`.


## WorkSync task/resource/activity improvements

- A task Resource URL is automatically mirrored into the Resources section and linked to its task and project. Editing or clearing the URL on the task updates/removes the mirrored entry. Existing task resource URLs are backfilled by migration.
- Task status changes must follow the workflow one stage at a time: To Do → In Progress → In Review → Completed. No resource attachment is required to advance a task. Moving one adjacent stage backward is allowed. The API enforces this rule, not just the UI.
- Dashboard Recent activity now loads actual activity records from the API rather than sample/demo entries. Project, task and resource actions are recorded with the acting user.

After replacing the source files, run `python manage.py migrate` from the backend directory. Keep your existing `db.sqlite3` and `.env` files.
