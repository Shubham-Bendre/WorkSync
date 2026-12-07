import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Bell, Check } from "lucide-react";
import { useAuth } from "./AuthContext";
import { getNotifications, markNotificationRead } from "./services/api";
export default function NotificationsPage(){
 const {user}=useAuth();const navigate=useNavigate();const [items,setItems]=useState([]);const [error,setError]=useState("");
 async function load(){try{setItems(await getNotifications())}catch(e){setError(e.message)}}
 useEffect(()=>{load()},[]);
 async function read(id){try{await markNotificationRead(id);await load()}catch(e){setError(e.message)}}
 async function openNotification(item){if(!item.is_read) await read(item.id);if(item.link) navigate(item.link); }
 return <div className="phase6-page"><header className="projects-topbar"><Link to="/dashboard" className="brand"><span className="brand-mark">W</span>WorkSync</Link><div className="projects-top-actions"><span>{user?.first_name||user?.username}</span><button className="btn btn-ghost" onClick={()=>navigate("/dashboard")}><ArrowLeft size={15}/> Dashboard</button></div></header><main className="phase6-content"><div className="projects-breadcrumb">Workspace <span>/</span> Notifications</div><div className="phase6-heading"><div><div className="eyebrow">STAY IN THE LOOP</div><h1>Notifications</h1><p>Updates related to your workspace activity.</p></div></div>{error&&<div className="project-error">{error}</div>}<div className="notification-list">{items.length?items.map(n=><article className={`notification-item ${n.is_read?"read":""}`} key={n.id}><div className="notification-icon"><Bell size={17}/></div><div><button className="notification-open" onClick={()=>openNotification(n)}><b>{n.message}</b></button><small>{n.actor_name||"WorkSync"} · {new Date(n.created_at).toLocaleString()}</small></div>{!n.is_read&&<button className="btn btn-ghost" onClick={()=>read(n.id)}><Check size={14}/> Mark read</button>}</article>):<div className="phase6-empty"><Bell size={28}/><h2>You're all caught up</h2><p>Task assignments and workspace updates will appear here.</p></div>}</div></main></div>;
}
