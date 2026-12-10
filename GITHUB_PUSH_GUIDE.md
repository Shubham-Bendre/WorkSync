# Push WorkSync updates to GitHub

Repository: https://github.com/Shubham-Bendre/WorkSync

## Recommended: push from an existing clone

Open CMD in your existing local WorkSync project folder.

1. Check that this is the correct repository:

```cmd
git status
git remote -v
```

2. If `origin` is missing, add it:

```cmd
git remote add origin https://github.com/Shubham-Bendre/WorkSync.git
```

If `origin` already exists but points somewhere else, update it:

```cmd
git remote set-url origin https://github.com/Shubham-Bendre/WorkSync.git
```

3. Check the current branch:

```cmd
git branch --show-current
```

4. Stage and review the changes:

```cmd
git add .
git status
```

Make sure the staged list does NOT contain `.venv`, `node_modules`, `.env` files,
`*.sqlite3`, `*.pem`, or private keys. The project's `.gitignore` is configured
to exclude these common local files.

5. Commit and push (replace `main` if your repository uses another branch):

```cmd
git commit -m "Update WorkSync features and UI"
git push -u origin main
```

If Git says the remote contains commits you do not have, do not force-push.
Run `git pull --rebase origin main`, resolve any conflicts, then push again.

## If you are using this ZIP and it is not already a Git clone

Do NOT run `git init` in a folder that already contains a `.git` directory.

1. Clone the GitHub repository:

```cmd
cd /d C:\Projects
git clone https://github.com/Shubham-Bendre/WorkSync.git
```

2. Extract this ZIP to a separate temporary folder.
3. Copy the extracted project files into the cloned `WorkSync` folder, overwriting
   matching source files. Do not copy a `.git` folder, virtual environment,
   `node_modules`, database, or local certificate files.
4. Open CMD in the cloned repository folder and run:

```cmd
git status
git add .
git status
git commit -m "Update WorkSync features and UI"
git push origin main
```

If your default branch is not `main`, use the branch shown by:

```cmd
git branch --show-current
```

## Notes

- This source ZIP intentionally excludes `.git`, Python virtual environments,
  `node_modules`, local SQLite databases, `.env` files, build output, and local
  HTTPS certificate/key files.
- Your database contents are not included. Keep a separate backup of
  `backend\db.sqlite3` if you need to preserve local development data.
- Never commit private keys, passwords, API tokens, or production secrets.
- For HTTPS LAN development, generate your own local mkcert certificate on
  the machine that will run the app. Do not upload or share the private key.
