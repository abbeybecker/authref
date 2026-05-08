import { useState, useEffect, useCallback, useRef } from "react";

const PAYERS_KEY = "rehab-auth-payers-v2";

const DEFAULT_PAYERS = [
  "Aetna Medicare",
  "Aetna Commercial",
  "Anthem BC",
  "Cigna Medicare",
  "Cigna Healthspring",
  "Federal Blue Shield",
  "Gateway",
  "Highmark Wholecare",
  "Geisinger Commercial",
  "Geisinger Medicaid",
  "HealthPartners/Jefferson Medicaid",
  "HealthPartners/Jefferson Medicare",
  "Highmark Blue Shield",
  "Horizon BCBS of NJ",
  "Horizon NJ Health",
  "Humana",
  "Independence Administrators",
  "Independence Blue Cross",
  "Highmark Blue Cross of Delaware Medicaid",
  "Keystone 65",
  "Keystone Health Plan East",
  "Keystone First",
  "Keystone First Community Health Choices",
  "Keystone VIP Choice",
  "Oxford",
  "PA Health & Wellness",
  "Allwell",
  "Personal Choice 65 PPO",
  "TRICARE North Region",
  "UHC",
  "UHC Community",
  "UPMC",
  "UPMC Community",
].map((name, i) => ({
  id: `p${String(i).padStart(3, "0")}`,
  name,
  authPhone: "",
  faxNumber: "",
  submissionMethod: "",
  clinicalCriteria: "",
  requiredDocs: "",
  avgDaysToAuth: "",
  notes: "",
  lastUpdated: null,
  updatedBy: "",
}));

/* ── helpers ── */
const fmt = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

const uid = () => "p" + Math.random().toString(36).slice(2, 9);

/* ── colours & tokens ── */
const T = {
  bg: "#F6F5F0",
  card: "#FFFFFF",
  border: "#DDD9CE",
  accent: "#1A5F7A",
  accentLight: "#E8F2F6",
  accentDark: "#134A5F",
  text: "#2C2C2C",
  textMuted: "#71706B",
  danger: "#B44040",
  dangerBg: "#FFF0F0",
  success: "#2E7D4F",
  successBg: "#EDFAF2",
  warm: "#F0E6D3",
  warmDark: "#A69274",
  tagBg: "#EDE9DF",
};

