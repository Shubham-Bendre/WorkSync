import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CalendarDays, Camera, CameraOff, Mic, MicOff, MonitorUp, PhoneOff, Users, Video } from "lucide-react";
import { useAuth } from "./AuthContext";
import { createMeeting, endMeeting, getMeeting, getMeetings, getTeams, joinMeeting, leaveMeeting } from "./services/api";

function MeetingLobby() {
  const [meetings, setMeetings] = useState([]);
  const [teams, setTeams] = useState([]);
  const [teamId, setTeamId] = useState("");
  const [title, setTitle] = useState("Team stand-up");
  const [scheduledDate, setScheduledDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
  });
  const [scheduledTime, setScheduledTime] = useState(() => {
    const now = new Date(Date.now() + 60 * 60 * 1000);
    return `${String(now.getHours()).padStart(2,"0")}:${String(now.getMinutes()).padStart(2,"0")}`;
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const refresh = useCallback(async () => {
    const [meetingRows, teamRows] = await Promise.all([getMeetings(), getTeams()]);
    setMeetings(meetingRows);
    setTeams(teamRows);
    if (!teamId && teamRows.length) setTeamId(String(teamRows[0].id));
  }, [teamId]);

  useEffect(() => { refresh().catch(err => setError(err.message)); }, []);

  const startMeeting = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const scheduledAt = new Date(`${scheduledDate}T${scheduledTime}`);
      if (Number.isNaN(scheduledAt.getTime()) || scheduledAt.getTime() <= Date.now()) {
        throw new Error("Choose a meeting date and time in the future.");
      }
      await createMeeting({ team: Number(teamId), title, scheduled_at: scheduledAt.toISOString() });
      await refresh();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  return <div className="meeting-page">
    <div className="meeting-page-heading">
      <div><div className="meeting-eyebrow">WORKSPACE COMMUNICATION</div><h1>Team meetings</h1>
        <p>Start a room and bring your teammates together with live video.</p></div>
    </div>
    <div className="meeting-create-card">
      <div className="meeting-card-icon"><Video size={21}/></div>
      <div className="meeting-card-copy"><h2>Start a new meeting</h2><p>Choose a team and create a private meeting room.</p></div>
      <form onSubmit={startMeeting} className="meeting-create-form">
        <label>Meeting name<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={160} required /></label>
        <label>Team<select value={teamId} onChange={e=>setTeamId(e.target.value)} required>
          {teams.map(team=><option key={team.id} value={team.id}>{team.name}</option>)}
        </select></label>
        <label>Meeting date<input type="date" value={scheduledDate} min={`${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,"0")}-${String(new Date().getDate()).padStart(2,"0")}`} onChange={e=>setScheduledDate(e.target.value)} required /></label>
        <label>Meeting time<input type="time" value={scheduledTime} onChange={e=>setScheduledTime(e.target.value)} required /></label>
        <button className="btn btn-primary" disabled={busy || !teams.length}><CalendarDays size={16}/>{busy?"Scheduling…":"Schedule meeting"}</button>
      </form>
      {!teams.length && <small className="meeting-muted">Create or join a team before starting a meeting.</small>}
      {error && <div className="meeting-error">{error}</div>}
    </div>
    <div className="meeting-list-heading"><div><h2>Recent meetings</h2><p>Rooms belonging to your teams</p></div></div>
    <div className="meeting-list">
      {meetings.length===0?<div className="meeting-empty">No meetings yet. Schedule your first team meeting above.</div>:meetings.map(m=>{
        const scheduledTime = m.scheduled_at ? new Date(m.scheduled_at) : null;
        const canJoin = m.status==="active" && (!scheduledTime || scheduledTime.getTime() <= Date.now());
        return <article className="meeting-list-row" key={m.id}>
          <div className="meeting-list-icon"><Video size={18}/></div>
          <div className="meeting-list-info"><b>{m.title}</b><span>{m.team_name} · Hosted by {m.host_name}</span>
            {scheduledTime&&<small>{scheduledTime.toLocaleDateString()} · {scheduledTime.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</small>}
          </div>
          <span className={`meeting-status ${m.status}`}>{m.status==="ended"?"Ended":canJoin?"Ready to join":"Scheduled"}</span>
          {canJoin&&<button className="btn btn-primary btn-small" onClick={()=>navigate(`/meetings/${m.id}`)}>Join <Users size={14}/></button>}
        </article>;
      })}
    </div>
    <div className="meeting-notice"><b>Local testing note:</b> This first version uses a small-group WebRTC mesh and an in-memory signaling layer. Keep the Django ASGI server running in one process. Camera access from another PC requires HTTPS; plain HTTP on a LAN IP is blocked by most browsers.</div>
  </div>;
}

function StreamVideo({ stream, muted = false }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && stream && ref.current.srcObject !== stream) {
      ref.current.srcObject = stream;
    }
  }, [stream]);
  return stream ? <video ref={ref} autoPlay playsInline muted={muted}/> : null;
}

