import { useState, useEffect } from "react";
import { apiFetch } from "./api";

// FIX: Vehicle "model" used to be a free-text box, which meant anyone could
// type anything with no validation. This is a fixed multiple-choice
// catalogue instead: pick a Make, then pick a Model that belongs to that
// Make. Add more makes/models here any time — no backend change needed,
// since the Vehicle entity just stores the chosen strings.
const MAKE_MODELS = {
  "Honda": ["City", "Civic", "Amaze", "WR-V", "Elevate"],
  "Maruti Suzuki": ["Swift", "Baleno", "Brezza", "Dzire", "Ertiga"],
  "Hyundai": ["i20", "Creta", "Venue", "Verna", "Exter"],
  "Tata": ["Nexon", "Punch", "Altroz", "Harrier", "Tiago"],
  "Toyota": ["Innova Crysta", "Fortuner", "Glanza", "Urban Cruiser"],
  "Mahindra": ["XUV700", "Scorpio-N", "Thar", "XUV300"],
  "Kia": ["Seltos", "Sonet", "Carens"],
};
const FUEL_TYPES = ["Petrol", "Diesel", "CNG", "Electric", "Hybrid"];

const STATUS_STYLES = {
  COMPLETED:  { bg: "rgba(29,158,117,0.12)", border: "rgba(29,158,117,0.3)", color: "#1D9E75" },
  IN_SERVICE: { bg: "rgba(99,130,255,0.12)", border: "rgba(99,130,255,0.3)", color: "#8fa7ff" },
  CONFIRMED:  { bg: "rgba(255,193,7,0.12)", border: "rgba(255,193,7,0.3)", color: "#ffc107" },
  PENDING:    { bg: "rgba(108,117,125,0.12)", border: "rgba(108,117,125,0.3)", color: "#9ca3af" },
};
const PROGRESS_STEPS = ["PENDING", "CONFIRMED", "IN_SERVICE", "COMPLETED"];
const STATUS_LABEL = { PENDING: "Pending", CONFIRMED: "Confirmed", IN_SERVICE: "In Service", COMPLETED: "Completed" };

