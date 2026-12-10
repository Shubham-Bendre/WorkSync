import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ExternalLink, Github, Link2, Pencil, Plus, Trash2, X } from "lucide-react";
import { useAuth } from "./AuthContext";
import { getProjects, getTasks, getResources, createResource, updateResource, deleteResource } from "./services/api";

const types = [["general","General"],["github","GitHub repository"],["figma","Figma design"],["drive","Google Drive"],["notion","Notion page"],["document","Documentation"]];
const empty = { title:"", url:"", resource_type:"general", project:"", task:"" };
export default function ResourcesPage(){
 const {user}=useAuth(); const navigate=useNavigate();
 const [items,setItems]=useState([]); const [projects,setProjects]=useState([]); const [tasks,setTasks]=useState([]);
 const [form,setForm]=useState(empty); const [editing,setEditing]=useState(null); const [show,setShow]=useState(false);
 const [loading,setLoading]=useState(true); const [saving,setSaving]=useState(false); const [error,setError]=useState("");
 async function load(){setLoading(true);try{const [r,p,t]=await Promise.all([getResources(),getProjects(),getTasks()]);setItems(r);setProjects(p);setTasks(t);}catch(e){setError(e.message);}finally{setLoading(false);}}
 useEffect(()=>{load();},[]);
 function open(item=null){setEditing(item);setForm(item?{title:item.title,url:item.url,resource_type:item.resource_type,project:item.project?String(item.project):"",task:item.task?String(item.task):""}:{...empty,project:projects[0]?String(projects[0].id):""});setError("");setShow(true);}
 async function save(e){e.preventDefault();setSaving(true);setError("");try{const payload={...form,project:form.project?Number(form.project):null,task:form.task?Number(form.task):null};if(editing)await updateResource(editing.id,payload);else await createResource(payload);setShow(false);await load();}catch(err){setError(err.message||"Could not save resource.");}finally{setSaving(false);}}
 async function remove(item){if(!window.confirm(`Delete "${item.title}"?`))return;try{await deleteResource(item.id);await load();}catch(e){setError(e.message);}}
 if(show) return <div className="phase6-page resource-editor-page">
  <header className="projects-topbar"><Link to="/dashboard" className="brand"><span className="brand-mark">W</span>WorkSync</Link><div className="projects-top-actions"><span>{user?.first_name||user?.username}</span><button className="btn btn-ghost" onClick={()=>setShow(false)}><ArrowLeft size={15}/> Back to resources</button></div></header>
  <main className="phase6-content resource-editor-content">
   <div className="projects-breadcrumb">Workspace <span>/</span> Resources <span>/</span> {editing?"Edit resource":"Add resource"}</div>
   <div className="resource-editor-heading"><div><div className="eyebrow">RESOURCE LIBRARY</div><h1>{editing?"Edit resource":"Add a resource"}</h1><p>Keep project links, repositories, designs and documentation organised.</p></div></div>
   <form className="resource-editor-card" onSubmit={save}>
    <div className="resource-editor-section-title"><Link2 size={18}/><div><b>Resource details</b><span>Enter the link and choose where it belongs.</span></div></div>
    <div className="resource-editor-fields">
     <label>Resource name<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="e.g. WorkSync GitHub repository" required maxLength={160}/></label>
     <label>URL<input type="url" value={form.url} onChange={e=>setForm({...form,url:e.target.value})} placeholder="https://..." required/></label>
     <label>Resource type<select value={form.resource_type} onChange={e=>setForm({...form,resource_type:e.target.value})}>{types.map(t=><option value={t[0]} key={t[0]}>{t[1]}</option>)}</select></label>
     <label>Project<select value={form.project} onChange={e=>setForm({...form,project:e.target.value,task:""})}><option value="">Choose a project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
     <label className="resource-editor-task">Task <span>(optional)</span><select value={form.task} onChange={e=>setForm({...form,task:e.target.value})}><option value="">Not linked to a task</option>{tasks.filter(t=>!form.project||String(t.project)===form.project).map(t=><option key={t.id} value={t.id}>{t.title}</option>)}</select></label>
    </div>
    {error&&<div className="project-error">{error}</div>}
    <div className="resource-editor-actions"><button type="button" className="btn btn-ghost" onClick={()=>setShow(false)}>Cancel</button><button className="btn btn-primary" disabled={saving}>{saving?"Saving…":editing?"Save changes":"Add resource"}</button></div>
   </form>
  </main>
 </div>;
 return <div className="phase6-page"><header className="projects-topbar"><Link to="/dashboard" className="brand"><span className="brand-mark">W</span>WorkSync</Link><div className="projects-top-actions"><span>{user?.first_name||user?.username}</span><button className="btn btn-ghost" onClick={()=>navigate("/dashboard")}><ArrowLeft size={15}/> Dashboard</button></div></header><main className="phase6-content"><div className="projects-breadcrumb">Workspace <span>/</span> Resources</div><div className="phase6-heading"><div><div className="eyebrow">SHARED KNOWLEDGE</div><h1>Resources</h1><p>Keep project links, designs, repositories and documentation in one place.</p></div><button className="btn btn-primary" onClick={()=>open()}><Plus size={16}/> Add resource</button></div>
 {error&&!show&&<div className="project-error">{error}</div>}
 {loading?<div className="phase6-empty">Loading resources…</div>:items.length===0?<div className="phase6-empty"><Link2 size={30}/><h2>No resources yet</h2><p>Add a GitHub repository, Figma file, Drive folder or useful project link.</p><button className="btn btn-primary" onClick={()=>open()}><Plus size={16}/> Add your first resource</button></div>:<div className="resource-grid">{items.map(item=><article className="resource-card" key={item.id}><div className="resource-card-top"><span className={`resource-type ${item.resource_type}`}>{item.resource_type==="github"?<Github size={14}/>:<Link2 size={14}/>} {types.find(x=>x[0]===item.resource_type)?.[1]}</span>{item.can_manage&&!item.is_task_link&&<div><button className="icon-btn" onClick={()=>open(item)} title="Edit"><Pencil size={14}/></button><button className="icon-btn danger-action" onClick={()=>remove(item)} title="Delete"><Trash2 size={14}/></button></div>}</div><h3>{item.title}</h3><p>{item.project_name||item.task_title||"Workspace resource"}</p>{item.is_task_link&&<small className="task-form-hint">Automatically synced from its task</small>}<a href={item.url} target="_blank" rel="noreferrer" className="resource-open">Open resource <ExternalLink size={14}/></a><small>Added by {item.added_by_username}</small></article>)}</div>}</main>
 </div>;
}