export default function RehabAuthTool() {
  const [payers, setPayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({});
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [toast, setToast] = useState(null);
  const [userName, setUserName] = useState("");
  const [showNamePrompt, setShowNamePrompt] = useState(false);
  const searchRef = useRef(null);

  /* ── persistence ── */
  const load = useCallback(() => {
    try {
      const raw = localStorage.getItem(PAYERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setPayers(parsed);
          setLoading(false);
          return;
        }
      }
    } catch {
      /* fall through to defaults */
    }
    setPayers(DEFAULT_PAYERS);
    try {
      localStorage.setItem(PAYERS_KEY, JSON.stringify(DEFAULT_PAYERS));
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const flash = (msg, err) => {
    setToast({ msg, err });
    setTimeout(() => setToast(null), 2600);
  };

  const persist = useCallback((next) => {
    setPayers(next);
    try {
      localStorage.setItem(PAYERS_KEY, JSON.stringify(next));
    } catch {
      flash("Save failed — try again", true);
    }
  }, []);

  /* ── actions ── */
  const saveDraft = () => {
    if (!userName.trim()) {
      setShowNamePrompt(true);
      return;
    }
    const now = new Date().toISOString();
    const next = payers.map((p) =>
      p.id === selected.id
        ? { ...p, ...draft, lastUpdated: now, updatedBy: userName.trim() }
        : p
    );
    persist(next);
    setSelected({ ...selected, ...draft, lastUpdated: now, updatedBy: userName.trim() });
    setEditing(false);
    flash("Saved!");
  };

  const addPayer = () => {
    if (!newName.trim()) return;
    const np = {
      id: uid(),
      name: newName.trim(),
      authPhone: "",
      faxNumber: "",
      submissionMethod: "",
      clinicalCriteria: "",
      requiredDocs: "",
      avgDaysToAuth: "",
      notes: "",
      lastUpdated: null,
      updatedBy: "",
    };
    const next = [...payers, np].sort((a, b) => a.name.localeCompare(b.name));
    persist(next);
    setAdding(false);
    setNewName("");
    setSelected(np);
    setEditing(true);
    setDraft(np);
    flash("Payer added — fill in the details!");
  };

  const deletePayer = (id) => {
    if (!confirm("Remove this payer?")) return;
    persist(payers.filter((p) => p.id !== id));
    setSelected(null);
    setEditing(false);
    flash("Removed");
  };

  /* ── filter ── */
  const filtered = payers
    .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  const hasData = (p) => p.authPhone || p.faxNumber || p.submissionMethod;

  /* ── styles ── */
  const s = {
    wrap: {
      fontFamily: "'Source Sans 3', 'Source Sans Pro', Helvetica, Arial, sans-serif",
      color: T.text,
      background: T.bg,
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
    },
    header: {
      background: T.accent,
      color: "#fff",
      padding: "28px 32px 24px",
    },
    title: {
      fontSize: 22,
      fontWeight: 700,
      letterSpacing: "-0.3px",
      margin: 0,
    },
    subtitle: {
      fontSize: 13,
      opacity: 0.75,
      marginTop: 4,
      fontWeight: 400,
    },
    body: {
      display: "flex",
      flex: 1,
      minHeight: 0,
    },
    sidebar: {
      width: 280,
      minWidth: 280,
      borderRight: `1px solid ${T.border}`,
      background: "#fff",
      display: "flex",
      flexDirection: "column",
      overflowY: "auto",
    },
    searchWrap: {
      padding: "12px 12px 8px",
      borderBottom: `1px solid ${T.border}`,
      display: "flex",
      gap: 8,
    },
    searchInput: {
      flex: 1,
      padding: "8px 12px",
      border: `1px solid ${T.border}`,
      borderRadius: 6,
      fontSize: 14,
      outline: "none",
      fontFamily: "inherit",
    },
    addBtn: {
      padding: "8px 12px",
      background: T.accentLight,
      color: T.accent,
      border: "none",
      borderRadius: 6,
      fontSize: 18,
      fontWeight: 700,
      cursor: "pointer",
      lineHeight: 1,
    },
    listItem: (active, filled) => ({
      padding: "10px 16px",
      cursor: "pointer",
      borderBottom: `1px solid ${T.border}`,
      background: active ? T.accentLight : "transparent",
      borderLeft: active ? `3px solid ${T.accent}` : "3px solid transparent",
      display: "flex",
      alignItems: "center",
      gap: 8,
      transition: "background 0.15s",
    }),
    listName: {
      fontSize: 14,
      fontWeight: 500,
      flex: 1,
    },
    dot: (filled) => ({
      width: 8,
      height: 8,
      borderRadius: "50%",
      background: filled ? T.success : T.border,
      flexShrink: 0,
    }),
    main: {
      flex: 1,
      padding: "28px 36px",
      overflowY: "auto",
    },
    card: {
      background: T.card,
      borderRadius: 10,
      border: `1px solid ${T.border}`,
      padding: "24px 28px",
      maxWidth: 680,
    },
    cardTitle: {
      fontSize: 20,
      fontWeight: 700,
      marginBottom: 4,
    },
    cardMeta: {
      fontSize: 12,
      color: T.textMuted,
      marginBottom: 20,
    },
    fieldGroup: {
      marginBottom: 18,
    },
    label: {
      fontSize: 11,
      fontWeight: 700,
      textTransform: "uppercase",
      letterSpacing: "0.6px",
      color: T.textMuted,
      marginBottom: 4,
      display: "block",
    },
    value: {
      fontSize: 15,
      lineHeight: 1.5,
      whiteSpace: "pre-wrap",
    },
    empty: {
      fontSize: 14,
      color: T.warmDark,
      fontStyle: "italic",
    },
    input: {
      width: "100%",
      padding: "8px 12px",
      border: `1px solid ${T.border}`,
      borderRadius: 6,
      fontSize: 14,
      fontFamily: "inherit",
      outline: "none",
      boxSizing: "border-box",
    },
    textarea: {
      width: "100%",
      padding: "8px 12px",
      border: `1px solid ${T.border}`,
      borderRadius: 6,
      fontSize: 14,
      fontFamily: "inherit",
      outline: "none",
      minHeight: 72,
      resize: "vertical",
      boxSizing: "border-box",
    },
    btnRow: {
      display: "flex",
      gap: 10,
      marginTop: 20,
    },
    btn: (primary) => ({
      padding: "9px 20px",
      borderRadius: 6,
      border: primary ? "none" : `1px solid ${T.border}`,
      background: primary ? T.accent : "#fff",
      color: primary ? "#fff" : T.text,
      fontSize: 14,
      fontWeight: 600,
      cursor: "pointer",
      fontFamily: "inherit",
    }),
    dangerBtn: {
      padding: "9px 16px",
      borderRadius: 6,
      border: `1px solid ${T.danger}`,
      background: T.dangerBg,
      color: T.danger,
      fontSize: 13,
      fontWeight: 600,
      cursor: "pointer",
      marginLeft: "auto",
      fontFamily: "inherit",
    },
    toast: (err) => ({
      position: "fixed",
      bottom: 24,
      right: 24,
      padding: "12px 20px",
      borderRadius: 8,
      background: err ? T.danger : T.success,
      color: "#fff",
      fontSize: 14,
      fontWeight: 600,
      boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
      zIndex: 999,
      animation: "fadeIn 0.2s",
    }),
    emptyState: {
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      height: "100%",
      color: T.textMuted,
      fontSize: 15,
      gap: 8,
      textAlign: "center",
      padding: 40,
    },
    nameModal: {
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,0.35)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: 1000,
    },
    nameBox: {
      background: "#fff",
      borderRadius: 12,
      padding: "28px 32px",
      width: 340,
      boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
    },
    mobileSidebar: {
      width: "100%",
      minWidth: 0,
      borderRight: "none",
      borderBottom: `1px solid ${T.border}`,
      maxHeight: selected ? 0 : "none",
      overflow: selected ? "hidden" : "auto",
    },
  };

  /* ── field config ── */
  const fields = [
    { key: "authPhone", label: "Auth Phone Number", type: "input", placeholder: "e.g. 1-800-555-0199" },
    { key: "faxNumber", label: "Fax Number", type: "input", placeholder: "Fax for clinical submission" },
    { key: "submissionMethod", label: "Submission Method", type: "textarea", placeholder: "Phone, fax, portal — describe the process" },
    { key: "clinicalCriteria", label: "Clinical Criteria Used", type: "input", placeholder: "e.g. InterQual, IRF-PAI, MCG" },
    { key: "requiredDocs", label: "Required Documentation", type: "textarea", placeholder: "FIM scores, H&P, therapy eval, medical necessity letter…" },
    { key: "avgDaysToAuth", label: "Avg Days to Auth", type: "input", placeholder: "e.g. 1-2 business days" },
    { key: "notes", label: "Team Notes & Tips", type: "textarea", placeholder: "Gotchas, tips, things to always ask for…" },
  ];

  const isMobile = typeof window !== "undefined" && window.innerWidth < 640;

  if (loading) {
    return (
      <div style={{ ...s.wrap, alignItems: "center", justifyContent: "center" }}>
        <p style={{ color: T.textMuted }}>Loading payer data…</p>
      </div>
    );
  }

  return (
    <div style={s.wrap}>
      <link href="https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;500;600;700&display=swap" rel="stylesheet" />

      {/* HEADER */}
      <div style={s.header}>
        <h1 style={s.title}>Inpatient Rehab Auth Reference</h1>
        <div style={s.subtitle}>Shared payer authorization guide · HUP Social Work</div>
      </div>

      <div style={{ ...s.body, flexDirection: isMobile ? "column" : "row" }}>
        {/* SIDEBAR */}
        {(!isMobile || !selected) && (
          <div style={isMobile ? s.mobileSidebar : s.sidebar}>
            <div style={s.searchWrap}>
              <input
                ref={searchRef}
                style={s.searchInput}
                placeholder="Search payers…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button style={s.addBtn} title="Add payer" onClick={() => setAdding(true)}>+</button>
            </div>
            {adding && (
              <div style={{ padding: "10px 12px", borderBottom: `1px solid ${T.border}`, display: "flex", gap: 6 }}>
                <input
                  style={{ ...s.searchInput, fontSize: 13 }}
                  placeholder="New payer name"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addPayer()}
                  autoFocus
                />
                <button style={s.btn(true)} onClick={addPayer}>Add</button>
                <button style={s.btn(false)} onClick={() => { setAdding(false); setNewName(""); }}>✕</button>
              </div>
            )}
            <div style={{ overflowY: "auto", flex: 1 }}>
              {filtered.length === 0 && (
                <div style={{ padding: 20, textAlign: "center", color: T.textMuted, fontSize: 13 }}>No payers match</div>
              )}
              {filtered.map((p) => (
                <div
                  key={p.id}
                  style={s.listItem(selected?.id === p.id, hasData(p))}
                  onClick={() => { setSelected(p); setEditing(false); }}
                >
                  <div style={s.dot(hasData(p))} title={hasData(p) ? "Has info" : "Needs info"} />
                  <span style={s.listName}>{p.name}</span>
                </div>
              ))}
            </div>
            <div style={{ padding: "10px 16px", borderTop: `1px solid ${T.border}`, fontSize: 11, color: T.textMuted }}>
              {payers.length} payers · {payers.filter(hasData).length} with info
            </div>
          </div>
        )}

        {/* MAIN */}
        <div style={s.main}>
          {!selected ? (
            <div style={s.emptyState}>
              <span style={{ fontSize: 36 }}>📋</span>
              <strong>Select a payer from the list</strong>
              <span>to view or edit authorization info</span>
              <span style={{ fontSize: 12, marginTop: 12, maxWidth: 320 }}>
                Green dots mean info has been entered. Click any payer to add phone numbers, fax, submission details, and team notes.
              </span>
            </div>
          ) : (
            <div style={s.card}>
              {isMobile && (
                <button
                  style={{ ...s.btn(false), marginBottom: 16, fontSize: 13 }}
                  onClick={() => { setSelected(null); setEditing(false); }}
                >
                  ← Back to list
                </button>
              )}
              <div style={s.cardTitle}>{selected.name}</div>
              <div style={s.cardMeta}>
                {selected.lastUpdated
                  ? `Last updated ${fmt(selected.lastUpdated)}${selected.updatedBy ? ` by ${selected.updatedBy}` : ""}`
                  : "Not yet filled in"}
              </div>

              {!editing ? (
                <>
                  {fields.map(({ key, label }) => (
                    <div key={key} style={s.fieldGroup}>
                      <span style={s.label}>{label}</span>
                      {selected[key] ? (
                        <div style={s.value}>{selected[key]}</div>
                      ) : (
                        <div style={s.empty}>—</div>
                      )}
                    </div>
                  ))}
                  <div style={s.btnRow}>
                    <button style={s.btn(true)} onClick={() => { setDraft({ ...selected }); setEditing(true); }}>
                      Edit
                    </button>
                    <button style={s.dangerBtn} onClick={() => deletePayer(selected.id)}>
                      Remove
                    </button>
                  </div>
                </>
              ) : (
                <>
                  {fields.map(({ key, label, type, placeholder }) => (
                    <div key={key} style={s.fieldGroup}>
                      <span style={s.label}>{label}</span>
                      {type === "textarea" ? (
                        <textarea
                          style={s.textarea}
                          value={draft[key] || ""}
                          placeholder={placeholder}
                          onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                        />
                      ) : (
                        <input
                          style={s.input}
                          value={draft[key] || ""}
                          placeholder={placeholder}
                          onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                        />
                      )}
                    </div>
                  ))}
                  <div style={s.btnRow}>
                    <button style={s.btn(true)} onClick={saveDraft}>Save</button>
                    <button style={s.btn(false)} onClick={() => setEditing(false)}>Cancel</button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* NAME PROMPT */}
      {showNamePrompt && (
        <div style={s.nameModal} onClick={() => setShowNamePrompt(false)}>
          <div style={s.nameBox} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Who's making this update?</div>
            <div style={{ fontSize: 13, color: T.textMuted, marginBottom: 14 }}>
              Enter your first name so colleagues know who last edited this entry.
            </div>
            <input
              style={{ ...s.input, marginBottom: 14 }}
              placeholder="Your first name"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && userName.trim()) {
                  setShowNamePrompt(false);
                  saveDraft();
                }
              }}
              autoFocus
            />
            <div style={{ display: "flex", gap: 10 }}>
              <button
                style={s.btn(true)}
                onClick={() => {
                  if (userName.trim()) {
                    setShowNamePrompt(false);
                    saveDraft();
                  }
                }}
              >
                Continue & Save
              </button>
              <button style={s.btn(false)} onClick={() => setShowNamePrompt(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && <div style={s.toast(toast.err)}>{toast.msg}</div>}
    </div>
  );
}
