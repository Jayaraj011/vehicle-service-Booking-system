import { useState, useEffect } from "react";
import { apiFetch } from "./api";

const TIME_SLOTS = ["09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM"];

export default function BookService({ navigate, user }) {
  const [step, setStep] = useState(1);
  const [services, setServices] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [selectedServices, setSelectedServices] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [booked, setBooked] = useState(false);
  const [bookingRefs, setBookingRefs] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const toggleService = (s) => {
    setSelectedServices(prev =>
      prev.some(x => x.id === s.id)
        ? prev.filter(x => x.id !== s.id)
        : [...prev, s]
    );
  };

  const totalAmount = selectedServices.reduce((sum, s) => sum + s.priceInr, 0);

  // FIX: load real services + real vehicles from the backend (was a
  // hardcoded SERVICES array on the frontend, disconnected from the
  // service catalogue admins manage in the database).
  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        const [svc, veh] = await Promise.all([
          apiFetch("/api/services"),
          apiFetch("/api/vehicles"),
        ]);
        setServices(svc);
        setVehicles(veh);
        setLoadError("");
      } catch (err) {
        console.error("Failed to load booking data:", err);
        setLoadError("Could not load services/vehicles. Please try again.");
      }
    };

    loadData();
  }, [user]);

  if (!user) {
    return (
      <div style={{ minHeight: "calc(100vh - 64px)", background: "#0a1628", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="text-center">
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔒</div>
          <h4 style={{ color: "#fff" }}>Please login to book a service</h4>
          <button onClick={() => navigate("login")} className="btn mt-3" style={{ background: "#1D9E75", color: "#fff", borderRadius: 8 }}>Login</button>
        </div>
      </div>
    );
  }

  const stepLabels = ["Select Service", "Choose Vehicle", "Pick Date & Time", "Confirm"];

  const canNext = () => {
    if (step === 1) return selectedServices.length > 0;
    if (step === 2) return !!selectedVehicle;
    if (step === 3) return date && time;
    return true;
  };

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      // The backend books one service per row, so multiple selected services
      // become multiple bookings sharing the same vehicle/date/time/notes.
      const responses = await Promise.all(
        selectedServices.map((s) =>
          apiFetch("/api/bookings", {
            method: "POST",
            body: JSON.stringify({
              serviceId: s.id,
              vehicleId: selectedVehicle.id,
              serviceDate: date,
              timeSlot: time,
              notes: notes,
            }),
          })
        )
      );

      setBookingRefs(responses.map(r => r.bookingRef || r.id));
      setBooked(true);
    } catch (error) {
      console.error("Booking Error:", error);
      alert(error.message || "Booking failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (booked) {
    return (
      <div style={{ minHeight: "calc(100vh - 64px)", background: "#0a1628", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
        <div style={{
          background: "rgba(255,255,255,0.04)", border: "1px solid rgba(29,158,117,0.3)",
          borderRadius: 20, padding: 48, textAlign: "center", maxWidth: 440, width: "100%"
        }}>
          <div style={{ fontSize: 56, marginBottom: 20 }}>🎉</div>
          <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 26, color: "#fff", marginBottom: 8 }}>Booking Confirmed!</div>
          <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 14, marginBottom: 24 }}>Your service has been booked successfully.</div>
          <div style={{ background: "rgba(29,158,117,0.1)", border: "1px solid rgba(29,158,117,0.3)", borderRadius: 12, padding: "16px 20px", marginBottom: 24, textAlign: "left" }}>
            {[
              ["Booking ID" + (bookingRefs.length > 1 ? "s" : ""), bookingRefs.join(", ")],
              ["Service" + (selectedServices.length > 1 ? "s" : ""), selectedServices.map(s => s.name).join(", ")],
              ["Vehicle", `${selectedVehicle?.name} (${selectedVehicle?.plateNumber})`],
              ["Date & Time", `${date} at ${time}`],
              ["Amount", `₹${totalAmount}`],
            ].map(([k, v]) => (
              <div key={k} className="d-flex justify-content-between py-1">
                <span style={{ color: "rgba(255,255,255,0.45)", fontSize: 13 }}>{k}</span>
                <span style={{ color: "#fff", fontWeight: 600, fontSize: 13 }}>{v}</span>
              </div>
            ))}
          </div>
          <div className="d-flex gap-3 justify-content-center">
            <button onClick={() => navigate("dashboard")} style={{
              background: "linear-gradient(135deg, #1D9E75, #0d6e56)", border: "none",
              color: "#fff", borderRadius: 8, padding: "10px 24px", fontWeight: 600, cursor: "pointer"
            }}>View Dashboard</button>
            <button onClick={() => { setBooked(false); setStep(1); setSelectedServices([]); setSelectedVehicle(null); setDate(""); setTime(""); setNotes(""); }} style={{
              background: "transparent", border: "1px solid rgba(255,255,255,0.2)",
              color: "#fff", borderRadius: 8, padding: "10px 20px", cursor: "pointer"
            }}>Book Another</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: "#0a1628", minHeight: "calc(100vh - 64px)", fontFamily: "'Rajdhani', 'Segoe UI', sans-serif" }}>
      <style>{`input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(1); }`}</style>

      <div className="container py-5">
        <div className="mb-5">
          <div style={{ color: "rgba(255,255,255,0.5)", fontSize: 14, marginBottom: 8 }}>Book a Service</div>
          <h2 style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 28, color: "#fff" }}>Schedule Your Vehicle Service</h2>
        </div>

        {loadError && (
          <div style={{ color: "#ff6b6b", background: "rgba(255,107,107,0.1)", border: "1px solid rgba(255,107,107,0.3)", borderRadius: 8, padding: "10px 16px", marginBottom: 16, fontSize: 14 }}>
            {loadError}
          </div>
        )}

        {/* Step Indicator */}
        <div className="d-flex align-items-center gap-2 mb-5 flex-wrap">
          {stepLabels.map((label, i) => {
            const n = i + 1;
            const done = n < step;
            const active = n === step;
            return (
              <div key={label} className="d-flex align-items-center gap-2">
                <div style={{
                  width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                  background: done ? "#1D9E75" : active ? "rgba(29,158,117,0.15)" : "rgba(255,255,255,0.06)",
                  border: `2px solid ${done || active ? "#1D9E75" : "rgba(255,255,255,0.15)"}`,
                  color: done ? "#fff" : active ? "#1D9E75" : "rgba(255,255,255,0.3)",
                  fontSize: 13, fontWeight: 700, transition: "all 0.3s"
                }}>{done ? "✓" : n}</div>
                <span style={{ fontSize: 13, color: active ? "#1D9E75" : done ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.3)", fontWeight: active ? 600 : 400 }}>{label}</span>
                {i < stepLabels.length - 1 && <div style={{ width: 32, height: 1, background: done ? "#1D9E75" : "rgba(255,255,255,0.1)" }} />}
              </div>
            );
          })}
        </div>

        {/* Step 1: Service Selection (multiple choice) */}
        {step === 1 && (
          <div>
            <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 14, marginBottom: 20 }}>Choose one or more services for your vehicle</div>
            <div className="row g-3">
              {services.map((s) => {
                const isSelected = selectedServices.some(x => x.id === s.id);
                return (
                  <div className="col-md-6 col-lg-4" key={s.id}>
                    <div onClick={() => toggleService(s)} style={{
                      background: isSelected ? "rgba(29,158,117,0.12)" : "rgba(255,255,255,0.03)",
                      border: `1.5px solid ${isSelected ? "#1D9E75" : "rgba(255,255,255,0.08)"}`,
                      borderRadius: 14, padding: "20px 18px", cursor: "pointer",
                      transition: "all 0.2s", boxShadow: isSelected ? "0 0 20px rgba(29,158,117,0.2)" : "none",
                      position: "relative"
                    }}>
                      <div className="d-flex justify-content-between align-items-start">
                        <div style={{ fontSize: 28, marginBottom: 10 }}>{s.icon}</div>
                        <div style={{
                          width: 20, height: 20, borderRadius: 5, display: "flex", alignItems: "center", justifyContent: "center",
                          background: isSelected ? "#1D9E75" : "rgba(255,255,255,0.06)",
                          border: `1.5px solid ${isSelected ? "#1D9E75" : "rgba(255,255,255,0.2)"}`,
                          color: "#fff", fontSize: 13
                        }}>{isSelected && "✓"}</div>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 16, color: "#fff", marginBottom: 4, fontFamily: "'Rajdhani', sans-serif" }}>{s.name}</div>
                      <div style={{ fontSize: 13, color: "rgba(255,255,255,0.45)", marginBottom: 12, lineHeight: 1.5 }}>{s.description}</div>
                      <div className="d-flex justify-content-between align-items-center">
                        <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 18, color: "#1D9E75" }}>₹{s.priceInr}</div>
                        <div style={{ fontSize: 12, color: "rgba(255,255,255,0.35)", background: "rgba(255,255,255,0.06)", padding: "3px 8px", borderRadius: 6 }}>⏱ {s.duration}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            {selectedServices.length > 0 && (
              <div style={{ marginTop: 20, color: "rgba(255,255,255,0.6)", fontSize: 14 }}>
                {selectedServices.length} service{selectedServices.length > 1 ? "s" : ""} selected · Total ₹{totalAmount}
              </div>
            )}
          </div>
        )}

        {/* Step 2: Vehicle Selection */}
        {step === 2 && (
          <div>
            <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 14, marginBottom: 20 }}>Select the vehicle to service</div>

            {!loadError && vehicles.length === 0 && (
              <div style={{ color: "rgba(255,255,255,0.45)", fontSize: 14, padding: 16 }}>
                No vehicles found. Please add a vehicle from your dashboard first.
              </div>
            )}

            <div className="row g-3">
              {vehicles.map((v) => {
                const isSelected = selectedVehicle?.id === v.id;
                return (
                  <div className="col-md-5" key={v.id}>
                    <div onClick={() => setSelectedVehicle(v)} style={{
                      background: isSelected ? "rgba(29,158,117,0.12)" : "rgba(255,255,255,0.03)",
                      border: `1.5px solid ${isSelected ? "#1D9E75" : "rgba(255,255,255,0.08)"}`,
                      borderRadius: 14, padding: 24, cursor: "pointer", transition: "all 0.2s"
                    }}>
                      <div className="d-flex align-items-center justify-content-between">
                        <div className="d-flex align-items-center gap-3">
                          <div style={{ fontSize: 32 }}>🚗</div>
                          <div>
                            <div style={{ fontWeight: 700, fontSize: 17, color: "#fff", fontFamily: "'Rajdhani', sans-serif" }}>{v.name} — {v.model}</div>
                            <div style={{ fontSize: 13, color: "#1D9E75", fontWeight: 600 }}>{v.plateNumber}</div>
                          </div>
                        </div>
                        {isSelected && <div style={{ color: "#1D9E75", fontSize: 22 }}>✓</div>}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Step 3: Date & Time */}
        {step === 3 && (
          <div style={{ maxWidth: 520 }}>
            <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 14, marginBottom: 24 }}>Choose your preferred date and time slot</div>
            <div className="mb-4">
              <label style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, fontWeight: 500, display: "block", marginBottom: 8 }}>Select Date</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)}
                min={new Date().toISOString().split("T")[0]}
                style={{
                  background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: 8, padding: "11px 14px", color: "#fff", fontSize: 15, width: "100%", outline: "none",
                  colorScheme: "dark",
                }}
              />
            </div>
            <div className="mb-4">
              <label style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, fontWeight: 500, display: "block", marginBottom: 8 }}>Select Time Slot</label>
              <div className="d-flex flex-wrap gap-2">
                {TIME_SLOTS.map((t) => (
                  <button key={t} onClick={() => setTime(t)} style={{
                    padding: "9px 16px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer",
                    background: time === t ? "rgba(29,158,117,0.15)" : "rgba(255,255,255,0.05)",
                    border: `1.5px solid ${time === t ? "#1D9E75" : "rgba(255,255,255,0.1)"}`,
                    color: time === t ? "#1D9E75" : "rgba(255,255,255,0.6)", transition: "all 0.15s"
                  }}>{t}</button>
                ))}
              </div>
            </div>
            <div>
              <label style={{ color: "rgba(255,255,255,0.65)", fontSize: 13, fontWeight: 500, display: "block", marginBottom: 8 }}>Additional Notes (optional)</label>
              <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} placeholder="Any specific issue or request..."
                style={{
                  width: "100%", padding: "11px 14px", borderRadius: 8, fontSize: 14,
                  background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)",
                  color: "#fff", outline: "none", resize: "vertical"
                }}
              />
            </div>
          </div>
        )}

        {/* Step 4: Confirm */}
        {step === 4 && (
          <div style={{ maxWidth: 480 }}>
            <div style={{ color: "rgba(255,255,255,0.55)", fontSize: 14, marginBottom: 24 }}>Review and confirm your booking</div>
            <div style={{
              background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 16, padding: 28, marginBottom: 20
            }}>
              {selectedServices.map((s, i) => (
                <div key={s.id} className="d-flex align-items-center gap-3 mb-3 pb-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
                  <div style={{ fontSize: 32 }}>{s.icon}</div>
                  <div className="flex-grow-1">
                    <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 18, color: "#fff" }}>{s.name}</div>
                    <div style={{ fontSize: 12, color: "rgba(255,255,255,0.45)" }}>{s.description}</div>
                  </div>
                  <div style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 16, color: "#1D9E75" }}>₹{s.priceInr}</div>
                </div>
              ))}
              {[
                ["🚗 Vehicle", `${selectedVehicle?.name} — ${selectedVehicle?.model} (${selectedVehicle?.plateNumber})`],
                ["📅 Date", date],
                ["⏰ Time", time],
                notes && ["📝 Notes", notes],
              ].filter(Boolean).map(([k, v]) => (
                <div key={k} className="d-flex justify-content-between py-2" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                  <span style={{ color: "rgba(255,255,255,0.45)", fontSize: 14 }}>{k}</span>
                  <span style={{ color: "#fff", fontWeight: 500, fontSize: 14 }}>{v}</span>
                </div>
              ))}
              <div className="d-flex justify-content-between pt-3 mt-1">
                <span style={{ color: "rgba(255,255,255,0.65)", fontWeight: 600 }}>Total Amount</span>
                <span style={{ fontFamily: "'Rajdhani', sans-serif", fontWeight: 700, fontSize: 22, color: "#1D9E75" }}>₹{totalAmount}</span>
              </div>
            </div>
          </div>
        )}

        {/* Navigation buttons */}
        <div className="d-flex gap-3 mt-5">
          {step > 1 && (
            <button onClick={() => setStep(step - 1)} style={{
              background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)",
              color: "#fff", borderRadius: 8, padding: "11px 24px", fontWeight: 600, cursor: "pointer", fontSize: 14
            }}>← Back</button>
          )}
          {step < 4 ? (
            <button onClick={() => setStep(step + 1)} disabled={!canNext()} style={{
              background: canNext() ? "linear-gradient(135deg, #1D9E75, #0d6e56)" : "rgba(255,255,255,0.1)",
              border: "none", color: canNext() ? "#fff" : "rgba(255,255,255,0.3)",
              borderRadius: 8, padding: "11px 28px", fontWeight: 700, cursor: canNext() ? "pointer" : "not-allowed", fontSize: 14,
              boxShadow: canNext() ? "0 4px 16px rgba(29,158,117,0.35)" : "none"
            }}>Next →</button>
          ) : (
            <button onClick={handleConfirm} disabled={submitting} style={{
              background: "linear-gradient(135deg, #1D9E75, #0d6e56)", border: "none",
              color: "#fff", borderRadius: 8, padding: "11px 28px",
              fontWeight: 700, cursor: submitting ? "not-allowed" : "pointer", fontSize: 15,
              boxShadow: "0 4px 20px rgba(29,158,117,0.45)"
            }}>{submitting ? "Booking…" : "✅ Confirm Booking"}</button>
          )}
        </div>
      </div>
    </div>
  );
}
