const API = import.meta.env.VITE_API_URL || "/api";

let csrfToken = "";

// Always ask Django for a fresh masked token. Django rotates the CSRF token
// after login, so keeping a token in memory across login can make the next
// POST/PATCH/DELETE fail with "CSRF token incorrect".
export async function getCsrfToken() {
  const response = await fetch(`${API}/csrf/`, { credentials: "include" });
  if (!response.ok) {
    throw new Error("Could not initialize secure session. Refresh and try again.");
  }
  const data = await response.json();
  csrfToken = data.csrfToken || "";
  return data;
}

function isUnsafeMethod(method) {
  return ["POST", "PUT", "PATCH", "DELETE"].includes(method);
}

async function request(path, options = {}, retryAfterCsrfFailure = true) {
  const method = (options.method || "GET").toUpperCase();

  // Refresh before every write request so the header always matches the
  // current CSRF cookie, including after Django rotates it on login.
  if (isUnsafeMethod(method)) {
    await getCsrfToken();
  }

  const headers = { ...(options.headers || {}) };
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  if (isUnsafeMethod(method) && csrfToken) {
    headers["X-CSRFToken"] = csrfToken;
  }

  const response = await fetch(`${API}${path}`, {
    ...options,
    method,
    headers,
    credentials: "include",
  });

  const responseText = response.status === 204 ? "" : await response.text();
  let data = {};
  if (responseText) {
    try { data = JSON.parse(responseText); }
    catch { data = { detail: responseText }; }
  }

  // If a stale browser cookie still causes a CSRF rejection, refresh once
  // and retry. Do not retry ordinary permission/validation 403 responses.
  const csrfRejected = response.status === 403 &&
    /CSRF Failed|CSRF token/i.test(responseText);
  if (csrfRejected && isUnsafeMethod(method) && retryAfterCsrfFailure) {
    await getCsrfToken();
    return request(path, options, false);
  }

  if (!response.ok) {
    const error = new Error(data.detail || data.message || "Something went wrong. Please try again.");
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}

export function checkApiHealth() { return request("/health/"); }
export function registerAccount(payload) {
  return request("/auth/register/", { method: "POST", body: JSON.stringify(payload) });
}
export function loginAccount(payload) {
  return request("/auth/login/", { method: "POST", body: JSON.stringify(payload) });
}
export function getCurrentUser() { return request("/auth/me/"); }
export function updateProfile(payload) { return request("/auth/me/", { method: "PATCH", body: JSON.stringify(payload) }); }
export function logoutAccount() {
  return request("/auth/logout/", { method: "POST", body: JSON.stringify({}) });
}
export function getProjects() { return request("/projects/"); }
export function createProject(payload) {
  return request("/projects/", { method: "POST", body: JSON.stringify(payload) });
}
export function updateProject(projectId, payload) {
  return request(`/projects/${projectId}/`, { method: "PATCH", body: JSON.stringify(payload) });
}
export function deleteProject(projectId) {
  return request(`/projects/${projectId}/`, { method: "DELETE" });
}

// Teams & membership API (Phase 4)
export function getTeams() { return request("/teams/"); }
export function createTeam(payload) {
  return request("/teams/", { method: "POST", body: JSON.stringify(payload) });
}
export function getTeam(teamId) { return request(`/teams/${teamId}/`); }
export function updateTeam(teamId, payload) {
  return request(`/teams/${teamId}/`, { method: "PATCH", body: JSON.stringify(payload) });
}
export function getTeamMembers(teamId) { return request(`/teams/${teamId}/members/`); }
export function addTeamMember(teamId, identifier) {
  return request(`/teams/${teamId}/members/`, {
    method: "POST", body: JSON.stringify({ identifier }),
  });
}
export function updateTeamMemberRole(teamId, membershipId, role) {
  return request(`/teams/${teamId}/members/${membershipId}/`, {
    method: "PATCH", body: JSON.stringify({ role }),
  });
}
export function removeTeamMember(teamId, membershipId) {
  return request(`/teams/${teamId}/members/${membershipId}/`, { method: "DELETE" });
}


// Task management API (Phase 5)
export function getTasks(filters = {}) {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value) !== "") query.set(key, String(value));
  });
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request(`/tasks/${suffix}`);
}
export function createTask(payload) {
  return request("/tasks/", { method: "POST", body: JSON.stringify(payload) });
}
export function updateTask(taskId, payload) {
  return request(`/tasks/${taskId}/`, { method: "PATCH", body: JSON.stringify(payload) });
}
export function deleteTask(taskId) {
  return request(`/tasks/${taskId}/`, { method: "DELETE" });
}

// Phase 6: resources, analytics, activity and notifications
export function getResources() { return request("/resources/"); }
export function createResource(payload) { return request("/resources/", { method: "POST", body: JSON.stringify(payload) }); }
export function updateResource(id, payload) { return request(`/resources/${id}/`, { method: "PATCH", body: JSON.stringify(payload) }); }
export function deleteResource(id) { return request(`/resources/${id}/`, { method: "DELETE" }); }
export function getAnalytics() { return request("/resources/analytics/"); }
export function getActivity() { return request("/resources/activity/"); }
export function getNotifications() { return request("/resources/notifications/"); }
export function markNotificationRead(id) { return request(`/resources/notifications/${id}/read/`, { method: "POST", body: JSON.stringify({}) }); }

// Group meetings
export function getMeetings() { return request("/meetings/"); }
export function createMeeting(payload) {
  return request("/meetings/", { method: "POST", body: JSON.stringify(payload) });
}
export function getMeeting(id) { return request(`/meetings/${id}/`); }
export function joinMeeting(id) {
  return request(`/meetings/${id}/`, { method: "POST", body: JSON.stringify({}) });
}
export function leaveMeeting(id) {
  return request(`/meetings/${id}/leave/`, { method: "POST", body: JSON.stringify({}) });
}
export function endMeeting(id) {
  return request(`/meetings/${id}/`, { method: "DELETE" });
}

export function assignExternalTask(taskId, identifier) { return request(`/tasks/${taskId}/external-assignments/`, { method: "POST", body: JSON.stringify({ identifier }) }); }
export function respondExternalTaskAssignment(assignmentId, decision) { return request(`/tasks/external-assignments/${assignmentId}/respond/`, { method: "POST", body: JSON.stringify({ decision }) }); }

// Selective collaboration between connected projects (Phase 7)
export function connectProjects(projectId, targetProjectId) {
  return request(`/projects/${projectId}/merge/`, { method: "POST", body: JSON.stringify({ target_project_id: Number(targetProjectId) }) });
}
export function getProjectShares(projectId) { return request(`/projects/${projectId}/shares/`); }
export function shareProjectItem(projectId, targetProjectId, itemType, itemId) {
  return request(`/projects/${projectId}/shares/`, { method: "POST", body: JSON.stringify({ target_project_id: Number(targetProjectId), item_type: itemType, item_id: Number(itemId) }) });
}
export function unshareProjectItem(projectId, itemType, shareId) {
  return request(`/projects/${projectId}/shares/${itemType}/${shareId}/`, { method: "DELETE" });
}
