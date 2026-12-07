import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, FolderKanban, Pencil, Plus, Trash2, Users, X } from "lucide-react";
import { useAuth } from "./AuthContext";
import { createProject, deleteProject, getProjects, getTeams, updateProject } from "./services/api";

const emptyForm = { name: "", description: "", status: "planning", start_date: "", deadline: "", team: "" };
const statusLabels = { planning: "Planning", active: "Active", on_hold: "On hold", completed: "Completed" };

function ProjectForm({ initial, teams, onSave, onCancel, saving, error }) {
  const [form, setForm] = useState({ ...emptyForm, ...(initial || {}), team: initial?.team ? String(initial.team) : "" });
  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const submit = (event) => { event.preventDefault(); onSave(form); };
  return <form className="project-form" onSubmit={submit}>
    <div className="project-form-heading"><div><h2>{initial?.id ? "Edit project" : "Create a project"}</h2><p>Give your project a name and set its timeline.</p></div><button type="button" className="icon-btn" onClick={onCancel} aria-label="Close"><X size={19}/></button></div>
    <label>Project name<input name="name" value={form.name} onChange={change} placeholder="e.g. Website redesign" maxLength={160} required/></label>
    <label>Description<textarea name="description" value={form.description} onChange={change} placeholder="What is this project about?" rows={3}/></label>
    <label>Team workspace<select name="team" value={form.team} onChange={change}><option value="">Personal project (not shared with a team)</option>{teams.map((team) => <option key={team.id} value={team.id}>{team.name} · {team.my_role}</option>)}</select><small className="project-field-hint">Linking a team lets its members view the project and collaborate on tasks.</small></label>
    <div className="project-form-grid">
      <label>Status<select name="status" value={form.status} onChange={change}><option value="planning">Planning</option><option value="active">Active</option><option value="on_hold">On hold</option><option value="completed">Completed</option></select></label>
      <label>Start date<input type="date" name="start_date" value={form.start_date || ""} onChange={change}/></label>
      <label>Deadline<input type="date" name="deadline" value={form.deadline || ""} onChange={change} min={form.start_date || undefined}/></label>
    </div>
    {error && <div className="project-error" role="alert">{error}</div>}
    <div className="project-form-actions"><button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : initial?.id ? "Save changes" : "Create project"}</button></div>
  </form>;
}

export default function ProjectsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const searchTerm = (searchParams.get("search") || "").trim().toLowerCase();
  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [pageError, setPageError] = useState("");

  async function loadProjects() {
    setPageError("");
    try { setProjects(await getProjects()); }
    catch (err) { setPageError(err.message || "Could not load projects."); }
    finally { setLoading(false); }
  }
  useEffect(() => {
    loadProjects();
    getTeams().then(setTeams).catch(() => setTeams([]));
  }, []);

  function openCreate() { setEditing(null); setError(""); setShowForm(true); }
  function openEdit(project) { setEditing(project); setError(""); setShowForm(true); }
  async function saveProject(values) {
    setSaving(true); setError("");
    const payload = { ...values, team: values.team ? Number(values.team) : null, start_date: values.start_date || null, deadline: values.deadline || null };
    try {
      if (editing) await updateProject(editing.id, payload);
      else await createProject(payload);
      setShowForm(false); setEditing(null); await loadProjects();
    } catch (err) {
      const details = err.data || {};
      const first = Object.values(details).flat()[0];
      setError(typeof first === "string" ? first : err.message || "Could not save project.");
    } finally { setSaving(false); }
  }
  async function removeProject(project) {
    if (!window.confirm(`Delete "${project.name}" and all of its tasks? This action cannot be undone.`)) return;
    try { await deleteProject(project.id); await loadProjects(); }
    catch (err) { setPageError(err.message || "Could not delete project."); }
  }
  const visibleProjects = searchTerm ? projects.filter(project => `${project.name} ${project.description || ""} ${project.team_name || ""}`.toLowerCase().includes(searchTerm)) : projects;
  const dateLabel = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "No deadline";

  return <div className="projects-page">
    <header className="projects-topbar"><Link to="/dashboard" className="brand"><span className="brand-mark">W</span>WorkSync</Link><div className="projects-top-actions"><span>{user?.first_name || user?.username}</span><button className="btn btn-ghost" onClick={() => navigate("/dashboard")}><ArrowLeft size={15}/> Dashboard</button></div></header>
    <main className="projects-content">
      <div className="projects-breadcrumb">Workspace <span>/</span> Projects</div>
      <div className="projects-title-row"><div><div className="eyebrow">YOUR WORKSPACE</div><h1>Projects</h1><p>Organise your work and keep every project moving.</p></div><button className="btn btn-primary" onClick={openCreate}><Plus size={17}/> New project</button></div>
      {pageError && <div className="project-error">{pageError}</div>}
      {loading ? <div className="projects-empty">Loading your projects…</div> : visibleProjects.length === 0 ? <div className="projects-empty"><div className="empty-project-icon"><FolderKanban size={25}/></div><h2>{searchTerm ? "No matching projects" : "No projects yet"}</h2><p>{searchTerm ? "Try another search term." : "Create your first project"} to start organising your team's work.</p><button className="btn btn-primary" onClick={openCreate}><Plus size={16}/> Create your first project</button></div> : <div className="projects-grid">{visibleProjects.map((project) => <article className="project-card" key={project.id}>
        <div className="project-card-top"><div className="project-card-icon"><FolderKanban size={19}/></div><span className={`project-status status-${project.status}`}>{statusLabels[project.status]}</span></div>
        <h2>{project.name}</h2><p className="project-description">{project.description || "No description added yet."}</p>
        <div className="project-card-meta"><span><CalendarDays size={14}/> {dateLabel(project.deadline)}</span><span><Users size={14}/> {project.team_name || "Personal project"}</span></div>
        <div className="project-card-actions">{project.can_manage ? <><button className="btn btn-ghost" onClick={() => openEdit(project)}><Pencil size={14}/> Edit</button><button className="btn btn-ghost danger-action" onClick={() => removeProject(project)}><Trash2 size={14}/> Delete</button></> : <span className="project-readonly-note">Shared with your team · Read only</span>}</div>
      </article>)}</div>}
    </main>
    {showForm && <div className="project-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}><ProjectForm key={editing?.id || "new"} initial={editing} teams={teams} onSave={saveProject} onCancel={() => setShowForm(false)} saving={saving} error={error}/></div>}
  </div>;
}
