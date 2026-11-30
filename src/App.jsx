import { useMemo, useState } from "react";
import "./App.css";

const INITIAL_RESOURCES = [
  // Venues (Class / Lecture / Seminar / Event)
  ...[1, 2, 3, 4, 5].flatMap((floor) =>
    [1, 2, 3, ...(floor >= 3 ? [4, 5] : [])].map((hall) => ({
      id: `tc-${floor}${hall}`,
      module: "venues",
      building: "Tuition Complex (TC)",
      floor: `${["", "First", "Second", "Third", "Fourth", "Fifth"][floor]} Floor`,
      title: `TC ${floor}${hall}`,
      tag: hall > 3 ? "Mini Lecture Hall" : "Class Venue",
      adminHub: "Hall / Class Admin",
      description: `${hall > 3 ? "Mini lecture hall" : "Lecture hall"} ${hall} on the ${["", "first", "second", "third", "fourth", "fifth"][floor]} floor of the Tuition Complex.`,
      meta: `Tuition Complex · ${["", "1st", "2nd", "3rd", "4th", "5th"][floor]} Floor`,
      available: true,
      blockedSlot: "",
      actionLabel: "Request Booking",
    }))
  ),
  ...["Computer Lab", "Science Lab", "Chemistry Lab"].map((lab) => ({
    id: `tc-ground-${lab.toLowerCase().replaceAll(" ", "-")}`,
    module: "venues",
    building: "Tuition Complex (TC)",
    floor: "Ground Floor",
    title: lab,
    tag: "Laboratory",
    adminHub: "Lab / Class Admin",
    description: `${lab} on the ground floor of the Tuition Complex.`,
    meta: "Tuition Complex · Ground Floor",
    available: true,
    blockedSlot: "",
    actionLabel: "Request Lab Access",
  })),
  {
    id: "ven-1",
    module: "venueArchive",
    title: "Main Lecture Hall B2",
    tag: "Class Venue",
    adminHub: "Hall / Class Admin",
    description: "Projector, PA system, and seating for lectures, seminars, and clubs.",
    meta: "Capacity: 120",
    available: true,
    blockedSlot: "10:00 AM – 12:00 PM (Timetable Class)",
    actionLabel: "Book Venue",
  },
  {
    id: "ven-2",
    module: "venueArchive",
    title: "Innovation Hub Seminar Room",
    tag: "Event & Tech",
    adminHub: "Student Affairs / Estates Admin",
    description: "Whiteboards, power outlets, and Wi-Fi for project demos and workshops.",
    meta: "Capacity: 45",
    available: true,
    blockedSlot: "02:00 PM – 04:00 PM (Reserved)",
    actionLabel: "Book Venue",
  },
  {
    id: "ven-3",
    module: "venueArchive",
    title: "Student Amphitheater",
    tag: "Event Resource",
    adminHub: "Student Affairs / Estates Admin",
    description: "Open-air stage space + optional PA & chairs for campus events.",
    meta: "Capacity: 300",
    available: false,
    blockedSlot: "All Day Today (Maintenance / Event)",
    actionLabel: "Book Venue",
  },

  // Sports & Football Facilities
  {
    id: "spo-1",
    module: "sports",
    title: "Main Football Pitch",
    tag: "Football Venue",
    adminHub: "Sports Coordinator",
    description: "Full-size grass pitch for inter-faculty matches and squad training.",
    meta: "06:00 AM – 07:00 PM",
    available: true,
    blockedSlot: "04:00 PM – 06:00 PM (Varsity Training)",
    actionLabel: "Reserve Slot",
  },
  {
    id: "spo-2",
    module: "sports",
    title: "Indoor Basketball & Volleyball Court",
    tag: "Indoor Court",
    adminHub: "Sports Coordinator",
    description: "Hardwood court for team drills, intramurals, and evening games.",
    meta: "08:00 AM – 08:30 PM",
    available: true,
    blockedSlot: "01:00 PM – 02:30 PM (Club Practice)",
    actionLabel: "Reserve Slot",
  },
  {
    id: "spo-3",
    module: "sports",
    title: "Campus Athletics Track",
    tag: "Fitness",
    adminHub: "Sports Coordinator",
    description: "400m running track and conditioning zone for verified students.",
    meta: "06:00 AM – 07:30 PM",
    available: true,
    blockedSlot: "07:00 AM – 08:00 AM (Athletics Squad)",
    actionLabel: "Reserve Slot",
  },

  // Student Marketplace (Verified P2P)
  {
    id: "mkt-1",
    module: "marketplace",
    title: "Scientific Calculator FX-991EX",
    tag: "Electronics",
    adminHub: "Marketplace Moderator",
    description: "Tested for exams and engineering labs; includes slide cover.",
    meta: "KES 1,800 · Verified Student",
    available: true,
    blockedSlot: "",
    actionLabel: "Request Item",
  },
  {
    id: "mkt-2",
    module: "marketplace",
    title: "4-Way Surge Extension & Desk Lamp",
    tag: "Household / Hostel",
    adminHub: "Marketplace Moderator",
    description: "Ideal for hostel study desks; clean and ready for campus pickup.",
    meta: "KES 1,200 · Verified Student",
    available: true,
    blockedSlot: "",
    actionLabel: "Request Item",
  },
  {
    id: "mkt-3",
    module: "marketplace",
    title: "Data Structures & Algorithms Notes",
    tag: "Books & Notes",
    adminHub: "Marketplace Moderator",
    description: "Bound revision notes, complexity tables, and practice problems.",
    meta: "KES 450 · Verified Student",
    available: true,
    blockedSlot: "",
    actionLabel: "Request Item",
  },

  // News & Events
  {
    id: "nws-1",
    module: "news",
    title: "Annual Student Tech & Innovation Expo",
    tag: "Campus Event",
    adminHub: "Student Affairs / Estates Admin",
    description: "Demo software systems, IoT builds, and student startup ideas.",
    meta: "Friday · 09:00 AM",
    available: true,
    blockedSlot: "",
    actionLabel: "RSVP / Register",
  },
  {
    id: "nws-2",
    module: "news",
    title: "Semester Exam & Unit Registration Notice",
    tag: "Announcement",
    adminHub: "Hall / Class Admin",
    description: "Confirm registered units and exam venue allocations ahead of schedule.",
    meta: "Academic Registry",
    available: true,
    blockedSlot: "",
    actionLabel: "Log Inquiry",
  },
  {
    id: "nws-3",
    module: "news",
    title: "Inter-Departmental Football Cup",
    tag: "Sports Event",
    adminHub: "Sports Coordinator",
    description: "Submit team rosters and confirm fixture slots before Wednesday.",
    meta: "Sports Complex",
    available: true,
    blockedSlot: "",
    actionLabel: "Register Team",
  },
];

