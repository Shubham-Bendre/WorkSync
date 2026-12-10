# WorkSync — Project Connections & Selective Sharing

## What this feature does

- Connects two existing projects without moving, combining, or copying their records.
- Keeps each project's tasks and resources private by default.
- Lets an authorized user explicitly share individual tasks and resources with the connected project.
- Lets a user revoke an individual share later.
- Shared tasks/resources remain stored against their original project. The target project receives access through a separate share record.

## Permission rules

- A project owner or team owner/admin can connect two projects. The caller must have management rights on both projects.
- A task creator or source-project owner/admin can share or revoke a task share.
- A resource creator or source-project owner/admin can share or revoke a resource share.
- Members of the target project can view explicitly shared tasks and resources.
- Sharing does not transfer ownership or grant edit/delete permission. Existing task assignee status-update permissions continue to apply.
- Backend permission checks are authoritative; hiding a UI control is not used as a security boundary.

## Database tables

- `projects_projectconnection`: canonical pair of connected projects; the pair is stored once and treated as two-way.
- `projects_taskshare`: one task shared with one target project.
- `projects_resourceshare`: one resource shared with one target project.

Unique constraints prevent duplicate project links and duplicate item-to-project shares. Existing project/task/resource rows are not migrated or deleted.

## API

- `POST /api/projects/<project_id>/merge/` with `{ "target_project_id": 12 }` — connect projects.
- `GET /api/projects/<project_id>/shares/` — list shares originating from a project.
- `POST /api/projects/<project_id>/shares/` with `{ "target_project_id": 12, "item_type": "task", "item_id": 34 }` — share a task. Use `item_type: "resource"` for a resource.
- `DELETE /api/projects/<project_id>/shares/task/<share_id>/` — revoke a task share.
- `DELETE /api/projects/<project_id>/shares/resource/<share_id>/` — revoke a resource share.

## Apply the migration

From the backend directory:

```bash
python manage.py migrate
```

The migration is `projects.0003_project_selective_sharing`.
