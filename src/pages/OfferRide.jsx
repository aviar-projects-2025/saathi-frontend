import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Paper,
  Stack,
  Typography,
  TextField,
  MenuItem,
  Select,
  FormControl,
  FormControlLabel,
  Checkbox,
  Switch,
  Button,
  Alert,
  Chip,
  IconButton,
  useMediaQuery,
  CircularProgress,
  InputAdornment,
  Tooltip,
  Avatar,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import {
  ArrowLeft,
  CheckCircle2,
  Plus,
  Minus,
  Info,
  Users,
  Luggage,
  Baby,
  ShieldCheck,
} from "lucide-react";
import { useRide } from "../context/RideContext";
import { useNavigate } from "react-router-dom";
import PageLayout from "../components/PageLayout";
import axios from "axios";
import Api from "../Api";
import { toast } from "react-toastify";
import ToastConfig from "../components/ToastConfig";
import RideLocationPicker from "../components/RideLocationPicker";
import dayjs from "dayjs";
import { useUser } from "../context/userConetext";
import { formatDate } from "../utils/formatDate";
import { DatePicker, TimePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import ProtectedAvatar from "../components/ProtectedAvatar";

/* ═══════════════════════════════════════════════════════
   THEME
   ═══════════════════════════════════════════════════════ */
const RUST = "#C83F08";
const RUST_DARK = "#A93205";
const NAVY = "#1B2A4E";
const INK = "#2A2A2A";
const MUTED = "#666";
const BORDER = "#E7E0D8";
const BG = "#FAF8F5";
const CARD = "#FFFFFF";

/* ═══════════════════════════════════════════════════════
   CONSTANTS
   ═══════════════════════════════════════════════════════ */
const OFFER_STEPS = ["Trip details", "Ride options", "Review"];

const TIME_ZONES = [
  "Eastern (ET)",
  "Central (CT)",
  "Mountain (MT)",
  "Pacific (PT)",
  "Alaska (AKT)",
  "Hawaii (HT)",
];

const OFFER_CATEGORIES = [
  "Airport pickup / drop",
  "Temple / event",
  "Grocery / shopping",
  "Regular commute",
  "Other",
];

const REQUEST_CATEGORIES = [
  "Airport pickup / drop",
  "Temple / event",
  "Grocery / shopping",
  "Regular commute",
  "Other",
];

const LUGGAGE_OPTIONS = ["None", "1–2 bags", "3+ bags"];

const HELP_OPTIONS = [
  "Help with luggage",
  "Wait at terminal",
  "Speaks Tamil",
  "Speaks Hindi",
];

const FLEXIBILITY_OPTIONS = ["± 15 min", "± 30 min", "± 1 hour", "± 2 hours"];

const MIN_LEAD_MS = 60 * 60 * 1000; // 1 hour minimum lead time

const FLEX_TO_MS = {
  "± 15 min": 15 * 60 * 1000,
  "± 30 min": 30 * 60 * 1000,
  "± 1 hour": 60 * 60 * 1000,
  "± 2 hours": 120 * 60 * 1000,
};

/* ═══════════════════════════════════════════════════════
   COST CAP
   ═══════════════════════════════════════════════════════ */
const COST_FLOOR = 5;
const COST_RATE_PER_MILE = 0.3;
const COST_BUFFER = 2;
const computeCostCap = (miles = 0) =>
  Math.max(COST_FLOOR, Math.round(miles * COST_RATE_PER_MILE + COST_BUFFER));

/* ═══════════════════════════════════════════════════════
   INITIAL STATE
   ═══════════════════════════════════════════════════════ */
const INITIAL_OFFER = {
  from: "",
  destination: "",
  fromLocation: { address: "", latitude: null, longitude: null },
  destinationLocation: { address: "", latitude: null, longitude: null },
  distanceKm: null,
  duration: null,
  date: "",
  time: "",
  timeZone: "Central (CT)",
  category: "",
  customCategory: "",
  description: "",
  availableSeats: 2,
  costPerSeat: "",
  luggageSpace: "None",
  childFriendly: false,
  recurringRide: false,
  womenOnly: false,
  helpCanOffer: [],
  exactPickup: "",
  notes: "",
  confirmCostSharing: false,
};

const INITIAL_REQUEST = {
  from: "",
  destination: "",
  fromLocation: { address: "", latitude: null, longitude: null },
  destinationLocation: { address: "", latitude: null, longitude: null },
  distanceKm: null,
  date: "",
  neededBy: "",
  flexibility: "± 1 hour",
  passengers: 1,
  bags: 1,
  category: "",
  customCategory: "",
  womenDriversOnly: false,
  travelingWithChild: false,
  notes: "",
};

/* ═══════════════════════════════════════════════════════
   SHARED STYLES
   ═══════════════════════════════════════════════════════ */
const tfSx = {
  "& .MuiInputBase-input": {
    fontSize: { xs: "1rem", sm: "0.95rem" },
    minWidth: 0,
  },
  "& .MuiOutlinedInput-root": { borderRadius: 2, bgcolor: "#fff" },
  "& input[type='date'], & input[type='time']": {
    minWidth: 0,
    WebkitAppearance: "none",
    appearance: "none",
  },
};
const selectSx = {
  fontSize: { xs: "1rem", sm: "0.95rem" },
  borderRadius: 2,
  bgcolor: "#fff",
  minWidth: 0,
};
const labelSx = {
  fontSize: { xs: "0.7rem", sm: "0.76rem", md: "0.78rem" },
  fontWeight: 700,
  letterSpacing: 0.6,
  textTransform: "uppercase",
  color: MUTED,
  mb: 0.9,
};
const primaryBtn = {
  bgcolor: RUST,
  color: "#fff",
  textTransform: "none",
  fontWeight: 700,
  fontSize: { xs: 14.5, sm: 15, md: 15.5 },
  py: { xs: 1.4, sm: 1.5, md: 1.6 },
  minHeight: 48,
  borderRadius: 2,
  boxShadow: "none",
  width: "100%",
  "&:hover": { bgcolor: RUST_DARK, boxShadow: "none" },
  "&.Mui-disabled": { bgcolor: "#E3C9BE", color: "#fff" },
};

const fieldGridSx = {
  display: "grid",
  gap: { xs: 1.75, sm: 2 },
  gridTemplateColumns: {
    xs: "minmax(0, 1fr)",
    sm: "repeat(auto-fit, minmax(min(100%, 170px), 1fr))",
  },
  width: "100%",
  minWidth: 0,
};

const pairGridSx = {
  display: "grid",
  gap: { xs: 1.5, sm: 2 },
  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
  width: "100%",
  minWidth: 0,
};

const infoAlertSx = {
  borderRadius: 2,
  bgcolor: "#EAF3FB",
  color: "#1A3E8A",
  "& .MuiAlert-icon": { color: "#1A3E8A", mr: { xs: 1, sm: 1.5 } },
  "& .MuiAlert-message": { minWidth: 0, overflowWrap: "anywhere" },
  fontSize: { xs: 12.5, sm: 13 },
  lineHeight: 1.55,
  alignItems: "flex-start",
};

const errTextSx = { fontSize: { xs: 11.5, sm: 12 }, color: "#C5221F", mt: 0.5 };

/* ═══════════════════════════════════════════════════════
   SMALL COMPONENTS
   ═══════════════════════════════════════════════════════ */
function ChipToggle({ label, active, onClick }) {
  return (
    <Chip
      label={label}
      clickable
      onClick={onClick}
      sx={{
        borderRadius: 999,
        fontWeight: 600,
        fontSize: { xs: 12.5, sm: 13 },
        height: { xs: 34, sm: 34, md: 36 },
        maxWidth: "100%",
        bgcolor: active ? RUST : "#fff",
        color: active ? "#fff" : INK,
        border: `1px solid ${active ? RUST : BORDER}`,
        "&:hover": { bgcolor: active ? RUST_DARK : "#F4F0EA" },
        "& .MuiChip-label": {
          overflow: "hidden",
          textOverflow: "ellipsis",
          px: { xs: 1.4, sm: 1.6 },
        },
      }}
    />
  );
}

function ToggleRow({ icon: Icon, title, subtitle, checked, onChange }) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      spacing={1}
      sx={{
        py: { xs: 1.25, sm: 1.5, md: 1.75 },
        borderBottom: `1px solid ${BORDER}`,
        "&:last-of-type": { borderBottom: "none" },
        minWidth: 0,
      }}
    >
      <Stack
        direction="row"
        spacing={{ xs: 1, sm: 1.25 }}
        alignItems="flex-start"
        sx={{ pr: { xs: 0.5, sm: 2 }, minWidth: 0, flex: 1 }}
      >
        {Icon && (
          <Box
            sx={{
              width: { xs: 28, sm: 30 },
              height: { xs: 28, sm: 30 },
              borderRadius: "8px",
              bgcolor: "rgba(200,63,8,0.08)",
              display: "grid",
              placeItems: "center",
              color: RUST,
              flexShrink: 0,
              mt: 0.15,
            }}
          >
            <Icon size={16} />
          </Box>
        )}
        <Box sx={{ minWidth: 0 }}>
          <Typography
            sx={{
              fontSize: { xs: "0.88rem", sm: "0.95rem" },
              fontWeight: 600,
              color: INK,
              overflowWrap: "anywhere",
            }}
          >
            {title}
          </Typography>
          {subtitle && (
            <Typography
              sx={{
                fontSize: { xs: "0.72rem", sm: "0.78rem" },
                color: MUTED,
                mt: 0.25,
                lineHeight: 1.4,
                overflowWrap: "anywhere",
              }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>
      </Stack>
      <Switch
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        sx={{
          "& .MuiSwitch-switchBase.Mui-checked": { color: RUST },
          "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": { backgroundColor: RUST },
          flexShrink: 0,
        }}
      />
    </Stack>
  );
}

function SeatStepper({ value, onChange, min = 1, max = 7 }) {
  const dec = () => onChange(Math.max(min, value - 1));
  const inc = () => onChange(Math.min(max, value + 1));

  const btnSx = {
    width: { xs: 44, sm: 46, md: 48 },
    height: { xs: 44, sm: 46, md: 48 },
    border: `1px solid ${BORDER}`,
    borderRadius: 999,
    bgcolor: "#fff",
    color: INK,
    "&:hover": { bgcolor: "#F4F0EA" },
    "&.Mui-disabled": { bgcolor: "#F7F3EE", color: "#BBB" },
  };

  return (
    <Stack direction="row" alignItems="center" spacing={{ xs: 2, sm: 2.5 }}>
      <IconButton onClick={dec} disabled={value <= min} sx={btnSx}>
        <Minus size={18} />
      </IconButton>
      <Typography
        sx={{
          fontSize: { xs: 22, sm: 24, md: 26 },
          fontWeight: 800,
          color: INK,
          minWidth: 32,
          textAlign: "center",
        }}
      >
        {value}
      </Typography>
      <IconButton onClick={inc} disabled={value >= max} sx={btnSx}>
        <Plus size={18} />
      </IconButton>
    </Stack>
  );
}

function StepProgress({ steps, step }) {
  return (
    <Stack direction="row" spacing={1} sx={{ mb: { xs: 2.5, sm: 3, md: 3.5 } }}>
      {steps.map((_, i) => (
        <Box
          key={i}
          sx={{
            flex: 1,
            height: { xs: 4, md: 5 },
            borderRadius: 999,
            bgcolor: i <= step ? RUST : "#E8E1D8",
            transition: "background-color 0.25s ease",
          }}
        />
      ))}
    </Stack>
  );
}

/* ═══════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════ */
export default function OfferRide({ ride, requestRide, onSave, onClose, setOpen }) {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const inputSize = isMobile ? "small" : "medium";
  const isEditMode = Boolean(ride);
  const currentUser = useUser();

  const getAuthConfig = () => {
    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error("Please log in to continue");
    }

    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  };

  const user = JSON.parse(localStorage.getItem("user") || "null");
  const { refreshRides } = useRide();
  const TOASTS = ToastConfig();

  /* "offer" or "request" */
  const [mode, setMode] = useState("offer");

  /* Offer state */
  const [offerForm, setOfferForm] = useState(INITIAL_OFFER);
  const [step, setStep] = useState(0);

  /* Request state */
  const [requestForm, setRequestForm] = useState(INITIAL_REQUEST);
  const [requestErrors, setRequestErrors] = useState({});

  /* Shared */
  const [errors, setErrors] = useState({});
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState("");

  /* State to hold user's existing rides for conflict checking */
  const [existingRides, setExistingRides] = useState([]);
  const [timeConflictMsg, setTimeConflictMsg] = useState("");

  /* ★ FIXED: fetch CURRENT + UPCOMING rides on mount.
     Previously only "upcoming" was fetched, which excludes rides with
     startTime <= now (i.e. Started/Ongoing rides). That let a user create
     a new ride mid-trip because checkTimeConflict never saw the active ride. */
  useEffect(() => {
    const fetchExisting = async () => {
      if (!user?.id) return;
      try {
        const token = localStorage.getItem("token");
        const headers = { Authorization: `Bearer ${token}` };

        const [curRes, upRes] = await Promise.all([
          axios.get(`${Api}/rides/get`, {
            params: { type: "my", category: "current", limit: 50 },
            headers,
          }),
          axios.get(`${Api}/rides/get`, {
            params: { type: "my", category: "upcoming", limit: 50 },
            headers,
          }),
        ]);

        const current = Array.isArray(curRes.data?.data) ? curRes.data.data : [];
        const upcoming = Array.isArray(upRes.data?.data) ? upRes.data.data : [];

        const seen = new Set();
        const merged = [...current, ...upcoming].filter((r) => {
          const id = String(r?._id || "");
          if (!id || seen.has(id)) return false;
          seen.add(id);
          return true;
        });

        setExistingRides(merged);
      } catch (err) {
        console.error("Failed to fetch existing rides for conflict check", err);
      }
    };
    fetchExisting();
  }, [user?.id]);

  /* Hydrate offer/request when editing */
  useEffect(() => {
    if (!ride) return;

    if (ride.kind === "request") {
      setMode("request");
      const start = ride.startTime ? new Date(ride.startTime) : null;
      const pad = (n) => String(n).padStart(2, "0");
      const validDate = start && !Number.isNaN(start.getTime());

      setRequestForm({
        ...INITIAL_REQUEST,
        ...ride,
        date: validDate ? `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}` : "",
        neededBy: validDate ? `${pad(start.getHours())}:${pad(start.getMinutes())}` : "",
        passengers: ride.passengers || 1,
        bags: ride.bags || 1,
        flexibility: ride.flexibility || "± 1 hour",
      });
      return;
    }

    if (ride.kind === "offer" || !ride.kind) {
      setMode("offer");
      const start = ride.startTime ? new Date(ride.startTime) : null;
      const pad = (n) => String(n).padStart(2, "0");
      setOfferForm({
        ...INITIAL_OFFER,
        ...ride,
        date: start ? `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}` : "",
        time: start ? `${pad(start.getHours())}:${pad(start.getMinutes())}` : "",
        costPerSeat: ride.costPerSeat ?? ride.fuelSharing ?? "",
        luggageSpace: ride.luggageSpace || "None",
        childFriendly: !!ride.childFriendly,
        recurringRide: !!ride.recurringRide,
        womenOnly: !!ride.womenOnly,
        helpCanOffer: ride.helpCanOffer || [],
        exactPickup: ride.exactPickup || "",
        notes: ride.notes || "",
        description: ride.description || "",
        confirmCostSharing: !!ride.confirmCostSharing,
      });
    }
  }, [ride]);

  /* When a member clicks "I can drive" on a ride request, prefill the offer form */
  useEffect(() => {
    if (!requestRide) return;

    const start = requestRide.startTime ? new Date(requestRide.startTime) : null;
    const pad = (n) => String(n).padStart(2, "0");
    const validDate = start && !Number.isNaN(start.getTime());

    setMode("offer");
    setStep(0);
    setSubmitted(false);
    setShowErrors(false);
    setErrors({});
    setServerError("");
    setOfferForm({
      ...INITIAL_OFFER,
      from: requestRide.from || requestRide.fromLocation?.address || "",
      destination:
        requestRide.destination || requestRide.destinationLocation?.address || "",
      fromLocation: requestRide.fromLocation || {
        address: requestRide.from || "",
        latitude: null,
        longitude: null,
      },
      destinationLocation: requestRide.destinationLocation || {
        address: requestRide.destination || "",
        latitude: null,
        longitude: null,
      },
      distanceKm: requestRide.distanceKm ?? null,
      date: validDate
        ? `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`
        : "",
      time: validDate ? `${pad(start.getHours())}:${pad(start.getMinutes())}` : "",
      category: REQUEST_CATEGORIES.includes(requestRide.category)
        ? requestRide.category
        : requestRide.category
          ? "Other"
          : "",
      customCategory:
        requestRide.category && !REQUEST_CATEGORIES.includes(requestRide.category)
          ? requestRide.category
          : "",
      description: requestRide.description || requestRide.notes || "",
      availableSeats: Math.max(1, Number(requestRide.passengers || requestRide.seatsRequested || 1)),
      timeZone: requestRide.timeZone || INITIAL_OFFER.timeZone,
      notes: requestRide.notes || "",
      status: "OPEN",
    });
  }, [requestRide]);

  /* Update helpers */
  const updateOffer = (key, value) => {
    setOfferForm((prev) => ({ ...prev, [key]: value }));

    setErrors((prev) => {
      const n = { ...prev };

      if (value !== "" && value !== null && value !== undefined) {
        delete n[key];
      }

      return n;
    });
  };

  const updateRequest = (key, value) => {
    setRequestForm((prev) => ({ ...prev, [key]: value }));

    setRequestErrors((prev) => {
      const n = { ...prev };

      if (value !== "" && value !== null && value !== undefined) {
        delete n[key];
      }

      return n;
    });
  };

  const toggleHelp = (label) => {
    const list = offerForm.helpCanOffer || [];
    const next = list.includes(label) ? list.filter((x) => x !== label) : [...list, label];
    updateOffer("helpCanOffer", next);
  };

  /* Cost cap */
  const distanceMiles = offerForm.distanceKm ? Math.round(offerForm.distanceKm * 0.621371) : 0;
  const costCap = useMemo(() => computeCostCap(distanceMiles), [distanceMiles]);
  const costEntered = Number(offerForm.costPerSeat || 0);
  const costExceedsCap = costEntered > costCap;

  /* Conflict check skips the ride being edited */
  /* ─────────── FLEX + DURATION AWARE CONFLICT CHECK ─────────── */
  const checkTimeConflict = (proposed, excludeRideId = "") => {
    if (!proposed?.startMs) return null;

    const { startMs, durationMin = 60, flexMs = 0 } = proposed;

    const proposedStart = startMs - flexMs;
    const proposedEnd = startMs + durationMin * 60 * 1000 + flexMs;

    for (const existing of existingRides) {
      const existingId = String(existing._id || existing.id || "");
      if (excludeRideId && existingId === String(excludeRideId)) continue;
      if (["Cancelled", "Completed", "Expired"].includes(existing.travelStatus)) continue;

      const exStart = new Date(existing.startTime).getTime();
      if (!Number.isFinite(exStart)) continue;

      const exFlex =
        existing.kind === "request" ? (FLEX_TO_MS[existing.flexibility] ?? 0) : 0;
      const exDurationMin = existing.duration || 60;

      const exStartWindow = exStart - exFlex;
      const exEndWindow = exStart + exDurationMin * 60 * 1000 + exFlex;

      if (proposedStart < exEndWindow && proposedEnd > exStartWindow) {
        const fmt = (ts) =>
          new Date(ts).toLocaleString("en-US", {
            month: "short",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
          });
        return `Time conflict: You already have a ${existing.kind === "request" ? "ride request" : "ride"
          } from ${existing.from} → ${existing.destination} on ${fmt(
            exStart
          )}. Please choose a time that doesn't overlap.`;
      }
    }
    return null;
  };

  /* ─────── OFFER VALIDATION ─────── */
  const validateOfferStep = () => {
    setShowErrors(true);
    const e = {};

    if (step === 0) {
      if (!offerForm.from?.trim()) e.from = "From is required";
      if (!offerForm.destination?.trim()) e.destination = "To is required";
      if (!offerForm.date) e.date = "Date is required";
      if (!offerForm.time) e.time = "Departure time is required";
      if (!offerForm.timeZone) e.timeZone = "Pick a time zone";
      if (!offerForm.category && !offerForm.customCategory?.trim()) e.category = "Pick a category";
      if (Number(offerForm.availableSeats) < 1) e.availableSeats = "At least 1 seat";

      if (offerForm.date && offerForm.time) {
        const d = dayjs(`${offerForm.date}T${offerForm.time}:00`).toDate();
        const diffMs = d.getTime() - Date.now();

        if (diffMs <= 0) {
          e.time = "Departure can't be in the past";
        } else if (diffMs < MIN_LEAD_MS) {
          e.time = "Departure must be at least 1 hour from now";
        }

        if (!e.time) {
          const conflict = checkTimeConflict(
            {
              startMs: d.getTime(),
              durationMin: offerForm.duration ?? 60,
              flexMs: 0,
            },
            isEditMode ? (ride?._id || ride?.id || "") : ""
          );
          setTimeConflictMsg(conflict || "");
          if (conflict) e._hasConflict = true;
        }
      }
    }
    if (step === 1) {
      if (offerForm.costPerSeat !== "" && Number(offerForm.costPerSeat) < 0) {
        e.costPerSeat = "Cost must be positive";
      }
      if (costExceedsCap) {
        e.costPerSeat = `$${costEntered} exceeds the $${costCap} cap for this distance.`;
      }
      if (!offerForm.luggageSpace) e.luggageSpace = "Pick a luggage option";
    }
    if (step === 2) {
      if (!offerForm.confirmCostSharing) {
        e.confirmCostSharing = "Please confirm cost-sharing before posting";
      }
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  /* ─────── REQUEST VALIDATION ─────── */
  const validateRequest = () => {
    const e = {};
    if (!requestForm.from?.trim()) e.from = "From is required";
    if (!requestForm.destination?.trim()) e.destination = "To is required";
    if (!requestForm.date) e.date = "Date is required";
    if (!requestForm.neededBy) e.neededBy = "Needed by time is required";
    if (!requestForm.flexibility) e.flexibility = "Pick a flexibility window";
    if (!requestForm.category && !requestForm.customCategory?.trim()) e.category = "Pick a category";
    if (Number(requestForm.passengers) < 1) e.passengers = "At least 1 passenger";
    if (Number(requestForm.bags) < 0) e.bags = "Cannot be negative";

    if (requestForm.date && requestForm.neededBy) {
      const d = dayjs(`${requestForm.date}T${requestForm.neededBy}`).toDate();
      const diffMs = d.getTime() - Date.now();

      if (diffMs <= 0) {
        e.neededBy = "Needed-by time can't be in the past";
      } else if (diffMs < MIN_LEAD_MS) {
        e.neededBy = "Needed-by time must be at least 1 hour from now";
      }

      if (!e.neededBy) {
        const flexMs = FLEX_TO_MS[requestForm.flexibility] ?? 0;
        const conflict = checkTimeConflict(
          {
            startMs: d.getTime(),
            durationMin: 60, // default estimate for a request (no duration yet)
            flexMs,
          },
          isEditMode ? (ride?._id || ride?.id || "") : ""
        );
        setTimeConflictMsg(conflict || "");
        if (conflict) e._hasConflict = true;
      }
    }

    setRequestErrors(e);
    return Object.keys(e).length === 0;
  };

  /* ─────── OFFER PAYLOAD ─────── */
  const buildOfferPayload = () => {
    const categoryFinal =
      offerForm.category === "Other" ? offerForm.customCategory?.trim() : offerForm.category;

    return {
      createdBy: user?.id,
      modeOfTravel: "Car",
      startTime: dayjs(`${offerForm.date}T${offerForm.time}`).toISOString(),
      from: offerForm.from,
      destination: offerForm.destination,
      fromLocation: offerForm.fromLocation,
      destinationLocation: offerForm.destinationLocation,
      distanceKm: offerForm.distanceKm,
      duration: offerForm.duration,
      timeZone: offerForm.timeZone,
      category: categoryFinal,
      description: offerForm.description,
      availableSeats: offerForm.availableSeats,
      totalSeats: offerForm.availableSeats,
      costPerSeat:
        offerForm.costPerSeat === "" ? null : Number(offerForm.costPerSeat),
      luggageSpace: offerForm.luggageSpace,
      childFriendly: offerForm.childFriendly,
      recurringRide: offerForm.recurringRide,
      womenOnly: offerForm.womenOnly,
      helpCanOffer: offerForm.helpCanOffer,
      exactPickup: offerForm.exactPickup,
      notes: offerForm.notes,
      confirmCostSharing: offerForm.confirmCostSharing,
      status: offerForm.status || "OPEN",
      kind: "offer",
    };
  };

  /* ─────── REQUEST PAYLOAD ─────── */
  const buildRequestPayload = () => {
    const categoryFinal =
      requestForm.category === "Other"
        ? requestForm.customCategory?.trim()
        : requestForm.category;

    return {
      createdBy: user?.id,
      kind: "request",
      modeOfTravel: "Car",
      startTime: dayjs(`${requestForm.date}T${requestForm.neededBy}`).toISOString(),
      from: requestForm.from,
      destination: requestForm.destination,
      fromLocation: requestForm.fromLocation,
      destinationLocation: requestForm.destinationLocation,
      distanceKm: requestForm.distanceKm,
      flexibility: requestForm.flexibility,
      passengers: Number(requestForm.passengers),
      bags: Number(requestForm.bags),
      category: categoryFinal,
      womenDriversOnly: requestForm.womenDriversOnly,
      travelingWithChild: requestForm.travelingWithChild,
      notes: requestForm.notes,
      status: "OPEN",
    };
  };

  /* ─────── SUBMIT ─────── */
  const createOffer = async () => {
    try {
      setSaving(true);
      const payload = buildOfferPayload();
      const token = localStorage.getItem("token");

      if (!token) {
        toast.error("Please log in to continue", TOASTS);
        return;
      }

      const config = {
        headers: { Authorization: `Bearer ${token}` },
      };

      if (requestRide) {
        const response = await axios.post(
          `${Api}/help-proposals`,
          { requestRideId: requestRide._id, offerDetails: payload },
          config
        );
        toast.success(response.data?.message || "Your offer has been sent to the passenger", TOASTS);
        onClose();
        return;
      }

      await axios.post(`${Api}/rides/`, payload, config);
      toast.success("Ride posted successfully", TOASTS);
      if (onClose) onClose();
      navigate("/myride", { state: { tab: 2, refresh: true, refreshKey: Date.now() } });
    } catch (error) {
      console.error("Unable to submit offer:", error);
      toast.error(error.response?.data?.message || "Unable to submit your offer", TOASTS);
    } finally {
      setSaving(false);
    }
  };

  const updateOfferRide = async () => {
    try {
      setSaving(true);
      setServerError("");

      const res = await axios.patch(
        `${Api}/rides/edit/${ride._id || ride.id}`,
        buildOfferPayload(),
        getAuthConfig()
      );

      const updated = res.data?.data || {
        ...ride,
        ...buildOfferPayload(),
      };

      toast.success("Ride updated", TOASTS);
      refreshRides();
      onSave?.(updated);
      setSubmitted(true);

      setTimeout(() => onClose?.(), 1200);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Failed to update ride";

      setServerError(message);
      toast.error(message, TOASTS);
    } finally {
      setSaving(false);
    }
  };

  const createRequest = async () => {
    if (!validateRequest()) return;

    try {
      setSaving(true);
      setServerError("");

      await axios.post(
        `${Api}/rides/`,
        buildRequestPayload(),
        getAuthConfig()
      );

      toast.success(
        "Request posted. Drivers going your way will see it and can offer a seat.",
        TOASTS
      );

      setSubmitted(true);

      setTimeout(() => {
        if (onClose) onClose();

        navigate("/myride", {
          state: {
            tab: 2,
            refresh: true,
            refreshKey: Date.now(),
          },
        });
      }, 1400);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Failed to post request";

      setServerError(message);
      toast.error(message, TOASTS);
    } finally {
      setSaving(false);
    }
  };

  const updateRequestRide = async () => {
    if (!validateRequest()) return;

    try {
      setSaving(true);
      setServerError("");

      const res = await axios.patch(
        `${Api}/rides/edit/${ride._id || ride.id}`,
        buildRequestPayload(),
        getAuthConfig()
      );

      const updated = res.data?.data || {
        ...ride,
        ...buildRequestPayload(),
      };

      toast.success("Request updated", TOASTS);
      refreshRides();
      onSave?.(updated);
      setSubmitted(true);

      setTimeout(() => onClose?.(), 1200);
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.message ||
        "Failed to update request";

      setServerError(message);
      toast.error(message, TOASTS);
    } finally {
      setSaving(false);
    }
  };

  const formReset = () => {
    setOfferForm(INITIAL_OFFER);
    setRequestForm(INITIAL_REQUEST);
    setStep(0);
    setErrors({});
    setRequestErrors({});
    setShowErrors(false);
    setServerError("");
    setTimeConflictMsg("");
  };
  // Strip digits — notes must not contain numbers/phone numbers, emails, or profanity. 

  // FILTER SETTINGS
  // ========================================


  const BAD_WORDS = [
    // General profanity
    "ass", "asshole", "arse", "arsehole", "bastard",
    "bitch", "bitches", "bloody", "bollocks", "bullshit",
    "crap", "cunt", "damn", "dammit", "dick", "dickhead",
    "dipshit", "douche", "douchebag", "fuck", "fucker",
    "fuckers", "fucking", "fucked", "fuk", "fck",
    "motherfucker", "goddamn", "hell", "jackass",
    "piss", "pissed", "prick", "shit", "shitty",
    "shithead", "bullshitter", "slut", "slutty",
    "whore", "twat", "wanker", "tosser", "bugger",
    "bollock",

    // Sexual / explicit terms
    "porn", "porno", "pornography", "sex", "sexy",
    "nude", "nudes", "naked", "boob", "boobs",
    "tits", "titties", "penis", "vagina", "pussy",
    "cock", "cum", "cumshot", "blowjob", "handjob",
    "anal", "orgasm", "masturbate", "horny", "erotic",
    "fetish", "dildo", "milf", "rape", "rapist",
    "molest", "pedo", "pedophile", "incest",
    "hooker", "prostitute", "escort",

    // Private body parts
    "breast", "breasts", "nipple", "nipples", "areola",
    "cleavage", "butt", "butthole", "buttocks", "anus",
    "rectum", "testicle", "testicles", "testes", "balls",
    "ballsack", "nutsack", "scrotum", "genital",
    "genitals", "genitalia", "groin", "crotch", "privates",
    "vaginas", "vaginal", "vaginae", "vageen", "vajina",
    "vjj", "pussys", "puss", "snatch", "punani", "cooter",
    "gash", "vulva", "labia", "clitoris", "clit", "vag",
    "vajayjay", "cooch", "coochie", "muff", "dong",
    "schlong", "wiener", "willy", "foreskin", "boner",
    "erection", "semen", "sperm", "bumhole", "pubes",
    "pubic", "dicks", "cocks", "pussies", "tit",
    "knockers", "jugs", "rack",

    // Insults
    "idiot", "moron", "imbecile", "retard", "retarded",
    "stupid", "dumbass", "dumbo", "loser", "scumbag",
    "scum", "trash", "pervert", "creep", "freak",
    "lunatic", "psycho", "bimbo", "cow", "pig", "dog",

    // Slurs / discriminatory language
    "nigger", "nigga", "faggot", "fag", "dyke",
    "tranny", "spic", "chink", "gook", "kike",
    "wetback", "coon", "paki", "raghead", "towelhead",
    "cracker", "honky", "beaner", "slope", "negro",

    // Violence / threats
    "kill", "kills", "killed", "killing", "killer",
    "kill yourself", "kill you", "kill him", "kill her",
    "kill them", "kys", "murder", "murderer", "murdered",
    "stab", "stabbed", "stabbing", "shoot", "shot",
    "shooting", "shooter", "shoot you", "stab you",
    "gun", "guns", "rifle", "pistol", "knife", "knives",
    "sword", "bomb", "bombing", "explode", "explosion",
    "grenade", "terrorist", "terrorism", "massacre",
    "slaughter", "behead", "strangle", "choke",
    "hang yourself", "suicide", "die", "go die",
    "drop dead", "rot in hell", "beat you", "beat up",
    "punch", "assault", "attack", "abuse", "abuser",
    "torture", "lynch", "genocide", "hostage", "kidnap",
    "kidnapped", "kidnapper", "abduct", "hitman",
    "bloodbath", "gore", "acid attack", "burn you",
    "hurt you", "hurt her", "break your legs",
    "watch your back", "get you killed",

    // Common abbreviations / obfuscations
    "wtf", "stfu", "gtfo", "lmfao", "fml", "af",
    "sob", "pos", "mf", "mofo", "sh1t", "f4ck",
    "fuxk", "b1tch", "a55", "a$$", "d1ck",
    "c0ck", "p0rn",
  ];

  const FILTER_SETTINGS = {
    profanity: true,
    email: false,
    phoneNumber: false,
  };


  // 1. ESCAPE REGEX SPECIAL CHARACTERS
  const escapeRegex = (word = "") =>
    word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");


  // 2. NORMALIZE TEXT
  // const normalizeProfanityText = (value = "") => {
  //   return value
  //     .toLowerCase()
  //     .replace(/[@]/g, "a")
  //     .replace(/[!1|]/g, "i")
  //     .replace(/[0]/g, "o")
  //     .replace(/[3]/g, "e")
  //     .replace(/[4]/g, "a")
  //     .replace(/[5$]/g, "s")
  //     .replace(/[7]/g, "t")
  //     .replace(/[^a-z0-9]/g, "");
  // };

  const normalizeProfanityText = (value = "") => {
    const replacements = {
      "0": "o",
      "1": "i",
      "3": "e",
      "4": "a",
      "5": "s",
      "7": "t",
      "@": "a",
      "$": "s",
      "!": "i",
      "|": "i",
    };

    return String(value)
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[013457@$!|]/g, (char) => replacements[char])
      .trim();
  };


  const sanitizeProfanity = (value = "") => {
    if (!value) return "";

    let sanitized = value;

    // Normalize bad words for comparison
    const normalizedBadWords = new Set(
      BAD_WORDS.map((word) =>
        normalizeProfanityText(word)
      )
    );

    // Check only completed words (space or punctuation).
    // Do not check the word currently being typed.
    sanitized = sanitized.replace(
      /[a-zA-Z0-9@!|$]+/g,
      (word, offset, fullText) => {

        const nextChar = fullText[offset + word.length];

        // If the word is at the end of input,
        // allow the user to continue typing.
        if (!nextChar) return word;

        // Only validate when a word is completed
        if (/[a-zA-Z0-9]/.test(nextChar)) {
          return word;
        }

        const normalized =
          normalizeProfanityText(word);

        return normalizedBadWords.has(normalized)
          ? ""
          : word;
      }
    );

    // Clean extra spaces
    return sanitized
      .replace(/[ \t]{2,}/g, " ")
      .replace(/ *\n */g, "\n")
      .replace(/\n{3,}/g, "\n\n");
  };


  // 4. EMAIL FILTER
  const sanitizeEmail = (value = "") => {
    if (!value) return "";

    return value.replace(
      /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
      ""
    );
  };


  // 5. PHONE NUMBER FILTER
  const sanitizePhoneNumber = (value = "") => {
    if (!value) return "";

    return value.replace(
      /(?<!\d)(?:\+?\d[\s().-]*){10,}(?!\d)/g,
      (match) => {
        const digits = match.replace(/\D/g, "");

        return digits.length >= 10 ? "" : match;
      }
    );
  };


  // 6. COMBINED SANITIZATION
  const sanitizeNotes = (value = "") => {
    if (!value) return "";

    let sanitized = value;

    if (FILTER_SETTINGS.profanity) {
      sanitized = sanitizeProfanity(sanitized);
    }

    if (FILTER_SETTINGS.email) {
      sanitized = sanitizeEmail(sanitized);
    }

    if (FILTER_SETTINGS.phoneNumber) {
      sanitized = sanitizePhoneNumber(sanitized);
    }

    return sanitized;
  };


  const formatTime12Hour = (time) => {
    if (!time) return "";
    const [hours, minutes] = time.split(":");
    const date = new Date();
    date.setHours(Number(hours), Number(minutes), 0, 0);
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  /* ─────── SUCCESS SCREEN ─────── */
  if (submitted) {
    return (
      <PageLayout>
        <Box
          sx={{
            minHeight: { xs: "60vh", sm: "50vh" },
            "@supports (height: 100dvh)": {
              minHeight: { xs: "60dvh", sm: "50dvh" },
            },
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            px: { xs: 2, sm: 3 },
          }}
        >
          <Box sx={{ textAlign: "center", maxWidth: { xs: 320, sm: 420, md: 480 }, width: "100%" }}>
            <Box
              sx={{
                width: { xs: 72, sm: 88, md: 96 },
                height: { xs: 72, sm: 88, md: 96 },
                borderRadius: "50%",
                bgcolor: "rgba(82,183,136,0.14)",
                display: "grid",
                placeItems: "center",
                mx: "auto",
                mb: { xs: 2, sm: 2.5 },
              }}
            >
              <CheckCircle2 size={isMobile ? 38 : 46} color="#52B788" strokeWidth={2.4} />
            </Box>
            <Typography
              sx={{ fontSize: { xs: 20, sm: 24, md: 26 }, fontWeight: 800, color: NAVY, mb: 1 }}
            >
              {mode === "offer"
                ? isEditMode ? "Changes saved!" : "Ride posted!"
                : isEditMode ? "Changes saved!" : "Request posted!"}
            </Typography>
            <Typography sx={{ color: MUTED, fontSize: { xs: 14, sm: 15 }, lineHeight: 1.55 }}>
              {mode === "offer"
                ? "We'll text you when someone requests a seat."
                : "Drivers going your way will see your request and can offer to drive."}
            </Typography>
          </Box>
        </Box>
      </PageLayout>
    );
  }

  /* ═══════════════════════════════════════════════════════
     RENDER
     ═══════════════════════════════════════════════════════ */
  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <PageLayout>
        <Box
          sx={{
            width: "100%",
            maxWidth: { xs: "100%", sm: 600, md: 720, lg: 780, xl: 840 },
            mx: "auto",
            px: { xs: "max(16px, env(safe-area-inset-left))", sm: 3, md: 4 },
            pt: { xs: 1.5, sm: 2.5, md: 3.5 },
            pb: { xs: "calc(40px + env(safe-area-inset-bottom))", sm: 8, md: 10 },
            bgcolor: BG,
            minHeight: "100vh",
            "@supports (height: 100dvh)": { minHeight: "100dvh" },
            boxSizing: "border-box",
            overflowX: "hidden",
          }}
        >
          {/* ─── Header ─── */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              minHeight: 44,
              mb: 1.5,
              position: "relative",
            }}
          >
            <Box sx={{ width: 40, display: "flex", alignItems: "center" }}>
              {(mode === "offer" || isEditMode) && (
                <IconButton
                  onClick={() => {
                    if (mode === "offer" && step > 0) setStep((prev) => prev - 1);
                    else onClose ? onClose() : navigate(-1);
                  }}
                  sx={{
                    width: 36,
                    height: 36,
                    bgcolor: "#FFFFFF",
                    border: `1px solid ${BORDER}`,
                    color: INK,
                    borderRadius: "50%",
                    "&:hover": { bgcolor: "#F4F0EA" },
                  }}
                >
                  <ArrowLeft size={18} />
                </IconButton>
              )}
            </Box>

            {mode === "offer" && (
              <Typography
                sx={{
                  position: "absolute",
                  left: "50%",
                  transform: "translateX(-50%)",
                  fontSize: { xs: 12.5, sm: 13, md: 14 },
                  color: MUTED,
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                }}
              >
                Step {step + 1} of {OFFER_STEPS.length}
              </Typography>
            )}

            <Box sx={{ width: 40 }} />
          </Box>

          {mode === "offer" && <StepProgress steps={OFFER_STEPS} step={step} />}

          {/* ─── Title ─── */}
          <Typography
            sx={{
              fontSize: { xs: 24, sm: 30, md: 34 },
              fontWeight: 800,
              color: NAVY,
              letterSpacing: -0.4,
              lineHeight: 1.2,
              mb: 0.5,
              overflowWrap: "anywhere",
            }}
          >
            {mode === "offer"
              ? step === 0
                ? requestRide ? "Offer a ride for this request" : "Post a ride"
                : step === 1
                  ? "Ride options"
                  : "Review your ride"
              : isEditMode ? "Edit your request" : "Post a ride"}
          </Typography>
          <Typography sx={{ color: MUTED, fontSize: { xs: 13.5, sm: 14.5, md: 15 }, mb: { xs: 2.5, sm: 3 } }}>
            {mode === "offer"
              ? step === 0
                ? requestRide ? "Review the requested trip details and add your ride options." : "Share your journey with the community."
                : step === 1
                  ? "Tell riders what to expect."
                  : "This is how members will see it in Find Ride."
              : "Tell drivers where you need to go."}
          </Typography>

          {!requestRide && !isEditMode && (
            <Stack direction="row" spacing={1} sx={{ mb: 3 }}>
              <Button
                fullWidth
                onClick={() => { setMode("offer"); formReset(); }}
                sx={{
                  textTransform: "none", fontWeight: 700, fontSize: { xs: 13.5, sm: 14 },
                  py: 1.25, borderRadius: 2,
                  bgcolor: mode === "offer" ? RUST : "#fff",
                  color: mode === "offer" ? "#fff" : INK,
                  border: `1px solid ${mode === "offer" ? RUST : BORDER}`,
                  boxShadow: "none",
                  "&:hover": { bgcolor: mode === "offer" ? RUST_DARK : "#F4F0EA", boxShadow: "none" },
                }}
              >
                I'm offering a ride
              </Button>
              <Button
                fullWidth
                onClick={() => { setMode("request"); formReset(); }}
                sx={{
                  textTransform: "none", fontWeight: 700, fontSize: { xs: 13.5, sm: 14 },
                  py: 1.25, borderRadius: 2,
                  bgcolor: mode === "request" ? RUST : "#fff",
                  color: mode === "request" ? "#fff" : INK,
                  border: `1px solid ${mode === "request" ? RUST : BORDER}`,
                  boxShadow: "none",
                  "&:hover": { bgcolor: mode === "request" ? RUST_DARK : "#F4F0EA", boxShadow: "none" },
                }}
              >
                I need a ride
              </Button>
            </Stack>
          )}

          {/* ══════════════════════════════════════════════════════
             REQUEST FLOW
          ══════════════════════════════════════════════════════ */}
          {mode === "request" && (
            <Stack spacing={{ xs: 2.25, sm: 2.5, md: 3 }}>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={labelSx}>From (US city or airport)</Typography>
                <RideLocationPicker
                  fromLocation={requestForm.fromLocation}
                  destinationLocation={requestForm.destinationLocation}
                  onFromChange={(loc) => {
                    setRequestForm((p) => ({ ...p, from: loc.address, fromLocation: loc }));
                    setRequestErrors((p) => { const n = { ...p }; delete n.from; return n; });
                  }}
                  onDestinationChange={(loc) => {
                    setRequestForm((p) => ({ ...p, destination: loc.address, destinationLocation: loc }));
                    setRequestErrors((p) => { const n = { ...p }; delete n.destination; return n; });
                  }}
                  onRouteCalculated={(route) => {
                    setRequestForm((p) => ({ ...p, distanceKm: route?.distanceKm ?? null }));
                  }}
                  ride={null}
                />
                {requestErrors.from && <Typography sx={errTextSx}>{requestErrors.from}</Typography>}
                {requestErrors.destination && (
                  <Typography sx={errTextSx}>{requestErrors.destination}</Typography>
                )}
              </Box>

              <Box sx={fieldGridSx}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={labelSx}>Date</Typography>
                  <DatePicker
                    value={requestForm.date ? dayjs(requestForm.date) : null}
                    onChange={(v) => updateRequest("date", v ? v.format("YYYY-MM-DD") : "")}
                    format="MM/DD/YYYY"
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        size: inputSize,
                        error: !!requestErrors.date,
                        helperText: requestErrors.date,
                        sx: tfSx,
                      },
                    }}
                  />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={labelSx}>Needed by</Typography>
                  <TimePicker
                    value={requestForm.neededBy ? dayjs(`2000-01-01T${requestForm.neededBy}`) : null}
                    onChange={(v) => updateRequest("neededBy", v ? v.format("HH:mm") : "")}
                    ampm
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        size: inputSize,
                        error: !!requestErrors.neededBy,
                        helperText: requestErrors.neededBy,
                        sx: tfSx,
                      },
                    }}
                  />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={labelSx}>Flexible by</Typography>
                  <FormControl fullWidth size={inputSize}>
                    <Select
                      value={requestForm.flexibility}
                      onChange={(e) => updateRequest("flexibility", e.target.value)}
                      sx={selectSx}
                    >
                      {FLEXIBILITY_OPTIONS.map((f) => (
                        <MenuItem key={f} value={f} sx={{ fontSize: 14 }}>{f}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>
              </Box>

              <Box sx={pairGridSx}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={labelSx}>Passengers</Typography>
                  <TextField
                    fullWidth size={inputSize} type="number"
                    value={requestForm.passengers}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (/^\d*$/.test(v)) updateRequest("passengers", v);
                    }}
                    error={!!requestErrors.passengers}
                    helperText={requestErrors.passengers}
                    inputProps={{ min: 1, max: 7, inputMode: "numeric" }}
                    sx={tfSx}
                  />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={labelSx}>Bags</Typography>
                  <TextField
                    fullWidth size={inputSize} type="number"
                    value={requestForm.bags}
                    onChange={(e) => {
                      const v = e.target.value;
                      if (/^\d*$/.test(v)) updateRequest("bags", v);
                    }}
                    error={!!requestErrors.bags}
                    helperText={requestErrors.bags}
                    inputProps={{ min: 0, max: 10, inputMode: "numeric" }}
                    sx={tfSx}
                  />
                </Box>
              </Box>

              <Box>
                <Typography sx={labelSx}>Category</Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                  {REQUEST_CATEGORIES.map((c) => (
                    <ChipToggle
                      key={c}
                      label={c}
                      active={requestForm.category === c}
                      onClick={() => updateRequest("category", c)}
                    />
                  ))}
                </Box>
                {requestForm.category === "Other" && (
                  <TextField
                    fullWidth size={inputSize}
                    placeholder="Describe your category"
                    value={requestForm.customCategory}
                    onChange={(e) => updateRequest("customCategory", e.target.value)}
                    sx={{ ...tfSx, mt: 1.5 }}
                  />
                )}
                {requestErrors.category && (
                  <Typography sx={errTextSx}>{requestErrors.category}</Typography>
                )}
              </Box>

              <Paper variant="outlined" sx={{ borderRadius: 2, borderColor: BORDER, bgcolor: CARD, overflow: "hidden" }}>
                <Box sx={{ px: { xs: 1.75, sm: 2.5 } }}>
                  <ToggleRow
                    icon={Baby}
                    title="Traveling with a child"
                    checked={requestForm.travelingWithChild}
                    onChange={(v) => updateRequest("travelingWithChild", v)}
                  />
                </Box>
              </Paper>

              <Box>
                <Typography sx={labelSx}>
                  Notes <span style={{ fontWeight: 400, textTransform: "none", color: MUTED }}>(optional)</span>
                </Typography>
                <TextField
                  fullWidth multiline minRows={3} maxRows={8} size={inputSize}
                  placeholder="Anything drivers should know?"
                  value={requestForm.notes}
                  onChange={(e) => updateRequest("notes", sanitizeNotes(e.target.value))}
                  sx={tfSx}
                />
              </Box>

              <Alert icon={<Info size={18} />} severity="info" sx={infoAlertSx}>
                Drivers going your way will see this request and can offer to drive. You choose who
                to accept. Your exact address and phone are shared only after you accept.
              </Alert>

              {serverError && (
                <Alert severity="error" sx={{ borderRadius: 2, overflowWrap: "anywhere" }}>
                  {serverError}
                </Alert>
              )}

              {timeConflictMsg && (
                <Alert severity="error" sx={{ borderRadius: 2, fontWeight: 500 }}>
                  {timeConflictMsg}
                </Alert>
              )}

              <Button
                onClick={() => {
                  if (isEditMode) updateRequestRide();
                  else createRequest();
                }}
                disabled={saving}
                startIcon={saving ? <CircularProgress size={18} sx={{ color: "#fff" }} /> : null}
                sx={primaryBtn}
              >
                {saving
                  ? (isEditMode ? "Updating..." : "Posting...")
                  : (isEditMode ? "Update request" : "Post request")}
              </Button>
            </Stack>
          )}

          {/* ══════════════════════════════════════════════════════
             OFFER FLOW — STEP 0
          ══════════════════════════════════════════════════════ */}
          {mode === "offer" && step === 0 && (
            <Stack spacing={{ xs: 2.25, sm: 2.5, md: 3 }}>
              <Typography sx={{ ...labelSx, fontSize: { xs: 12.5, sm: 13 }, color: NAVY, mt: 0.5 }}>
                Trip details
              </Typography>

              <Stack direction="row" spacing={1.25} alignItems="center"
                sx={{ p: { xs: 1.25, sm: 1.5 }, borderRadius: 2, bgcolor: "#EAF3FB", minWidth: 0 }}>
                <Box
                  sx={{
                    bgcolor: "#fff", px: 1.1, py: 0.45, borderRadius: 1.5,
                    fontSize: 12, fontWeight: 700, color: "#1A3E8A",
                    flexShrink: 0, alignItems: "center", display: "flex",
                    justifyContent: "center", minWidth: 0,
                  }}
                >
                  Car
                </Box>
                <Typography
                  sx={{
                    fontSize: { xs: 12, sm: 12.5 }, color: "#1A3E8A",
                    lineHeight: 1.5, minWidth: 0, overflowWrap: "anywhere",
                  }}
                >
                  Rides are car-only and within the US. Flying with a parent? Use Travel Buddy.
                </Typography>
              </Stack>

              <Box sx={{ minWidth: 0 }}>
                <Typography sx={labelSx}>From (US address, city or airport)</Typography>
                <RideLocationPicker
                  fromLocation={offerForm.fromLocation}
                  destinationLocation={offerForm.destinationLocation}
                  disabled={Boolean(requestRide)}
                  onFromChange={(loc) => {
                    setOfferForm((p) => ({ ...p, from: loc.address, fromLocation: loc }));
                    setErrors((p) => { const n = { ...p }; delete n.from; return n; });
                  }}
                  onDestinationChange={(loc) => {
                    setOfferForm((p) => ({ ...p, destination: loc.address, destinationLocation: loc }));
                    setErrors((p) => { const n = { ...p }; delete n.destination; return n; });
                  }}
                  onRouteCalculated={(route) => {
                    setOfferForm((p) => ({
                      ...p,
                      distanceKm: route?.distanceKm ?? null,
                      duration: route?.durationMinutes ?? null,
                    }));
                  }}
                  ride={ride}
                />
                {showErrors && errors.from && <Typography sx={errTextSx}>{errors.from}</Typography>}
                {showErrors && errors.destination && (
                  <Typography sx={errTextSx}>{errors.destination}</Typography>
                )}
              </Box>

              <Box sx={fieldGridSx}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={labelSx}>Date</Typography>
                  <DatePicker
                    value={offerForm.date ? dayjs(offerForm.date) : null}
                    onChange={(v) => updateOffer("date", v ? v.format("YYYY-MM-DD") : "")}
                    format="MM/DD/YYYY"
                    disabled={Boolean(requestRide)}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        size: inputSize,
                        error: showErrors && !!errors.date,
                        helperText: showErrors ? errors.date : "",
                        sx: tfSx,
                      },
                    }}
                  />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={labelSx}>Departure time</Typography>
                  <TimePicker
                    value={offerForm.time ? dayjs(`2000-01-01T${offerForm.time}`) : null}
                    onChange={(v) => updateOffer("time", v ? v.format("HH:mm") : "")}
                    ampm
                    disabled={Boolean(requestRide)}
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        size: inputSize,
                        error: showErrors && !!errors.time,
                        helperText: showErrors ? errors.time : "",
                        sx: tfSx,
                      },
                    }}
                  />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography sx={labelSx}>Time zone</Typography>
                  <FormControl fullWidth size={inputSize} error={showErrors && !!errors.timeZone} disabled={Boolean(requestRide)}>
                    <Select
                      value={offerForm.timeZone}
                      onChange={(e) => updateOffer("timeZone", e.target.value)}
                      sx={selectSx}
                    >
                      {TIME_ZONES.map((tz) => (
                        <MenuItem key={tz} value={tz} sx={{ fontSize: 14 }}>{tz}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Box>
              </Box>

              <Box>
                <Typography sx={labelSx}>Category</Typography>

                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                  {OFFER_CATEGORIES.map((c) => (
                    <ChipToggle
                      key={c}
                      label={c}
                      active={offerForm.category === c}
                      disabled={Boolean(requestRide)}
                      onClick={() => updateOffer("category", c)}
                    />
                  ))}
                </Box>

                {offerForm.category === "Other" && (
                  <TextField
                    fullWidth
                    size={inputSize}
                    placeholder="Describe your category"
                    value={offerForm.customCategory}
                    disabled={Boolean(requestRide)}
                    onChange={(e) => updateOffer("customCategory", e.target.value)}
                    sx={{ ...tfSx, mt: 1.5 }}
                  />
                )}

                {showErrors && errors.category && (
                  <Typography sx={errTextSx}>{errors.category}</Typography>
                )}
              </Box>

              <Box>
                <Typography sx={labelSx}>Seats available</Typography>

                {requestRide ? (
                  <Box sx={{ p: 2, bgcolor: "#F4F0EA", borderRadius: 2, border: `1px solid ${BORDER}` }}>
                    <Typography sx={{ fontWeight: 700, fontSize: "1rem", color: INK }}>
                      {requestRide.passengers} {requestRide.passengers === 1 ? "seat" : "seats"} requested
                    </Typography>
                    <Typography sx={{ fontSize: "0.8rem", color: MUTED, mt: 0.5 }}>
                      You are offering exactly {requestRide.passengers} {requestRide.passengers === 1 ? "seat" : "seats"} for this ride.
                    </Typography>
                  </Box>
                ) : (
                  <SeatStepper
                    value={Number(offerForm.availableSeats)}
                    onChange={(v) => updateOffer("availableSeats", v)}
                    min={1}
                    max={7}
                  />
                )}
              </Box>

              {/* ★ TC-16: Description label clarified as public */}
              <Box>
                <Typography sx={labelSx}>
                  Description{" "}
                  <span style={{ fontWeight: 400, textTransform: "none", color: MUTED }}>
                    (public — shown on your ride card)
                  </span>
                </Typography>
                <TextField
                  fullWidth
                  multiline
                  minRows={3}
                  maxRows={8}
                  size={inputSize}
                  placeholder="Add details — pickup area, what you're offering, etc."
                  value={offerForm.description}
                  onChange={(e) =>
                    updateOffer("description", sanitizeNotes(e.target.value))
                  }
                  sx={tfSx}
                />
              </Box>

              {showErrors && Object.keys(errors).length > 0 && (
                <Alert severity="error" sx={{ borderRadius: 2, fontSize: { xs: 12.5, sm: 13 } }}>
                  Please fill the highlighted fields before continuing.
                </Alert>
              )}

              {timeConflictMsg && (
                <Alert severity="error" sx={{ borderRadius: 2, fontWeight: 500 }}>
                  {timeConflictMsg}
                </Alert>
              )}

              <Button
                onClick={() => {
                  if (validateOfferStep()) {
                    setShowErrors(false);
                    setStep(1);
                  }
                }}
                sx={primaryBtn}
              >
                Next: Ride options
              </Button>
            </Stack>
          )}

          {/* ══════════════════════════════════════════════════════
             OFFER FLOW — STEP 1
          ══════════════════════════════════════════════════════ */}
          {mode === "offer" && step === 1 && (
            <Stack spacing={{ xs: 2.5, sm: 3, md: 3.5 }}>
              <Box>
                <Stack
                  direction="row" spacing={1} alignItems="baseline"
                  flexWrap="wrap" useFlexGap
                  sx={{ mb: 0.9, columnGap: 1, rowGap: 0.25 }}
                >
                  <Typography sx={{ ...labelSx, mb: 0 }}>Cost share per passenger</Typography>
                  <Typography sx={{ fontSize: { xs: 12, sm: 12.5 }, color: MUTED }}>
                    (optional, leave blank for free)
                  </Typography>
                </Stack>
                <TextField
                  size={inputSize} type="number" placeholder="$ 12"
                  value={offerForm.costPerSeat}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (/^\d*\.?\d*$/.test(v)) updateOffer("costPerSeat", v);
                  }}
                  error={costExceedsCap}
                  InputProps={{ startAdornment: <InputAdornment position="start">$</InputAdornment> }}
                  sx={{
                    ...tfSx, width: { xs: "100%", sm: 240 }, maxWidth: "100%",
                    "& input": { fontSize: 16, fontWeight: 700 },
                  }}
                  inputProps={{ min: 0, step: "0.5", inputMode: "decimal" }}
                />
                <Typography sx={{ fontSize: { xs: 12, sm: 12.5 }, color: MUTED, mt: 0.9, lineHeight: 1.5, overflowWrap: "anywhere" }}>
                  Max for this trip: <strong>${costCap}</strong>{" "}
                  {distanceMiles > 0 && (
                    <>
                      ({distanceMiles} mi × ${COST_RATE_PER_MILE.toFixed(2)} + ${COST_BUFFER}, floor ${COST_FLOOR})
                    </>
                  )}
                </Typography>
                {costExceedsCap && (
                  <Alert severity="error" sx={{ mt: 1.25, borderRadius: 2, fontSize: { xs: 12, sm: 12.5 } }}>
                    ${costEntered} is above the ${costCap} cap for this distance. Saathi is for
                    sharing costs, not for profit.
                  </Alert>
                )}
              </Box>

              <Box>
                <Typography sx={labelSx}>Luggage space</Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                  {LUGGAGE_OPTIONS.map((l) => (
                    <ChipToggle
                      key={l}
                      label={l}
                      active={offerForm.luggageSpace === l}
                      onClick={() => updateOffer("luggageSpace", l)}
                    />
                  ))}
                </Box>
              </Box>

              {!requestRide && <Box>
                <Typography sx={labelSx}>Preferences</Typography>
                <Paper variant="outlined" sx={{ borderRadius: 2, borderColor: BORDER, bgcolor: CARD, overflow: "hidden" }}>
                  <Box sx={{ px: { xs: 1.75, sm: 2.5 } }}>
                    <ToggleRow
                      icon={Baby}
                      title="Child-friendly"
                      checked={offerForm.childFriendly}
                      onChange={(v) => updateOffer("childFriendly", v)}
                    />
                    <ToggleRow
                      title="Recurring ride"
                      subtitle="weekly, pick days"
                      checked={offerForm.recurringRide}
                      onChange={(v) => updateOffer("recurringRide", v)}
                    />
                    <ToggleRow
                      icon={ShieldCheck}
                      title="Women riders only"
                      subtitle="Only women who set gender on their profile can request"
                      checked={offerForm.womenOnly}
                      onChange={(v) => updateOffer("womenOnly", v)}
                    />
                  </Box>
                </Paper>
              </Box>}

              <Box>
                <Stack
                  direction="row" spacing={1} alignItems="baseline"
                  flexWrap="wrap" useFlexGap
                  sx={{ mb: 0.9, columnGap: 1, rowGap: 0.25 }}
                >
                  <Typography sx={{ ...labelSx, mb: 0 }}>Help I can offer</Typography>
                  <Typography sx={{ fontSize: { xs: 12, sm: 12.5 }, color: MUTED }}>(optional)</Typography>
                </Stack>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
                  {HELP_OPTIONS.map((h) => (
                    <ChipToggle
                      key={h}
                      label={h}
                      active={(offerForm.helpCanOffer || []).includes(h)}
                      onClick={() => toggleHelp(h)}
                    />
                  ))}
                </Box>
              </Box>

              {/* ★ TC-16: Notes hint clarified as accepted-passengers only */}
              <Box>
                <Stack
                  direction="row" spacing={1} alignItems="baseline"
                  flexWrap="wrap" useFlexGap
                  sx={{ mb: 0.9, columnGap: 1, rowGap: 0.25 }}
                >
                  <Typography sx={{ ...labelSx, mb: 0 }}>Notes</Typography>
                  <Typography sx={{ fontSize: { xs: 12, sm: 12.5 }, color: MUTED }}>
                    (optional, shown to accepted passengers — no phone numbers)
                  </Typography>
                </Stack>
                <TextField
                  fullWidth
                  multiline
                  minRows={3}
                  maxRows={8}
                  size={inputSize}
                  placeholder="Leaving from the Metro station lot."
                  value={offerForm.notes}
                  onChange={(e) =>
                    updateOffer("notes", sanitizeNotes(e.target.value))
                  }
                  sx={tfSx}
                />
              </Box>

              <Button
                onClick={() => {
                  if (validateOfferStep()) {
                    setShowErrors(false);
                    setStep(2);
                  }
                }}
                sx={primaryBtn}
              >
                Next: Review
              </Button>
            </Stack>
          )}

          {/* ══════════════════════════════════════════════════════
             OFFER FLOW — STEP 2 (Review)
          ══════════════════════════════════════════════════════ */}
          {mode === "offer" && step === 2 && (
            <Stack spacing={{ xs: 2.25, sm: 2.5, md: 3 }}>
              {serverError && (
                <Alert severity="error" sx={{ borderRadius: 2, overflowWrap: "anywhere" }}>
                  {serverError}
                </Alert>
              )}

              <Paper variant="outlined" sx={{ p: { xs: 1.75, sm: 2.5 }, borderRadius: 2.5, borderColor: BORDER, bgcolor: CARD }}>
                <Stack direction="row" spacing={{ xs: 1.5, sm: 2 }} alignItems="flex-start" sx={{ minWidth: 0 }}>
                  <ProtectedAvatar
                    src={currentUser?.currentUser?.profileImageUrl}
                    sx={{
                      width: { xs: 40, sm: 48 }, height: { xs: 40, sm: 48 },
                      borderRadius: "50%", bgcolor: "#FEF7E0", color: "#B06000",
                      display: "grid", placeItems: "center",
                      fontWeight: 800, fontSize: { xs: 13, sm: 15 }, flexShrink: 0,
                    }}
                  >
                    {(user?.firstName?.[0] || "U") + (user?.lastName?.[0] || "").toUpperCase()}
                  </ProtectedAvatar>

                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontSize: { xs: 14.5, sm: 16 }, fontWeight: 700, lineHeight: 1.35, color: INK, overflowWrap: "anywhere", wordBreak: "break-word" }}>
                      {offerForm.from || "—"} → {offerForm.destination || "—"}
                    </Typography>
                    <Typography sx={{ fontSize: { xs: 12, sm: 12.5 }, color: MUTED, mt: 0.4, overflowWrap: "anywhere" }}>
                      {formatDate(offerForm.date)} · {formatTime12Hour(offerForm.time)} {offerForm.timeZone} · {offerForm.availableSeats} seat{offerForm.availableSeats === 1 ? "" : "s"}
                    </Typography>

                    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75, mt: 1.25 }}>
                      {offerForm.category && (
                        <Chip size="small" label={offerForm.category === "Other" ? offerForm.customCategory : offerForm.category}
                          sx={{ borderRadius: 999, fontSize: 11.5, maxWidth: "100%", bgcolor: "#EAF3FB", color: "#1A3E8A" }} />
                      )}
                      {offerForm.costPerSeat && (
                        <Chip size="small" label={`Cost share $${offerForm.costPerSeat}`}
                          sx={{ borderRadius: 999, fontSize: 11.5, bgcolor: "#E6F4EA", color: "#14532D" }} />
                      )}
                      {offerForm.childFriendly && (
                        <Chip size="small" label="Child-friendly"
                          sx={{ borderRadius: 999, fontSize: 11.5, bgcolor: "#FEF7E0", color: "#B06000" }} />
                      )}
                      {offerForm.luggageSpace && offerForm.luggageSpace !== "None" && (
                        <Chip size="small" label={offerForm.luggageSpace}
                          sx={{ borderRadius: 999, fontSize: 11.5, bgcolor: "#EAF3FB", color: "#1A3E8A" }} />
                      )}
                      {(offerForm.helpCanOffer || []).map((h) => (
                        <Chip key={h} size="small" label={h}
                          sx={{ borderRadius: 999, fontSize: 11.5, bgcolor: "#FFF3E8", color: "#A85F00" }} />
                      ))}
                    </Box>
                  </Box>
                </Stack>
              </Paper>

              <Paper variant="outlined" sx={{ p: { xs: 1.75, sm: 2.25 }, borderRadius: 2, borderColor: BORDER, bgcolor: CARD }}>
                {/* ★ TC-16: Description now appears on Review */}
                {offerForm.description && (
                  <>
                    <Typography sx={{ fontSize: { xs: 13.5, sm: 14 }, fontWeight: 700, color: INK, mb: 0.5 }}>
                      Description
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: { xs: 13, sm: 13.5 },
                        color: MUTED,
                        mb: 1.5,
                        lineHeight: 1.5,
                        overflowWrap: "anywhere",
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {offerForm.description}
                    </Typography>
                  </>
                )}

                <Typography sx={{ fontSize: { xs: 13.5, sm: 14 }, fontWeight: 700, color: INK, mb: 0.5 }}>
                  Exact pickup address (private)
                </Typography>
                <Typography sx={{ fontSize: { xs: 13, sm: 13.5 }, color: MUTED, mb: 1.5, lineHeight: 1.5, overflowWrap: "anywhere" }}>
                  {offerForm.exactPickup || offerForm.fromLocation?.address || "Will be shared after you accept"}
                </Typography>

                {offerForm.notes && (
                  <>
                    <Typography sx={{ fontSize: { xs: 13.5, sm: 14 }, fontWeight: 700, color: INK, mb: 0.5 }}>
                      Notes
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: { xs: 13, sm: 13.5 },
                        color: MUTED,
                        mb: 1.5,
                        lineHeight: 1.5,
                        overflowWrap: "anywhere",
                        whiteSpace: "pre-wrap",
                      }}
                    >
                      {offerForm.notes}
                    </Typography>
                  </>
                )}

                <Typography sx={{ fontSize: { xs: 12, sm: 12.5 }, color: MUTED }}>
                  The exact address and your phone number are shown only to passengers you accept.
                </Typography>
              </Paper>

              <FormControlLabel
                sx={{ alignItems: "flex-start", mr: 0, ml: { xs: -0.5, sm: -1 } }}
                control={
                  <Checkbox
                    checked={offerForm.confirmCostSharing}
                    onChange={(e) => updateOffer("confirmCostSharing", e.target.checked)}
                    sx={{ "&.Mui-checked": { color: RUST }, color: "#BBB", pt: 0.5 }}
                  />
                }
                label={
                  <Typography sx={{ fontSize: { xs: 12.5, sm: 13.5 }, lineHeight: 1.5, color: INK, pt: 0.5 }}>
                    I confirm this is a cost-sharing trip I am already making. I hold a valid
                    license and insurance for this vehicle.
                  </Typography>
                }
              />
              {showErrors && errors.confirmCostSharing && (
                <Typography sx={{ ...errTextSx, mt: -1.5 }}>{errors.confirmCostSharing}</Typography>
              )}

              <Alert icon={<Info size={18} />} severity="info" sx={infoAlertSx}>
                What happens next: members request seats, you Accept or Decline in My Rides, and we
                share phone numbers once you accept. If nobody is accepted, the ride moves to
                Expired after departure; if at least one was accepted, it moves to Completed.
              </Alert>

              <Button
                onClick={() => {
                  if (validateOfferStep()) {
                    if (isEditMode) updateOfferRide();
                    else createOffer();
                  }
                }}
                disabled={saving}
                startIcon={saving ? <CircularProgress size={18} sx={{ color: "#fff" }} /> : null}
                sx={primaryBtn}
              >
                {saving
                  ? isEditMode ? "Updating..." : "Posting..."
                  : isEditMode ? "Update ride" : "Post ride"}
              </Button>
            </Stack>
          )}
        </Box>
      </PageLayout>
    </LocalizationProvider>
  );
}