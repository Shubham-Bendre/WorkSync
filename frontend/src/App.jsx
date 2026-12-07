import { useEffect, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { ArrowRight, Bell, BarChart3, CalendarDays, CheckCircle2, ChevronDown, Clock3, FolderKanban, Github, LayoutDashboard, Link2, ListTodo, MoreHorizontal, Plus, Search, Settings, ShieldCheck, Sparkles, Users, Video, Zap } from "lucide-react";
import { checkApiHealth, getProjects, getTasks, getActivity, getNotifications } from "./services/api";
import ProjectsPage from "./ProjectsPage";
import TeamsPage from "./TeamsPage";
import TasksPage from "./TasksPage";
import ResourcesPage from "./ResourcesPage";
import AnalyticsPage from "./AnalyticsPage";
import NotificationsPage from "./NotificationsPage";
import ProfilePage from "./ProfilePage";
import CalendarPage from "./CalendarPage";
import MeetingsPage from "./MeetingsPage";

const projects = [
 {name:"Website Redesign",team:"Design & Development",progress:78,color:"purple",due:"Nov 18, 2026"},
 {name:"Mobile App Launch",team:"Product Team",progress:46,color:"blue",due:"Nov 24, 2026"},
 {name:"Marketing Campaign",team:"Growth Team",progress:91,color:"orange",due:"Nov 12, 2026"}
];

function Brand(){return <Link to="/" className="brand"><span className="brand-mark"><Zap size={18} fill="currentColor"/></span>WorkSync</Link>}
function Home(){return <div className="public-page">
 <header className="public-nav wrap"><Brand/><nav><a href="#features">Features</a><a href="#workflow">How it works</a></nav><div className="nav-actions"><Link className="btn btn-ghost" to="/login">Log in</Link><Link className="btn btn-primary" to="/register">Get started <ArrowRight size={16}/></Link></div></header>
 <main><section className="hero wrap"><div className="hero-copy"><div className="eyebrow"><Sparkles size={14}/> YOUR TEAM'S WORKSPACE</div><h1>Bring your team's work <span>into sync.</span></h1><p className="hero-sub">Plan projects, bring people together, and keep every task moving — all from one focused workspace.</p><div className="hero-actions"><Link to="/register" className="btn btn-primary btn-large">Create your workspace <ArrowRight size={17}/></Link><a href="#workflow" className="text-link">Explore how it works</a></div><div className="hero-proof"><div className="avatar-stack"><i>AK</i><i>RS</i><i>PM</i><i>+4</i></div><span>One place for your whole team</span></div></div>
 <div className="hero-visual"><div className="mock-window"><div className="mock-top"><div className="dots"><i/><i/><i/></div><span>worksync / overview</span><Bell size={15}/></div><div className="mock-body"><div className="mock-sidebar"><b>W</b><span className="selected"><LayoutDashboard size={15}/></span><span><FolderKanban size={15}/></span><span><Users size={15}/></span><span><ListTodo size={15}/></span></div><div className="mock-content"><div className="mock-heading"><div><small>MONDAY, NOVEMBER 2</small><h3>Good morning, Alex 👋</h3></div><span className="mini-button">+ New task</span></div><div className="mock-stats"><div><small>Projects</small><b>08</b><em>↗ 2 this month</em></div><div><small>Tasks done</small><b>24</b><em>↗ 12% this week</em></div><div><small>Team members</small><b>12</b><em>Across 3 teams</em></div></div><div className="mock-section-title">Project progress <small>View all →</small></div>{projects.map(p=><div className="mock-project" key={p.name}><div><b>{p.name}</b><small>{p.team}</small></div><strong>{p.progress}%</strong><div className="progress"><i style={{width:`${p.progress}%`}}/></div></div>)}</div></div></div><div className="floating-note"><CheckCircle2 size={17}/>Task completed<small>Just now · Website Redesign</small></div></div></section>
 <section className="feature-strip wrap" id="features"><div><FolderKanban/><b>Project clarity</b><span>Know what's moving</span></div><div><Users/><b>Team alignment</b><span>Keep everyone connected</span></div><div><ListTodo/><b>Task ownership</b><span>Make the next step clear</span></div><div><Link2/><b>Shared resources</b><span>Keep important links close</span></div></section>
 <section className="workflow-section" id="workflow"><div className="wrap workflow-inner"><div className="eyebrow">LESS CHAOS, MORE MOMENTUM</div><h2>Everything your team needs<br/>to move forward.</h2><p>WorkSync brings projects, people, tasks and resources together in one simple flow.</p><Link to="/register" className="btn btn-primary">Build your workspace <ArrowRight size={16}/></Link></div></section></main>
 <footer className="wrap footer"><Brand/><span>Made for teams that make things happen.</span></footer></div>}
function AuthPage({type}){
 const isLogin=type==="login";
 const {user,login,register,loading}=useAuth();
 const navigate=useNavigate();
 const [form,setForm]=useState({username:"",email:"",first_name:"",last_name:"",password:"",confirm_password:""});
 const [error,setError]=useState("");
 const [submitting,setSubmitting]=useState(false);
 const update=(event)=>setForm(current=>({...current,[event.target.name]:event.target.value}));
 const submit=async(event)=>{
  event.preventDefault();setError("");setSubmitting(true);
  try{
   if(isLogin) await login({username:form.username,password:form.password});
   else await register(form);
   navigate("/dashboard",{replace:true});
  }catch(err){
   const details=err.data||{};
   const first=Object.values(details).flat()[0];
   setError(typeof first==="string"?first:err.message);
  }finally{setSubmitting(false);}
 };
 if(loading)return <div className="auth-page"><Brand/><div className="auth-card">Checking your session…</div></div>;
 if(user)return <Navigate to="/dashboard" replace/>;
 return <div className="auth-page"><Brand/><form className="auth-card auth-form" onSubmit={submit}>
  <div className="auth-icon"><ShieldCheck/></div>
  <h2>{isLogin?"Welcome back":"Create your account"}</h2>
  <p>{isLogin?"Sign in to continue to your team workspace.":"Set up your account and create your workspace."}</p>
  {!isLogin&&<div className="auth-name-row">
   <label>First name<input name="first_name" value={form.first_name} onChange={update} placeholder="First name" autoComplete="given-name"/></label>
   <label>Last name<input name="last_name" value={form.last_name} onChange={update} placeholder="Last name" autoComplete="family-name"/></label>
  </div>}
  <label>{isLogin?"Username or email":"Username"}<input name="username" value={form.username} onChange={update} placeholder={isLogin?"Enter username or email":"Choose a username"} autoComplete={isLogin?"username":"username"} required/></label>
  {!isLogin&&<label>Email address<input name="email" type="email" value={form.email} onChange={update} placeholder="you@example.com" autoComplete="email" required/></label>}
  <label>Password<input name="password" type="password" value={form.password} onChange={update} placeholder="Enter your password" autoComplete={isLogin?"current-password":"new-password"} minLength={8} required/></label>
  {!isLogin&&<label>Confirm password<input name="confirm_password" type="password" value={form.confirm_password} onChange={update} placeholder="Re-enter your password" autoComplete="new-password" minLength={8} required/></label>}
  {error&&<div className="auth-error" role="alert">{error}</div>}
  <button className="btn btn-primary full auth-submit" type="submit" disabled={submitting}>{submitting?(isLogin?"Signing in…":"Creating account…"):(isLogin?"Log in":"Create account")} <ArrowRight size={16}/></button>
  <div className="auth-switch">{isLogin?"Don't have an account?":"Already have an account?"} <Link to={isLogin?"/register":"/login"}>{isLogin?"Sign up":"Log in"}</Link></div>
  <Link to="/" className="auth-home-link">Back to home</Link>
 </form></div>
}
function Stat({icon,label,value,change,tone}){return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><span>{label}</span><strong>{value}</strong><small>{change}</small></div>}
function activityTime(value){const seconds=Math.max(0,Math.floor((Date.now()-new Date(value).getTime())/1000));if(seconds<60)return "Just now";const minutes=Math.floor(seconds/60);if(minutes<60)return `${minutes} min ago`;const hours=Math.floor(minutes/60);if(hours<24)return `${hours} hr ago`;const days=Math.floor(hours/24);return days===1?"Yesterday":`${days} days ago`;}
function Activity({item}){const name=item.actor_name||"A team member";const initials=name.split(/[\s._-]+/).filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase();return <div className="activity-row"><div className="activity-avatar purple">{initials||"U"}</div><div className="activity-copy"><p><b>{name}</b> {item.description}</p><small>{activityTime(item.created_at)}</small></div></div>}
function Dashboard(){const [health,setHealth]=useState("Checking backend…");const [projectItems,setProjectItems]=useState([]);const [taskItems,setTaskItems]=useState([]);const [searchableTasks,setSearchableTasks]=useState([]);const [activityItems,setActivityItems]=useState([]);const [unreadCount,setUnreadCount]=useState(0);const [projectsLoading,setProjectsLoading]=useState(true);const [tasksLoading,setTasksLoading]=useState(true);const {user,logout}=useAuth();const navigate=useNavigate();const displayName=user?.first_name||user?.username||"there";const initials=(user?.first_name?.[0]||user?.username?.[0]||"U").toUpperCase()+(user?.last_name?.[0]||"").toUpperCase();const workspace=user?.teams?.[0]?.name||"My Workspace";const [searchText,setSearchText]=useState("");const [searchOpen,setSearchOpen]=useState(false);const searchTerm=searchText.trim().toLowerCase();const searchProjects=searchTerm?projectItems.filter(p=>`${p.name} ${p.description||""}`.toLowerCase().includes(searchTerm)).slice(0,4):[];const searchTasks=searchTerm?searchableTasks.filter(t=>`${t.title} ${t.description||""} ${t.project_name||""}`.toLowerCase().includes(searchTerm)).slice(0,5):[];useEffect(()=>{checkApiHealth().then(x=>setHealth(x.status==="ok"?"Django API connected":"Unexpected API response")).catch(()=>setHealth("Django API not connected"));getProjects().then(setProjectItems).catch(()=>setProjectItems([])).finally(()=>setProjectsLoading(false));getTasks({mine:"1"}).then(setTaskItems).catch(()=>setTaskItems([])).finally(()=>setTasksLoading(false));getTasks().then(setSearchableTasks).catch(()=>setSearchableTasks([]));getActivity().then(setActivityItems).catch(()=>setActivityItems([]));getNotifications().then(items=>setUnreadCount(items.filter(n=>!n.is_read).length)).catch(()=>setUnreadCount(0));},[]);const handleLogout=async()=>{await logout();navigate("/login",{replace:true});};const completedTasks=taskItems.filter(t=>t.status==="done").length;const overdueTasks=taskItems.filter(t=>t.is_overdue).length;return <div className="app-shell">
 <aside className="sidebar"><Brand/><div className="workspace-switch"><div className="workspace-avatar">A</div><div><b>{workspace}</b><small>{user?.teams?.[0]?.role||"Member"} workspace</small></div><ChevronDown size={15}/></div><div className="side-label">WORKSPACE</div><NavLink to="/dashboard" className="side-link active"><LayoutDashboard/>Overview</NavLink><NavLink to="/projects" className="side-link"><FolderKanban/>Projects <span className="count">{projectItems.length}</span></NavLink><NavLink to="/tasks" className="side-link"><ListTodo/>My tasks <span className="count">{taskItems.length}</span></NavLink><NavLink to="/teams" className="side-link"><Users/>Teams</NavLink><NavLink to="/meetings" className="side-link"><Video/>Meetings</NavLink><div className="side-label space-top">TOOLS</div><NavLink to="/analytics" className="side-link"><BarChart3/>Analytics</NavLink><NavLink to="/resources" className="side-link"><Link2/>Resources</NavLink><NavLink to="/notifications" className="side-link"><Bell/>Notifications</NavLink><a className="side-link"><Github/>GitHub links</a><NavLink to="/calendar" className="side-link"><CalendarDays/>Calendar</NavLink><div className="sidebar-bottom"><div className="help-card"><b>Need a hand?</b><small>Explore the WorkSync guide</small></div><a className="side-link"><Settings/>Settings</a><div className="profile"><button className="profile-identity" onClick={()=>navigate("/profile")} title="View profile"><div className="profile-avatar">{initials}</div><div><b>{user?.first_name?`${user.first_name} ${user.last_name||""}`:user?.username}</b><small>View profile</small></div></button><button className="logout-button" onClick={handleLogout} title="Log out"><span>Log out</span><ArrowRight size={15}/></button></div></div></aside>
 <main className="dashboard-main"><header className="dash-top"><div className="crumb">Workspace <span>/</span> Overview</div><div className="dash-top-actions"><div className="global-search-wrap"><div className="search-box"><Search size={15}/><input aria-label="Search projects and tasks" placeholder="Search projects and tasks…" value={searchText} onFocus={()=>setSearchOpen(true)} onChange={e=>{setSearchText(e.target.value);setSearchOpen(true);}} onKeyDown={e=>{if(e.key==="Escape")setSearchOpen(false);if(e.key==="Enter"&&searchText.trim())navigate(`/tasks?search=${encodeURIComponent(searchText.trim())}`);}}/><kbd>Enter</kbd></div>{searchOpen&&searchText.trim()&&<div className="global-search-results"><b>Projects</b>{searchProjects.map(p=><button key={`p${p.id}`} onClick={()=>{navigate(`/projects?search=${encodeURIComponent(searchText.trim())}`);setSearchOpen(false);}}><FolderKanban size={14}/><span>{p.name}</span></button>)}{!searchProjects.length&&<small>No matching projects</small>}<b>Tasks</b>{searchTasks.map(t=><button key={`t${t.id}`} onClick={()=>{navigate(`/tasks?search=${encodeURIComponent(searchText.trim())}`);setSearchOpen(false);}}><ListTodo size={14}/><span>{t.title}</span></button>)}{!searchTasks.length&&<small>No matching tasks</small>}</div>}</div><button className="icon-btn notification-bell" aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ""}`} title="Open notifications" onClick={()=>navigate("/notifications")}><Bell size={18}/>{unreadCount>0&&<span className="notification-count">{unreadCount>99?"99+":unreadCount}</span>}</button><div className="profile-avatar">{initials}</div><button className="btn btn-ghost dash-logout" onClick={handleLogout}>Log out</button></div></header>
 <div className="dash-content"><div className="welcome-row"><div><div className="eyebrow">WORKSPACE OVERVIEW</div><h1>Welcome, {displayName} <span>👋</span></h1><p>Here's what's happening across your workspace today.</p></div><button className="btn btn-primary" onClick={()=>navigate("/projects")}><Plus size={17}/>Create new</button></div>
 <div className="stats-grid"><Stat icon={<FolderKanban/>} label="Projects" value={String(projectItems.length).padStart(2,"0")} change="In your workspace" tone="purple"/><Stat icon={<ListTodo/>} label="Tasks completed" value={String(completedTasks).padStart(2,"0")} change="Assigned to you" tone="green"/><Stat icon={<Users/>} label="Team members" value="12" change="Across 3 teams" tone="blue"/><Stat icon={<Clock3/>} label="Overdue tasks" value={String(overdueTasks).padStart(2,"0")} change="Assigned to you" tone="orange"/></div>
 <div className="content-grid"><section className="panel"><div className="panel-heading"><div><h3>Projects</h3><p>Your projects saved in WorkSync</p></div><Link to="/projects" className="subtle-button">View all <ArrowRight size={14}/></Link></div><div className="project-list">{projectsLoading?<div className="project-empty-note">Loading projects…</div>:projectItems.length===0?<div className="project-empty-note">No projects yet. <Link to="/projects">Create your first project</Link>.</div>:projectItems.slice(0,4).map(p=><div className="project-row" key={p.id}><div className="project-icon purple"><FolderKanban size={18}/></div><div className="project-info"><b>{p.name}</b><small>{p.description||"No description"}</small></div><div className="project-meta"><b className={`project-status status-${p.status}`}>{({planning:"Planning",active:"Active",on_hold:"On hold",completed:"Completed"})[p.status]}</b><small>{p.deadline?new Date(`${p.deadline}T00:00:00`).toLocaleDateString(undefined,{day:"numeric",month:"short"}):"No deadline"}</small></div></div>)}</div></section>
 <section className="panel"><div className="panel-heading"><div><h3>Recent activity</h3><p>Latest updates from your team</p></div></div>{activityItems.length?activityItems.slice(0,5).map(item=><Activity key={item.id} item={item}/>):<div className="project-empty-note">No activity yet. Create a project, update a task or share a resource to see it here.</div>}</section></div>
 <section className="panel tasks-panel"><div className="panel-heading"><div><h3>My tasks</h3><p>A quick look at what needs your attention</p></div><Link to="/tasks" className="subtle-button">View all <ArrowRight size={14}/></Link></div><div className="table-wrap"><table><thead><tr><th>TASK</th><th>PROJECT</th><th>PRIORITY</th><th>STATUS</th><th>DUE</th></tr></thead><tbody>{tasksLoading?<tr><td colSpan="5">Loading your tasks…</td></tr>:taskItems.length===0?<tr><td colSpan="5">No tasks assigned to you yet. <Link to="/tasks">Explore tasks</Link>.</td></tr>:taskItems.slice(0,5).map(t=><tr key={t.id}><td><span className="task-check"/>{t.title}</td><td>{t.project_name}</td><td><span className={`priority ${t.priority}`}>{({low:"Low",medium:"Medium",high:"High",urgent:"Urgent"})[t.priority]}</span></td><td><span className={`status ${t.status}`}>{({todo:"To Do",in_progress:"In Progress",review:"In Review",done:"Completed"})[t.status]}</span></td><td>{t.due_date||"—"}</td></tr>)}</tbody></table></div></section>
 <div className="backend-status"><span className={`status-dot ${health.includes("connected")?"online":""}`}/>{health}<span>·</span>Signed in as {user?.username}</div></div></main></div>}

function WorkspaceLayout({children}){
 const {user,logout}=useAuth();
 const navigate=useNavigate();
 const [projectCount,setProjectCount]=useState(0);
 const [taskCount,setTaskCount]=useState(0);
 useEffect(()=>{
  getProjects().then(items=>setProjectCount(items.length)).catch(()=>{});
  getTasks({mine:"1"}).then(items=>setTaskCount(items.length)).catch(()=>{});
 },[]);
 const initials=(user?.first_name?.[0]||user?.username?.[0]||"U").toUpperCase()+(user?.last_name?.[0]||"").toUpperCase();
 const workspace=user?.teams?.[0]?.name||"My Workspace";
 const handleLogout=async()=>{await logout();navigate("/login",{replace:true});};
 return <div className="workspace-layout">
  <aside className="sidebar persistent-sidebar">
   <Brand/>
   <div className="workspace-switch"><div className="workspace-avatar">A</div><div><b>{workspace}</b><small>{user?.teams?.[0]?.role||"Member"} workspace</small></div><ChevronDown size={15}/></div>
   <div className="side-label">WORKSPACE</div>
   <NavLink end to="/dashboard" className={({isActive})=>`side-link${isActive?" active":""}`}><LayoutDashboard/>Overview</NavLink>
   <NavLink to="/projects" className={({isActive})=>`side-link${isActive?" active":""}`}><FolderKanban/>Projects <span className="count">{projectCount}</span></NavLink>
   <NavLink to="/tasks" className={({isActive})=>`side-link${isActive?" active":""}`}><ListTodo/>My tasks <span className="count">{taskCount}</span></NavLink>
   <NavLink to="/teams" className={({isActive})=>`side-link${isActive?" active":""}`}><Users/>Teams</NavLink>
   <NavLink to="/meetings" className={({isActive})=>`side-link${isActive?" active":""}`}><Video/>Meetings</NavLink>
   <div className="side-label space-top">TOOLS</div>
   <NavLink to="/analytics" className={({isActive})=>`side-link${isActive?" active":""}`}><BarChart3/>Analytics</NavLink>
   <NavLink to="/resources" className={({isActive})=>`side-link${isActive?" active":""}`}><Link2/>Resources</NavLink>
   <NavLink to="/notifications" className={({isActive})=>`side-link${isActive?" active":""}`}><Bell/>Notifications</NavLink>
   <NavLink to="/calendar" className={({isActive})=>`side-link${isActive?" active":""}`}><CalendarDays/>Calendar</NavLink>
   <div className="sidebar-bottom"><div className="help-card"><b>Need a hand?</b><small>Explore the WorkSync guide</small></div>
    <NavLink to="/profile" className={({isActive})=>`side-link${isActive?" active":""}`}><Settings/>Profile & settings</NavLink>
    <div className="profile"><button className="profile-identity" onClick={()=>navigate("/profile")} title="View profile"><div className="profile-avatar">{initials}</div><div><b>{user?.first_name?`${user.first_name} ${user.last_name||""}`:user?.username}</b><small>View profile</small></div></button><button className="logout-button" onClick={handleLogout} title="Log out"><span>Log out</span><ArrowRight size={15}/></button></div>
   </div>
  </aside>
  <main className="workspace-main">{children}</main>
 </div>;
}

function ProtectedRoute({children}){const {user,loading}=useAuth();if(loading)return <div className="auth-page"><Brand/><div className="auth-card">Loading your workspace…</div></div>;return user?children:<Navigate to="/login" replace/>;}
export default function App(){return <Routes><Route path="/" element={<Home/>}/><Route path="/login" element={<AuthPage type="login"/>}/><Route path="/register" element={<AuthPage type="register"/>}/><Route path="/dashboard" element={<ProtectedRoute><WorkspaceLayout><Dashboard/></WorkspaceLayout></ProtectedRoute>}/><Route path="/projects" element={<ProtectedRoute><WorkspaceLayout><ProjectsPage/></WorkspaceLayout></ProtectedRoute>}/><Route path="/teams" element={<ProtectedRoute><WorkspaceLayout><TeamsPage/></WorkspaceLayout></ProtectedRoute>}/><Route path="/tasks" element={<ProtectedRoute><WorkspaceLayout><TasksPage/></WorkspaceLayout></ProtectedRoute>}/><Route path="/resources" element={<ProtectedRoute><WorkspaceLayout><ResourcesPage/></WorkspaceLayout></ProtectedRoute>}/><Route path="/analytics" element={<ProtectedRoute><WorkspaceLayout><AnalyticsPage/></WorkspaceLayout></ProtectedRoute>}/><Route path="/notifications" element={<ProtectedRoute><WorkspaceLayout><NotificationsPage/></WorkspaceLayout></ProtectedRoute>}/><Route path="/profile" element={<ProtectedRoute><WorkspaceLayout><ProfilePage/></WorkspaceLayout></ProtectedRoute>}/><Route path="/calendar" element={<ProtectedRoute><WorkspaceLayout><CalendarPage/></WorkspaceLayout></ProtectedRoute>}/><Route path="/meetings/:id?" element={<ProtectedRoute><WorkspaceLayout><MeetingsPage/></WorkspaceLayout></ProtectedRoute>}/><Route path="*" element={<Home/>}/></Routes>}