export default function Dashboard({ navigate, user }) {
  const [bookings, setBookings] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [activeTab, setActiveTab] = useState("bookings");
  const [selectedBooking, setSelectedBooking] = useState(null);

  // Add-vehicle modal state
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [vName, setVName] = useState("");
  const [vMake, setVMake] = useState("");
  const [vModel, setVModel] = useState("");
  const [vPlate, setVPlate] = useState("");
  const [vFuel, setVFuel] = useState("");
  const [vError, setVError] = useState("");
  const [saving, setSaving] = useState(false);

  // FIX: this page used to render hardcoded mock arrays (INITIAL_BOOKINGS,
  // a hardcoded vehicle list) no matter who logged in or what they actually
  // booked. Now it loads the real data for the logged-in user.
  const loadData = async () => {
    try {
      const [b, v] = await Promise.all([
        apiFetch("/api/bookings/my"),
        apiFetch("/api/vehicles"),
      ]);
      setBookings(b);
      setVehicles(v);
      setLoadError("");
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
      setLoadError("Could not load your data. Please refresh the page.");
    }
  };

  useEffect(() => {
    if (!user) return;
    loadData();
  }, [user]);

  if (!user) {
    return (
      <div style={{ minHeight: "calc(100vh - 64px)", background: "#0a1628", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="text-center">
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
          <h4 style={{ color: "#fff" }}>Please login to view your dashboard</h4>
          <button onClick={() => navigate("login")} className="btn mt-3" style={{ background: "#1D9E75", color: "#fff", borderRadius: 8 }}>Login</button>
        </div>
      </div>
    );
  }

  const stats = [
    { label: "Total Bookings", value: bookings.length, icon: "📋", color: "#1D9E75" },
    { label: "Completed", value: bookings.filter(b => b.status === "COMPLETED").length, icon: "✅", color: "#1D9E75" },
    { label: "In Progress", value: bookings.filter(b => ["IN_SERVICE", "CONFIRMED"].includes(b.status)).length, icon: "⚙️", color: "#8fa7ff" },
    { label: "Total Spent", value: `₹${bookings.filter(b => b.status === "COMPLETED").reduce((s, b) => s + (b.amountInr || 0), 0).toLocaleString()}`, icon: "💰", color: "#ffc107" },
  ];

  const resetVehicleForm = () => {
    setVName(""); setVMake(""); setVModel(""); setVPlate(""); setVFuel(""); setVError("");
  };

  const handleAddVehicle = async () => {
    if (!vName || !vMake || !vModel || !vPlate || !vFuel) {
      setVError("Please fill in every field.");
      return;
    }
    setSaving(true);
    setVError("");
    try {
      await apiFetch("/api/vehicles", {
        method: "POST",
        body: JSON.stringify({
          name: vName,
          plateNumber: vPlate,
          model: `${vMake} ${vModel}`,
          fuelType: vFuel,
        }),
      });
      setShowAddVehicle(false);
      resetVehicleForm();
      await loadData();
    } catch (err) {
      setVError(err.message || "Failed to add vehicle.");
    } finally {
      setSaving(false);
    }
  };

  const fieldStyle = {
    width: "100%", padding: "10px 12px", borderRadius: 8, fontSize: 14,
    background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)",
    color: "#fff", outline: "none", marginBottom: 14,
  };

  return (
    <div style={{ background: "#0a1628", minHeight: "calc(100vh - 64px)", fontFamily: "'Rajdhani', 'Segoe UI', sans-serif" }}>
      <div className="container py-5">

        {/* Header */}
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
          <div>
            <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 14, marginBottom: 4 }}>Welcome back 👋</div>
            <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 28, color: "#fff", margin: 0 }}>{user.name}</h2>
          </div>
          <button onClick={() => navigate("book")} style={{
            background: "linear-gradient(135deg, #1D9E75, #0d6e56)", border: "none",
            color: "#fff", borderRadius: 8, padding: "10px 24px",
            fontWeight: 600, fontSize: 14, cursor: "pointer"
          }}>+ Book New Service</button>
        </div>

        {loadError && (
          <div style={{ color: "#ff6b6b", background: "rgba(255,107,107,0.1)", border: "1px solid rgba(255,107,107,0.3)", borderRadius: 8, padding: "10px 16px", marginBottom: 16, fontSize: 14 }}>
            {loadError}
          </div>
        )}

        {/* Stats */}
        <div className="row g-3 mb-4">
          {stats.map((s) => (
            <div className="col-6 col-md-3" key={s.label}>
              <div style={{
                background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 14, padding: "20px 18px"
              }}>
                <div style={{ fontSize: 24, marginBottom: 8 }}>{s.icon}</div>
                <div style={{ fontFamily: "'Rajdhani', sans-serif", fontSize: 26, fontWeight: 700, color: s.color }}>{s.value}</div>
                <div style={{ fontSize: 13, color: "rgba(255,255,255,0.45)" }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="d-flex gap-1 mb-4" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)", paddingBottom: 0 }}>
          {[["bookings", "📋 My Bookings"], ["vehicles", "🚗 My Vehicles"], ["profile", "👤 Profile"]].map(([key, label]) => (
            <button key={key} onClick={() => setActiveTab(key)} style={{
              background: activeTab === key ? "rgba(29,158,117,0.12)" : "transparent",
              border: "none", borderBottom: activeTab === key ? "2px solid #1D9E75" : "2px solid transparent",
              color: activeTab === key ? "#1D9E75" : "rgba(255,255,255,0.45)",
              padding: "10px 18px", fontSize: 14, fontWeight: activeTab === key ? 600 : 400,
              cursor: "pointer", borderRadius: "6px 6px 0 0", transition: "all 0.2s"
            }}>{label}</button>
          ))}
        </div>

        {/* Bookings Tab */}
        {activeTab === "bookings" && (
          <div>
            {bookings.length === 0 && (
              <div style={{ color: "rgba(255,255,255,0.45)", fontSize: 14, padding: 16 }}>
                No bookings yet. <span style={{ color: "#1D9E75", cursor: "pointer" }} onClick={() => navigate("book")}>Book a service →</span>
              </div>
            )}
            {selectedBooking ? (
              <div style={{
                background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 16, padding: 28
              }}>
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <div>
                    <div style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>Booking ID</div>
                    <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 22, color: "#fff" }}>{selectedBooking.bookingRef}</div>
                  </div>
                  <button onClick={() => setSelectedBooking(null)} style={{
                    background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.15)",
                    color: "#fff", borderRadius: 8, padding: "7px 16px", cursor: "pointer", fontSize: 13
                  }}>← Back</button>
                </div>

                <div className="mb-4">
                  <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 13, marginBottom: 12 }}>Service Progress</div>
                  <div className="d-flex align-items-center gap-2 flex-wrap">
                    {PROGRESS_STEPS.map((step, i) => {
                      const currentIdx = PROGRESS_STEPS.indexOf(selectedBooking.status);
                      const done = i <= currentIdx;
                      return (
                        <div key={step} className="d-flex align-items-center gap-2">
                          <div style={{
                            width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center",
                            justifyContent: "center", fontSize: 13,
                            background: done ? "#1D9E75" : "rgba(255,255,255,0.08)",
                            border: `2px solid ${done ? "#1D9E75" : "rgba(255,255,255,0.2)"}`,
                            color: done ? "#fff" : "rgba(255,255,255,0.3)", fontWeight: 700
                          }}>{done ? "✓" : i + 1}</div>
                          <div style={{ fontSize: 12, color: done ? "#1D9E75" : "rgba(255,255,255,0.35)", fontWeight: done ? 600 : 400 }}>{STATUS_LABEL[step]}</div>
                          {i < PROGRESS_STEPS.length - 1 && (
                            <div style={{ width: 24, height: 2, background: done && i < currentIdx ? "#1D9E75" : "rgba(255,255,255,0.1)", borderRadius: 1 }} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="row g-3">
                  {[
                    ["Service", selectedBooking.serviceName],
                    ["Vehicle", `${selectedBooking.vehicleName} (${selectedBooking.vehiclePlate})`],
                    ["Date", selectedBooking.serviceDate],
                    ["Time", selectedBooking.timeSlot],
                    ["Mechanic", selectedBooking.mechanic || "Not yet assigned"],
                    ["Amount", `₹${selectedBooking.amountInr}`],
                  ].map(([k, v]) => (
                    <div className="col-md-6" key={k}>
                      <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: 10, padding: "14px 16px", border: "1px solid rgba(255,255,255,0.08)" }}>
                        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.4)", marginBottom: 4 }}>{k}</div>
                        <div style={{ fontWeight: 600, color: "#fff", fontSize: 15 }}>{v}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="d-flex flex-column gap-3">
                {bookings.map((b) => {
                  const st = STATUS_STYLES[b.status] || STATUS_STYLES.PENDING;
                  return (
                    <div key={b.id} onClick={() => setSelectedBooking(b)} style={{
                      background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 14, padding: "20px 22px", cursor: "pointer", transition: "all 0.2s"
                    }}>
                      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
                        <div>
                          <div className="d-flex align-items-center gap-2 mb-1">
                            <span style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 17, color: "#fff" }}>{b.serviceName}</span>
                            <span style={{ fontSize: 11, background: st.bg, border: `1px solid ${st.border}`, color: st.color, padding: "2px 10px", borderRadius: 20, fontWeight: 600 }}>
                              ● {STATUS_LABEL[b.status] || b.status}
                            </span>
                          </div>
                          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.45)" }}>🚗 {b.vehicleName} ({b.vehiclePlate})</div>
                          <div style={{ fontSize: 13, color: "rgba(255,255,255,0.45)", marginTop: 2 }}>📅 {b.serviceDate} at {b.timeSlot}</div>
                        </div>
                        <div className="text-end">
                          <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 20, color: "#1D9E75" }}>₹{b.amountInr}</div>
                          <div style={{ fontSize: 12, color: "rgba(255,255,255,0.35)" }}>ID: {b.bookingRef}</div>
                          <div style={{ fontSize: 12, color: "#1D9E75", marginTop: 4 }}>View Details →</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Vehicles Tab */}
        {activeTab === "vehicles" && (
          <div className="row g-3">
            {vehicles.map((v) => (
              <div className="col-md-6" key={v.id}>
                <div style={{
                  background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 14, padding: "22px 24px"
                }}>
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <div style={{ fontSize: 36 }}>🚗</div>
                    <div>
                      <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 18, color: "#fff" }}>{v.name}</div>
                      <div style={{ fontSize: 13, color: "#1D9E75", fontWeight: 600 }}>{v.plateNumber}</div>
                    </div>
                  </div>
                  <div className="d-flex gap-3">
                    {[["Model", v.model], ["Fuel", v.fuelType]].map(([k, val]) => (
                      <div key={k} style={{ background: "rgba(255,255,255,0.06)", borderRadius: 8, padding: "8px 14px", flex: 1 }}>
                        <div style={{ fontSize: 11, color: "rgba(255,255,255,0.4)" }}>{k}</div>
                        <div style={{ fontSize: 14, fontWeight: 600, color: "#fff" }}>{val}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
            <div className="col-md-6">
              <div onClick={() => { resetVehicleForm(); setShowAddVehicle(true); }} style={{
                background: "rgba(29,158,117,0.05)", border: "1px dashed rgba(29,158,117,0.3)",
                borderRadius: 14, padding: "22px 24px", cursor: "pointer",
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 130
              }}>
                <div style={{ fontSize: 28, marginBottom: 8 }}>➕</div>
                <div style={{ color: "#1D9E75", fontWeight: 600, fontSize: 15 }}>Add New Vehicle</div>
              </div>
            </div>
          </div>
        )}

        {/* Profile Tab */}
        {activeTab === "profile" && (
          <div style={{
            background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 16, padding: 28, maxWidth: 520
          }}>
            <div className="d-flex align-items-center gap-4 mb-4">
              <div style={{
                width: 64, height: 64, borderRadius: "50%",
                background: "linear-gradient(135deg, #1D9E75, #085041)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 26, fontWeight: 700, color: "#fff"
              }}>{user.name.charAt(0)}</div>
              <div>
                <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 22, color: "#fff" }}>{user.name}</div>
                <div style={{ fontSize: 14, color: "rgba(255,255,255,0.45)" }}>{user.email}</div>
                <div className="badge mt-1" style={{ background: "rgba(29,158,117,0.15)", color: "#1D9E75", fontSize: 11 }}>
                  {user.role === "admin" ? "👑 Admin" : "🚗 Customer"}
                </div>
              </div>
            </div>
            {[["Full Name", user.name], ["Email", user.email], ["Total Bookings", bookings.length]].map(([k, v]) => (
              <div key={k} className="d-flex justify-content-between py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                <span style={{ color: "rgba(255,255,255,0.45)", fontSize: 14 }}>{k}</span>
                <span style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>{v}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Vehicle Modal */}
      {showAddVehicle && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16
        }} onClick={() => setShowAddVehicle(false)}>
          <div onClick={(e) => e.stopPropagation()} style={{
            background: "#0f1f35", border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 16, padding: 28, maxWidth: 440, width: "100%"
          }}>
            <h4 style={{ color: "#fff", fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, marginBottom: 18 }}>Add New Vehicle</h4>

            {vError && (
              <div style={{ color: "#ff6b6b", background: "rgba(255,107,107,0.1)", border: "1px solid rgba(255,107,107,0.3)", borderRadius: 8, padding: "8px 12px", marginBottom: 14, fontSize: 13 }}>
                {vError}
              </div>
            )}

            <label style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, display: "block", marginBottom: 6 }}>Nickname (e.g. "My Daily Car")</label>
            <input style={fieldStyle} value={vName} onChange={e => setVName(e.target.value)} placeholder="e.g. Family Car" />

            <label style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, display: "block", marginBottom: 6 }}>Make</label>
            <select style={fieldStyle} value={vMake} onChange={e => { setVMake(e.target.value); setVModel(""); }}>
              <option value="">Select make…</option>
              {Object.keys(MAKE_MODELS).map(m => <option key={m} value={m}>{m}</option>)}
            </select>

            <label style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, display: "block", marginBottom: 6 }}>Model</label>
            <select style={fieldStyle} value={vModel} onChange={e => setVModel(e.target.value)} disabled={!vMake}>
              <option value="">{vMake ? "Select model…" : "Choose a make first"}</option>
              {(MAKE_MODELS[vMake] || []).map(m => <option key={m} value={m}>{m}</option>)}
            </select>

            <label style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, display: "block", marginBottom: 6 }}>Fuel Type</label>
            <select style={fieldStyle} value={vFuel} onChange={e => setVFuel(e.target.value)}>
              <option value="">Select fuel type…</option>
              {FUEL_TYPES.map(f => <option key={f} value={f}>{f}</option>)}
            </select>

            <label style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, display: "block", marginBottom: 6 }}>Plate Number</label>
            <input style={fieldStyle} value={vPlate} onChange={e => setVPlate(e.target.value)} placeholder="e.g. TN 01 AB 1234" />

            <div className="d-flex gap-3 mt-2">
              <button onClick={() => setShowAddVehicle(false)} style={{
                flex: 1, background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)",
                color: "#fff", borderRadius: 8, padding: "10px", cursor: "pointer"
              }}>Cancel</button>
              <button onClick={handleAddVehicle} disabled={saving} style={{
                flex: 1, background: "linear-gradient(135deg, #1D9E75, #0d6e56)", border: "none",
                color: "#fff", borderRadius: 8, padding: "10px", fontWeight: 700, cursor: saving ? "not-allowed" : "pointer"
              }}>{saving ? "Saving…" : "Add Vehicle"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
