import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  FolderKanban,
  Video,
} from "lucide-react";
import { useAuth } from "./AuthContext";
import { getMeetings, getProjects, getTasks } from "./services/api";

const pad = (n) => String(n).padStart(2, "0");
const keyOf = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const pretty = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export default function CalendarPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [month, setMonth] = useState(() => new Date());
  const [selected, setSelected] = useState(() => keyOf(new Date()));
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([getTasks(), getProjects(), getMeetings()])
      .then(([t, p, m]) => {
        setTasks(t);
        setProjects(p);
        setMeetings(m);
      })
      .catch((error) => console.error("Calendar loading error:", error))
      .finally(() => setLoading(false));
  }, []);
  const events = useMemo(() => {
    const result = {};
    tasks
      .filter((task) => task.due_date)
      .forEach((task) => {
        (result[task.due_date] ||= []).push({
          id: `task-${task.id}`,
          type: "task",
          title: task.title,
          detail: `${task.project_name} · ${task.assigned_to_name || task.assigned_to_username || "Unassigned"}`,
          status: task.status,
        });
      });
    projects
      .filter((project) => project.deadline)
      .forEach((project) => {
        (result[project.deadline] ||= []).push({
          id: `project-${project.id}`,
          type: "project",
          title: `${project.name} deadline`,
          detail: project.team_name || "Project milestone",
          status: project.status,
        });
      });
    meetings
      .filter((meeting) => meeting.scheduled_at)
      .forEach((meeting) => {
        const scheduled = new Date(meeting.scheduled_at);
        if (Number.isNaN(scheduled.getTime())) return;
        const dateKey = keyOf(scheduled);
        const timeLabel = scheduled.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
        (result[dateKey] ||= []).push({
          id: `meeting-${meeting.id}`,
          type: "meeting",
          title: meeting.title,
          detail: `${meeting.team_name || "Team meeting"} · ${timeLabel}`,
          status: meeting.status,
          time: timeLabel,
        });
      });
    return result;
  }, [tasks, projects, meetings]);
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const startOffset = (first.getDay() + 6) % 7;
  const days = Array.from(
    {
      length: new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate(),
    },
    (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1),
  );
  const selectedEvents = events[selected] || [];
  const changeMonth = (delta) => {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1);
    setMonth(next);
    setSelected(keyOf(next));
  };
  return (
    <div className="calendar-page">
      <header className="projects-topbar">
        <Link to="/dashboard" className="brand">
          <span className="brand-mark">W</span>WorkSync
        </Link>
        <div className="projects-top-actions">
          <span>{user?.first_name || user?.username}</span>
          <button
            className="btn btn-ghost"
            onClick={() => navigate("/dashboard")}
          >
            <ArrowLeft size={15} /> Dashboard
          </button>
        </div>
      </header>
      <main className="calendar-content">
        <div className="projects-breadcrumb">
          Workspace <span>/</span> Calendar
        </div>
        <div className="calendar-title-row">
          <div>
            <div className="eyebrow">DATES & MILESTONES</div>
            <h1>Calendar</h1>
            <p>See task due dates and project deadlines together.</p>
          </div>
          <div className="calendar-legend">
            <span>
              <i className="task-dot" /> Tasks
            </span>
            <span>
              <i className="project-dot" /> Project deadlines
            </span>
            <span>
              <i className="meeting-dot" /> Meetings
            </span>
          </div>
        </div>
        <div className="calendar-layout">
          <section className="calendar-month-panel">
            <div className="calendar-month-heading">
              <button
                className="icon-btn"
                onClick={() => changeMonth(-1)}
                aria-label="Previous month"
              >
                <ChevronLeft />
              </button>
              <h2>
                {month.toLocaleDateString(undefined, {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              <button
                className="icon-btn"
                onClick={() => changeMonth(1)}
                aria-label="Next month"
              >
                <ChevronRight />
              </button>
              <button
                className="btn btn-ghost calendar-today"
                onClick={() => {
                  const now = new Date();
                  setMonth(now);
                  setSelected(keyOf(now));
                }}
              >
                Today
              </button>
            </div>
            <div className="calendar-grid">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                <b className="calendar-weekday" key={day}>
                  {day}
                </b>
              ))}
              {Array.from({ length: startOffset }, (_, i) => (
                <span className="calendar-blank" key={`blank-${i}`} />
              ))}
              {days.map((day) => {
                const dateKey = keyOf(day);
                const count = (events[dateKey] || []).length;
                return (
                  <button
                    key={dateKey}
                    className={`calendar-day ${selected === dateKey ? "selected" : ""} ${dateKey === keyOf(new Date()) ? "today" : ""}`}
                    onClick={() => setSelected(dateKey)}
                  >
                    <span>{day.getDate()}</span>
                    {count > 0 && (
                      <small className="calendar-event-count">
                        {count} {count === 1 ? "event" : "events"}
                      </small>
                    )}
                    <i className="calendar-day-dots">
                      {(events[dateKey] || []).slice(0, 3).map((event) => (
                        <em key={event.id} className={event.type} />
                      ))}
                    </i>
                  </button>
                );
              })}
            </div>
          </section>
          <aside className="calendar-events-panel">
            <div className="calendar-events-heading">
              <div>
                <span>AGENDA</span>
                <h2>{pretty(selected)}</h2>
              </div>
              <CalendarDays size={20} />
            </div>
            {loading ? (
              <p className="calendar-empty">Loading calendar events…</p>
            ) : selectedEvents.length === 0 ? (
              <div className="calendar-empty">
                <CalendarDays size={28} />
                <b>No events on this date</b>
                <span>
                  Tasks with due dates and project deadlines will appear here.
                </span>
              </div>
            ) : (
              <div className="calendar-event-list">
                {selectedEvents.map((event) => (
                  <article className="calendar-event-card" key={event.id}>
                    <div className={`calendar-event-icon ${event.type}`}>
                      {event.type === "task" ? (
                        <ClipboardList size={16} />
                      ) : event.type === "meeting" ? (
                        <Video size={16} />
                      ) : (
                        <FolderKanban size={16} />
                      )}
                    </div>
                    <div>
                      <b>{event.title}</b>
                      <p>{event.detail}</p>
                      <small>
                        {event.type === "task" ? (
                          event.status === "done" ? (
                            <>
                              <CircleCheck size={12} /> Completed
                            </>
                          ) : (
                            `Task · ${event.status.replace("_", " ")}`
                          )
                        ) : event.type === "meeting" ? (
                          "Scheduled meeting"
                        ) : (
                          "Project deadline"
                        )}
                      </small>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </aside>
        </div>
      </main>
    </div>
  );
}
