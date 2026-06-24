import { useState, useEffect } from "react";
import { apiFetch } from "./api";

const STATUS_STYLES = {
  COMPLETED:  { bg: "rgba(29,158,117,0.12)", border: "rgba(29,158,117,0.3)", color: "#1D9E75" },
  IN_SERVICE: { bg: "rgba(99,130,255,0.12)", border: "rgba(99,130,255,0.3)", color: "#8fa7ff" },
  CONFIRMED:  { bg: "rgba(255,193,7,0.12)", border: "rgba(255,193,7,0.3)", color: "#ffc107" },
  PENDING:    { bg: "rgba(108,117,125,0.12)", border: "rgba(108,117,125,0.3)", color: "#9ca3af" },
};
const STATUS_LABEL = { PENDING: "Pending", CONFIRMED: "Confirmed", IN_SERVICE: "In Service", COMPLETED: "Completed" };
const STATUS_OPTIONS = ["PENDING", "CONFIRMED", "IN_SERVICE", "COMPLETED"];

export default function AdminPanel({ navigate, user }) {
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [mechanics, setMechanics] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [activeTab, setActiveTab] = useState("bookings");
  const [filterStatus, setFilterStatus] = useState("All");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});
  const [showAddMechanic, setShowAddMechanic] = useState(false);
  const [newMechanic, setNewMechanic] = useState({ name: "", specialty: "", phone: "" });
  const [savingMechanic, setSavingMechanic] = useState(false);

  // FIX: this page used to render a hardcoded INITIAL_BOOKINGS array and a
  // hardcoded user list (Jayaraj, Mukesh, Sanjay...) no matter what was
  // actually in the database. New real bookings (e.g. from "vishwa") never
  // showed up because this list was never connected to the backend. Now it
  // loads the real data from /api/admin/bookings and /api/admin/users.
  const loadData = async () => {
    try {
      const [b, u, m] = await Promise.all([
        apiFetch("/api/admin/bookings"),
        apiFetch("/api/admin/users"),
        apiFetch("/api/admin/mechanics"),
      ]);
      setBookings(b);
      setUsers(u);
      setMechanics(m);
      setLoadError("");
    } catch (err) {
      console.error("Failed to load admin data:", err);
      setLoadError("Could not load admin data. Make sure you're logged in as admin.");
    }
  };

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    loadData();
  }, [user]);

  if (!user || user.role !== "admin") {
    return (
      <div style={{ minHeight: "calc(100vh - 64px)", background: "#0a1628", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="text-center">
          <div style={{ fontSize: 48, marginBottom: 16 }}>🚫</div>
          <h4 style={{ color: "#fff" }}>Admin Access Required</h4>
          <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 14 }}>Login with admin@demo.com / admin123</p>
          <button onClick={() => navigate("login")} className="btn mt-3" style={{ background: "#1D9E75", color: "#fff", borderRadius: 8 }}>Login as Admin</button>
        </div>
      </div>
    );
  }

  const filteredBookings = bookings.filter(b => {
    const matchStatus = filterStatus === "All" || b.status === filterStatus;
    const matchSearch = (b.userName || "").toLowerCase().includes(search.toLowerCase()) ||
      (b.serviceName || "").toLowerCase().includes(search.toLowerCase()) ||
      (b.bookingRef || "").toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const stats = [
    { label: "Total Bookings", value: bookings.length, icon: "📋", color: "#fff" },
    { label: "Pending", value: bookings.filter(b => b.status === "PENDING").length, icon: "⏳", color: "#9ca3af" },
    { label: "In Progress", value: bookings.filter(b => ["IN_SERVICE", "CONFIRMED"].includes(b.status)).length, icon: "⚙️", color: "#8fa7ff" },
    { label: "Completed", value: bookings.filter(b => b.status === "COMPLETED").length, icon: "✅", color: "#1D9E75" },
    { label: "Revenue", value: `₹${bookings.filter(b => b.status === "COMPLETED").reduce((s, b) => s + (b.amountInr || 0), 0).toLocaleString()}`, icon: "💰", color: "#ffc107" },
  ];

  const startEdit = (b) => {
    setEditingId(b.id);
    setEditData({ status: b.status, mechanicId: b.mechanicId || "" });
  };

  // FIX: saveEdit used to only update local state (setBookings), so the
  // change was lost on refresh and never reached the database. Now it
  // calls PATCH /api/admin/bookings/{id}, then reloads from the backend.
  const saveEdit = async (id) => {
    try {
      await apiFetch(`/api/admin/bookings/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: editData.status,
          mechanicId: editData.mechanicId ? Number(editData.mechanicId) : null,
        }),
      });
      setEditingId(null);
      await loadData();
    } catch (err) {
      alert(err.message || "Failed to update booking.");
    }
  };

  // Admin can manually add a new mechanic to the real backend list.
  const addMechanic = async () => {
    if (!newMechanic.name.trim() || !newMechanic.specialty.trim()) {
      alert("Name and specialty are required.");
      return;
    }
    setSavingMechanic(true);
    try {
      await apiFetch("/api/admin/mechanics", {
        method: "POST",
        body: JSON.stringify(newMechanic),
      });
      setNewMechanic({ name: "", specialty: "", phone: "" });
      setShowAddMechanic(false);
      await loadData();
    } catch (err) {
      alert(err.message || "Failed to add mechanic.");
    } finally {
      setSavingMechanic(false);
    }
  };

  const toggleMechanicAvailability = async (m) => {
    try {
      await apiFetch(`/api/admin/mechanics/${m.id}`, {
        method: "PATCH",
        body: JSON.stringify({ available: !m.available }),
      });
      await loadData();
    } catch (err) {
      alert(err.message || "Failed to update mechanic.");
    }
  };

  const deleteMechanic = async (m) => {
    if (!window.confirm(`Remove ${m.name} from the mechanics list?`)) return;
    try {
      await apiFetch(`/api/admin/mechanics/${m.id}`, { method: "DELETE" });
      await loadData();
    } catch (err) {
      alert(err.message || "Failed to delete mechanic.");
    }
  };

  return (
    <div style={{ background: "#0a1628", minHeight: "calc(100vh - 64px)", fontFamily: "'Rajdhani', 'Segoe UI', sans-serif" }}>
      <div className="container-fluid py-4 px-4">

        {/* Header */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 14 }}>Admin Dashboard</div>
            <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 26, color: "#fff", margin: 0 }}>Control Panel</h2>
          </div>
          <div className="badge px-3 py-2" style={{ background: "rgba(29,158,117,0.15)", border: "1px solid rgba(29,158,117,0.3)", color: "#1D9E75", fontSize: 13 }}>
            👑 {user.name}
          </div>
        </div>

        {loadError && (
          <div style={{ color: "#ff6b6b", background: "rgba(255,107,107,0.1)", border: "1px solid rgba(255,107,107,0.3)", borderRadius: 8, padding: "10px 16px", marginBottom: 16, fontSize: 14 }}>
            {loadError}
          </div>
        )}

        {/* Stats */}
        <div className="row g-3 mb-4">
          {stats.map((s) => (
            <div className="col-6 col-md-4 col-lg-2" key={s.label} style={{ flex: 1, minWidth: 130 }}>
              <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, padding: "18px 16px" }}>
                <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
                <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: 24, fontWeight: 700, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginTop: 2 }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="d-flex gap-1 mb-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          {[["bookings", "📋 Bookings"], ["users", "👥 Users"], ["mechanics", "🔧 Mechanics"]].map(([key, label]) => (
            <button key={key} onClick={() => setActiveTab(key)} style={{
              background: activeTab === key ? "rgba(29,158,117,0.12)" : "transparent",
              border: "none", borderBottom: activeTab === key ? "2px solid #1D9E75" : "2px solid transparent",
              color: activeTab === key ? "#1D9E75" : "rgba(255,255,255,0.45)",
              padding: "9px 18px", fontSize: 14, fontWeight: activeTab === key ? 600 : 400,
              cursor: "pointer", borderRadius: "6px 6px 0 0", transition: "all 0.2s"
            }}>{label}</button>
          ))}
        </div>

        {/* Bookings Tab */}
        {activeTab === "bookings" && (
          <>
            {/* Filters */}
            <div className="d-flex flex-wrap gap-3 mb-4 align-items-center">
              <input
                type="text" placeholder="🔍 Search by name, service, or ID..." value={search}
                onChange={e => setSearch(e.target.value)}
                style={{
                  background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 8, padding: "9px 14px", color: "#fff", fontSize: 13,
                  width: 280, outline: "none"
                }}
              />
              <div className="d-flex gap-2 flex-wrap">
                {["All", ...STATUS_OPTIONS].map(s => (
                  <button key={s} onClick={() => setFilterStatus(s)} style={{
                    padding: "7px 14px", borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: "pointer",
                    background: filterStatus === s ? "rgba(29,158,117,0.2)" : "rgba(255,255,255,0.05)",
                    border: `1px solid ${filterStatus === s ? "rgba(29,158,117,0.5)" : "rgba(255,255,255,0.1)"}`,
                    color: filterStatus === s ? "#1D9E75" : "rgba(255,255,255,0.5)", transition: "all 0.15s"
                  }}>{STATUS_LABEL[s] || s}</button>
                ))}
              </div>
            </div>

            {/* Table */}
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                    {["Booking ID", "Customer", "Service", "Vehicle", "Date & Time", "Status", "Mechanic", "Price", "Actions"].map(h => (
                      <th key={h} style={{ padding: "10px 14px", color: "rgba(255,255,255,0.4)", fontWeight: 600, textAlign: "left", whiteSpace: "nowrap", fontSize: 12 }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map((b) => {
                    const st = STATUS_STYLES[b.status] || STATUS_STYLES.PENDING;
                    const isEditing = editingId === b.id;
                    return (
                      <tr key={b.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)", transition: "background 0.15s" }}
                        onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.03)"}
                        onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                      >
                        <td style={{ padding: "12px 14px", color: "#1D9E75", fontWeight: 600 }}>{b.bookingRef}</td>
                        <td style={{ padding: "12px 14px", color: "#fff", whiteSpace: "nowrap" }}>
                          <div style={{ fontWeight: 600 }}>{b.userName}</div>
                          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>{b.userEmail}</div>
                        </td>
                        <td style={{ padding: "12px 14px", color: "rgba(255,255,255,0.75)", whiteSpace: "nowrap" }}>{b.serviceName}</td>
                        <td style={{ padding: "12px 14px", color: "rgba(255,255,255,0.55)" }}>{b.vehicleName} ({b.vehiclePlate})</td>
                        <td style={{ padding: "12px 14px", color: "rgba(255,255,255,0.55)", whiteSpace: "nowrap" }}>
                          <div>{b.serviceDate}</div>
                          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>{b.timeSlot}</div>
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          {isEditing ? (
                            <select value={editData.status} onChange={e => setEditData({ ...editData, status: e.target.value })}
                              style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.2)", color: "#fff", borderRadius: 6, padding: "4px 8px", fontSize: 12 }}>
                              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                            </select>
                          ) : (
                            <span style={{ background: st.bg, border: `1px solid ${st.border}`, color: st.color, padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>
                              ● {STATUS_LABEL[b.status] || b.status}
                            </span>
                          )}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          {isEditing ? (
                            <select value={editData.mechanicId} onChange={e => setEditData({ ...editData, mechanicId: e.target.value })}
                              style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.2)", color: "#fff", borderRadius: 6, padding: "4px 8px", fontSize: 12 }}>
                              <option value="">Not yet assigned</option>
                              {mechanics.map(m => <option key={m.id} value={m.id}>{m.name}{!m.available ? " (busy)" : ""}</option>)}
                            </select>
                          ) : (
                            <span style={{ color: b.mechanicName ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.3)" }}>{b.mechanicName || "Not yet assigned"}</span>
                          )}
                        </td>
                        <td style={{ padding: "12px 14px", color: "#1D9E75", fontWeight: 700, fontFamily: "'Rajdhani', sans-serif", fontSize: 15 }}>₹{b.amountInr}</td>
                        <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                          {isEditing ? (
                            <div className="d-flex gap-2">
                              <button onClick={() => saveEdit(b.id)} style={{ background: "#1D9E75", border: "none", color: "#fff", borderRadius: 6, padding: "5px 12px", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>Save</button>
                              <button onClick={() => setEditingId(null)} style={{ background: "rgba(255,255,255,0.08)", border: "none", color: "#fff", borderRadius: 6, padding: "5px 10px", cursor: "pointer", fontSize: 12 }}>✕</button>
                            </div>
                          ) : (
                            <button onClick={() => startEdit(b)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.65)", borderRadius: 6, padding: "5px 12px", cursor: "pointer", fontSize: 12 }}>✏️ Edit</button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredBookings.length === 0 && (
                <div style={{ textAlign: "center", padding: "40px", color: "rgba(255,255,255,0.3)", fontSize: 14 }}>No bookings found</div>
              )}
            </div>
          </>
        )}

        {/* Users Tab */}
        {activeTab === "users" && (
          <div className="row g-3">
            {users.map((u) => (
              <div className="col-md-6 col-lg-4" key={u.email}>
                <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: "20px 22px" }}>
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <div style={{
                      width: 44, height: 44, borderRadius: "50%",
                      background: "linear-gradient(135deg, #1D9E75, #085041)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: 18, fontWeight: 700, color: "#fff"
                    }}>{u.name.charAt(0)}</div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 15, color: "#fff", fontFamily: "'Rajdhani', sans-serif" }}>{u.name}</div>
                      <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>{u.email}</div>
                    </div>
                    <div className="ms-auto">
                      <span style={{
                        fontSize: 11, padding: "3px 9px", borderRadius: 20, fontWeight: 600,
                        background: u.active ? "rgba(29,158,117,0.12)" : "rgba(108,117,125,0.12)",
                        border: `1px solid ${u.active ? "rgba(29,158,117,0.3)" : "rgba(108,117,125,0.3)"}`,
                        color: u.active ? "#1D9E75" : "#9ca3af"
                      }}>● {u.active ? "Active" : "Inactive"}</span>
                    </div>
                  </div>
                  <div className="d-flex gap-3">
                    <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: 8, padding: "8px 14px", flex: 1, textAlign: "center" }}>
                      <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 18, color: "#1D9E75" }}>
                        {bookings.filter(b => b.userEmail === u.email).length}
                      </div>
                      <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>Bookings</div>
                    </div>
                    <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: 8, padding: "8px 14px", flex: 1, textAlign: "center" }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: "#fff" }}>{u.role}</div>
                      <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>Role</div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
            {users.length === 0 && !loadError && (
              <div style={{ color: "rgba(255,255,255,0.4)", padding: 20 }}>No users found.</div>
            )}
          </div>
        )}

        {/* Mechanics Tab — now wired to the real Mechanic entity/table on the backend */}
        {activeTab === "mechanics" && (
          <div>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 14 }}>Manage your mechanic staff</div>
              <button onClick={() => setShowAddMechanic(s => !s)} style={{
                background: "linear-gradient(135deg, #1D9E75, #0d6e56)", border: "none",
                color: "#fff", borderRadius: 8, padding: "8px 16px", fontWeight: 600, cursor: "pointer", fontSize: 13
              }}>{showAddMechanic ? "✕ Cancel" : "+ Add Mechanic"}</button>
            </div>

            {showAddMechanic && (
              <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12, padding: 20, marginBottom: 20 }}>
                <div className="row g-2">
                  <div className="col-md-4">
                    <input placeholder="Name (e.g. Vignesh K.)" value={newMechanic.name}
                      onChange={e => setNewMechanic({ ...newMechanic, name: e.target.value })}
                      style={{ width: "100%", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 8, padding: "9px 12px", color: "#fff", fontSize: 13, outline: "none" }} />
                  </div>
                  <div className="col-md-4">
                    <input placeholder="Specialty (e.g. Engine & Oil)" value={newMechanic.specialty}
                      onChange={e => setNewMechanic({ ...newMechanic, specialty: e.target.value })}
                      style={{ width: "100%", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 8, padding: "9px 12px", color: "#fff", fontSize: 13, outline: "none" }} />
                  </div>
                  <div className="col-md-3">
                    <input placeholder="Phone (optional)" value={newMechanic.phone}
                      onChange={e => setNewMechanic({ ...newMechanic, phone: e.target.value })}
                      style={{ width: "100%", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 8, padding: "9px 12px", color: "#fff", fontSize: 13, outline: "none" }} />
                  </div>
                  <div className="col-md-1 d-flex">
                    <button onClick={addMechanic} disabled={savingMechanic} style={{
                      background: "#1D9E75", border: "none", color: "#fff", borderRadius: 8,
                      padding: "9px 12px", fontWeight: 700, cursor: "pointer", fontSize: 13, width: "100%"
                    }}>{savingMechanic ? "…" : "Save"}</button>
                  </div>
                </div>
              </div>
            )}

            <div className="row g-3">
              {mechanics.map((m) => (
                <div className="col-md-6 col-lg-4" key={m.id}>
                  <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 14, padding: "22px 22px" }}>
                    <div className="d-flex align-items-center gap-3 mb-3">
                      <div style={{
                        width: 48, height: 48, borderRadius: "50%",
                        background: m.available ? "linear-gradient(135deg, #1D9E75, #085041)" : "rgba(255,255,255,0.1)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: 20, color: "#fff"
                      }}>🔧</div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 16, color: "#fff", fontFamily: "'Rajdhani', sans-serif" }}>{m.name}</div>
                        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>{m.specialty}</div>
                      </div>
                      <div className="ms-auto">
                        <span onClick={() => toggleMechanicAvailability(m)} style={{
                          fontSize: 11, padding: "3px 9px", borderRadius: 20, fontWeight: 600, cursor: "pointer",
                          background: m.available ? "rgba(29,158,117,0.12)" : "rgba(220,53,69,0.1)",
                          border: `1px solid ${m.available ? "rgba(29,158,117,0.3)" : "rgba(220,53,69,0.3)"}`,
                          color: m.available ? "#1D9E75" : "#ff8a8a"
                        }}>● {m.available ? "Available" : "Busy"}</span>
                      </div>
                    </div>
                    <div className="d-flex gap-3 mb-3">
                      <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: 8, padding: "8px 14px", flex: 1, textAlign: "center" }}>
                        <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 18, color: "#fff" }}>{m.tasksDone}</div>
                        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>Tasks Done</div>
                      </div>
                      <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: 8, padding: "8px 14px", flex: 1, textAlign: "center" }}>
                        <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 18, color: "#ffc107" }}>⭐ {m.rating}</div>
                        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.35)" }}>Rating</div>
                      </div>
                    </div>
                    <div className="d-flex justify-content-between align-items-center">
                      <span style={{ fontSize: 12, color: "rgba(255,255,255,0.4)" }}>{m.phone || "No phone on file"}</span>
                      <button onClick={() => deleteMechanic(m)} style={{
                        background: "rgba(220,53,69,0.1)", border: "1px solid rgba(220,53,69,0.3)",
                        color: "#ff8a8a", borderRadius: 6, padding: "4px 10px", cursor: "pointer", fontSize: 12
                      }}>🗑 Remove</button>
                    </div>
                  </div>
                </div>
              ))}
              {mechanics.length === 0 && !loadError && (
                <div style={{ color: "rgba(255,255,255,0.4)", padding: 20 }}>No mechanics yet. Click "+ Add Mechanic" to add one.</div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
