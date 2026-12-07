import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, CircleAlert, ClipboardList, ExternalLink, Filter, ListTodo, Pencil, Plus, Search, Trash2, X, UserPlus, Check, XCircle } from "lucide-react";
import { useAuth } from "./AuthContext";
import { createTask, deleteTask, getProjects, getTasks, getTeamMembers, updateTask, assignExternalTask, respondExternalTaskAssignment } from "./services/api";

const statuses = [
  { value: "todo", label: "To Do" },
  { value: "in_progress", label: "In Progress" },
  { value: "review", label: "In Review" },
  { value: "done", label: "Completed" },
];
const priorities = ["low", "medium", "high", "urgent"];
const priorityLabel = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };
const todayDateInput = () => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`; };

const blankTask = { title: "", description: "", project: "", assigned_to: "", priority: "medium", status: "todo", due_date: "", resource_url: "" };

function dateLabel(value) {
  if (!value) return "No due date";
  return new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}
function initials(name) {
  return (name || "U").split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function TaskForm({ initial, projects, members, membersLoading, onProjectChange, onSave, onCancel, saving, error, canManage }) {
  const [form, setForm] = useState({ ...blankTask, ...(initial || {}), project: String(initial?.project || ""), assigned_to: initial?.assigned_to ? String(initial.assigned_to) : "" });
  const selectedProject = projects.find((project) => String(project.id) === String(form.project));
  const currentStatusIndex = statuses.findIndex((item) => item.value === (initial?.status || "todo"));
  const allowedStatuses = initial?.id ? statuses.filter((item, index) => Math.abs(index - currentStatusIndex) <= 1) : statuses.filter((item) => item.value === "todo");
  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = (event) => { event.preventDefault(); onSave(canManage ? form : { status: form.status }); };

  return <form className="task-form" onSubmit={submit}>
    <div className="project-form-heading"><div><h2>{initial?.id ? (canManage ? "Edit task" : "Update task status") : "Create a task"}</h2><p>{canManage ? "Give the task an owner, priority and deadline." : "As the assignee, you can update the task status."}</p></div><button type="button" className="icon-btn" onClick={onCancel} aria-label="Close"><X size={19}/></button></div>
    <label>Task title<input name="title" value={form.title} onChange={change} placeholder="e.g. Build the task board API" maxLength={180} required disabled={!canManage}/></label>
    <label>Description<textarea name="description" value={form.description || ""} onChange={change} placeholder="Add task details or acceptance criteria" rows={3} disabled={!canManage}/></label>
    <label>Resource URL<input type="url" name="resource_url" value={form.resource_url || ""} onChange={change} placeholder="https://github.com/... or https://figma.com/..." disabled={!canManage}/><small className="task-form-hint">Direct link to the repository, design, document, tool or reference used for this task.</small></label>
    <div className="task-form-grid">
      <label>Project<select name="project" value={form.project} onChange={(event) => { setForm((current) => ({ ...current, project: event.target.value, assigned_to: "" })); onProjectChange?.(event.target.value); }} required disabled={!canManage}><option value="">Select project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
      <label>Assignee<select name="assigned_to" value={form.assigned_to} onChange={change} disabled={!canManage || !selectedProject}><option value="">Unassigned</option>{selectedProject && !selectedProject.team && <option value={selectedProject.owner}>Project owner — {selectedProject.owner_username}</option>}{members.map((member) => <option key={member.user} value={member.user}>{member.first_name || member.last_name ? `${member.first_name || ""} ${member.last_name || ""}`.trim() : member.username} (@{member.username})</option>)}</select></label>
      <label>Priority<select name="priority" value={form.priority} onChange={change} disabled={!canManage}>{priorities.map((priority) => <option key={priority} value={priority}>{priorityLabel[priority]}</option>)}</select></label>
      <label>Status<select name="status" value={form.status} onChange={change}>{allowedStatuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select></label>
      <label>Due date<input type="date" name="due_date" value={form.due_date || ""} min={todayDateInput()} onChange={change} disabled={!canManage}/></label>
    </div>
    {selectedProject && !selectedProject.team && canManage && <p className="task-form-hint">This is a personal project. Link it to a team in Projects to assign tasks to other team members.</p>}
    {membersLoading && <p className="task-form-hint">Loading team members…</p>}
    {error && <div className="project-error" role="alert">{error}</div>}
    <div className="project-form-actions"><button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : initial?.id ? "Save changes" : "Create task"}</button></div>
  </form>;
}

export default function TasksPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [assigneeOptions, setAssigneeOptions] = useState([]);
  const [selectedProject, setSelectedProject] = useState("all");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [mineOnly, setMineOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(false);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formProjectId, setFormProjectId] = useState("");
  const [saving, setSaving] = useState(false);

  const projectForForm = useMemo(() => projects.find((project) => String(project.id) === String(formProjectId)) || null, [projects, formProjectId]);

  async function loadProjects() {
    try { setProjects(await getProjects()); }
    catch (error) { setPageError(error.message || "Could not load projects."); }
  }
  async function loadTasks() {
    setPageError("");
    try {
      const filters = {};
      if (selectedProject !== "all") filters.project = selectedProject;
      if (statusFilter !== "all") filters.status = statusFilter;
      if (priorityFilter !== "all") filters.priority = priorityFilter;
      if (assigneeFilter !== "all") filters.assignee = assigneeFilter;
      if (overdueOnly) filters.overdue = "1";
      if (mineOnly) filters.mine = "1";
      if (search.trim()) filters.search = search.trim();
      setTasks(await getTasks(filters));
    } catch (error) { setPageError(error.message || "Could not load tasks."); }
    finally { setLoading(false); }
  }
  useEffect(() => { loadProjects(); }, []);
  useEffect(() => { const value = search.trim(); if (value) setSearchParams({ search: value }, { replace: true }); else if (searchParams.has("search")) setSearchParams({}, { replace: true }); }, [search]);
  useEffect(() => { loadTasks(); }, [selectedProject, statusFilter, priorityFilter, assigneeFilter, overdueOnly, mineOnly, search]);
  useEffect(() => {
    let active = true;
    async function loadAssigneeOptions() {
      const options = new Map();
      projects.forEach((project) => {
        if (project.owner) options.set(String(project.owner), { id: project.owner, label: project.owner_username || "Project owner" });
      });
      const teamIds = [...new Set(projects.map((project) => project.team).filter(Boolean))];
      try {
        const lists = await Promise.all(teamIds.map((teamId) => getTeamMembers(teamId)));
        lists.flat().forEach((member) => {
          const name = `${member.first_name || ""} ${member.last_name || ""}`.trim() || member.username;
          options.set(String(member.user), { id: member.user, label: `${name} (@${member.username})` });
        });
      } catch { /* The project list remains usable if an assignee list cannot be refreshed. */ }
      if (active) setAssigneeOptions([...options.values()].sort((a, b) => a.label.localeCompare(b.label)));
    }
    if (projects.length) loadAssigneeOptions();
    else setAssigneeOptions([]);
    return () => { active = false; };
  }, [projects]);
  useEffect(() => {
    let active = true;
    async function loadAssignees() {
      setMembers([]);
      setMembersLoading(false);
      if (!projectForForm?.team) return;
      setMembersLoading(true);
      try { const result = await getTeamMembers(projectForForm.team); if (active) setMembers(result); }
      catch (error) { if (active) setFormError(error.message || "Could not load team members."); }
      finally { if (active) setMembersLoading(false); }
    }
    loadAssignees();
    return () => { active = false; };
  }, [projectForForm?.team]);

  function openCreate() {
    setEditing(null); setFormError("");
    const preferred = selectedProject !== "all" ? selectedProject : (projects[0]?.id ? String(projects[0].id) : "");
    setFormProjectId(preferred);
    setShowForm(true);
  }
  function openEdit(task) {
    setEditing(task); setFormProjectId(String(task.project)); setFormError(""); setShowForm(true);
  }
  async function saveTask(values) {
    setSaving(true); setFormError("");
    const payload = editing && !editing.can_manage ? { status: values.status } : {
      ...values,
      project: Number(values.project),
      assigned_to: values.assigned_to ? Number(values.assigned_to) : null,
      due_date: values.due_date || null,
    };
    try {
      if (editing) await updateTask(editing.id, payload);
      else await createTask(payload);
      setShowForm(false); setEditing(null); await loadTasks();
    } catch (error) {
      const details = error.data || {};
      const first = Object.values(details).flat()[0];
      setFormError(typeof first === "string" ? first : error.message || "Could not save task.");
    } finally { setSaving(false); }
  }
  async function removeTask(task) {
    if (!window.confirm(`Delete task "${task.title}"?`)) return;
    try { await deleteTask(task.id); await loadTasks(); }
    catch (error) { setPageError(error.message || "Could not delete task."); }
  }
  async function quickStatus(task, status) {
    try { await updateTask(task.id, { status }); await loadTasks(); }
    catch (error) { setPageError(error.message || "Could not update task status."); }
  }

  async function inviteExternal(task) {
    const identifier = window.prompt("Enter the WorkSync username or email of the external contributor:");
    if (!identifier?.trim()) return;
    try { await assignExternalTask(task.id, identifier.trim()); await loadTasks(); }
    catch (error) { window.alert(error.message || "Could not assign this task."); }
  }
  async function respondToExternal(assignmentId, decision) {
    try { await respondExternalTaskAssignment(assignmentId, decision); await loadTasks(); }
    catch (error) { setPageError(error.message || "Could not respond to the assignment."); }
  }

  const columns = statuses.map((status) => ({ ...status, tasks: tasks.filter((task) => task.status === status.value) }));
  const formMembers = projectForForm?.team ? members : [];

  return <div className="tasks-page">
    <header className="projects-topbar"><Link to="/dashboard" className="brand"><span className="brand-mark">W</span>WorkSync</Link><div className="projects-top-actions"><span>{user?.first_name || user?.username}</span><button className="btn btn-ghost" onClick={() => navigate("/dashboard")}><ArrowLeft size={15}/> Dashboard</button></div></header>
    <main className="tasks-content">
      <div className="projects-breadcrumb">Workspace <span>/</span> Tasks</div>
      <div className="tasks-title-row"><div><div className="eyebrow">PLAN & EXECUTE</div><h1>Tasks</h1><p>Keep ownership, priorities and deadlines clear.</p></div><button className="btn btn-primary" onClick={openCreate} disabled={!projects.length}><Plus size={17}/> New task</button></div>
      {pageError && <div className="project-error" role="alert">{pageError}</div>}
      <div className="tasks-toolbar">
        <label className="tasks-search"><Search size={16}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks…"/></label>
        <label className="task-filter"><Filter size={14}/><select value={selectedProject} onChange={(event) => setSelectedProject(event.target.value)}><option value="all">All projects</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>
        <label className="task-filter"><select value={assigneeFilter} onChange={(event) => setAssigneeFilter(event.target.value)}><option value="all">All assignees</option>{assigneeOptions.map((assignee) => <option key={assignee.id} value={assignee.id}>{assignee.label}</option>)}</select></label>
        <label className="task-filter"><select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}><option value="all">All priorities</option>{priorities.map((priority) => <option key={priority} value={priority}>{priorityLabel[priority]}</option>)}</select></label>
        <label className="task-mine-filter"><input type="checkbox" checked={mineOnly} onChange={(event) => setMineOnly(event.target.checked)}/> Assigned to me</label>
        <label className="task-mine-filter"><input type="checkbox" checked={overdueOnly} onChange={(event) => setOverdueOnly(event.target.checked)}/> Overdue only</label>
      </div>
      <div className="task-board-heading"><div><b>{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</b><span> · {selectedProject === "all" ? "Across your projects" : projects.find((project) => String(project.id) === String(selectedProject))?.name}</span></div><label>Status <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option value="all">All statuses</option>{statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select></label></div>
      {loading ? <div className="tasks-empty">Loading tasks…</div> : projects.length === 0 && tasks.length === 0 ? <div className="tasks-empty"><ClipboardList size={30}/><h2>Create a project first</h2><p>Tasks belong to projects. Create a project before adding tasks.</p><Link className="btn btn-primary" to="/projects">Go to Projects</Link></div> : tasks.length === 0 ? <div className="tasks-empty"><ListTodo size={30}/><h2>No tasks found</h2><p>Create a task or adjust your filters to see work here.</p><button className="btn btn-primary" onClick={openCreate}><Plus size={16}/> Create your first task</button></div> : <div className="task-board">{columns.map((column) => <section className="task-column" key={column.value}><div className="task-column-heading"><span className={`task-column-dot ${column.value}`}/><h2>{column.label}</h2><span className="task-column-count">{column.tasks.length}</span></div><div className="task-column-list">{column.tasks.map((task) => <article className={`task-card ${task.is_overdue ? "overdue" : ""}`} key={task.id}>
        <div className="task-card-top"><span className={`priority-chip ${task.priority}`}>{priorityLabel[task.priority]}</span><div className="task-card-actions">{(task.can_manage || task.can_update_status) && <button className="icon-btn" title="Edit task" onClick={() => openEdit(task)}><Pencil size={14}/></button>}{task.can_manage && <button className="icon-btn" title="Assign an external contributor (task-only access)" onClick={() => inviteExternal(task)}><UserPlus size={14}/></button>}{task.can_manage && <button className="icon-btn danger-action" title="Delete task" onClick={() => removeTask(task)}><Trash2 size={14}/></button>}</div></div>
        <h3>{task.title}</h3>{task.description && <p>{task.description}</p>}
        <div className="task-card-project">{task.project_name}</div>
        {task.external_assignments?.length>0&&<div className="task-external-list"><small>External contributors</small>{task.external_assignments.map(a=><span key={a.id}>{a.name} · {a.status}</span>)}</div>}
        {task.my_external_assignment?.status==="pending"&&<div className="task-external-response"><span>You've been invited to this task only.</span><button className="btn btn-primary" onClick={()=>respondToExternal(task.my_external_assignment.id,"accepted")}><Check size={14}/> Accept</button><button className="btn btn-ghost" onClick={()=>respondToExternal(task.my_external_assignment.id,"rejected")}><XCircle size={14}/> Decline</button></div>}
        {task.my_external_assignment?.status==="accepted"&&<small className="task-external-accepted">External task assignment accepted</small>}
        {task.resource_url && <a className="task-resource-link" href={task.resource_url} target="_blank" rel="noopener noreferrer"><ExternalLink size={13}/> Open task resource</a>}
        <div className="task-card-footer"><span className={task.is_overdue ? "task-due overdue-text" : "task-due"}>{task.is_overdue ? <CircleAlert size={13}/> : <CalendarDays size={13}/>} {dateLabel(task.due_date)}</span><span className="task-assignee" title={task.assigned_to_name || "Unassigned"}><i>{initials(task.assigned_to_name || task.assigned_to_username || "Unassigned")}</i>{task.assigned_to_username || "Unassigned"}</span></div>
        {task.can_update_status && <label className="task-quick-status">Update status <select value={task.status} onChange={(event) => quickStatus(task, event.target.value)}>{statuses.filter((status) => Math.abs(statuses.findIndex((item) => item.value === status.value) - statuses.findIndex((item) => item.value === task.status)) <= 1).map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}</select></label>}
      </article>)}</div></section>)}</div>}
    </main>
    {showForm && <div className="project-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}><TaskForm key={editing?.id || "new-task"} initial={editing || { project: formProjectId }} projects={projects} members={formMembers} membersLoading={membersLoading} onProjectChange={setFormProjectId} onSave={saveTask} onCancel={() => setShowForm(false)} saving={saving} error={formError} canManage={!editing || editing.can_manage}/></div>}
  </div>;
}