function ParticipantTile({ stream, label, muted = false, presenting = false }) {
  return <div className={`video-tile${presenting ? " is-presenting" : ""}`}>
    {stream ? <StreamVideo stream={stream} muted={muted}/> : <div className="video-avatar">{(label || "?").slice(0,1).toUpperCase()}</div>}
    <div className="video-tile-label">{label}{muted ? " · You" : ""}{presenting ? " · Presenting" : ""}</div>
  </div>;
}

function LiveMeeting() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [meeting,setMeeting] = useState(null);
  const [participants,setParticipants] = useState([]);
  const [remoteStreams,setRemoteStreams] = useState({});
  const [localStream,setLocalStream] = useState(null);
  const [micOn,setMicOn] = useState(true);
  const [cameraOn,setCameraOn] = useState(true);
  const [screenSharing,setScreenSharing] = useState(false);
  const [screenShareBusy,setScreenShareBusy] = useState(false);
  const [presenterId,setPresenterId] = useState(null);
  const [connecting,setConnecting] = useState(true);
  const [error,setError] = useState("");
  const [ending,setEnding] = useState(false);
  const wsRef = useRef(null);
  const localVideoRef = useRef(null);
  const peerConnections = useRef(new Map());
  const pendingCandidates = useRef(new Map());
  const localStreamRef = useRef(null);
  const screenStreamRef = useRef(null);
  const userIdRef = useRef(user?.id);

  useEffect(()=>{ userIdRef.current=user?.id; },[user?.id]);

  const sendSignal = useCallback((payload) => {
    const socket=wsRef.current;
    if(socket && socket.readyState===WebSocket.OPEN) socket.send(JSON.stringify(payload));
  },[]);

  const createPeer = useCallback((peerId, peerName) => {
    if(peerConnections.current.has(peerId)) return peerConnections.current.get(peerId);
    const pc = new RTCPeerConnection({
      iceServers: [{urls:"stun:stun.l.google.com:19302"}]
    });
    const stream=localStreamRef.current;
    if(stream) stream.getTracks().forEach(track=>{
      if(track.kind==="video" && screenStreamRef.current){
        pc.addTrack(screenStreamRef.current.getVideoTracks()[0],stream);
      }else{
        pc.addTrack(track,stream);
      }
    });
    pc.onicecandidate=(event)=>{
      if(event.candidate) sendSignal({type:"ice-candidate",target_user_id:peerId,data:event.candidate});
    };
    pc.ontrack=(event)=>{
      const incoming=event.streams?.[0];
      if(incoming) setRemoteStreams(current=>({...current,[peerId]:incoming}));
      setParticipants(current=>current.some(p=>p.id===peerId)?current:[...current,{id:peerId,username:peerName||`User ${peerId}`}]);
    };
    pc.onconnectionstatechange=()=>{
      if(["failed","closed","disconnected"].includes(pc.connectionState)){
        setRemoteStreams(current=>{const next={...current};delete next[peerId];return next;});
      }
    };
    peerConnections.current.set(peerId,pc);
    return pc;
  },[sendSignal]);

  const closePeer = useCallback((peerId)=>{
    const pc=peerConnections.current.get(peerId);
    if(pc) pc.close();
    peerConnections.current.delete(peerId);
    pendingCandidates.current.delete(peerId);
    setRemoteStreams(current=>{const next={...current};delete next[peerId];return next;});
    setParticipants(current=>current.filter(p=>p.id!==peerId));
  },[]);

  useEffect(()=>{
    let cancelled=false;
    let socket=null;
    const boot=async()=>{
      try{
        const details=await getMeeting(id);
        if(cancelled) return;
        setMeeting(details);
        if(details.status!=="active") throw new Error("This meeting has already ended.");
        await joinMeeting(id);
        const media=await navigator.mediaDevices.getUserMedia({audio:true,video:true});
        if(cancelled){media.getTracks().forEach(t=>t.stop());return;}
        localStreamRef.current=media;
        setLocalStream(media);
        if(localVideoRef.current) localVideoRef.current.srcObject=media;
        const scheme=window.location.protocol==="https:"?"wss":"ws";
        socket=new WebSocket(`${scheme}://${window.location.host}/ws/meetings/${details.room_code}/`);
        wsRef.current=socket;
        socket.onopen=()=>setConnecting(false);
        socket.onmessage=async(event)=>{
          const msg=JSON.parse(event.data);
          if(msg.type==="participants"){
            const existing=msg.participants||[];
            setParticipants(existing);
            for(const peer of existing){
              const pc=createPeer(peer.id,peer.username);
              const offer=await pc.createOffer();
              await pc.setLocalDescription(offer);
              sendSignal({type:"offer",target_user_id:peer.id,data:offer});
            }
          } else if(msg.type==="participant_joined"){
            setParticipants(current=>current.some(p=>p.id===msg.user.id)?current:[...current,msg.user]);
          } else if(msg.type==="participant_left"){
            closePeer(msg.user_id);
          } else if(msg.type==="presentation-started"){
            setPresenterId(msg.from_user_id);
          } else if(msg.type==="presentation-stopped"){
            setPresenterId(current=>current===msg.from_user_id?null:current);
          } else if(msg.type==="meeting_ended"){
            setError("The host has ended this meeting.");
            peerConnections.current.forEach(pc=>pc.close());
            peerConnections.current.clear();
            screenStreamRef.current?.getTracks().forEach(track=>track.stop());
            screenStreamRef.current=null;
            setScreenSharing(false);
            localStreamRef.current?.getTracks().forEach(track=>track.stop());
            setLocalStream(null);
          } else if(msg.type==="offer"){
            const peerId=msg.from_user_id;
            const pc=createPeer(peerId,msg.from_username);
            await pc.setRemoteDescription(new RTCSessionDescription(msg.data));
            const queued=pendingCandidates.current.get(peerId)||[];
            for(const candidate of queued) await pc.addIceCandidate(new RTCIceCandidate(candidate));
            pendingCandidates.current.delete(peerId);
            const answer=await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendSignal({type:"answer",target_user_id:peerId,data:answer});
          } else if(msg.type==="answer"){
            const pc=peerConnections.current.get(msg.from_user_id);
            if(pc && !pc.currentRemoteDescription) await pc.setRemoteDescription(new RTCSessionDescription(msg.data));
          } else if(msg.type==="ice-candidate"){
            const peerId=msg.from_user_id;
            const pc=peerConnections.current.get(peerId);
            if(pc && pc.remoteDescription) await pc.addIceCandidate(new RTCIceCandidate(msg.data));
            else pendingCandidates.current.set(peerId,[...(pendingCandidates.current.get(peerId)||[]),msg.data]);
          }
        };
        socket.onerror=()=>setError("Signaling connection failed. Check that Django is running and the WebSocket proxy is configured.");
        socket.onclose=(event)=>{
          if(!cancelled && event.code!==1000) setError(event.code===4401?"Please sign in again.":event.code===4403?"You are not a member of this meeting's team.":"Meeting connection closed.");
        };
      }catch(err){
        if(!cancelled) setError(err.name==="NotAllowedError"?"Camera/microphone permission was denied. Allow access and reload.":err.name==="NotFoundError"?"No camera or microphone was found.":err.message);
      }
    };
    boot();
    return ()=>{
      cancelled=true;
      if(socket && socket.readyState===WebSocket.OPEN) socket.close(1000);
      peerConnections.current.forEach(pc=>pc.close());
      peerConnections.current.clear();
      localStreamRef.current?.getTracks().forEach(t=>t.stop());
    };
  },[id,createPeer,sendSignal,closePeer]);

  useEffect(()=>{ if(localVideoRef.current && localStream) localVideoRef.current.srcObject=screenSharing&&screenStreamRef.current?screenStreamRef.current:localStream; },[localStream,cameraOn,screenSharing]);
  useEffect(()=>{
    Object.entries(remoteStreams).forEach(([peerId,stream])=>{
      const video=document.getElementById(`remote-video-${peerId}`);
      if(video && video.srcObject!==stream) video.srcObject=stream;
    });
  },[remoteStreams]);

  const toggleMic=()=>{localStreamRef.current?.getAudioTracks().forEach(t=>t.enabled=!micOn);setMicOn(v=>!v);};
  const toggleCamera=()=>{localStreamRef.current?.getVideoTracks().forEach(t=>t.enabled=!cameraOn);setCameraOn(v=>!v);};

  const stopScreenShare=useCallback(async()=>{
    const screenStream=screenStreamRef.current;
    if(!screenStream) return;
    const cameraTrack=localStreamRef.current?.getVideoTracks()[0] || null;
    try{
      await Promise.all([...peerConnections.current.values()].map(async pc=>{
        const sender=pc.getSenders().find(item=>item.track?.kind==="video");
        if(sender) await sender.replaceTrack(cameraTrack);
      }));
    }catch(err){
      setError("Could not restore your camera after screen sharing. Please rejoin the meeting.");
    }
    screenStreamRef.current=null;
    screenStream.getTracks().forEach(track=>track.stop());
    sendSignal({type:"presentation-stopped"});
    setPresenterId(current=>current===userIdRef.current?null:current);
    setScreenSharing(false);
    if(localVideoRef.current) localVideoRef.current.srcObject=localStreamRef.current;
  },[sendSignal]);

  const startScreenShare=async()=>{
    if(!navigator.mediaDevices?.getDisplayMedia){
      setError("Screen sharing is not supported by this browser. Try the latest Chrome or Edge over HTTPS.");
      return;
    }
    setScreenShareBusy(true);
    setError("");
    try{
      const screenStream=await navigator.mediaDevices.getDisplayMedia({video:{ frameRate: { ideal: 15, max: 30 } },audio:false});
      const screenTrack=screenStream.getVideoTracks()[0];
      if(!screenTrack) throw new Error("No screen video track was captured.");
      screenStreamRef.current=screenStream;
      const senders=[...peerConnections.current.values()].map(pc=>pc.getSenders().find(sender=>sender.track?.kind==="video")).filter(Boolean);
      await Promise.all(senders.map(sender=>sender.replaceTrack(screenTrack)));
      if(localVideoRef.current) localVideoRef.current.srcObject=screenStream;
      setScreenSharing(true);
      setPresenterId(userIdRef.current);
      sendSignal({type:"presentation-started"});
      screenTrack.onended=()=>{ stopScreenShare(); };
    }catch(err){
      if(err.name!=="NotAllowedError") setError(err.message||"Unable to start screen sharing.");
      screenStreamRef.current?.getTracks().forEach(track=>track.stop());
      screenStreamRef.current=null;
      setScreenSharing(false);
    }finally{
      setScreenShareBusy(false);
    }
  };

  const leave=async(end=false)=>{
    setEnding(true);
    try{
      if(end && meeting?.host===user?.id) await endMeeting(id);
      else await leaveMeeting(id);
    }catch{}
    wsRef.current?.close(1000);
    screenStreamRef.current?.getTracks().forEach(t=>t.stop());
    screenStreamRef.current=null;
    localStreamRef.current?.getTracks().forEach(t=>t.stop());
    peerConnections.current.forEach(pc=>pc.close());
    navigate("/meetings");
  };

  return <div className="live-meeting-page">
    <header className="live-meeting-header"><button className="meeting-back" onClick={()=>leave(false)}>← Meetings</button><div><b>{meeting?.title||"Joining meeting…"}</b><span>{meeting?.team_name||"WorkSync room"}</span></div><span className="live-indicator">● LIVE</span></header>
    {error&&<div className="meeting-error live-error">{error}</div>}
    {connecting&&!error&&<div className="meeting-connecting">Connecting to meeting room…</div>}
    {(() => {
      const selfId = user?.id;
      const allPeople = [
        { id: selfId, label: user?.first_name || user?.username || "You", stream: screenSharing ? screenStreamRef.current : localStream, muted: true, isSelf: true },
        ...participants.map((person) => ({
          id: person.id,
          label: person.username,
          stream: remoteStreams[person.id],
          muted: false,
          isSelf: false,
        })),
      ];
      const presenter = allPeople.find((person) => String(person.id) === String(presenterId));
      const gallery = presenter ? allPeople.filter((person) => String(person.id) !== String(presenter.id)) : allPeople;
      return presenter ? (
        <section className="meeting-stage-layout" aria-label="Meeting presentation">
          <div className="meeting-stage-main">
            <div className="meeting-stage-caption"><span className="stage-live-dot"/> {presenter.label} is presenting</div>
            <ParticipantTile stream={presenter.stream} label={presenter.label} muted={presenter.muted} presenting/>
          </div>
          <div className="meeting-filmstrip" aria-label="Other participants">
            {gallery.map((person) => <ParticipantTile key={person.id} stream={person.stream} label={person.label} muted={person.muted}/>)}
          </div>
        </section>
      ) : (
        <div className={`video-grid people-${Math.min(allPeople.length, 8)}`} style={{ "--meeting-people": allPeople.length }}>
          {allPeople.map((person) => <ParticipantTile key={person.id} stream={person.stream && (person.isSelf && !cameraOn && !screenSharing ? null : person.stream)} label={person.label} muted={person.muted}/>)}
        </div>
      );
    })()}
    <footer className="meeting-controls">
      <button className={`meeting-control ${micOn?"":"off"}`} onClick={toggleMic} title={micOn?"Mute microphone":"Unmute microphone"}>{micOn?<Mic/>:<MicOff/>}<span>{micOn?"Mute":"Unmute"}</span></button>
      <button className={`meeting-control ${cameraOn?"":"off"}`} onClick={toggleCamera} title={cameraOn?"Turn camera off":"Turn camera on"}>{cameraOn?<Camera/>:<CameraOff/>}<span>{cameraOn?"Camera on":"Camera off"}</span></button>
      <button className={`meeting-control ${screenSharing?"sharing":""}`} onClick={screenSharing?stopScreenShare:startScreenShare} disabled={screenShareBusy||connecting||!!error} title={screenSharing?"Stop sharing":"Share your screen"}>{<MonitorUp/>}<span>{screenShareBusy?"Starting…":screenSharing?"Stop sharing":"Share screen"}</span></button>
      <span className="meeting-participant-count"><Users size={17}/>{participants.length+1} in call</span>
      {meeting?.host===user?.id?<button className="meeting-hangup" disabled={ending} onClick={()=>leave(true)}><PhoneOff size={17}/>End meeting</button>:<button className="meeting-hangup" disabled={ending} onClick={()=>leave(false)}><PhoneOff size={17}/>Leave</button>}
    </footer>
  </div>;
}

export default function MeetingsPage(){
  const {id}=useParams();
  return id?<LiveMeeting/>:<MeetingLobby/>;
}
