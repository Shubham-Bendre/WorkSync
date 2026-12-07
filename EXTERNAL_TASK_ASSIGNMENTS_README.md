# WorkSync — Notifications and External Task Assignment

## What's included

- Dashboard notification bell navigates to Notifications and displays the unread count.
- Clicking a notification marks it as read and opens its linked page.
- A project/task manager can invite an existing WorkSync account to one task by username or email.
- The invite creates a `TaskAssignment` record. It does **not** create project/team membership.
- The invited user receives a notification and sees only the assigned task in Tasks.
- The invited user can accept or decline. Once accepted, they can update task status through the existing one-stage workflow.
- Project members and managers retain their existing access. External contributors do not gain access to the project list, other project tasks, project resources, or team membership.

## Apply the update

1. Back up your current project folder.
2. Extract this ZIP and copy/replace its `backend` and `frontend` source files into your existing project.
3. Preserve your existing `backend/db.sqlite3`, `.env`, `.venv`, `frontend/node_modules`, and HTTPS certificate/key files.
4. In the backend terminal:

```cmd
cd /d C:\Projects\WorkSync_React_Django_Phase1_build\backend
.venv\Scripts\activate.bat
python manage.py migrate
python manage.py check
python manage.py runserver 0.0.0.0:8000
```

5. In the frontend terminal:

```cmd
cd /d C:\Projects\WorkSync_React_Django_Phase1_build\frontend
set WORKSYNC_TLS_CERT=localhost.pem
set WORKSYNC_TLS_KEY=localhost-key.pem
npm run dev -- --host 0.0.0.0
```

## How to use external task assignment

1. Sign in as the project owner or task creator.
2. Open Tasks and find the task.
3. Click the person-plus icon on the task card.
4. Enter the contributor's existing WorkSync username or email.
5. The contributor signs in with their own account and opens Notifications.
6. They open the assignment notification, then accept or decline the task from the Tasks page.
7. After accepting, they can update the task status one workflow stage at a time.

## Important

- The external contributor must already have a WorkSync account.
- The person cannot be a current member of that project's team; existing project members should use the regular assignee field.
- This feature grants access to one task only, not the whole project.
- The migration adds a new table and does not reset or delete existing data.
- Source syntax was checked with Python `compileall`. A live Django migration/API test and Vite build could not be run in this environment because Django and the complete frontend dependencies were unavailable. Run the commands above and test with two accounts before deploying.
