import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Mail, Pencil, Save, UserRound, X } from "lucide-react";
import { useAuth } from "./AuthContext";

export default function ProfilePage() {
  const { user, updateUserProfile } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ first_name: user?.first_name || "", last_name: user?.last_name || "", email: user?.email || "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const initials = `${user?.first_name?.[0] || user?.username?.[0] || "U"}${user?.last_name?.[0] || ""}`.toUpperCase();
  function change(e) { setForm(current => ({ ...current, [e.target.name]: e.target.value })); }
  async function submit(e) {
    e.preventDefault(); setSaving(true); setError(""); setSuccess("");
    try { await updateUserProfile(form); setEditing(false); setSuccess("Your profile has been updated."); }
    catch (err) { const first = Object.values(err.data || {}).flat()[0]; setError(typeof first === "string" ? first : err.message || "Could not update profile."); }
    finally { setSaving(false); }
  }
  return <div className="phase6-page profile-page"><header className="projects-topbar"><Link to="/dashboard" className="brand"><span className="brand-mark">W</span>WorkSync</Link><div className="projects-top-actions"><span>{user?.first_name || user?.username}</span><button className="btn btn-ghost" onClick={() => navigate("/dashboard")}><ArrowLeft size={15}/> Dashboard</button></div></header>
    <main className="phase6-content"><div className="projects-breadcrumb">Workspace <span>/</span> My Profile</div><div className="phase6-heading"><div><div className="eyebrow">ACCOUNT SETTINGS</div><h1>My Profile</h1><p>View and manage your personal account information.</p></div>{!editing && <button className="btn btn-primary" onClick={() => { setForm({ first_name:user?.first_name||"", last_name:user?.last_name||"", email:user?.email||"" }); setEditing(true); setSuccess(""); }}><Pencil size={15}/> Edit profile</button>}</div>
      <section className="profile-card"><div className="profile-hero"><div className="profile-large-avatar">{initials}</div><div><h2>{user?.first_name || user?.last_name ? `${user.first_name || ""} ${user.last_name || ""}`.trim() : user?.username}</h2><p>@{user?.username}</p></div></div>
      {success && <div className="profile-success">{success}</div>}{error && <div className="project-error">{error}</div>}
      {editing ? <form className="profile-form" onSubmit={submit}><div className="profile-fields"><label>First name<input name="first_name" value={form.first_name} onChange={change} maxLength={150}/></label><label>Last name<input name="last_name" value={form.last_name} onChange={change} maxLength={150}/></label><label>Email address<input type="email" name="email" value={form.email} onChange={change} required/></label><label>Username<input value={user?.username || ""} disabled/><small>Username cannot be changed here.</small></label></div><div className="project-form-actions"><button type="button" className="btn btn-ghost" onClick={() => { setEditing(false); setError(""); }}><X size={15}/> Cancel</button><button className="btn btn-primary" disabled={saving}><Save size={15}/>{saving ? "Saving…" : "Save changes"}</button></div></form> : <div className="profile-details"><div><span><UserRound size={15}/> Full name</span><b>{user?.first_name || user?.last_name ? `${user.first_name || ""} ${user.last_name || ""}`.trim() : "Not provided"}</b></div><div><span><Mail size={15}/> Email address</span><b>{user?.email || "Not provided"}</b></div><div><span><UserRound size={15}/> Username</span><b>@{user?.username}</b></div><div><span>Workspace role</span><b>{user?.teams?.[0]?.role || "Member"}</b></div></div>}</section>
    </main></div>;
}