const INITIAL_REQUESTS = [
  {
    id: "REQ-101",
    resourceTitle: "TC 11",
    adminHub: "Hall / Class Admin",
    requester: "Student Club Lead (Reg: IN13/00152/23)",
    day: "Monday",
    timeSlot: "02:00 PM – 04:00 PM",
    notes: "Projector + mic check for coding workshop",
    status: "Pending",
    permitCode: null,
  },
];

const VENUE_TIME_SLOTS = [
  "09:00 AM – 11:00 AM",
  "11:00 AM – 01:00 PM",
  "01:00 PM – 03:00 PM",
  "03:00 PM – 05:00 PM",
  "05:00 PM – 07:00 PM",
  "07:00 PM – 10:00 PM · Flexible duration",
];

const SPORTS_TIME_SLOTS = [
  "08:00 AM – 10:00 AM",
  "10:00 AM – 12:00 PM",
  "02:00 PM – 04:00 PM",
  "04:00 PM – 06:00 PM",
];

export default function App() {
  const [roleView, setRoleView] = useState("user"); // "user" | "admin"
  const [activeTab, setActiveTab] = useState("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("All");
  const [requests, setRequests] = useState(INITIAL_REQUESTS);

  // Booking / Request Modal State
  const [activeResource, setActiveResource] = useState(null);
  const [requesterName, setRequesterName] = useState("");
  const [selectedDay, setSelectedDay] = useState("Monday");
  const [timeSlot, setTimeSlot] = useState(VENUE_TIME_SLOTS[0]);
  const [notes, setNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const tags = useMemo(() => {
    const unique = new Set(INITIAL_RESOURCES.filter((item) => item.module !== "venueArchive").map((item) => item.tag));
    return ["All", ...unique];
  }, []);

  const filteredResources = useMemo(() => {
    return INITIAL_RESOURCES.filter((item) => {
      const matchesTag = selectedTag === "All" || item.tag === selectedTag;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.tag.toLowerCase().includes(q);
      return matchesTag && matchesQuery;
    });
  }, [searchQuery, selectedTag]);

  function openRequestModal(resource) {
    setActiveResource(resource);
    setTimeSlot(resource.module === "venues" ? VENUE_TIME_SLOTS[0] : SPORTS_TIME_SLOTS[0]);
    setErrorMsg("");
    setNotes("");
  }

  function closeModal() {
    setActiveResource(null);
    setErrorMsg("");
  }

  function handleSubmitRequest(e) {
    e.preventDefault();
    if (!activeResource) return;

    if (!requesterName.trim()) {
      setErrorMsg("Enter your name or student registration number to submit.");
      return;
    }

    // Conflict check against blocked slot for time-based resources
    if (
      (activeResource.module === "venues" || activeResource.module === "sports") &&
      activeResource.blockedSlot &&
      activeResource.blockedSlot.toLowerCase().includes(timeSlot.toLowerCase())
    ) {
      setErrorMsg(
        `Schedule conflict detected: ${activeResource.blockedSlot}. Pick another slot.`
      );
      return;
    }

    const newReq = {
      id: `REQ-${Math.floor(102 + Math.random() * 898)}`,
      resourceTitle: activeResource.title,
      adminHub: activeResource.adminHub,
      requester: requesterName.trim(),
      day: activeResource.module === "venues" ? selectedDay : null,
      timeSlot:
        activeResource.module === "venues" || activeResource.module === "sports"
          ? timeSlot
          : "Standard Campus Slot",
      notes: notes.trim() || "No extra equipment/notes specified",
      status: "Pending",
      permitCode: null,
    };

    setRequests((prev) => [newReq, ...prev]);
    closeModal();
  }

  function handleDecision(reqId, decision) {
    setRequests((prev) =>
      prev.map((req) => {
        if (req.id !== reqId) return req;
        return {
          ...req,
          status: decision,
          permitCode:
            decision === "Approved"
              ? `CN-PERMIT-${Math.floor(1000 + Math.random() * 9000)}`
              : null,
        };
      })
    );
  }

  const byModule = (mod) => filteredResources.filter((r) => r.module === mod);

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <a href="#top" className="brand">
          <span className="brand-badge">CN</span>
          <span>Campus <b>Nexa</b></span>
        </a>
        <p className="sidebar-label">WORKSPACE</p>
        <nav className="sidebar-nav" aria-label="Primary Navigation">
          <button type="button" className={`nav-item nav-tab ${activeTab === "overview" ? "selected" : ""}`} onClick={() => { setActiveTab("overview"); setSelectedTag("All"); }}><span>⌂</span> Overview</button>
          <button type="button" className={`nav-item nav-tab ${activeTab === "venues" ? "selected" : ""}`} onClick={() => { setActiveTab("venues"); setSelectedTag("All"); }}><span>▦</span> Class venues</button>
          <a className="nav-item" href="#sports"><span>⚽</span> Sports facilities</a>
          <a className="nav-item" href="#marketplace"><span>▤</span> Marketplace</a>
          <a className="nav-item" href="#news"><span>◷</span> Events &amp; news</a>
          <a className="nav-item" href="#requests"><span>✓</span> My requests <em>{requests.length}</em></a>
        </nav>
        <div className="sidebar-bottom">
          <div className="role-caption">VIEW AS</div>
          <div className="role-switcher" role="group" aria-label="Switch Role View">
          <button
            type="button"
            className={`role-btn ${roleView === "user" ? "active" : ""}`}
            onClick={() => setRoleView("user")}
          >
            Campus User
          </button>
          <button
            type="button"
            className={`role-btn ${roleView === "admin" ? "active" : ""}`}
            onClick={() => setRoleView("admin")}
          >
            Admin Hub
          </button>
          </div>
          <div className="sidebar-note"><span className="online-dot" /> Campus services are online</div>
        </div>
      </aside>

      <main className="main-panel" id="top">
        <header className="topbar">
          <div><span className="breadcrumb">Campus Nexa</span><span className="breadcrumb-sep">/</span><strong>{activeTab === "venues" ? "Class venues" : "Dashboard"}</strong></div>
          <div className="topbar-user"><span className="avatar">{roleView === "admin" ? "A" : "S"}</span><span><b>{roleView === "admin" ? "Admin Hub" : "Campus User"}</b><small>{roleView === "admin" ? "Administrator" : "Student workspace"}</small></span></div>
        </header>
        <div className="dashboard-content">
          {activeTab === "venues" ? (
            <>
              <section className="welcome-row tab-welcome">
                <div><p className="eyebrow">CAMPUS SPACES</p><h1>Find your next venue.</h1><p>Explore lecture halls and event spaces, check availability, and send a booking request.</p></div>
                <div className="venue-summary"><span className="online-dot" /><b>{INITIAL_RESOURCES.filter((item) => item.module === "venues" && item.available).length} spaces available</b><small>{selectedDay} · 5 floors and ground floor</small></div>
              </section>
              <section className="venue-toolbar" aria-label="Filter class venues">
                <div className="availability-controls">
                  <label className="search-wrap"><span>⌕</span><input type="search" className="search-input" placeholder="Search venues..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} /></label>
                  <label className="day-picker">Check availability for
                    <select className="select-input" value={selectedDay} onChange={(e) => setSelectedDay(e.target.value)}>
                      <optgroup label="Weekdays · Classes">
                        {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((day) => <option key={day} value={day}>{day}</option>)}
                      </optgroup>
                      <optgroup label="Weekends · Student activities">
                        {["Saturday", "Sunday"].map((day) => <option key={day} value={day}>{day}</option>)}
                      </optgroup>
                    </select>
                  </label>
                </div>
                <div className="filter-pills">
                  {["All", ...new Set(INITIAL_RESOURCES.filter((item) => item.module === "venues").map((item) => item.tag))].map((tag) => (
                    <button key={tag} type="button" className={`pill ${selectedTag === tag ? "active" : ""}`} onClick={() => setSelectedTag(tag)}>{tag}</button>
                  ))}
                </div>
              </section>
              <ModuleBlock id="venues" title="Tuition Complex (TC)" subtitle="Lecture halls are grouped by floor, with mini lecture halls on floors three through five. The computer, science, and chemistry labs are on the ground floor." items={byModule("venues")} onAction={openRequestModal} groupByFloor />
            </>
          ) : (
            <>
          <section className="welcome-row">
            <div><p className="eyebrow">YOUR CAMPUS DASHBOARD</p><h1>Your campus, all in one place.</h1><p>Find a space, join an event, or discover what your campus community has to offer.</p></div>
            <a href="#venues" className="btn btn-primary">＋ <span>Make a request</span></a>
          </section>

          <section className="stats-grid" aria-label="Campus overview">
            <article className="stat-card"><span className="stat-icon violet">▦</span><div><small>Tuition Complex</small><strong>{INITIAL_RESOURCES.filter((item) => item.module === "venues").length.toString().padStart(2, "0")}</strong><span>Halls &amp; ground-floor labs</span></div></article>
            <article className="stat-card"><span className="stat-icon green">⚽</span><div><small>Sports facilities</small><strong>03</strong><span>Ready to reserve</span></div></article>
            <article className="stat-card"><span className="stat-icon amber">◷</span><div><small>Upcoming events</small><strong>02</strong><span>Happening on campus</span></div></article>
            <article className="stat-card"><span className="stat-icon blue">✓</span><div><small>My requests</small><strong>{requests.length.toString().padStart(2, "0")}</strong><span>Bookings &amp; inquiries</span></div></article>
          </section>

        <div className="toolbar">
          <div className="toolbar-heading"><div><h2>Explore campus</h2><p>Browse spaces, services, and opportunities</p></div><label className="search-wrap"><span>⌕</span><input type="search" className="search-input" placeholder="Search campus..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} /></label></div>
          <div className="filter-pills">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`pill ${selectedTag === tag ? "active" : ""}`}
                onClick={() => setSelectedTag(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        </div>

        <ModuleBlock
          id="marketplace"
          title="Student Marketplace (Verified P2P)"
          subtitle="Buy and sell textbooks, electronics, and hostel essentials among verified students."
          items={byModule("marketplace")}
          onAction={openRequestModal}
        />

        <ModuleBlock
          id="venues"
          title="Class Venues & Event Resources"
          subtitle="Check availability, avoid timetable clashes, and route requests to the right admin."
          items={byModule("venues")}
          onAction={openRequestModal}
          groupByFloor
          alt
        />

        <ModuleBlock
          id="sports"
          title="Sports & Football Facilities"
          subtitle="Reserve football pitches, indoor courts, and athletics tracks for training or matches."
          items={byModule("sports")}
          onAction={openRequestModal}
        />

        <ModuleBlock
          id="news"
          title="Campus News & Events"
          subtitle="Stay up to date with expos, sports fixtures, and official registry announcements."
          items={byModule("news")}
          onAction={openRequestModal}
          alt
        />

        <section id="requests" className="section">
          <div className="section-header">
            <h2>
              {roleView === "admin"
                ? "Campus Admin Hub — Approval Queue"
                : "My Requests, Permits & Status Updates"}
            </h2>
            <p>
              {roleView === "admin"
                ? "Review routed requests by hub, approve to generate a permit, or reject with reason."
                : "Track submitted requests, conflict checks, and generated booking permits."}
            </p>
          </div>

          <div className="requests-box">
            {requests.length === 0 ? (
              <p>No requests submitted yet.</p>
            ) : (
              requests.map((req) => (
                <div key={req.id} className="request-row">
                  <div>
                    <strong>
                      {req.id} · {req.resourceTitle}
                    </strong>
                    <p>
                      Routed to: <strong>{req.adminHub}</strong> · {req.day && <>Day: {req.day} · </>}Slot: {req.timeSlot} ·
                      By: {req.requester}
                    </p>
                    <p>Notes: {req.notes}</p>
                    {req.permitCode && (
                      <div className="permit-box">
                        Permit Issued: <strong>{req.permitCode}</strong>
                      </div>
                    )}
                  </div>

                  <div className="request-actions">
                    <span
                      className={`status-badge ${
                        req.status === "Approved"
                          ? "status-available"
                          : req.status === "Rejected"
                          ? "status-busy"
                          : "status-pending"
                      }`}
                    >
                      {req.status}
                    </span>

                    {roleView === "admin" && req.status === "Pending" && (
                      <>
                        <button
                          type="button"
                          className="btn-approve"
                          onClick={() => handleDecision(req.id, "Approved")}
                        >
                          Approve &amp; Issue Permit
                        </button>
                        <button
                          type="button"
                          className="btn-reject"
                          onClick={() => handleDecision(req.id, "Rejected")}
                        >
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
            </>
          )}
        </div>
        <footer className="footer">
          <p>Campus Nexa · CONNECT. ENGAGE. EXPERIENCE.</p>
        </footer>
      </main>

      {activeResource && (
        <div className="modal-backdrop" onClick={closeModal}>
          <form
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmitRequest}
          >
            <div>
              <span className="card-tag">Routes to: {activeResource.adminHub}</span>
              <h3 style={{ marginTop: "0.5rem" }}>{activeResource.title}</h3>
              <p>{activeResource.description}</p>
            </div>

            {errorMsg && <div className="alert-error">{errorMsg}</div>}

            {activeResource.module === "venues" && (
              <label className="form-field">
                Preferred Day
                <select className="select-input" value={selectedDay} onChange={(e) => setSelectedDay(e.target.value)}>
                  <optgroup label="Weekdays · Classes">
                    {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((day) => <option key={day} value={day}>{day}</option>)}
                  </optgroup>
                  <optgroup label="Weekends · Student activities">
                    {["Saturday", "Sunday"].map((day) => <option key={day} value={day}>{day}</option>)}
                  </optgroup>
                </select>
              </label>
            )}

            <label className="form-field">
              Your Name / Student ID
              <input
                type="text"
                className="text-input"
                placeholder="e.g., Austine Ouma · IN13/00152/23"
                value={requesterName}
                onChange={(e) => setRequesterName(e.target.value)}
              />
            </label>

            {(activeResource.module === "venues" ||
              activeResource.module === "sports") && (
              <label className="form-field">
                Preferred Time Slot
                <select
                  className="select-input"
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                >
                  {(activeResource.module === "venues" ? VENUE_TIME_SLOTS : SPORTS_TIME_SLOTS).map((slot) => (
                    <option key={slot} value={slot}>{slot}</option>
                  ))}
                </select>
              </label>
            )}

            <label className="form-field">
              Equipment / Purpose / Notes
              <input
                type="text"
                className="text-input"
                placeholder="e.g., Projector, PA system, chairs, or pickup time"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>

            <div className="request-actions" style={{ justifyContent: "flex-end" }}>
              <button
                type="button"
                className="btn"
                style={{ borderColor: "#cbd5e1" }}
                onClick={closeModal}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Check &amp; Submit Request
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}

function ModuleBlock({ id, title, subtitle, items, onAction, alt = false, groupByFloor = false }) {
  const renderCards = (cards) => (
    <div className="grid">
      {cards.map((item) => (
        <article key={item.id} className="card">
          <div>
            <div className="card-top">
              <span className="card-tag">{item.tag}</span>
              <span className={`status-badge ${item.available ? "status-available" : "status-busy"}`}>
                {item.available ? "Available" : "Unavailable"}
              </span>
            </div>
            <h3 style={{ marginTop: "0.7rem" }}>{item.title}</h3>
            <p>{item.description}</p>
          </div>
          <div>
            <div className="card-meta">{item.meta}</div>
            <button type="button" className="card-btn" style={{ marginTop: "0.75rem" }} disabled={!item.available} onClick={() => onAction(item)}>
              {item.available ? item.actionLabel : "Currently Unavailable"}
            </button>
          </div>
        </article>
      ))}
    </div>
  );

  const floors = groupByFloor
    ? [...new Set(items.map((item) => item.floor))].sort((a, b) => {
        const order = ["Ground Floor", "First Floor", "Second Floor", "Third Floor", "Fourth Floor", "Fifth Floor"];
        return order.indexOf(a) - order.indexOf(b);
      })
    : [];

  return (
    <section id={id} className={alt ? "section section-alt" : "section"}>
      <div className="section-header">
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>

      {items.length === 0 ? (
        <p>No items match your current filter.</p>
      ) : groupByFloor ? (
        <div className="floor-groups">
          {floors.map((floor) => (
            <section className="venue-floor" key={floor} aria-label={floor}>
              <div className="floor-heading"><h3>{floor}</h3><span>{items.filter((item) => item.floor === floor).length} spaces</span></div>
              {renderCards(items.filter((item) => item.floor === floor))}
            </section>
          ))}
        </div>
      ) : (
        renderCards(items)
      )}
    </section>
  );
}
