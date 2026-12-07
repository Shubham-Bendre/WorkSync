import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Crown, Mail, Plus, Shield, UserRound, Users, X, Pencil, Trash2, RefreshCw } from "lucide-react";
import { useAuth } from "./AuthContext";
import {
  addTeamMember, createTeam, getTeamMembers, getTeams, getTasks,
  removeTeamMember, updateTeam, updateTeamMemberRole,
} from "./services/api";

const emptyTeam = { name: "", description: "" };
const roleLabel = { owner: "Owner", admin: "Admin", member: "Member" };

function initials(member) {
  const first = member.first_name?.[0] || member.username?.[0] || "U";
  const last = member.last_name?.[0] || "";
  return `${first}${last}`.toUpperCase();
}

export default function TeamsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [teams, setTeams] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [members, setMembers] = useState([]);
  const [teamTasks, setTeamTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(false);
  const [pageError, setPageError] = useState("");
  const [formError, setFormError] = useState("");
  const [showTeamForm, setShowTeamForm] = useState(false);
  const [teamForm, setTeamForm] = useState(emptyTeam);
  const [editingTeam, setEditingTeam] = useState(false);
  const [savingTeam, setSavingTeam] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [addingMember, setAddingMember] = useState(false);

  const selectedTeam = useMemo(() => teams.find((team) => team.id === selectedId) || null, [teams, selectedId]);
  const myRole = selectedTeam?.my_role || "member";
  const canManage = myRole === "owner" || myRole === "admin";
  const isOwner = myRole === "owner";

  async function loadTeams(preferredId = null) {
    setPageError("");
    try {
      const result = await getTeams();
      setTeams(result);
      const nextId = preferredId || (result.some((team) => team.id === selectedId) ? selectedId : result[0]?.id);
      setSelectedId(nextId || null);
    } catch (error) {
      setPageError(error.message || "Could not load teams.");
    } finally {
      setLoading(false);
    }
  }

  async function loadMembers(teamId) {
    if (!teamId) { setMembers([]); return; }
    setMembersLoading(true);
    try { setMembers(await getTeamMembers(teamId)); }
    catch (error) { setPageError(error.message || "Could not load team members."); }
    finally { setMembersLoading(false); }
  }

  useEffect(() => { loadTeams(); }, []);
  useEffect(() => {
    loadMembers(selectedId);
    if (selectedId) getTasks().then((items) => setTeamTasks(items.filter((task) => String(task.team_id) === String(selectedId)))).catch(() => setTeamTasks([]));
    else setTeamTasks([]);
  }, [selectedId]);

  function openCreateTeam() {
    setEditingTeam(false); setTeamForm(emptyTeam); setFormError(""); setShowTeamForm(true);
  }
  function openEditTeam() {
    if (!selectedTeam) return;
    setEditingTeam(true);
    setTeamForm({ name: selectedTeam.name, description: selectedTeam.description || "" });
    setFormError(""); setShowTeamForm(true);
  }

  async function saveTeam(event) {
    event.preventDefault(); setSavingTeam(true); setFormError("");
    try {
      const result = editingTeam
        ? await updateTeam(selectedTeam.id, teamForm)
        : await createTeam(teamForm);
      setShowTeamForm(false);
      await loadTeams(result.id);
    } catch (error) {
      const details = error.data || {};
      const first = Object.values(details).flat()[0];
      setFormError(typeof first === "string" ? first : error.message || "Could not save team.");
    } finally { setSavingTeam(false); }
  }

  async function handleAddMember(event) {
    event.preventDefault();
    if (!identifier.trim() || !selectedTeam) return;
    setAddingMember(true); setPageError("");
    try {
      await addTeamMember(selectedTeam.id, identifier.trim());
      setIdentifier("");
      await Promise.all([loadMembers(selectedTeam.id), loadTeams(selectedTeam.id)]);
    } catch (error) { setPageError(error.message || "Could not add member."); }
    finally { setAddingMember(false); }
  }

  async function changeRole(member, role) {
    setPageError("");
    try {
      await updateTeamMemberRole(selectedTeam.id, member.id, role);
      await Promise.all([loadMembers(selectedTeam.id), loadTeams(selectedTeam.id)]);
    } catch (error) { setPageError(error.message || "Could not update role."); }
  }

  async function handleRemove(member) {
    if (!window.confirm(`Remove ${member.username} from ${selectedTeam.name}?`)) return;
    setPageError("");
    try {
      await removeTeamMember(selectedTeam.id, member.id);
      await Promise.all([loadMembers(selectedTeam.id), loadTeams(selectedTeam.id)]);
    } catch (error) { setPageError(error.message || "Could not remove member."); }
  }

  return <div className="teams-page">
    <header className="projects-topbar">
      <Link to="/dashboard" className="brand"><span className="brand-mark">W</span>WorkSync</Link>
      <div className="projects-top-actions"><span>{user?.first_name || user?.username}</span><button className="btn btn-ghost" onClick={() => navigate("/dashboard")}><ArrowLeft size={15}/> Dashboard</button></div>
    </header>
    <main className="teams-content">
      <div className="projects-breadcrumb">Workspace <span>/</span> Teams</div>
      <div className="teams-title-row">
        <div><div className="eyebrow">COLLABORATE</div><h1>Teams</h1><p>Create teams, invite people and manage their access.</p></div>
        <button className="btn btn-primary" onClick={openCreateTeam}><Plus size={16}/> Create team</button>
      </div>
      {pageError && <div className="project-error" role="alert">{pageError}</div>}
      {loading ? <div className="teams-loading">Loading your teams…</div> : teams.length === 0 ? <div className="projects-empty"><div className="empty-project-icon"><Users size={25}/></div><h2>No teams yet</h2><p>Create a team to start collaborating with other WorkSync users.</p><button className="btn btn-primary" onClick={openCreateTeam}><Plus size={16}/> Create your first team</button></div> : <div className="teams-layout">
        <aside className="teams-list-panel">
          <div className="teams-list-heading"><b>Your teams</b><span>{teams.length}</span></div>
          {teams.map((team) => <button key={team.id} className={`team-select ${team.id === selectedId ? "selected" : ""}`} onClick={() => setSelectedId(team.id)}>
            <span className="team-select-icon"><Users size={17}/></span><span className="team-select-copy"><b>{team.name}</b><small>{team.member_count} {team.member_count === 1 ? "member" : "members"}</small></span><span className={`role-pill ${team.my_role}`}>{roleLabel[team.my_role]}</span>
          </button>)}
        </aside>
        <section className="team-detail-panel">
          {selectedTeam && <>
            <div className="team-detail-heading"><div className="team-detail-icon"><Users size={21}/></div><div className="team-detail-title"><h2>{selectedTeam.name}</h2><p>{selectedTeam.description || "No team description yet."}</p></div>{isOwner && <button className="btn btn-ghost" onClick={openEditTeam}><Pencil size={14}/> Edit team</button>}</div>
            <div className="team-summary-row"><span><Users size={15}/> {selectedTeam.member_count} members</span><span><Shield size={15}/> Your role: <b>{roleLabel[myRole]}</b></span></div>
            {canManage && <form className="add-member-form" onSubmit={handleAddMember}>
              <div><b>Add a team member</b><small>Enter their existing WorkSync username or email address.</small></div>
              <div className="add-member-controls"><div className="member-input-wrap"><Mail size={15}/><input value={identifier} onChange={(event) => setIdentifier(event.target.value)} placeholder="username or email@example.com" required/></div><button className="btn btn-primary" type="submit" disabled={addingMember || !identifier.trim()}>{addingMember ? "Adding…" : <><Plus size={15}/> Add member</>}</button></div>
            </form>}
            <div className="members-heading"><div><h3>Team members</h3><p>People who have access to this team.</p></div><button className="icon-btn" onClick={() => loadMembers(selectedTeam.id)} title="Refresh members"><RefreshCw size={16}/></button></div>
            {membersLoading ? <div className="teams-loading">Loading members…</div> : <div className="members-list">{members.map((member) => {
              const canEditRole = isOwner && member.role !== "owner";
              const canRemove = member.role !== "owner" && (isOwner || (myRole === "admin" && member.role === "member"));
              return <div className="member-row" key={member.id}>
                <div className="member-avatar">{initials(member)}</div><div className="member-identity"><b>{member.first_name || member.username}{member.last_name ? ` ${member.last_name}` : ""}{member.user === user?.id ? " (You)" : ""}</b><small>@{member.username}{member.email ? ` · ${member.email}` : ""}</small></div>
                <div className="member-progress"><div className="member-progress-label"><span>Task completion</span><b>{(() => { const assigned = teamTasks.filter((task) => String(task.assigned_to) === String(member.user)); const done = assigned.filter((task) => task.status === "done").length; return assigned.length ? Math.round(done / assigned.length * 100) : 0; })()}%</b></div><div className="member-progress-track"><i style={{ width: `${(() => { const assigned = teamTasks.filter((task) => String(task.assigned_to) === String(member.user)); return assigned.length ? Math.round(assigned.filter((task) => task.status === "done").length / assigned.length * 100) : 0; })()}%` }}/></div><small>{teamTasks.filter((task) => String(task.assigned_to) === String(member.user) && task.status === "done").length} of {teamTasks.filter((task) => String(task.assigned_to) === String(member.user)).length} tasks completed</small></div>
                <span className={`role-pill ${member.role}`}>{member.role === "owner" ? <Crown size={12}/> : member.role === "admin" ? <Shield size={12}/> : <UserRound size={12}/>} {roleLabel[member.role]}</span>
                {(canEditRole || canRemove) && <div className="member-actions">{canEditRole && <select aria-label={`Change ${member.username} role`} value={member.role} onChange={(event) => changeRole(member, event.target.value)}><option value="member">Member</option><option value="admin">Admin</option></select>}{canRemove && <button className="icon-btn danger-icon" title={`Remove ${member.username}`} onClick={() => handleRemove(member)}><Trash2 size={15}/></button>}</div>}
              </div>;
            })}</div>}
          </>}
        </section>
      </div>}
    </main>
    {showTeamForm && <div className="project-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowTeamForm(false); }}><form className="project-form" onSubmit={saveTeam}>
      <div className="project-form-heading"><div><h2>{editingTeam ? "Edit team" : "Create a team"}</h2><p>{editingTeam ? "Update your team details." : "Give your new team a name and purpose."}</p></div><button type="button" className="icon-btn" onClick={() => setShowTeamForm(false)} aria-label="Close"><X size={19}/></button></div>
      <label>Team name<input value={teamForm.name} onChange={(event) => setTeamForm((current) => ({ ...current, name: event.target.value }))} maxLength={120} placeholder="e.g. Product & Design" required/></label>
      <label>Description<textarea value={teamForm.description} onChange={(event) => setTeamForm((current) => ({ ...current, description: event.target.value }))} rows={3} placeholder="What does this team work on?"/></label>
      {formError && <div className="project-error" role="alert">{formError}</div>}
      <div className="project-form-actions"><button type="button" className="btn btn-ghost" onClick={() => setShowTeamForm(false)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={savingTeam}>{savingTeam ? "Saving…" : editingTeam ? "Save changes" : "Create team"}</button></div>
    </form></div>}
  </div>;
}
