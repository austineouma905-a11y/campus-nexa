import { useEffect, useMemo, useState } from "react";
import "./App.css";
import "./ProfileModal.css";
import "./StudentVerification.css";
import { useRef } from "react";
import officialVenueRooms from "./officialVenueRooms.json";
import { supabase } from "./lib/supabase.js";

const BASE_RESOURCES = [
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
  ...[5, 6].map((lab) => ({
    id: `computer-lab-${lab}-school-mess-route`,
    module: "venues",
    building: "Computer Labs",
    floor: "Floor not specified",
    title: `Lab ${lab}`,
    tag: "Laboratory",
    adminHub: "Lab / Class Admin",
    description: `Computer Lab ${lab}, on the way to the School Mess.`,
    meta: "On the way to the School Mess",
    available: true,
    blockedSlot: "",
    actionLabel: "Request Lab Access",
  })),
  ...[20, 26, 22, 24].map((hall) => ({
    id: `law-school-lh-${hall}`,
    module: "venues",
    building: "Law School",
    floor: "Floor not specified",
    title: `LH ${hall}`,
    tag: "Lecture Hall",
    adminHub: "Hall / Class Admin",
    description: `Lecture Hall ${hall} in the Law School.`,
    meta: "Law School",
    available: true,
    blockedSlot: "",
    actionLabel: "Request Booking",
  })),
  ...[33, 38].map((hall) => ({
    id: `agriculture-lh-${hall}`,
    module: "venues",
    building: "School of Agriculture",
    floor: "Floor not specified",
    title: `LH ${hall}`,
    tag: "Lecture Hall",
    adminHub: "Hall / Class Admin",
    description: `Lecture Hall ${hall} in the School of Agriculture.`,
    meta: "School of Agriculture",
    available: true,
    blockedSlot: "",
    actionLabel: "Request Booking",
  })),
  {
    id: "old-amphitheater-at",
    module: "venues",
    building: "Old Amphitheater",
    floor: "Floor not specified",
    title: "AT",
    tag: "Lecture Hall",
    adminHub: "Hall / Class Admin",
    description: "AT is the large hall in the Old Amphitheater. Reserved for SDA on Saturdays and Catholic Mass on Sundays from approximately 8:00 AM to 2:00 PM.",
    meta: "Old Amphitheater",
    available: true,
    blockedSlot: "",
    recurringBlocks: {
      Saturday: { allDay: true, label: "Reserved for SDA" },
      Sunday: { timeRange: { start: "08:00 AM", end: "02:00 PM" }, label: "Catholic Mass, approximately 8:00 AM - 2:00 PM" },
    },
    actionLabel: "Request Booking",
  },
  ...[
    { title: "PVG", floor: "Ground Floor" },
    { title: "PV1", floor: "First Floor" },
    { title: "PV2", floor: "Second Floor" },
  ].map(({ title, floor }) => ({
    id: `pavilion-${title.toLowerCase()}`,
    module: "venues",
    building: "Pavilion",
    floor,
    title,
    tag: "Class Venue",
    adminHub: "Hall / Class Admin",
    description: `${title} is on the ${floor.toLowerCase()} of the Pavilion.`,
    meta: `Pavilion · ${floor}`,
    available: true,
    blockedSlot: "",
    recurringBlocks: {
      Sunday: { slots: [0, 1, 2], label: "Reserved for CU, approximately 8:00 AM - 2:00 PM" },
    },
    actionLabel: "Request Booking",
  })),
  {
    id: "school-hospital-annex-sagini-hall",
    module: "venues",
    building: "School Hospital (Annex)",
    floor: "Floor not specified",
    title: "Sagini Hall",
    tag: "Class Venue",
    adminHub: "Hall / Class Admin",
    description: "A simple roofed hall near the School Hospital (Annex).",
    meta: "Simple roofed hall · Near School Hospital (Annex)",
    available: true,
    blockedSlot: "",
    actionLabel: "Request Booking",
  },
  {
    id: "c-block-new-amphitheater",
    module: "venues",
    building: "C Block",
    floor: "Ground & First Floors",
    title: "New Amphitheater",
    tag: "Event Resource",
    adminHub: "Student Affairs / Estates Admin",
    description: "The New Amphitheater in C Block spans the ground and first floors.",
    meta: "C Block · Ground to First Floor",
    available: true,
    blockedSlot: "",
    actionLabel: "Request Venue",
  },
  ...[
    { title: "CG1", floor: "Ground Floor" },
    { title: "C22", floor: "Second Floor" },
    { title: "C31", floor: "Third Floor" },
  ].map((room) => ({
    id: `c-block-${room.title.toLowerCase()}`,
    module: "venues",
    building: "C Block",
    floor: room.floor,
    title: room.title,
    tag: "Class Venue",
    adminHub: "Hall / Class Admin",
    description: `${room.title} is a venue on the ${room.floor.toLowerCase()} of C Block.`,
    meta: `C Block · ${room.floor}`,
    available: true,
    blockedSlot: "",
    actionLabel: "Request Booking",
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
    blockedSlot: "10:00 AM - 12:00 PM (Timetable Class)",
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
    blockedSlot: "02:00 PM - 04:00 PM (Reserved)",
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
    description: "The main football ground in front of the Pavilion.",
    meta: "06:00 AM - 07:00 PM",
    available: true,
    blockedSlot: "04:00 PM - 06:00 PM (Varsity Training)",
    actionLabel: "Reserve Slot",
  },
  {
    id: "spo-2",
    module: "sports",
    title: "Volleyball Courts (2)",
    tag: "Volleyball Venue",
    adminHub: "Sports Coordinator",
    description: "Two volleyball grounds with two nets, beside the main football pitch in front of the Pavilion.",
    meta: "08:00 AM - 08:30 PM",
    available: true,
    blockedSlot: "01:00 PM - 02:30 PM (Club Practice)",
    actionLabel: "Reserve Slot",
  },
  {
    id: "spo-5",
    module: "sports",
    title: "Basketball Court",
    tag: "Basketball Venue",
    adminHub: "Sports Coordinator",
    description: "In front of the Pavilion, before the running track and main field.",
    meta: "In front of the Pavilion",
    available: true,
    blockedSlot: "",
    actionLabel: "Reserve Slot",
  },
  {
    id: "spo-6",
    module: "sports",
    title: "Roll Ball & Tennis Training Ground",
    tag: "Roll Ball / Tennis",
    adminHub: "Sports Coordinator",
    description: "To the left of the basketball court; shared for Roll Ball training and tennis.",
    meta: "Left of the basketball court",
    available: true,
    blockedSlot: "",
    actionLabel: "Reserve Slot",
  },
  {
    id: "spo-3",
    module: "sports",
    title: "Campus Athletics Track",
    tag: "Fitness",
    adminHub: "Sports Coordinator",
    description: "The running track is in front of the Pavilion, after the basketball court and before the main field.",
    meta: "06:00 AM - 07:30 PM",
    available: true,
    blockedSlot: "07:00 AM - 08:00 AM (Athletics Squad)",
    actionLabel: "Reserve Slot",
  },
  {
    id: "spo-4",
    module: "sports",
    title: "Hockey Ground",
    tag: "Hockey Venue",
    adminHub: "Sports Coordinator",
    description: "At the far end, by the staircases at the field exit toward the main gate.",
    meta: "Near the field exit toward the main gate",
    available: true,
    blockedSlot: "",
    actionLabel: "Reserve Slot",
  },
  {
    id: "spo-7",
    module: "sports",
    title: "Karate Training",
    tag: "Martial Arts",
    adminHub: "Sports Coordinator",
    description: "Karate training held in LH 38 at the School of Agriculture.",
    meta: "Usually 5:00 PM - 7:00 PM",
    available: true,
    blockedSlot: "",
    actionLabel: "Request Training Details",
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
  {
    id: "nws-4",
    module: "news",
    title: "Typical Academic Calendar Periods",
    tag: "Academic Calendar",
    adminHub: "Academic Registry",
    description: "The first semester usually begins in late August or early September, the second semester usually begins in January, and graduation is usually held in mid-to-late December. During graduation, first-year admission week, and the full following week for Freshers Orientation, PV facilities and sports grounds around the Pavilion and main field are reserved, with no other activities in those areas. Sports venues away from the Pavilion and main field area, such as the Hockey Ground, are excluded from these reservations. Cultural Week usually takes place during the first month of the second semester; it occupies the Pavilion and Basketball Court while the main field remains available.",
    meta: "Usual schedule · Confirm exact dates with the Academic Registry",
    available: true,
    blockedSlot: "",
    actionLabel: "Log Inquiry",
  },
  {
    id: "nws-5",
    module: "news",
    title: "Freshers Night",
    tag: "Campus Event",
    adminHub: "Student Affairs / Estates Admin",
    description: "An evening event on the final day of Freshers Orientation, using the same Pavilion and nearby sports grounds as Orientation.",
    meta: "Final day of Freshers Orientation · Evening",
    available: true,
    blockedSlot: "",
    actionLabel: "RSVP / Register",
  },
  {
    id: "nws-6",
    module: "news",
    title: "Cultural Week",
    tag: "Campus Event",
    adminHub: "Student Affairs / Estates Admin",
    description: "Usually held during the first month of the second semester. The event uses the Pavilion and Basketball Court; the main field remains available.",
    meta: "Usually during the first month of second semester",
    available: true,
    blockedSlot: "",
    actionLabel: "RSVP / Register",
  },
];

function roomDisplayName(officialName) {
  const name = officialName.replace(/^KSU\s+/i, "");
  if (name.toUpperCase() === "SAGINI") return "Sagini Hall";
  if (name.toUpperCase().startsWith("COMP LAB")) return name.replace("COMP LAB", "Lab");
  return name;
}

function roomBuilding(officialName) {
  const name = officialName.replace(/^KSU\s+/i, "").toUpperCase();
  if (name.startsWith("TCG") || name.startsWith("TC")) return "Tuition Complex (TC)";
  if (/^C(?:G|\d)/.test(name)) return "C Block";
  if (name.startsWith("PV")) return "Pavilion";
  if (name.startsWith("COMP LAB")) return "Computer Labs";
  if (name.startsWith("FONDLAB")) return "Foundation Labs";
  if (name.startsWith("SAGINI")) return "School Hospital (Annex)";
  if (name.startsWith("LH")) return "Main Campus Lecture Halls";
  if (name.startsWith("LG")) return "Main Campus Tutorial Rooms";
  if (name.startsWith("ATG")) return "Old Amphitheater";
  return "Main Campus Classrooms";
}

function roomFloor(officialName) {
  const name = officialName.replace(/^KSU\s+/i, "").toUpperCase();
  const tcRoom = name.match(/^TC([1-5])\d$/);
  if (tcRoom) return `${["", "First", "Second", "Third", "Fourth", "Fifth"][Number(tcRoom[1])]} Floor`;
  if (name.startsWith("TCG") || name === "PVG") return "Ground Floor";
  if (name === "PV1") return "First Floor";
  if (name === "PV2") return "Second Floor";
  return "Floor not specified";
}

const venueRooms = officialVenueRooms.filter(
  ({ officialName }) => roomBuilding(officialName) !== "Main Campus Classrooms"
);

const officialCapacities = new Map(
  venueRooms.map(({ officialName, capacity }) => [
    roomDisplayName(officialName).toLowerCase().replace(/[^a-z0-9]/g, ""),
    capacity,
  ])
);
const officialSchedules = new Map(
  venueRooms.map(({ officialName, scheduledPeriods }) => [
    roomDisplayName(officialName).toLowerCase().replace(/[^a-z0-9]/g, ""),
    scheduledPeriods,
  ])
);
const normalizedExistingVenueNames = new Set(
  BASE_RESOURCES.filter((item) => item.module === "venues").map((item) =>
    item.title.toLowerCase().replace(/[^a-z0-9]/g, "")
  )
);
const seenOfficialRoomNames = new Set();
const OFFICIAL_ROOM_RESOURCES = venueRooms
  .filter(({ officialName }) => {
    const normalizedName = roomDisplayName(officialName).toLowerCase().replace(/[^a-z0-9]/g, "");
    if (normalizedExistingVenueNames.has(normalizedName) || seenOfficialRoomNames.has(normalizedName)) return false;
    seenOfficialRoomNames.add(normalizedName);
    return true;
  })
  .map(({ officialName, capacity, scheduledPeriods }) => {
    const title = roomDisplayName(officialName);
    return {
      id: `official-room-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
      module: "venues",
      building: roomBuilding(officialName),
      floor: roomFloor(officialName),
      title,
      tag: /lab/i.test(title) ? "Laboratory" : /^(LH|Sagini)/i.test(title) ? "Lecture Hall" : "Class Venue",
      adminHub: /lab/i.test(title) ? "Lab / Class Admin" : "Hall / Class Admin",
      description: `${officialName} is listed in the official 2026 teaching timetable.${capacity ? ` Seating capacity: ${capacity}.` : ""}`,
      meta: `${officialName}${capacity ? ` · Capacity: ${capacity}` : " · Capacity not stated"}`,
      available: true,
      scheduledPeriods,
      blockedSlot: "",
      actionLabel: "Request Booking",
    };
  });

const INITIAL_RESOURCES = [
  ...BASE_RESOURCES.map((item) => {
    if (item.module !== "venues") return item;
    const normalizedTitle = item.title.toLowerCase().replace(/[^a-z0-9]/g, "");
    const capacity = officialCapacities.get(normalizedTitle);
    const scheduledPeriods = officialSchedules.get(normalizedTitle);
    if (!capacity && !scheduledPeriods) return item;
    return {
      ...item,
      ...(capacity ? { meta: `${item.meta} · Capacity: ${capacity}` } : {}),
      ...(scheduledPeriods ? { scheduledPeriods } : {}),
    };
  }),
  ...OFFICIAL_ROOM_RESOURCES,
];

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

const VENUE_TIME_SLOTS = [
  "09:00 AM - 11:00 AM",
  "11:00 AM - 01:00 PM",
  "01:00 PM - 03:00 PM",
  "03:00 PM - 05:00 PM",
  "05:00 PM - 07:00 PM",
  "07:00 PM - 10:00 PM (Flexible duration)",
];

function getRecurringBlock(item, day) {
  return item.recurringBlocks?.[day] ?? null;
}

function parseClockMinutes(value) {
  const match = value.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return null;
  const hour = Number(match[1]) % 12 + (match[3].toUpperCase() === "PM" ? 12 : 0);
  return hour * 60 + Number(match[2]);
}

function isRecurringSlotBlocked(item, day, slot) {
  const block = getRecurringBlock(item, day);
  if (!block) return false;
  if (block.allDay) return true;
  const slotIndex = VENUE_TIME_SLOTS.indexOf(slot);
  if (block.slots?.includes(slotIndex)) return true;
  if (!block.timeRange || !slot) return false;
  const [slotStart, slotEnd] = slot.split(" - ");
  const slotStartMinutes = parseClockMinutes(slotStart);
  const slotEndMinutes = parseClockMinutes(slotEnd);
  const blockStartMinutes = parseClockMinutes(block.timeRange.start);
  const blockEndMinutes = parseClockMinutes(block.timeRange.end);
  return [slotStartMinutes, slotEndMinutes, blockStartMinutes, blockEndMinutes].every(Number.isFinite)
    && slotStartMinutes < blockEndMinutes
    && blockStartMinutes < slotEndMinutes;
}

function getVenueStatusKey(venueId, day, slot) {
  return `${venueId}|${day}|${slot}`;
}

const SPORTS_TIME_SLOTS = [
  "08:00 AM - 10:00 AM",
  "10:00 AM - 12:00 PM",
  "02:00 PM - 04:00 PM",
  "04:00 PM - 06:00 PM",
];

function getNameInitials(name = "") {
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2)
    .map((part) => part[0].toUpperCase()).join("");
  return initials || "S";
}

export default function App({ session, onSignOut }) {
  // Campus requests remain the student view; only the verification queue is
  // exposed to accounts with a server-verified super-admin assignment.
  const roleView = "user";
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const savedTab = window.sessionStorage.getItem("campus-nexa-active-tab");
      return ["overview", "venues", "sports", "marketplace", "news", "requests", "student-verifications"].includes(savedTab) ? savedTab : "overview";
    } catch {
      return "overview";
    }
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("All");
  const [requests, setRequests] = useState([]);
  const [requestsLoadError, setRequestsLoadError] = useState("");
  const [profileData, setProfileData] = useState(null);
  const [profileRoles, setProfileRoles] = useState([]);
  const [verificationStatus, setVerificationStatus] = useState(null);
  const [verificationError, setVerificationError] = useState("");
  const [verificationNotice, setVerificationNotice] = useState("");
  const [idImageFile, setIdImageFile] = useState(null);
  const [faceImageFile, setFaceImageFile] = useState(null);
  const [faceImagePreview, setFaceImagePreview] = useState("");
  const [selfieCameraOpen, setSelfieCameraOpen] = useState(false);
  const [selfieCameraStream, setSelfieCameraStream] = useState(null);
  const selfieVideoRef = useRef(null);
  const [verificationBusy, setVerificationBusy] = useState(false);
  const [verificationConsent, setVerificationConsent] = useState(false);
  const [verificationQueue, setVerificationQueue] = useState([]);
  const isSuperAdmin = profileRoles.some((assignment) => assignment.role === "super_admin");

  useEffect(() => {
    if (selfieVideoRef.current && selfieCameraStream) {
      selfieVideoRef.current.srcObject = selfieCameraStream;
      selfieVideoRef.current.play().catch(() => {});
    }
    return () => {
      if (selfieCameraStream) selfieCameraStream.getTracks().forEach((track) => track.stop());
    };
  }, [selfieCameraStream, selfieCameraOpen]);

  useEffect(() => () => {
    if (faceImagePreview) URL.revokeObjectURL(faceImagePreview);
  }, [faceImagePreview]);
  const [profileLoadError, setProfileLoadError] = useState("");
  const [profilePhotoUrl, setProfilePhotoUrl] = useState("");
  const [profilePhotoPreview, setProfilePhotoPreview] = useState("");
  const [profilePhotoFile, setProfilePhotoFile] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [customizingProfile, setCustomizingProfile] = useState(false);
  const [profileNameDraft, setProfileNameDraft] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileNotice, setProfileNotice] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [selectedVenueSlot, setSelectedVenueSlot] = useState(VENUE_TIME_SLOTS[0]);
  const [venueStatuses, setVenueStatuses] = useState(() => {
    try {
      return JSON.parse(window.localStorage.getItem("campus-nexa-venue-statuses") || "{}");
    } catch {
      return {};
    }
  });

  // Booking / Request Modal State
  const [activeResource, setActiveResource] = useState(null);
  const [selectedDay, setSelectedDay] = useState("Monday");
  const [timeSlot, setTimeSlot] = useState(VENUE_TIME_SLOTS[0]);
  const [notes, setNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/booking-requests`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load saved booking requests.");
        return response.json();
      })
      .then((savedRequests) => {
        if (!cancelled) {
          setRequests(savedRequests);
          setRequestsLoadError("");
        }
      })
      .catch(() => {
        if (!cancelled) setRequestsLoadError("Could not load requests. Check that the backend is running.");
      });
    return () => { cancelled = true; };
  }, [session.access_token]);

  useEffect(() => {
    if (!profileData || isSuperAdmin || activeTab !== "student-verifications") return;
    setActiveTab("overview");
    try {
      window.sessionStorage.setItem("campus-nexa-active-tab", "overview");
    } catch {
      // Keep the verified user's navigation usable without browser storage.
    }
  }, [activeTab, isSuperAdmin, profileData]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/verification/me`, { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load student verification.");
        return result;
      })
      .then((result) => { if (!cancelled) setVerificationStatus(result); })
      .catch((error) => { if (!cancelled) setVerificationError(error.message); });
    return () => { cancelled = true; };
  }, [session.access_token]);

  useEffect(() => {
    if (!isSuperAdmin || activeTab !== "student-verifications") return undefined;
    let cancelled = false;
    fetch(`${API_BASE_URL}/admin/student-verifications`, { headers: { Authorization: `Bearer ${session.access_token}` } })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load the review queue.");
        return result;
      })
      .then((result) => { if (!cancelled) { setVerificationQueue(result); setVerificationError(""); } })
      .catch((error) => { if (!cancelled) setVerificationError(error.message); });
    return () => { cancelled = true; };
  }, [activeTab, isSuperAdmin, session.access_token]);

  async function submitStudentVerification(event) {
    event.preventDefault();
    setVerificationError("");
    setVerificationNotice("");
    if (!idImageFile || !faceImageFile) {
      setVerificationError("Upload a photo of your student ID and take a selfie.");
      return;
    }
    if (!verificationConsent) {
      setVerificationError("Please confirm that you understand how these images will be used.");
      return;
    }
    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (![idImageFile, faceImageFile].every((file) => allowed.includes(file.type) && file.size <= 10 * 1024 * 1024)) {
      setVerificationError("Use JPG, PNG, or WebP images up to 10 MB each.");
      return;
    }
    setVerificationBusy(true);
    try {
      const idImagePath = `${session.user.id}/student-id.jpg`;
      const faceImagePath = `${session.user.id}/face.jpg`;
      const bucket = supabase.storage.from("student-verification");
      const idUpload = await bucket.upload(idImagePath, idImageFile, { upsert: false, contentType: idImageFile.type });
      if (idUpload.error) throw idUpload.error;
      const faceUpload = await bucket.upload(faceImagePath, faceImageFile, { upsert: false, contentType: faceImageFile.type });
      if (faceUpload.error) {
        await bucket.remove([idImagePath]);
        throw faceUpload.error;
      }
      const response = await fetch(`${API_BASE_URL}/verification/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ idImagePath, faceImagePath, consent: verificationConsent }),
      });
      const result = await response.json();
      if (!response.ok) {
        await bucket.remove([idImagePath, faceImagePath]);
        throw new Error(result.error || "Could not submit verification.");
      }
      setVerificationStatus(result);
      setVerificationNotice(result.notificationSent
        ? "Your photos were submitted, and the super admin was emailed."
        : "Your photos were submitted, but the admin email could not be sent. Please contact the super admin.");
      setIdImageFile(null);
      setFaceImageFile(null);
      setFaceImagePreview("");
    } catch (error) {
      setVerificationError(error.message || "Could not submit verification.");
    } finally {
      setVerificationBusy(false);
    }
  }

  async function openSelfieCamera() {
    setVerificationError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setVerificationError("This browser cannot open a camera. Use a recent browser over HTTPS or localhost.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      setSelfieCameraStream(stream);
      setSelfieCameraOpen(true);
    } catch (error) {
      setVerificationError(error.name === "NotAllowedError"
        ? "Allow camera access in your browser settings, then try again."
        : "Could not open the camera. Check that it is connected and not being used by another app.");
    }
  }

  function closeSelfieCamera() {
    selfieCameraStream?.getTracks().forEach((track) => track.stop());
    setSelfieCameraStream(null);
    setSelfieCameraOpen(false);
  }

  function captureSelfie() {
    const video = selfieVideoRef.current;
    if (!video?.videoWidth || !video.videoHeight) {
      setVerificationError("The camera is still starting. Try capturing again in a moment.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) {
        setVerificationError("Could not capture the selfie. Please try again.");
        return;
      }
      setFaceImageFile(new File([blob], "student-selfie.jpg", { type: "image/jpeg" }));
      setFaceImagePreview(URL.createObjectURL(blob));
      closeSelfieCamera();
    }, "image/jpeg", 0.9);
  }

  async function decideStudentVerification(userId, decision) {
    setVerificationError("");
    try {
      const response = await fetch(`${API_BASE_URL}/admin/student-verifications/${userId}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save the review.");
      setVerificationQueue((queue) => queue.filter((item) => item.userId !== userId));
    } catch (error) {
      setVerificationError(error.message || "Could not save the review.");
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE_URL}/me`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Could not load your profile.");
        return result;
      })
      .then(({ profile, roles }) => {
        if (cancelled) return;
        setProfileData(profile);
        setProfileRoles(roles);
        setProfileNameDraft(profile.fullName || "");
        setProfileLoadError("");
      })
      .catch((error) => {
        if (!cancelled) setProfileLoadError(error.message || "Could not load your profile.");
      });
    return () => { cancelled = true; };
  }, [session.access_token]);

  useEffect(() => {
    if (!profileData?.avatarPath || !supabase) {
      setProfilePhotoUrl("");
      return undefined;
    }
    let cancelled = false;
    supabase.storage.from("profile-photos")
      .createSignedUrl(profileData.avatarPath, 60 * 60)
      .then(({ data, error }) => {
        if (!cancelled) setProfilePhotoUrl(error ? "" : data.signedUrl);
      });
    return () => { cancelled = true; };
  }, [profileData?.avatarPath]);

  useEffect(() => {
    if (!profilePhotoFile) {
      setProfilePhotoPreview("");
      return undefined;
    }
    const previewUrl = URL.createObjectURL(profilePhotoFile);
    setProfilePhotoPreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [profilePhotoFile]);

  useEffect(() => {
    function syncVenueStatuses(event) {
      if (event.key !== "campus-nexa-venue-statuses") return;
      try {
        setVenueStatuses(JSON.parse(event.newValue || "{}"));
      } catch {
        setVenueStatuses({});
      }
    }
    window.addEventListener("storage", syncVenueStatuses);
    return () => window.removeEventListener("storage", syncVenueStatuses);
  }, []);

  function markVenueStatus(resource, status) {
    const key = getVenueStatusKey(resource.id, selectedDay, selectedVenueSlot);
    const nextStatuses = { ...venueStatuses, [key]: status };
    setVenueStatuses(nextStatuses);
    try {
      window.localStorage.setItem("campus-nexa-venue-statuses", JSON.stringify(nextStatuses));
    } catch {
      // Keep this tab's status usable if browser storage is unavailable.
    }
  }

  function navigateToTab(tab) {
    setActiveTab(tab);
    try {
      window.sessionStorage.setItem("campus-nexa-active-tab", tab);
    } catch {
      // Keep navigation working when browser storage is unavailable.
    }
    setSelectedTag("All");
    setSearchQuery("");
    window.scrollTo(0, 0);
  }

  function openProfile() {
    setProfileOpen(true);
    setCustomizingProfile(false);
    setProfileError("");
    setProfileNotice("");
    setProfileNameDraft(profileData?.fullName || session.user.user_metadata?.full_name || "");
  }

  function handleProfilePhotoChange(event) {
    const file = event.target.files?.[0] || null;
    setProfileError("");
    if (!file) {
      setProfilePhotoFile(null);
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setProfileError("Choose a JPG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileError("The photo must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }
    setProfilePhotoFile(file);
  }

  async function saveProfile(event) {
    event.preventDefault();
    setProfileError("");
    setProfileNotice("");
    const fullName = profileNameDraft.trim();
    if (fullName.length < 2 || fullName.length > 80) {
      setProfileError("Name must be between 2 and 80 characters.");
      return;
    }

    setProfileSaving(true);
    try {
      let avatarPath;
      if (profilePhotoFile) {
        const extension = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[profilePhotoFile.type];
        avatarPath = `${session.user.id}/avatar-${Date.now()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("profile-photos")
          .upload(avatarPath, profilePhotoFile, { contentType: profilePhotoFile.type, upsert: false });
        if (uploadError) throw uploadError;
      }

      const response = await fetch(`${API_BASE_URL}/me/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ fullName, ...(avatarPath ? { avatarPath } : {}) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save your profile.");
      setProfileData(result.profile);
      setProfileNameDraft(result.profile.fullName);
      setProfilePhotoFile(null);
      setCustomizingProfile(false);
      setProfileNotice("Profile updated.");
    } catch (error) {
      setProfileError(error.message || "Could not save your profile.");
    } finally {
      setProfileSaving(false);
    }
  }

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
    setTimeSlot(resource.module === "venues" ? selectedVenueSlot : SPORTS_TIME_SLOTS[0]);
    setErrorMsg("");
    setNotes("");
  }

  function closeModal() {
    setActiveResource(null);
    setErrorMsg("");
  }

  async function handleSubmitRequest(e) {
    e.preventDefault();
    if (!activeResource) return;

    if (activeResource.module === "venues") {
      const recurringBlock = getRecurringBlock(activeResource, selectedDay);
      if (isRecurringSlotBlocked(activeResource, selectedDay, timeSlot)) {
        setErrorMsg(`Schedule conflict: ${recurringBlock.label}. Pick another day or time.`);
        return;
      }
      const repStatus = venueStatuses[getVenueStatusKey(activeResource.id, selectedDay, timeSlot)];
      if (repStatus === "in-use") {
        setErrorMsg("The class representative marked this venue as in use for that period.");
        return;
      }
      const hasScheduledClass = activeResource.scheduledPeriods?.[selectedDay]?.includes(timeSlot);
      if (hasScheduledClass && repStatus !== "available") {
        setErrorMsg("A class representative must confirm this scheduled class period is available before you can request the venue.");
        return;
      }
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

    const request = {
      resourceId: activeResource.id,
      resourceTitle: activeResource.title,
      adminHub: activeResource.adminHub,
      day: activeResource.module === "venues" ? selectedDay : null,
      timeSlot:
        activeResource.module === "venues" || activeResource.module === "sports"
          ? timeSlot
          : "Standard Campus Slot",
      notes: notes.trim() || "No extra equipment/notes specified",
    };

    try {
      const response = await fetch(`${API_BASE_URL}/booking-requests`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(request),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save your request.");
      setRequests((prev) => [result, ...prev]);
      setRequestsLoadError("");
      closeModal();
    } catch (error) {
      setErrorMsg(error.message || "Could not save your request. Check that the backend is running.");
    }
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
  const displayName = profileData?.fullName || session.user.user_metadata?.full_name || "Student";
  const roleDescription = profileRoles.length
    ? profileRoles.map((role) => role.role === "super_admin"
      ? "Super admin"
      : `Approver${role.scopeId ? ` · ${role.scopeId}` : ""}`).join(", ")
    : "Student";

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <a href="#top" className="brand">
          <span className="brand-badge">CN</span>
          <span>Campus <b>Nexa</b></span>
        </a>
        <p className="sidebar-label">WORKSPACE</p>
        <nav className="sidebar-nav" aria-label="Primary Navigation">
          <button type="button" className={`nav-item nav-tab ${activeTab === "overview" ? "selected" : ""}`} onClick={() => navigateToTab("overview")}><DashboardIcon name="home" /> Overview</button>
          <button type="button" className={`nav-item nav-tab ${activeTab === "venues" ? "selected" : ""}`} onClick={() => navigateToTab("venues")}><DashboardIcon name="venues" /> Class venues</button>
          <button type="button" className={`nav-item nav-tab ${activeTab === "sports" ? "selected" : ""}`} onClick={() => navigateToTab("sports")}><DashboardIcon name="sports" /> Sports facilities</button>
          <button type="button" className={`nav-item nav-tab ${activeTab === "marketplace" ? "selected" : ""}`} onClick={() => navigateToTab("marketplace")}><DashboardIcon name="marketplace" /> Marketplace</button>
          <button type="button" className={`nav-item nav-tab ${activeTab === "news" ? "selected" : ""}`} onClick={() => navigateToTab("news")}><DashboardIcon name="news" /> Events &amp; news</button>
          <button type="button" className={`nav-item nav-tab ${activeTab === "requests" ? "selected" : ""}`} onClick={() => navigateToTab("requests")}><DashboardIcon name="requests" /> My requests <em>{requests.length}</em></button>
          {isSuperAdmin && <button type="button" className={`nav-item nav-tab ${activeTab === "student-verifications" ? "selected" : ""}`} onClick={() => navigateToTab("student-verifications")}>Student verification</button>}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-account">
            <div className="sidebar-account-copy"><b>{displayName}</b></div>
            <button type="button" className="sidebar-signout" onClick={onSignOut}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3M12 3h7v18h-7" /></svg>
              <span>Sign out</span>
            </button>
          </div>
          <div className="sidebar-note"><span className="online-dot" /> Campus services are online</div>
        </div>
      </aside>

      <main className="main-panel" id="top">
        <header className="topbar">
          <div><span className="breadcrumb">Campus Nexa</span><span className="breadcrumb-sep">/</span><strong>{{ overview: "Dashboard", venues: "Class venues", sports: "Sports facilities", marketplace: "Marketplace", news: "Events & news", requests: "My requests", "student-verifications": "Student verification" }[activeTab]}</strong></div>
          <div className="topbar-account">
            <button
              type="button"
              className="topbar-user profile-trigger"
              onClick={openProfile}
              aria-haspopup="dialog"
              aria-expanded={profileOpen}
              aria-label={`Open profile for ${displayName}`}
            >
              <span className="avatar">
                {profilePhotoUrl ? <img src={profilePhotoUrl} alt="" /> : getNameInitials(displayName)}
              </span>
              <span><b>{displayName}</b></span>
            </button>
            <button type="button" className="topbar-signout" onClick={onSignOut}>Sign out</button>
          </div>
        </header>
        <div className="dashboard-content">
          {isSuperAdmin && activeTab === "student-verifications" ? (
            <section className="section verification-review-section">
              <div className="section-header"><h2>Student verification reviews</h2><p>Compare the student ID details with the student’s selfie. Submitted images are deleted when you make a decision.</p></div>
              {verificationError && <div className="alert-error">{verificationError}</div>}
              {verificationQueue.length === 0 ? <p>No pending student verification reviews.</p> : <div className="verification-queue">
                {verificationQueue.map((item) => <article className="verification-review-card" key={item.userId}>
                  <div className="verification-review-details"><h3>{item.fullName}</h3><p>{item.email} · Registration no: {item.studentId}</p><small>Submitted {new Date(item.submittedAt).toLocaleString()}</small></div>
                  <div className="verification-images"><figure><img src={item.idImageUrl} alt={`${item.fullName} student ID`} /><figcaption>Student ID</figcaption></figure><figure><img src={item.faceImageUrl} alt={`${item.fullName} selfie`} /><figcaption>Selfie</figcaption></figure></div>
                  <div className="verification-review-actions"><button type="button" className="btn-approve" onClick={() => decideStudentVerification(item.userId, "verified")}>Approve student</button><button type="button" className="btn-reject" onClick={() => decideStudentVerification(item.userId, "rejected")}>Reject</button></div>
                </article>)}
              </div>}
            </section>
          ) : !isSuperAdmin && verificationStatus?.status !== "verified" ? (
            <section className="section student-verification-panel">
              <div className="section-header"><p className="eyebrow">STUDENT ACCOUNT</p><h2>Verify your student status</h2><p>Submit a clear photo of your student ID and a selfie. The super admin will compare them and approve or reject the submission.</p></div>
              {verificationError && <div className="alert-error">{verificationError}</div>}
              {verificationNotice && <div className="auth-message" role="status">{verificationNotice}</div>}
              {!verificationStatus ? <p>Loading verification status…</p> : verificationStatus.status === "pending" ? <div className="verification-pending"><h3>Review pending</h3><p>Your student ID and selfie are with the super admin for review. Student features will unlock after approval.</p><small>Submitted {verificationStatus.submittedAt ? new Date(verificationStatus.submittedAt).toLocaleString() : ""}</small></div> : <>
                {verificationStatus.status === "rejected" && <div className="alert-error">Your previous submission was not approved. Check your details and submit clear images again.</div>}
                <form className="verification-submit-form" onSubmit={submitStudentVerification}>
                  <label className="form-field">Photo of your student ID
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setIdImageFile(event.target.files?.[0] || null)} required />
                    <small>Make sure your name and registration number are readable.</small>
                  </label>
                  <label className="form-field">Take a selfie
                    {faceImagePreview ? <div className="selfie-captured"><img src={faceImagePreview} alt="Captured selfie preview" /><button type="button" className="btn btn-secondary" onClick={() => { setFaceImageFile(null); setFaceImagePreview(""); openSelfieCamera(); }}>Retake selfie</button></div> : <button type="button" className="btn btn-secondary selfie-open-camera" onClick={openSelfieCamera}>Take selfie with camera</button>}
                    <small>The camera opens so you can take a new selfie. File uploads are not used for this step.</small>
                  </label>
                  <label className="verification-consent"><input type="checkbox" checked={verificationConsent} onChange={(event) => setVerificationConsent(event.target.checked)} required /> I agree to submit these images for student verification. The super admin can view them for review, and they will be deleted after a decision. If I prefer not to upload them, I can ask the super admin about in-person verification.</label>
                  <button className="btn btn-primary" type="submit" disabled={verificationBusy}>{verificationBusy ? "Submitting…" : "Submit for review"}</button>
                </form>
                {selfieCameraOpen && <div className="modal-backdrop selfie-camera-backdrop" onClick={closeSelfieCamera}>
                  <section className="selfie-camera-modal" role="dialog" aria-modal="true" aria-label="Take a selfie" onClick={(event) => event.stopPropagation()}>
                    <h3>Take a selfie</h3>
                    <p>Position your face in the frame, then capture your photo.</p>
                    <video ref={selfieVideoRef} autoPlay playsInline muted />
                    <div className="selfie-camera-actions"><button type="button" className="btn btn-primary" onClick={captureSelfie}>Capture selfie</button><button type="button" className="btn btn-secondary" onClick={closeSelfieCamera}>Cancel</button></div>
                  </section>
                </div>}
              </>}
            </section>
          ) : activeTab === "venues" ? (
            <>
              <section className="welcome-row tab-welcome">
                <div><p className="eyebrow">CAMPUS SPACES</p><h1>{roleView === "classRep" ? "Confirm venue use." : "Find your next venue."}</h1><p>{roleView === "classRep" ? "Select a day and period, then mark each venue in use or available." : "Explore lecture halls and event spaces, check availability, and send a booking request."}</p></div>
                <div className="venue-summary"><span className="online-dot" /><b>{INITIAL_RESOURCES.filter((item) => {
                  const recurring = getRecurringBlock(item, selectedDay);
                  const repStatus = venueStatuses[getVenueStatusKey(item.id, selectedDay, selectedVenueSlot)];
                  const hasScheduledClass = item.scheduledPeriods?.[selectedDay]?.includes(selectedVenueSlot);
                  return item.module === "venues" && item.available && !isRecurringSlotBlocked(item, selectedDay, selectedVenueSlot) && (hasScheduledClass ? repStatus === "available" : repStatus !== "in-use");
                }).length} spaces available</b><small>{selectedDay} · {selectedVenueSlot}</small></div>
              </section>
              <section className="venue-toolbar" aria-label="Filter class venues">
                <div className="availability-controls">
                  <label className="search-wrap"><span className="search-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.5 15.5 4.2 4.2" /></svg></span><input type="search" className="search-input" placeholder="Search venues..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} /></label>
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
                  <label className="day-picker">Class period
                    <select className="select-input" value={selectedVenueSlot} onChange={(e) => setSelectedVenueSlot(e.target.value)}>
                      {VENUE_TIME_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                    </select>
                  </label>
                </div>
                <div className="filter-pills">
                  {["All", ...new Set(INITIAL_RESOURCES.filter((item) => item.module === "venues").map((item) => item.tag))].map((tag) => (
                    <button key={tag} type="button" className={`pill ${selectedTag === tag ? "active" : ""}`} onClick={() => setSelectedTag(tag)}>{tag}</button>
                  ))}
                </div>
              </section>
              <ModuleBlock id="venues" title="Campus venues" subtitle="Only periods with a class in the timetable wait for rep confirmation. Periods without a scheduled class show as available unless a rep marks them in use." items={byModule("venues")} onAction={openRequestModal} groupByFloor groupByBuilding selectedDay={selectedDay} selectedSlot={selectedVenueSlot} venueStatuses={venueStatuses} roleView={roleView} onMarkStatus={markVenueStatus} />
            </>
          ) : (
            <>
          {activeTab === "overview" && <>
          <section className="welcome-row">
            <div><p className="eyebrow">YOUR CAMPUS DASHBOARD</p><h1>Your campus, all in one place.</h1><p>Find a space, join an event, or discover what your campus community has to offer.</p></div>
            <button type="button" className="btn btn-primary" onClick={() => navigateToTab("venues")}>Make a request</button>
          </section>

          <section className="stats-grid" aria-label="Campus overview">
            <article className="stat-card"><span className="stat-icon violet"><DashboardIcon name="venues" /></span><div><small>Campus venues</small><strong>{INITIAL_RESOURCES.filter((item) => item.module === "venues").length.toString().padStart(2, "0")}</strong><span>Across campus</span></div></article>
            <article className="stat-card"><span className="stat-icon green"><DashboardIcon name="sports" /></span><div><small>Sports facilities</small><strong>{INITIAL_RESOURCES.filter((item) => item.module === "sports").length.toString().padStart(2, "0")}</strong><span>Sports and training</span></div></article>
            <article className="stat-card"><span className="stat-icon amber"><DashboardIcon name="news" /></span><div><small>Campus events</small><strong>{INITIAL_RESOURCES.filter((item) => item.module === "news").length.toString().padStart(2, "0")}</strong><span>Notices and events</span></div></article>
            <article className="stat-card"><span className="stat-icon blue"><DashboardIcon name="requests" /></span><div><small>My requests</small><strong>{requests.length.toString().padStart(2, "0")}</strong><span>Bookings &amp; inquiries</span></div></article>
          </section></>}

        {activeTab === "marketplace" && <MarketplaceSection />}

        {activeTab === "venues" && <ModuleBlock
          id="venues"
          title="Class Venues & Event Resources"
          subtitle="Check availability, avoid timetable clashes, and route requests to the right admin."
          items={byModule("venues")}
          onAction={openRequestModal}
          groupByFloor
          groupByBuilding
          alt
        />}

        {activeTab === "sports" && <ModuleBlock
          id="sports"
          title="Sports & Football Facilities"
          subtitle="Browse sports grounds, courts, and training activities."
          items={byModule("sports")}
          onAction={openRequestModal}
        />}

        {activeTab === "news" && <ModuleBlock
          id="news"
          title="Campus News & Events"
          subtitle="Stay up to date with expos, sports fixtures, and official registry announcements."
          items={byModule("news")}
          onAction={openRequestModal}
          alt
        />}

        {activeTab === "requests" && <section id="requests" className="section">
          <div className="section-header">
            <h2>
              {roleView === "admin"
                ? "Campus Admin Hub â€” Approval Queue"
                : "My Requests, Permits & Status Updates"}
            </h2>
            <p>
              {roleView === "admin"
                ? "Review routed requests by hub, approve to generate a permit, or reject with reason."
                : "Track submitted requests, conflict checks, and generated booking permits."}
            </p>
          </div>

          {requestsLoadError && <div className="alert-error">{requestsLoadError}</div>}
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
        </section>}
            </>
          )}
        </div>
        <footer className="footer">
          <p>Campus Nexa | CONNECT. ENGAGE. EXPERIENCE.</p>
        </footer>
      </main>

      {profileOpen && (
        <div className="modal-backdrop profile-backdrop" onClick={() => setProfileOpen(false)}>
          <section
            className="profile-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="profile-modal-header">
              <div>
                <p className="eyebrow">CAMPUS NEXA ACCOUNT</p>
                <h2 id="profile-modal-title">{customizingProfile ? "Customize profile" : "Your profile"}</h2>
              </div>
              <button type="button" className="profile-close" aria-label="Close profile" onClick={() => setProfileOpen(false)}>×</button>
            </header>

            {profileLoadError && <div className="alert-error">{profileLoadError}</div>}
            {profileError && <div className="alert-error">{profileError}</div>}
            {profileNotice && <div className="profile-success" role="status">{profileNotice}</div>}

            {customizingProfile ? (
              <form className="profile-edit-form" onSubmit={saveProfile}>
                <div className="profile-photo-edit">
                  <div className="profile-large-avatar">
                    {(profilePhotoPreview || profilePhotoUrl)
                      ? <img src={profilePhotoPreview || profilePhotoUrl} alt="Profile preview" />
                      : getNameInitials(displayName)}
                  </div>
                  <label className="profile-photo-label">
                    Choose a photo
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handleProfilePhotoChange} />
                  </label>
                  <small>JPG, PNG, or WebP · up to 5 MB</small>
                </div>
                <label className="form-field">
                  Display name
                  <input
                    className="text-input"
                    value={profileNameDraft}
                    onChange={(event) => setProfileNameDraft(event.target.value)}
                    minLength={2}
                    maxLength={80}
                    required
                  />
                </label>
                <div className="profile-form-actions">
                  <button
                    type="button"
                    className="profile-cancel"
                    onClick={() => {
                      setCustomizingProfile(false);
                      setProfilePhotoFile(null);
                      setProfileNameDraft(profileData?.fullName || displayName);
                      setProfileError("");
                    }}
                  >Cancel</button>
                  <button type="submit" className="btn btn-primary" disabled={profileSaving}>
                    {profileSaving ? "Saving…" : "Save profile"}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="profile-summary">
                  <div className="profile-large-avatar">
                    {profilePhotoUrl ? <img src={profilePhotoUrl} alt="" /> : getNameInitials(displayName)}
                  </div>
                  <div><h3>{displayName}</h3><p>{roleDescription}</p></div>
                </div>
                <div className="profile-details">
                  <div><span>Email</span><strong>{profileData?.email || session.user.email}</strong></div>
                  <div><span>Student registration number</span><strong>{profileData?.studentId || "Not provided"}</strong></div>
                  <div><span>Access</span><strong>{roleDescription}</strong></div>
                  <div><span>Member since</span><strong>{profileData?.createdAt ? new Date(profileData.createdAt).toLocaleDateString() : "Loading…"}</strong></div>
                </div>
                <button
                  type="button"
                  className="profile-customize-button"
                  onClick={() => {
                    setProfileError("");
                    setProfileNotice("");
                    setProfileNameDraft(profileData?.fullName || displayName);
                    setCustomizingProfile(true);
                  }}
                >Customize profile</button>
              </>
            )}
          </section>
        </div>
      )}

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

            <div className="request-actions" style={{ justifyContent: "space-between", width: "100%" }}>
              <button
                type="button"
                className="btn"
                style={{ borderColor: "#cbd5e1" }}
                onClick={closeModal}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Request
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}

const MARKETPLACE_STORAGE_KEY = "campus-nexa-marketplace-listings";

function loadMarketplaceListings() {
  try {
    const savedListings = JSON.parse(window.localStorage.getItem(MARKETPLACE_STORAGE_KEY) || "[]");
    return Array.isArray(savedListings) ? savedListings.map((listing) => ({
      ...listing,
      status: listing.status ?? "available",
      contactVia: listing.contactVia ?? listing.contactMethod ?? (listing.instagramHandle ? "instagram" : listing.whatsappNumber ? "whatsapp" : "phone"),
      instagramHandle: listing.instagramHandle ?? (listing.contactMethod === "instagram" ? listing.contact : ""),
      whatsappNumber: listing.whatsappNumber ?? (listing.contactMethod === "whatsapp" ? listing.contact : ""),
      phoneNumber: listing.phoneNumber ?? (listing.contactMethod === "phone" ? listing.contact : ""),
      instagramPhone: listing.instagramPhone ?? (listing.contactMethod === "instagram" ? listing.phoneNumber ?? "" : ""),
    })) : [];
  } catch {
    return [];
  }
}

function marketplaceContactHref(method, contact) {
  if (method === "whatsapp") return `https://wa.me/${contact.replace(/\D/g, "")}`;
  if (method === "instagram") {
    const handle = contact.trim()
      .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
      .replace(/^@/, "")
      .replace(/\/.*$/, "");
    return `https://ig.me/m/${encodeURIComponent(handle)}`;
  }
  return `tel:${contact.replace(/[^+\d]/g, "")}`;
}

function MarketplaceSection() {
  const [listings, setListings] = useState(loadMarketplaceListings);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [contactVia, setContactVia] = useState("whatsapp");

  function closeListingForm() {
    setIsFormOpen(false);
    setEditingListing(null);
    setContactVia("whatsapp");
    setErrorMessage("");
  }

  function openNewListingForm() {
    setEditingListing(null);
    setContactVia("whatsapp");
    setErrorMessage("");
    setIsFormOpen(true);
  }

  function openEditListingForm(listing) {
    setEditingListing(listing);
    setContactVia(listing.contactVia ?? "whatsapp");
    setErrorMessage("");
    setIsFormOpen(true);
  }

  function markListingSold(listingId) {
    const updatedListings = listings.map((listing) =>
      listing.id === listingId ? { ...listing, status: "sold" } : listing
    );
    setListings(updatedListings);
    try {
      window.localStorage.setItem(MARKETPLACE_STORAGE_KEY, JSON.stringify(updatedListings));
    } catch {
      setErrorMessage("The item was marked sold, but this browser could not save the update.");
    }
  }

  function handleAddListing(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") || "").trim();
    const price = Number(form.get("price"));
    const method = String(form.get("contactVia") || "whatsapp");
    const instagramHandle = String(form.get("instagramHandle") || "").trim();
    const whatsappNumber = String(form.get("whatsappNumber") || "").trim();
    const phoneNumber = String(form.get("phoneNumber") || "").trim();
    const instagramPhone = String(form.get("instagramPhone") || "").trim();

    if (!title || !Number.isFinite(price) || price < 0) {
      setErrorMessage("Enter an item name and a valid price.");
      return;
    }
    if (method === "instagram" && (!instagramHandle || !instagramPhone)) {
      setErrorMessage("Enter the Instagram handle and the additional phone contact.");
      return;
    }
    if (method === "whatsapp" && !whatsappNumber) {
      setErrorMessage("Enter the WhatsApp number.");
      return;
    }
    if (method === "phone" && !phoneNumber) {
      setErrorMessage("Enter the phone number for calls.");
      return;
    }
    if (method === "whatsapp" && !whatsappNumber.replace(/\D/g, "")) {
      setErrorMessage("Enter a valid WhatsApp number with its country code, for example 254712345678.");
      return;
    }
    if ((method === "phone" && !phoneNumber.replace(/\D/g, "")) || (method === "instagram" && !instagramPhone.replace(/\D/g, ""))) {
      setErrorMessage("Enter a valid phone number for calls.");
      return;
    }

    const listing = {
      id: editingListing?.id ?? `market-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      status: "available",
      contactVia: method,
      title,
      price,
      priceType: String(form.get("priceType") || "fixed"),
      sellerName: String(form.get("sellerName") || "").trim(),
      category: String(form.get("category") || "").trim(),
      description: String(form.get("description") || "").trim(),
      instagramHandle,
      whatsappNumber,
      phoneNumber,
      instagramPhone,
    };
    const updatedListings = editingListing
      ? listings.map((existingListing) => existingListing.id === listing.id ? listing : existingListing)
      : [listing, ...listings];
    setListings(updatedListings);
    setErrorMessage("");
    setIsFormOpen(false);
    setEditingListing(null);
    event.currentTarget.reset();
    try {
      window.localStorage.setItem(MARKETPLACE_STORAGE_KEY, JSON.stringify(updatedListings));
    } catch {
      setErrorMessage("The listing was added, but this browser could not save it for future visits.");
    }
  }

  const availableListings = listings.filter((listing) => listing.status !== "sold");
  const soldListingCount = listings.length - availableListings.length;

  return (
    <section className="section marketplace-section" aria-labelledby="marketplace-title">
      <div className="section-header marketplace-heading">
        <div>
          <h2 id="marketplace-title">Student Marketplace</h2>
          <p>Post an item for sale and let other students contact you directly. {availableListings.length} available{soldListingCount > 0 ? ` · ${soldListingCount} sold` : ""}.</p>
        </div>
        <button type="button" className={`btn marketplace-toggle-btn ${isFormOpen ? "marketplace-cancel-btn" : "btn-primary"}`} aria-expanded={isFormOpen} aria-controls="marketplace-add-form" onClick={isFormOpen ? closeListingForm : openNewListingForm}>
          {isFormOpen ? "Cancel" : "Add an item"}
        </button>
      </div>

      {isFormOpen && (
        <form key={editingListing?.id ?? "new-listing"} id="marketplace-add-form" className="marketplace-form" onSubmit={handleAddListing}>
          <h3>{editingListing ? "Edit marketplace item" : "Add a marketplace item"}</h3>
          {errorMessage && <p className="alert-error" role="alert">{errorMessage}</p>}
          <div className="marketplace-form-grid">
            <label className="form-field">Item name<input className="text-input" name="title" required defaultValue={editingListing?.title ?? ""} placeholder="e.g. Scientific calculator" /></label>
            <label className="form-field">Price (KES)<input className="text-input" name="price" type="number" min="0" step="0.01" required defaultValue={editingListing?.price ?? ""} placeholder="e.g. 1800" /></label>
            <label className="form-field">Price type<select className="select-input" name="priceType" defaultValue={editingListing?.priceType ?? "fixed"}><option value="fixed">Fixed</option><option value="negotiable">Negotiable</option></select></label>
            <label className="form-field">Category (optional)<input className="text-input" name="category" defaultValue={editingListing?.category ?? ""} placeholder="e.g. Electronics" /></label>
            <label className="form-field">Your name or campus username (optional)<input className="text-input" name="sellerName" defaultValue={editingListing?.sellerName ?? ""} placeholder="e.g. OSTO254" /></label>
            <label className="form-field">Contact via<select className="select-input" name="contactVia" value={contactVia} onChange={(event) => setContactVia(event.target.value)}><option value="instagram">Instagram</option><option value="whatsapp">WhatsApp</option><option value="phone">Phone call</option></select></label>
            {contactVia === "instagram" && <>
              <label className="form-field">Instagram username or profile URL<input className="text-input" name="instagramHandle" required defaultValue={editingListing?.instagramHandle ?? ""} placeholder="e.g. @studentname" /></label>
              <label className="form-field">Additional phone contact (required)<input className="text-input" name="instagramPhone" inputMode="tel" required defaultValue={editingListing?.instagramPhone ?? editingListing?.phoneNumber ?? ""} placeholder="e.g. +254 712 345 678" /></label>
            </>}
            {contactVia === "whatsapp" && <label className="form-field">WhatsApp number (include country code)<input className="text-input" name="whatsappNumber" inputMode="tel" required defaultValue={editingListing?.whatsappNumber ?? ""} placeholder="e.g. 254712345678" /></label>}
            {contactVia === "phone" && <label className="form-field">Phone number for calls<input className="text-input" name="phoneNumber" inputMode="tel" required defaultValue={editingListing?.phoneNumber ?? ""} placeholder="e.g. +254 712 345 678" /></label>}
            <label className="form-field marketplace-description-field">Description (optional)<textarea className="text-input marketplace-description" name="description" rows="3" defaultValue={editingListing?.description ?? ""} placeholder="Condition, pickup details, or other useful information" /></label>
          </div>
          <div className="marketplace-form-actions"><button type="button" className="btn marketplace-cancel-btn" onClick={closeListingForm}>Cancel</button><button type="submit" className="btn btn-primary">{editingListing ? "Save changes" : "Post item"}</button></div>
        </form>
      )}

      {errorMessage && !isFormOpen && <p className="alert-error" role="alert">{errorMessage}</p>}

      {availableListings.length === 0 ? (
        <div className="marketplace-empty"><h3>{soldListingCount > 0 ? "No items available" : "No items listed yet"}</h3><p>{soldListingCount > 0 ? "Items marked sold are hidden from the active list." : "Be the first to post something for sale."}</p></div>
      ) : (
        <div className="grid marketplace-grid">
          {availableListings.map((item) => (
            <article className="card marketplace-card" key={item.id}>
              <div>
                <div className="card-top"><span className="card-tag">{item.category || "For sale"}</span><span className="status-badge status-available">{item.priceType === "negotiable" ? "Negotiable" : "Fixed price"}</span></div>
                <h3>{item.title}</h3>
                <p className="marketplace-price">KES {Number(item.price).toLocaleString("en-KE")}</p>
                {item.description && <p>{item.description}</p>}
                {item.sellerName && <p className="marketplace-seller">Seller: {item.sellerName}</p>}
              </div>
              <div className="marketplace-card-actions">
                {item.contactVia === "instagram" && <>
                  <a className="card-btn marketplace-contact-button" href={marketplaceContactHref("instagram", item.instagramHandle)} target="_blank" rel="noreferrer">Message on Instagram</a>
                  {(item.instagramPhone || item.phoneNumber) && <a className="marketplace-secondary-contact" href={marketplaceContactHref("phone", item.instagramPhone || item.phoneNumber)}>Additional contact: call seller</a>}
                </>}
                {item.contactVia === "whatsapp" && <a className="card-btn marketplace-contact-button" href={marketplaceContactHref("whatsapp", item.whatsappNumber)} target="_blank" rel="noreferrer">Message on WhatsApp</a>}
                {item.contactVia === "phone" && <a className="card-btn marketplace-contact-button" href={marketplaceContactHref("phone", item.phoneNumber)}>Call seller</a>}
                <button type="button" className="marketplace-edit-button" onClick={() => openEditListingForm(item)}>Edit listing</button>
                <button type="button" className="marketplace-sold-button" onClick={() => markListingSold(item.id)}>Mark sold</button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function DashboardIcon({ name }) {
  const iconPaths = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9M9 21v-7h6v7" /></>,
    venues: <><rect x="3" y="3" width="8" height="8" rx="1" /><rect x="13" y="3" width="8" height="8" rx="1" /><rect x="3" y="13" width="8" height="8" rx="1" /><rect x="13" y="13" width="8" height="8" rx="1" /></>,
    sports: <><circle cx="12" cy="12" r="9" /><path d="m12 3 2.5 5.5L21 11m-2 8-5-1-2 3m-8-6 4-4-1-5" /></>,
    marketplace: <><path d="M4 8h16l-1 13H5L4 8Z" /><path d="M9 8a3 3 0 0 1 6 0" /></>,
    news: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h7" /></>,
    requests: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></>,
  };

  return (
    <svg className="dashboard-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {iconPaths[name]}
    </svg>
  );
}

function ModuleBlock({ id, title, subtitle, items, onAction, alt = false, groupByFloor = false, groupByBuilding = false, selectedDay, selectedSlot, venueStatuses = {}, roleView, onMarkStatus }) {
  const renderCards = (cards) => (
    <div className="grid">
      {cards.map((item) => (
        (() => {
        const recurringBlock = selectedDay ? getRecurringBlock(item, selectedDay) : null;
        const unavailable = !item.available || recurringBlock?.allDay;
        const recurringSlotBlocked = !unavailable && isRecurringSlotBlocked(item, selectedDay, selectedSlot);
        const repStatus = selectedDay && selectedSlot
          ? venueStatuses[getVenueStatusKey(item.id, selectedDay, selectedSlot)]
          : null;
        const hasScheduledClass = item.scheduledPeriods?.[selectedDay]?.includes(selectedSlot);
        const statusLabel = unavailable
          ? "Unavailable"
          : repStatus === "in-use"
          ? "In use"
          : recurringSlotBlocked
          ? "In use"
          : repStatus === "available"
          ? "Available"
          : hasScheduledClass
          ? "Awaiting rep"
          : "Available";
        const statusClass = unavailable || repStatus === "in-use"
          ? "status-busy"
          : hasScheduledClass && !repStatus
          ? "status-pending"
          : recurringSlotBlocked
          ? "status-busy"
          : "status-available";
        const slotUnavailable = unavailable || recurringSlotBlocked || repStatus === "in-use";
        return (
        <article key={item.id} className="card">
          <div>
            <div className="card-top">
              <span className="card-tag">{item.tag}</span>
              <span className={`status-badge ${statusClass}`}>
                {statusLabel}
              </span>
            </div>
            <h3 style={{ marginTop: "0.7rem" }}>{item.title}</h3>
            <p>{item.description}</p>
            {recurringBlock && <p className="card-meta">{recurringBlock.label}</p>}
            {roleView === "classRep" && selectedDay && selectedSlot && (
              <div className="rep-status-controls" aria-label={`Class representative status for ${item.title}`}>
                <small>Confirm {selectedDay}, {selectedSlot}</small>
                <button type="button" className={repStatus === "in-use" ? "rep-status-button selected-in-use" : "rep-status-button"} aria-pressed={repStatus === "in-use"} onClick={() => onMarkStatus(item, "in-use")}>Mark in use</button>
                <button type="button" className={repStatus === "available" ? "rep-status-button selected-available" : "rep-status-button"} aria-pressed={repStatus === "available"} onClick={() => onMarkStatus(item, "available")}>Mark available</button>
              </div>
            )}
          </div>
          <div>
            <div className="card-meta">{item.meta}</div>
            <button type="button" className="card-btn" style={{ marginTop: "0.75rem" }} disabled={slotUnavailable} onClick={() => onAction(item)}>
              {slotUnavailable ? "Currently Unavailable" : item.actionLabel}
            </button>
          </div>
        </article>
        );
        })()
      ))}
    </div>
  );

  const renderFloorGroups = (floorItems) => {
    const order = ["Ground Floor", "Ground & First Floors", "First Floor", "Second Floor", "Third Floor", "Fourth Floor", "Fifth Floor"];
    const floors = [...new Set(floorItems.map((item) => item.floor))].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    return (
      <div className="floor-groups">
        {floors.map((floor) => {
          const rooms = floorItems.filter((item) => item.floor === floor);
          return (
            <section className="venue-floor" key={floor} aria-label={floor}>
              <div className="floor-heading"><h4>{floor}</h4><span>{rooms.length} spaces</span></div>
              {renderCards(rooms)}
            </section>
          );
        })}
      </div>
    );
  };
  const buildings = groupByBuilding ? [...new Set(items.map((item) => item.building))] : [];

  return (
    <section id={id} className={alt ? "section section-alt" : "section"}>
      <div className="section-header">
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>

      {items.length === 0 ? (
        <p>No items match your current filter.</p>
      ) : groupByBuilding ? (
        <div className="building-groups">
          {buildings.map((building) => {
            const buildingItems = items.filter((item) => item.building === building);
            const floorCounts = buildingItems.reduce((counts, item) => {
              counts[item.floor] = (counts[item.floor] ?? 0) + 1;
              return counts;
            }, {});
            const hasMultipleVenuesOnAFloor = buildingItems.some((item) =>
              item.floor !== "Floor not specified" && floorCounts[item.floor] > 1
            );
            return (
              <section className="venue-building" key={building}>
                <div className="building-heading"><h3>{building}</h3><span>{buildingItems.length} venues</span></div>
                {groupByFloor && hasMultipleVenuesOnAFloor ? renderFloorGroups(buildingItems) : renderCards(buildingItems)}
              </section>
            );
          })}
        </div>
      ) : groupByFloor ? (
        renderFloorGroups(items)
      ) : (
        renderCards(items)
      )}
    </section>
  );
}
