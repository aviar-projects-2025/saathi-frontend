import React, { useEffect, useRef, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import {
  Container, Typography, CircularProgress, Box, TextField, MenuItem,
  Button, Chip, Collapse, useMediaQuery, useTheme, Dialog, DialogTitle,
  DialogContent, LinearProgress, DialogActions, IconButton, Checkbox,
  FormControlLabel, FormGroup, Paper, Divider, Stack, Select, FormControl,
} from "@mui/material";

import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import CloseIcon from "@mui/icons-material/Close";
import FilterListOffIcon from "@mui/icons-material/FilterListOff";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import SearchIcon from "@mui/icons-material/Search";

import RideList from "./RideCard2.jsx";
import Api from "../Api";
import OfferRide from "./OfferRide.jsx";
import { useUser } from "../context/userConetext.jsx";
// ★ TC-11: shared MM/DD/YYYY formatter
import { formatDate } from "../utils/formatDate";

/* ─────────── Design tokens ─────────── */
const saffron = { 50: "#FFF8EE", 200: "#FFD492", 500: "#F59300", 700: "#A85F00" };
const RUST = "#C83F08";
const RUST_DARK = "#A93205";
const NAVY = "#1B2A4E";

/* ─────────── Style helpers ─────────── */
const sectionLabelSx = {
  fontSize: { xs: 10, sm: 10.5, md: 11 },
  fontWeight: 700,
  letterSpacing: 0.6,
  color: "text.secondary",
  mb: 0.75,
  textTransform: "uppercase",
};

const pillChipSx = (selected, extra = {}) => ({
  borderRadius: 999,
  fontWeight: 600,
  fontSize: { xs: 11.5, sm: 12 },
  height: { xs: 26, sm: 28 },
  bgcolor: selected ? RUST : "#fff",
  color: selected ? "#fff" : "#333",
  border: `1px solid ${selected ? RUST : "#ddd"}`,
  "&:hover": { bgcolor: selected ? RUST : "#f8f8f8" },
  ...extra,
});

const dateInputSx = {
  flex: 1,
  minWidth: 0,
  "& .MuiOutlinedInput-root": {
    fontSize: { xs: 12, sm: 12.5 },
    borderRadius: 1.5,
    height: { xs: 34, sm: 36 },
  },
  "& input": { px: { xs: 1, sm: 1.5 } },
};

const searchInputSx = {
  flex: 1,
  minWidth: 0,
  "& .MuiOutlinedInput-root": {
    fontSize: { xs: 13, sm: 13.5 },
    borderRadius: 1.5,
    height: { xs: 40, sm: 42 },
    bgcolor: "#fff",
  },
};

const CATEGORY_OPTIONS = [
  { label: "All categories", value: "" },
  { label: "Airport pickup / drop", value: "Airport pickup / drop" },
  { label: "Temple / event", value: "Temple / event" },
  { label: "Grocery / shopping", value: "Grocery / shopping" },
  { label: "Regular commute", value: "Regular commute" },
];

const LANGUAGE_OPTIONS = ["Tamil", "English", "Hindi", "Telugu"];

const DEFAULT_NEARBY_RADIUS_MI = 25;

const RADIUS_OPTIONS = [
  { label: "10 mi", value: 10 },
  { label: "25 mi", value: 25 },
  { label: "50 mi", value: 50 },
];

const NAVBAR_HEIGHT = 35;
const SCROLL_COLLAPSE_THRESHOLD = 24;
const WELCOME_BANNER_DISMISS_KEY = "saathi_welcome_banner_dismissed";

/* ─────────── Defaults ─────────── */
const emptyFilters = {
  type: "",
  transportMode: "",
  category: "",
  language: "",
  freeRidesOnly: false,
  childFriendly: false,
  womenRidersOnly: false,
  dateFrom: "",
  dateTo: "",
  radiusMi: DEFAULT_NEARBY_RADIUS_MI,
};

/* ─────────── Filtering logic ─────────── */
const normalizeCategory = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ")
    .trim();

// Match city/state spellings consistently (e.g. Bloomington, IL / Illinois).
const US_STATES = Object.fromEntries(
  "AL:Alabama|AK:Alaska|AZ:Arizona|AR:Arkansas|CA:California|CO:Colorado|CT:Connecticut|DE:Delaware|DC:District of Columbia|FL:Florida|GA:Georgia|HI:Hawaii|ID:Idaho|IL:Illinois|IN:Indiana|IA:Iowa|KS:Kansas|KY:Kentucky|LA:Louisiana|ME:Maine|MD:Maryland|MA:Massachusetts|MI:Michigan|MN:Minnesota|MS:Mississippi|MO:Missouri|MT:Montana|NE:Nebraska|NV:Nevada|NH:New Hampshire|NJ:New Jersey|NM:New Mexico|NY:New York|NC:North Carolina|ND:North Dakota|OH:Ohio|OK:Oklahoma|OR:Oregon|PA:Pennsylvania|RI:Rhode Island|SC:South Carolina|SD:South Dakota|TN:Tennessee|TX:Texas|UT:Utah|VT:Vermont|VA:Virginia|WA:Washington|WV:West Virginia|WI:Wisconsin|WY:Wyoming"
    .split("|").map((entry) => entry.split(":"))
);

const normalizeLocation = (value) =>
  String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const containsLocation = (text, query) =>
  (" " + normalizeLocation(text) + " ").includes(" " + normalizeLocation(query) + " ");

// Handle the common saved-profile format "City, State".
const parseCityState = (value) => {
  const parts = String(value || "").split(",").map((part) => part.trim());
  if (parts.length < 2) return null;
  const state = normalizeLocation(parts[1]);
  const match = Object.entries(US_STATES).find(
    ([code, name]) => normalizeLocation(code) === state || normalizeLocation(name) === state
  );
  return match && parts[0] ? { city: parts[0], code: match[0], state: match[1] } : null;
};

const matchesLocation = (text, query) => {
  if (!String(query || "").trim()) return true;
  const parsed = parseCityState(query);
  if (!parsed) return normalizeLocation(text).includes(normalizeLocation(query));
  return containsLocation(text, parsed.city) &&
    (containsLocation(text, parsed.code) || containsLocation(text, parsed.state));
};

// Send the city portion to the existing text-search API so full state names
// and abbreviations both have a chance to match; enforce state locally.
const toApiLocation = (value) => parseCityState(value)?.city || String(value || "").trim();

// "All" explicitly clears geographic constraints; local mode uses manual
// search, then GPS, then the city saved in the signed-in member's profile.
const resolveSearchScope = (scope, appliedSearch, userLocation, memberCity) => {
  if (scope === "all") {
    return { activeGps: null, origin: "", destination: "", canSearch: true };
  }

  const manualOrigin = appliedSearch.from || appliedSearch.area;
  const activeGps = manualOrigin ? null : userLocation;
  const origin = manualOrigin || (activeGps ? "" : memberCity);

  return {
    activeGps,
    origin,
    destination: appliedSearch.destination,
    canSearch: Boolean(origin || activeGps),
  };
};

const normalizeRide = (ride) => {
  if (!ride) return null;

  const kind = (ride.kind || ride.type || ride.intent || "").toLowerCase();

  const fromText = [ride.from, ride.fromLocation?.address, ride.fromLocation?.city, ride.fromLocation?.state]
    .filter(Boolean).join(", ");
  const toText = [ride.destination, ride.destinationLocation?.address, ride.destinationLocation?.city, ride.destinationLocation?.state]
    .filter(Boolean).join(", ");

  const authorLanguage = ride.createdBy?.language;
  const languages = Array.isArray(authorLanguage)
    ? authorLanguage.map((l) => String(l).toLowerCase())
    : authorLanguage
      ? [String(authorLanguage).toLowerCase()]
      : [];

  return {
    kind,
    fromText,
    toText,
    languages,
    freeRides:
      Number(ride.costPerSeat || 0) === 0 &&
      Number(ride.fuelSharing || 0) === 0,
    childFriendly: Boolean(ride.childFriendly) || Boolean(ride.travelingWithChild),
    womenOnly:
      Boolean(ride.womenOnly) ||
      Boolean(ride.womenDriversOnly) ||
      ride.genderPreference === "Female",
    category: normalizeCategory(ride.category),
    transportMode: (ride.modeOfTravel || "").toLowerCase(),
    startTime: ride.startTime ? new Date(ride.startTime) : null,
    lat: ride.fromLocation?.latitude == null || ride.fromLocation.latitude === ""
      ? NaN : Number(ride.fromLocation.latitude),
    lng: ride.fromLocation?.longitude == null || ride.fromLocation.longitude === ""
      ? NaN : Number(ride.fromLocation.longitude),
  };
};

const matchesFilters = (ride, filters, searchFrom, searchDestination, userLocation) => {
  const n = normalizeRide(ride);
  if (!n) return false;

  if (filters.type) {
    const wantedKind = filters.type === "Offers" ? "offer" : "request";
    if (n.kind !== wantedKind) return false;
  }

  if (filters.transportMode && n.transportMode !== filters.transportMode.toLowerCase()) return false;

  if (filters.category && n.category !== normalizeCategory(filters.category)) return false;

  if (filters.language && !n.languages.includes(filters.language.toLowerCase())) return false;

  if (filters.freeRidesOnly && !n.freeRides) return false;
  if (filters.childFriendly && !n.childFriendly) return false;
  if (filters.womenRidersOnly && !n.womenOnly) return false;

  if (n.startTime) {
    if (filters.dateFrom) {
      const from = new Date(filters.dateFrom + "T00:00:00Z");
      if (n.startTime < from) return false;
    }
    if (filters.dateTo) {
      const to = new Date(filters.dateTo + "T23:59:59.999Z");
      if (n.startTime > to) return false;
    }
  }

  if (searchFrom && !matchesLocation(n.fromText, searchFrom)) return false;
  if (searchDestination && !matchesLocation(n.toText, searchDestination)) return false;

  if (userLocation && filters.radiusMi) {
    if (!Number.isFinite(n.lat) || !Number.isFinite(n.lng)) return false;
    const R = 6371;
    const dLat = ((n.lat - userLocation.latitude) * Math.PI) / 180;
    const dLon = ((n.lng - userLocation.longitude) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((userLocation.latitude * Math.PI) / 180) *
      Math.cos((n.lat * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
    const km = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const miles = km * 0.621371;
    if (miles > filters.radiusMi) return false;
  }

  return true;
};

/* ─────────── Welcome Banner Component ─────────── */
// Responsive tokens
// xs: 0+ (phones)   sm: 600+ (large phones / tablets)
// md: 900+ (laptops)   lg: 1200+ (desktops)
const FS = {
  heading: { xs: 16, sm: 18, md: 20, lg: 22 },
  intro: { xs: 12.5, sm: 13.5, md: 14, lg: 14.5 },
  section: { xs: 13, sm: 14, md: 15 },
  featureTitle: { xs: 13, sm: 13.5, md: 14 },
  featureDesc: { xs: 12, sm: 12.5, md: 13 },
  icon: { xs: 20, sm: 22, md: 24 },
  btn: { xs: 13, sm: 13.5, md: 14 },
};

const WELCOME_FEATURES = [
  { icon: "🚗", title: "Post a Ride", description: "Offer available seats when you're driving somewhere." },
  { icon: "🔍", title: "Find a Ride", description: "Discover rides shared by other community members." },
  { icon: "👥", title: "Invite Friends", description: "Share your referral link with people you trust." },
];

// Welcome banner

const WelcomeBanner = ({
  firstName,
  onPostRide,
  onFindRide,
  onDismiss,
  postDisabled = false,
}) => {
  const pillBtn = {
    textTransform: "none",
    fontWeight: 700,
    fontSize: FS.btn,
    minHeight: { xs: 44, sm: 42 },
    px: { xs: 2, sm: 2.5 },
    borderRadius: 999,
    width: { xs: "100%", sm: "auto" },
    minWidth: { sm: 155 },
    whiteSpace: "nowrap",
  };

  return (
    <Paper
      elevation={0}
      sx={{
        position: "relative",
        width: "100%",
        boxSizing: "border-box",
        mb: { xs: 2, sm: 2.5 },
        borderRadius: { xs: 2.5, sm: 3 },
        overflow: "hidden",
        background: "linear-gradient(120deg, #FFF8EF 0%, #FFE8CC 55%, #FFD39B 100%)",
        border: "1px solid #FFCC80",
      }}
    >
      <IconButton
        aria-label="Dismiss welcome banner"
        onClick={onDismiss}
        size="small"
        sx={{
          position: "absolute",
          top: { xs: 8, sm: 12 },
          right: { xs: 8, sm: 12 },
          width: { xs: 32, sm: 34 },
          height: { xs: 32, sm: 34 },
          color: "#8B4513",
          bgcolor: "rgba(255,255,255,0.65)",
          zIndex: 2,
          "&:hover": { bgcolor: "#fff" },
        }}
      >
        <CloseIcon sx={{ fontSize: { xs: 18, sm: 19 } }} />
      </IconButton>

      <Box
        sx={{
          p: { xs: 2, sm: 2.5, md: 3 },
          pt: { xs: 5.5, sm: 2.5, md: 3 }, // mobile: space below the close button
          pr: { xs: 2, sm: 6, md: 7 }, // larger screens: keep text clear of it
          boxSizing: "border-box",
          textAlign: { xs: "center", sm: "left" },
        }}
      >
        <Box sx={{ mb: { xs: 1, sm: 1.5 } }}>
          <Typography
            component="h2"
            sx={{
              fontSize: FS.heading,
              fontWeight: 800,
              color: "#8B4513",
              lineHeight: 1.35,
              overflowWrap: "anywhere",
            }}
          >
            🙏 Welcome to Saathi, {firstName}!
          </Typography>

          <Typography
            sx={{
              fontSize: FS.intro,
              color: "#6D4C41",
              lineHeight: { xs: 1.6, sm: 1.7 },
              mt: 0.75,
              maxWidth: 750,
              mx: { xs: "auto", sm: 0 },
            }}
          >
            Saathi is a trusted community rideshare app built exclusively for our
            Indian community in the US. Join through a personal invitation from
            someone you trust and travel together safely.
          </Typography>
        </Box>

        <Divider sx={{ borderColor: "rgba(139,69,19,0.15)", my: { xs: 1.5, sm: 2 } }} />

        <Typography sx={{ fontSize: FS.section, fontWeight: 800, color: "#5D4037", mb: { xs: 1, sm: 1.5 } }}>
          Here's what you can do:
        </Typography>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "repeat(auto-fit, minmax(180px, 1fr))" },
            gap: { xs: 1, sm: 1.5 },
            mb: { xs: 2, sm: 2.5 },
          }}
        >
          {WELCOME_FEATURES.map((item) => (
            <Box
              key={item.title}
              sx={{
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                alignItems: { xs: "center", sm: "flex-start" },
                gap: { xs: 0.5, sm: 1.25 },
                minWidth: 0,
                p: { xs: 1.25, sm: 1.5 },
                borderRadius: 2,
                bgcolor: "rgba(255,255,255,0.45)",
              }}
            >
              <Typography sx={{ fontSize: FS.icon, lineHeight: 1.3, flexShrink: 0 }}>
                {item.icon}
              </Typography>
              <Box sx={{ minWidth: 0 }}>
                <Typography sx={{ fontSize: FS.featureTitle, fontWeight: 800, color: "#8B4513", mb: 0.25 }}>
                  {item.title}
                </Typography>
                <Typography
                  sx={{ fontSize: FS.featureDesc, color: "#5D4037", lineHeight: 1.5, overflowWrap: "anywhere" }}
                >
                  {item.description}
                </Typography>
              </Box>
            </Box>
          ))}
        </Box>

        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            flexWrap: "wrap",
            alignItems: { xs: "center", sm: "stretch" },
            justifyContent: { xs: "center", sm: "flex-start" },
            gap: { xs: 1, sm: 1.25 },
            width: "100%",
          }}
        >
          <Button
            variant="contained"
            onClick={onPostRide}
            disabled={postDisabled}
            title={postDisabled ? "Complete your profile to post a ride" : ""}
            sx={{
              ...pillBtn,
              bgcolor: RUST,
              color: "#fff",
              boxShadow: "0 2px 8px rgba(200,63,8,0.2)",
              "&:hover": { bgcolor: RUST_DARK },
              "&.Mui-disabled": { bgcolor: "#D6A28A", color: "#fff" },
            }}
          >
            Post your first ride →
          </Button>

          <Button
            variant="outlined"
            onClick={onFindRide}
            sx={{
              ...pillBtn,
              color: RUST,
              borderColor: RUST,
              bgcolor: "rgba(255,255,255,0.65)",
              "&:hover": { bgcolor: "#fff", borderColor: RUST_DARK },
            }}
          >
            Find a ride →
          </Button>
        </Box>
      </Box>
    </Paper>
  );
};


/* ─────────── Main page ─────────── */
export default function FindRides() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const { currentUser, completion } = useUser();
  const navigate = useNavigate();

  const [rides, setRides] = useState([]);
  const [open, setOpen] = useState(false);
  const [requestRideToHelp, setRequestRideToHelp] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const LIMIT = 10;
  const loadingMoreRef = useRef(false);
  const rideRequestRef = useRef({ id: 0, controller: null });

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchFrom, setSearchFrom] = useState("");
  const [searchFromLocation, setSearchFromLocation] = useState("");
  const [searchDestination, setSearchDestination] = useState("");
  const [searchScope, setSearchScope] = useState("local");
  // Draft inputs are applied only when Search or Enter is pressed.
  const [appliedSearch, setAppliedSearch] = useState({ from: "", area: "", destination: "" });

  // draft and applied always move together (filters apply instantly)
  const [draftFilters, setDraftFilters] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);

  const [profileGateOpen, setProfileGateOpen] = useState(false);
  const hasCheckedProfileGateRef = useRef(false);

  const [userLocation, setUserLocation] = useState(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationError, setLocationError] = useState("");

  const memberCity = String(currentUser?.city || "").trim();
  const {
    activeGps,
    origin: effectiveSearchFrom,
    destination: effectiveSearchDestination,
    canSearch: hasSearchLocation,
  } = resolveSearchScope(searchScope, appliedSearch, userLocation, memberCity);

  const handleScopeChange = (nextScope) => {
    if (nextScope === searchScope) return;
    setSearchScope(nextScope);
    setSearchFrom("");
    setSearchFromLocation("");
    setSearchDestination("");
    setAppliedSearch({ from: "", area: "", destination: "" });
  };

  const handleSearch = () => {
    setSearchScope("local");
    setAppliedSearch({
      from: searchFrom.trim(),
      area: searchFromLocation.trim(),
      destination: searchDestination.trim(),
    });
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleSearch();
    }
  };

  const token = localStorage.getItem("token");
  const resultsRef = useRef(null);
  const scrollStartRef = useRef(0);
  const windowScrollHandlerRef = useRef(() => { });

  /* ─── Welcome banner state ─── */
  const [showWelcomeBanner, setShowWelcomeBanner] = useState(false);
  const hasCheckedWelcomeRef = useRef(false);

  /* ─────────── Fetch rides ─────────── */
  const fetchRides = async ({ pageNumber = 1, reset = false } = {}) => {
    if (!token || !hasSearchLocation) return;
    if (!reset && loadingMoreRef.current) return;

    // A new search must supersede an in-flight search or pagination request.
    rideRequestRef.current.controller?.abort();
    const controller = new AbortController();
    const requestId = rideRequestRef.current.id + 1;
    rideRequestRef.current = { id: requestId, controller };
    loadingMoreRef.current = true;

    if (reset) {
      setLoading(true);
      setLoadingMore(false);
      setRides([]);
      setPage(1);
      setHasMore(true);
    } else {
      setLoadingMore(true);
    }

    try {
      const res = await axios.get(`${Api}/rides/get`, {
        params: {
          type: "find",
          page: pageNumber,
          limit: LIMIT,
          searchFrom: toApiLocation(effectiveSearchFrom) || undefined,
          searchDestination: toApiLocation(effectiveSearchDestination) || undefined,
        },
        headers: { Authorization: `Bearer ${token}` },
        signal: controller.signal,
      });

      if (rideRequestRef.current.id !== requestId || controller.signal.aborted) return;

      const body = res?.data || {};
      const newRides = Array.isArray(body.data) ? body.data : [];

      setRides((prev) => {
        if (reset) return newRides;
        const existingIds = new Set(prev.map((r) => String(r?._id)));
        return [...prev, ...newRides.filter((r) => !existingIds.has(String(r?._id)))];
      });

      setPage(pageNumber);
      setHasMore(
        typeof body.hasMore === "boolean" ? body.hasMore : newRides.length === LIMIT
      );
    } catch (error) {
      if (!controller.signal.aborted && rideRequestRef.current.id === requestId) {
        console.error("Find rides error:", error?.response?.status || error.message);
        setHasMore(false);
      }
    } finally {
      if (rideRequestRef.current.id === requestId) {
        loadingMoreRef.current = false;
        setLoading(false);
        setLoadingMore(false);
      }
    }
  };

  useEffect(() => {
    if (!currentUser?._id || !hasSearchLocation || !token) {
      rideRequestRef.current.controller?.abort();
      rideRequestRef.current.id += 1;
      loadingMoreRef.current = false;
      setRides([]);
      setHasMore(false);
      setLoading(false);
      setLoadingMore(false);
      return;
    }

    fetchRides({ pageNumber: 1, reset: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?._id, effectiveSearchFrom, effectiveSearchDestination,
      activeGps?.latitude, activeGps?.longitude, hasSearchLocation, appliedSearch, searchScope, token]);

  useEffect(() => () => {
    rideRequestRef.current.controller?.abort();
    rideRequestRef.current.id += 1;
    loadingMoreRef.current = false;
  }, []);

  /* ─────────── Welcome banner logic ─────────── */
  useEffect(() => {
    if (hasCheckedWelcomeRef.current) return;
    if (!currentUser || !currentUser._id) return;

    if (localStorage.getItem(WELCOME_BANNER_DISMISS_KEY) === "true") {
      hasCheckedWelcomeRef.current = true;
      return;
    }

    const createdAt = currentUser.createdAt ? new Date(currentUser.createdAt) : null;
    if (!createdAt || isNaN(createdAt.getTime())) {
      hasCheckedWelcomeRef.current = true;
      return;
    }
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    if (createdAt < sevenDaysAgo) {
      hasCheckedWelcomeRef.current = true;
      return;
    }

    const checkUserRides = async () => {
      try {
        const res = await axios.get(`${Api}/rides/my/counts`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const counts = res?.data?.data || {};
        const totalCreated = Number(counts.posts || 0);
        if (totalCreated === 0) {
          setShowWelcomeBanner(true);
        }
      } catch (error) {
        console.error("Welcome banner check error:", error?.response?.data || error);
      } finally {
        hasCheckedWelcomeRef.current = true;
      }
    };

    checkUserRides();
  }, [currentUser, token]);

  const handleDismissWelcomeBanner = () => {
    setShowWelcomeBanner(false);
    localStorage.setItem(WELCOME_BANNER_DISMISS_KEY, "true");
  };

  const isProfileComplete = Number.isFinite(completion) && completion === 100;

  const tryOpenOfferRide = () => {
    if (!isProfileComplete) {
      setProfileGateOpen(true);
      return;
    }
    setOpen(true);
  };

  const handleWelcomePostRide = () => {
    handleDismissWelcomeBanner();
    tryOpenOfferRide();
  };

  const handleWelcomeFindRide = () => {
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /* ─────────── Location ─────────── */
  const calculateDistanceKm = (lat1, lon1, lat2, lon2) => {
    if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) return Infinity;
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  };

  const requestCurrentLocation = (preferGps = false) => {
    if (preferGps) {
      setSearchScope("local");
      setSearchFrom("");
      setSearchFromLocation("");
      setAppliedSearch((prev) => ({ ...prev, from: "", area: "" }));
    }
    if (!navigator.geolocation) {
      setUserLocation(null);
      setLocationError("Location is not supported by this browser. Using your profile city when available.");
      return;
    }
    setLocationLoading(true);
    setLocationError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        });
        setLocationLoading(false);
      },
      (error) => {
        console.error("GPS LOCATION ERROR:", error);
        setUserLocation(null);
        setLocationLoading(false);
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError("Location permission is denied. Please allow location access.");
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError("Please turn on your location to find rides nearby.");
            break;
          case error.TIMEOUT:
            setLocationError("Location request timed out. Please try again.");
            break;
          default:
            setLocationError("Unable to get your current location.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  useEffect(() => {
    requestCurrentLocation();

    // When the browser reports permission being revoked, revert to profile city.
    let permissionStatus;
    let disposed = false;
    const onPermissionChange = () => {
      if (permissionStatus?.state === "denied") {
        setUserLocation(null);
        setLocationError("Location is off. Using your profile city when available.");
      }
    };
    navigator.permissions?.query({ name: "geolocation" })
      .then((status) => {
        if (disposed) return;
        permissionStatus = status;
        permissionStatus.addEventListener("change", onPermissionChange);
      })
      .catch(() => {});
    return () => {
      disposed = true;
      permissionStatus?.removeEventListener("change", onPermissionChange);
    };
  }, []);

  const getRideCoordinates = (ride) => {
    const rawLat = ride?.fromLocation?.latitude;
    const rawLng = ride?.fromLocation?.longitude;
    if (rawLat == null || rawLng == null || rawLat === "" || rawLng === "") return null;
    const fromLatitude = Number(rawLat);
    const fromLongitude = Number(rawLng);
    if (Number.isFinite(fromLatitude) && Number.isFinite(fromLongitude)) {
      return { latitude: fromLatitude, longitude: fromLongitude };
    }
    return null;
  };

  const getRideDistanceKm = (ride) => {
    if (!activeGps) return Infinity;
    const c = getRideCoordinates(ride);
    if (!c) return Infinity;
    return calculateDistanceKm(
      activeGps.latitude,
      activeGps.longitude,
      c.latitude,
      c.longitude
    );
  };

  /* ─────────── Profile gate ─────────── */
  useEffect(() => {
    if (hasCheckedProfileGateRef.current) return;
    if (currentUser && currentUser._id && typeof completion === "number") {
      hasCheckedProfileGateRef.current = true;
      setProfileGateOpen(completion !== 100);
    }
  }, [currentUser, completion]);

  const handleCloseProfileGate = () => setProfileGateOpen(false);

  /* ─────────── Filters ─────────── */
  const openFilters = () => {
    scrollStartRef.current = resultsRef.current ? resultsRef.current.scrollTop : 0;
    if (typeof window !== "undefined" && window.scrollY) {
      scrollStartRef.current = window.scrollY;
    }
    setFiltersOpen(true);
  };
  const closeFilters = () => setFiltersOpen(false);
  const toggleFilters = () => (filtersOpen ? closeFilters() : openFilters());

  const handleResultsScroll = (e) => {
    const element = e.currentTarget;
    if (filtersOpen) {
      const delta = Math.abs(element.scrollTop - scrollStartRef.current);
      if (delta > SCROLL_COLLAPSE_THRESHOLD) closeFilters();
    }
    const distanceFromBottom = element.scrollHeight - element.scrollTop - element.clientHeight;
    if (distanceFromBottom <= 300 && hasMore && !loadingMoreRef.current) {
      fetchRides({ pageNumber: page + 1, reset: false });
    }
  };

  windowScrollHandlerRef.current = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    if (filtersOpen) {
      const delta = Math.abs(scrollTop - scrollStartRef.current);
      if (delta > SCROLL_COLLAPSE_THRESHOLD) closeFilters();
    }
    const distanceFromBottom =
      document.documentElement.scrollHeight - scrollTop - window.innerHeight;
    if (distanceFromBottom <= 300 && hasMore && !loadingMoreRef.current) {
      fetchRides({ pageNumber: page + 1, reset: false });
    }
  };

  useEffect(() => {
    const onWindowScroll = () => windowScrollHandlerRef.current();
    window.addEventListener("scroll", onWindowScroll, { passive: true });
    return () => window.removeEventListener("scroll", onWindowScroll);
  }, []);

  // FIX: set both states from one computed value (no setState inside an updater)
  const applyFilters = (next) => {
    setDraftFilters(next);
    setAppliedFilters(next);
  };

  const updateFilterAndApply = (key, value) => {
    applyFilters({ ...appliedFilters, [key]: value });
  };

  const clearFilters = () => applyFilters(emptyFilters);

  // FIX: one helper instead of nine copy-pasted clear handlers
  const clearKeys = (keys) => () => {
    const next = { ...appliedFilters };
    keys.forEach((k) => { next[k] = emptyFilters[k]; });
    applyFilters(next);
  };

  /* Active chips reflect what is actually applied */
  const activeFilters = [
    appliedFilters.type && { key: "type", label: appliedFilters.type, clear: clearKeys(["type"]) },
    appliedFilters.transportMode && { key: "transport", label: appliedFilters.transportMode, clear: clearKeys(["transportMode"]) },
    appliedFilters.category && { key: "category", label: appliedFilters.category, clear: clearKeys(["category"]) },
    appliedFilters.language && { key: "lang", label: `Lang: ${appliedFilters.language}`, clear: clearKeys(["language"]) },
    appliedFilters.freeRidesOnly && { key: "free", label: "Free rides only", clear: clearKeys(["freeRidesOnly"]) },
    appliedFilters.childFriendly && { key: "child", label: "Child-friendly", clear: clearKeys(["childFriendly"]) },
    appliedFilters.womenRidersOnly && { key: "women", label: "Women riders only", clear: clearKeys(["womenRidersOnly"]) },
    // ★ TC-11: MM/DD/YYYY via shared formatter
    (appliedFilters.dateFrom || appliedFilters.dateTo) && {
      key: "dates",
      label:
        appliedFilters.dateFrom && appliedFilters.dateTo
          ? `${formatDate(appliedFilters.dateFrom)} → ${formatDate(appliedFilters.dateTo)}`
          : appliedFilters.dateFrom
            ? `From ${formatDate(appliedFilters.dateFrom)}`
            : `Until ${formatDate(appliedFilters.dateTo)}`,
      clear: clearKeys(["dateFrom", "dateTo"]),
    },
    activeGps && appliedFilters.radiusMi !== DEFAULT_NEARBY_RADIUS_MI && {
      key: "radius",
      label: `Within ${appliedFilters.radiusMi} mi`,
      clear: clearKeys(["radiusMi"]),
    },
  ].filter(Boolean);

  /* ─────────── Sort + filter rides ─────────── */
  const sortedVisibleRides = useMemo(() => {
    // FIX: argument order now matches matchesFilters' signature
    const filtered = rides.filter((ride) =>
      matchesFilters(ride, appliedFilters, effectiveSearchFrom, effectiveSearchDestination, activeGps)
    );

    return [...filtered].sort((a, b) => {
      if (activeGps) {
        const dA = getRideDistanceKm(a);
        const dB = getRideDistanceKm(b);
        const vA = Number.isFinite(dA);
        const vB = Number.isFinite(dB);
        if (vA && !vB) return -1;
        if (!vA && vB) return 1;
        if (vA && vB && dA !== dB) return dA - dB;
      }
      return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rides, activeGps, appliedFilters, effectiveSearchFrom, effectiveSearchDestination]);

  // A page may contain no locally matching rides (e.g. the same city name
  // in a different state). Continue until a match is found or pages end.
  useEffect(() => {
    if (!loading && !loadingMore && hasMore && hasSearchLocation &&
        currentUser?._id && rides.length > 0 && sortedVisibleRides.length === 0 &&
        !loadingMoreRef.current) {
      fetchRides({ pageNumber: page + 1, reset: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, loadingMore, hasMore, hasSearchLocation, currentUser?._id,
      rides.length, sortedVisibleRides.length, page]);

  /* ─────────── Filter Panel ───────────
     FIX: this is a render function (called as renderFilterPanel()), NOT a
     component (<FilterPanel />). A component defined inside another component
     is re-created each render, which remounts it and drops input focus. */
  const renderFilterPanel = () => (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 1.75, sm: 2.25, md: 2.5 },
        borderRadius: 2.5,
        borderColor: "divider",
        bgcolor: "#fff",
        width: "100%",
        boxSizing: "border-box",
        position: isDesktop ? "sticky" : "static",
        top: NAVBAR_HEIGHT + 8,
        alignSelf: "flex-start",
        zIndex: 2,
        maxHeight: isDesktop ? `calc(100vh - ${NAVBAR_HEIGHT}px - 48px)` : "none",
        overflowY: isDesktop ? "auto" : "visible",
        overflowX: "hidden",
      }}
    >
      <Stack
        direction="row"
        sx={{ mb: 2, display: "flex", justifyContent: "space-between", alignItems: "center" }}
      >
        <Typography sx={{ fontSize: { xs: 14, sm: 15, md: 16 }, fontWeight: 700, color: "#1a1a1a" }}>
          Filters
        </Typography>
        {!isDesktop && (
          <IconButton size="small" onClick={closeFilters}>
            <CloseIcon fontSize="small" />
          </IconButton>
        )}
      </Stack>

      {/* ─── Date range ─── */}
      <Typography sx={sectionLabelSx}>Date range</Typography>
      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
        <TextField
          size="small"
          type="date"
          value={draftFilters.dateFrom}
          onChange={(e) => updateFilterAndApply("dateFrom", e.target.value)}
          sx={dateInputSx}
          InputLabelProps={{ shrink: true }}
        />
        <TextField
          size="small"
          type="date"
          value={draftFilters.dateTo}
          onChange={(e) => updateFilterAndApply("dateTo", e.target.value)}
          sx={dateInputSx}
          InputLabelProps={{ shrink: true }}
        />
      </Stack>

      {/* ─── Type ─── */}
      <Typography sx={sectionLabelSx}>Type</Typography>
      <Stack direction="row" spacing={0.75} sx={{ mb: 2, flexWrap: "wrap", gap: 0.75 }}>
        {[
          { label: "All", value: "" },
          { label: "Offers", value: "Offers" },
          { label: "Requests", value: "Requests" },
        ].map((t) => {
          const selected = (draftFilters.type || "") === t.value;
          return (
            <Chip
              key={t.value || "all"}
              label={t.label}
              clickable
              onClick={() => updateFilterAndApply("type", t.value)}
              sx={pillChipSx(selected)}
            />
          );
        })}
      </Stack>

      {/* ─── Category ─── */}
      <Typography sx={sectionLabelSx}>Category</Typography>
      <FormControl fullWidth size="small" sx={{ mb: 2 }}>
        <Select
          value={draftFilters.category}
          onChange={(e) => updateFilterAndApply("category", e.target.value)}
          displayEmpty
          sx={{ fontSize: { xs: 12.5, sm: 13 }, borderRadius: 1.5, height: { xs: 34, sm: 36 } }}
        >
          {CATEGORY_OPTIONS.map((c) => (
            <MenuItem key={c.value} value={c.value} sx={{ fontSize: { xs: 12.5, sm: 13 } }}>
              {c.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      {/* ─── Language ─── */}
      <Typography sx={sectionLabelSx}>Language</Typography>
      <Box
        sx={{
          mb: 2,
          width: "100%",
          minWidth: 0,
          display: "flex",
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 0.75,
        }}
      >
        {LANGUAGE_OPTIONS.map((lang) => {
          const selected = draftFilters.language === lang;
          return (
            <Chip
              key={lang}
              label={lang}
              clickable
              onClick={() => updateFilterAndApply("language", selected ? "" : lang)}
              sx={pillChipSx(selected)}
            />
          );
        })}
      </Box>

      {/* ─── Toggles ─── */}
      <FormGroup sx={{ mb: 2 }}>
        <FormControlLabel
          control={
            <Checkbox
              size="small"
              checked={draftFilters.freeRidesOnly}
              onChange={(e) => updateFilterAndApply("freeRidesOnly", e.target.checked)}
              sx={{ color: "#bbb", "&.Mui-checked": { color: RUST }, py: 0.25 }}
            />
          }
          label={<Typography sx={{ fontSize: { xs: 12.5, sm: 13 }, color: "#333" }}>Free rides only</Typography>}
        />
        <FormControlLabel
          control={
            <Checkbox
              size="small"
              checked={draftFilters.childFriendly}
              onChange={(e) => updateFilterAndApply("childFriendly", e.target.checked)}
              sx={{ color: "#bbb", "&.Mui-checked": { color: RUST }, py: 0.25 }}
            />
          }
          label={<Typography sx={{ fontSize: { xs: 12.5, sm: 13 }, color: "#333" }}>Child-friendly</Typography>}
        />
        <FormControlLabel
          control={
            <Checkbox
              size="small"
              checked={draftFilters.womenRidersOnly}
              onChange={(e) => updateFilterAndApply("womenRidersOnly", e.target.checked)}
              sx={{ color: "#bbb", "&.Mui-checked": { color: RUST }, py: 0.25 }}
            />
          }
          label={
            <Typography sx={{ fontSize: { xs: 12.5, sm: 13 }, color: "#333" }}>
              Women riders only{" "}
              <Typography component="span" sx={{ fontSize: { xs: 11, sm: 11.5 }, color: "text.secondary" }}>
                (shown to women)
              </Typography>
            </Typography>
          }
        />
      </FormGroup>

      {activeFilters.length > 0 && (
        <Button
          fullWidth
          size="small"
          startIcon={<FilterListOffIcon sx={{ fontSize: 15 }} />}
          onClick={clearFilters}
          sx={{
            mt: 1,
            color: "text.secondary",
            textTransform: "none",
            fontSize: { xs: 12, sm: 12.5 },
            fontWeight: 600,
            "&:hover": { bgcolor: "#f5f5f5" },
          }}
        >
          Clear all
        </Button>
      )}
    </Paper>
  );

  const dialogButtonSx = {
    textTransform: "none",
    borderRadius: 999,
    px: { xs: 2.5, sm: 3 },
    fontSize: { xs: 13, sm: 14 },
    fontWeight: 600,
    bgcolor: "#FF9933",
    color: "#fff",
    "&:hover": { bgcolor: "#FF9933", color: "#fff" },
  };

  /* ─────────── Main render ─────────── */
  return (
    <>
      {/* Profile gate dialog */}
      <Dialog
        open={profileGateOpen}
        onClose={(event, reason) => {
          if (reason === "backdropClick") return;
          handleCloseProfileGate();
        }}
        fullWidth
        maxWidth="xs"
        PaperProps={{
          sx: {
            borderRadius: { xs: 2, sm: 2.5, md: 3 },
            m: { xs: 1, sm: 2, md: 3 },
            maxWidth: { xs: "450px", sm: "450px" },
            textAlign: "center",
            p: { xs: 1, sm: 1.3, md: 1.6 },
          },
        }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 1,
            fontWeight: 700,
            fontSize: { xs: "1rem", sm: "1.15rem", md: "1.25rem" },
            pt: { xs: 2, sm: 3 },
          }}
        >
          <WarningAmberRoundedIcon sx={{ fontSize: { xs: 34, sm: 40 }, color: "#E8650A" }} />
          Complete Your Profile
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ fontSize: { xs: "0.85rem", sm: "0.95rem" }, color: "text.secondary" }}>
            Your profile is only {Number.isFinite(completion) ? completion : 0}% complete. Please complete your profile to 100% to unlock all features.
          </Typography>
          <Box sx={{ mt: 2.5, px: { xs: 1, sm: 3 } }}>
            <LinearProgress
              variant="determinate"
              value={Number.isFinite(completion) ? completion : 0}
              sx={{ height: 8, borderRadius: 5, bgcolor: "#F0E6DC", "& .MuiLinearProgress-bar": { bgcolor: "#FF9933" } }}
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ justifyContent: "center", flexWrap: "wrap", pb: { xs: 2, sm: 3 }, pt: 1, gap: 1.5 }}>
          <Button variant="contained" onClick={handleCloseProfileGate} sx={dialogButtonSx}>
            Not now
          </Button>
          <Button
            variant="contained"
            onClick={() => navigate("/profile", { state: { openEditProfile: true } })}
            sx={dialogButtonSx}
          >
            Update profile
          </Button>
        </DialogActions>
      </Dialog>

      <Box
        sx={{
          minHeight: {
            xs: `calc(100dvh - ${NAVBAR_HEIGHT}px)`,
            sm: `calc(100dvh - ${NAVBAR_HEIGHT}px)`,
            md: `calc(100vh - ${NAVBAR_HEIGHT}px)`,
            lg: `calc(100vh - ${NAVBAR_HEIGHT}px)`,
          },
          width: "100%",
          maxWidth: "100%",
          boxSizing: "border-box",
          bgcolor: "#FAF8F5",
          overflowX: "clip",
        }}
      >
        <Container maxWidth="lg" sx={{ px: { xs: 1.2, sm: 1 }, py: { xs: 1.2, sm: 1 } }}>
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: { xs: 1.5, sm: 2 } }}>
            <Typography
              component="h1"
              sx={{
                fontSize: { xs: 20, sm: 26, md: 30 },
                fontWeight: 800,
                color: NAVY,
                letterSpacing: -0.3,
                lineHeight: 1.2,
              }}
            >
              Find a ride
            </Typography>
          </Stack>

          {showWelcomeBanner && (
            <WelcomeBanner
              firstName={currentUser?.firstName || currentUser?.name?.split(" ")[0] || "there"}
              onPostRide={handleWelcomePostRide}
              onFindRide={handleWelcomeFindRide}
              onDismiss={handleDismissWelcomeBanner}
              postDisabled={!isProfileComplete}
            />
          )}

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: {
                xs: "minmax(0, 1fr)",
                md: "280px minmax(0, 1fr)",
                lg: "300px minmax(0, 1fr)",
              },
              gap: { xs: 1.5, sm: 2, md: 3 },
              alignItems: "flex-start",
            }}
          >
            {isDesktop ? (
              renderFilterPanel()
            ) : (
              <Collapse in={filtersOpen} timeout="auto">
                {renderFilterPanel()}
              </Collapse>
            )}

            <Box sx={{ minWidth: 0, width: "100%" }}>
              {!isDesktop && (
                <Button
                  fullWidth
                  onClick={toggleFilters}
                  startIcon={<FilterListOffIcon />}
                  sx={{
                    mb: 1.5,
                    bgcolor: "#fff",
                    color: "#333",
                    border: "1px solid #ddd",
                    textTransform: "none",
                    fontWeight: 600,
                    fontSize: { xs: 12.5, sm: 13.5 },
                    py: { xs: 0.8, sm: 1 },
                    borderRadius: 2,
                    boxShadow: "none",
                    "&:hover": { bgcolor: "#f8f8f8", boxShadow: "none" },
                  }}
                >
                  {filtersOpen ? "Hide filters" : "Show filters"}
                  {activeFilters.length > 0 ? ` (${activeFilters.length})` : ""}
                </Button>
              )}

              <Paper
                variant="outlined"
                sx={{
                  p: { xs: 1.25, sm: 2 },
                  mb: 2,
                  borderRadius: 2.5,
                  borderColor: "divider",
                  bgcolor: "#fff",
                  boxSizing: "border-box",
                  overflow: "hidden",
                }}
              >
                <Stack direction="row" spacing={1} sx={{ mb: 1.5 }}>
                  <Button
                    variant={searchScope === "local" ? "contained" : "outlined"}
                    aria-pressed={searchScope === "local"}
                    onClick={() => handleScopeChange("local")}
                    startIcon={<LocationOnIcon sx={{ fontSize: 17 }} />}
                    sx={{
                      borderRadius: 999,
                      textTransform: "none",
                      fontWeight: 700,
                      boxShadow: "none",
                      color: searchScope === "local" ? "#fff" : NAVY,
                      bgcolor: searchScope === "local" ? NAVY : "transparent",
                      borderColor: NAVY,
                      "&:hover": { bgcolor: searchScope === "local" ? "#0F1E3D" : "#F3F6FA" },
                    }}
                  >
                    Near me
                  </Button>
                  <Button
                    variant={searchScope === "all" ? "contained" : "outlined"}
                    aria-pressed={searchScope === "all"}
                    onClick={() => handleScopeChange("all")}
                    sx={{
                      borderRadius: 999,
                      textTransform: "none",
                      fontWeight: 700,
                      boxShadow: "none",
                      color: searchScope === "all" ? "#fff" : NAVY,
                      bgcolor: searchScope === "all" ? NAVY : "transparent",
                      borderColor: NAVY,
                      "&:hover": { bgcolor: searchScope === "all" ? "#0F1E3D" : "#F3F6FA" },
                    }}
                  >
                    All rides
                  </Button>
                </Stack>

                <Stack direction={{ xs: "column", sm: "row" }} spacing={1.25} sx={{ mb: { xs: 1.25, sm: 1.75 } }}>
                  <TextField
                    size="small"
                    placeholder="From (US city or airport)"
                    value={searchFrom}
                    onChange={(e) => setSearchFrom(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    sx={searchInputSx}
                  />
                  <TextField
                    size="small"
                    placeholder="To (US city or airport)"
                    value={searchDestination}
                    onChange={(e) => setSearchDestination(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    sx={searchInputSx}
                  />
                  <Button
                    variant="contained"
                    startIcon={<SearchIcon sx={{ fontSize: 18 }} />}
                    onClick={handleSearch}
                    sx={{
                      bgcolor: NAVY,
                      color: "#fff",
                      textTransform: "none",
                      fontWeight: 700,
                      fontSize: { xs: 13, sm: 13.5 },
                      px: { xs: 2, sm: 3 },
                      height: { xs: 40, sm: 42 },
                      width: { xs: "100%", sm: "auto" },
                      flexShrink: 0,
                      borderRadius: 1.5,
                      boxShadow: "none",
                      "&:hover": { bgcolor: "#0F1E3D", boxShadow: "none" },
                    }}
                  >
                    Search
                  </Button>
                </Stack>

                <Typography sx={{ fontSize: { xs: 11.5, sm: 12 }, color: "#929595ff", mt: 0.75 }}>
                  The exact pickup address is shared after the driver accepts; message the driver in the app.
                </Typography>

                <Divider sx={{ my: { xs: 1.25, sm: 1.75 } }} />

                <Box
                  sx={{
                    display: "flex",
                    flexDirection: { xs: "column", md: "row" },
                    alignItems: { xs: "stretch", md: "center" },
                    flexWrap: "wrap",
                    gap: { xs: 1.25, md: 1.5 },
                  }}
                >
                  <Button
                    onClick={() => requestCurrentLocation(true)}
                    disabled={locationLoading}
                    startIcon={
                      <LocationOnIcon
                        sx={{ fontSize: { xs: 16, sm: 18, md: 15 }, color: activeGps ? "#2E7D32" : RUST }}
                      />
                    }
                    sx={{
                      textTransform: "none",
                      fontWeight: 700,
                      fontSize: { xs: 12.5, sm: 13, md: 10.5 },
                      borderRadius: 999,
                      px: { xs: 2, sm: 2, md: 1 },
                      py: 0.75,
                      border: `1.5px solid ${activeGps ? "#A5D6A7" : RUST}`,
                      bgcolor: activeGps ? "#EAF6EC" : "#fff",
                      whiteSpace: "nowrap",
                      alignSelf: { xs: "stretch", md: "center" },
                      "&:hover": { bgcolor: activeGps ? "#E0F2E3" : "#FFF5EC" },
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: { xs: 12.5, sm: 13, md: 10.5 },
                        color: activeGps ? "#2E7D32" : RUST,
                        fontWeight: 600,
                      }}
                    >
                      {locationLoading ? "Getting location..." : "Use my location"}
                    </Typography>
                  </Button>

                  <Typography sx={{ fontSize: { xs: 12, sm: 13 }, color: "text.secondary" }}>or type a location</Typography>

                  <TextField
                    size="small"
                    placeholder={searchScope === "local" && !activeGps && memberCity ? memberCity : "City or ZIP"}
                    value={searchFromLocation}
                    onChange={(e) => setSearchFromLocation(e.target.value)}
                    onKeyDown={handleSearchKeyDown}
                    sx={{
                      flex: 1,
                      minWidth: { xs: 0, md: 160 },
                      width: { xs: "100%", md: "auto" },
                      "& .MuiOutlinedInput-root": {
                        fontSize: { xs: 12.5, sm: 13 },
                        borderRadius: 1.5,
                        height: { xs: 36, sm: 38 },
                        bgcolor: "#fff",
                      },
                    }}
                  />

                  {activeGps && (
                    <Box sx={{ display: "flex", flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
                      <Typography sx={{ fontSize: { xs: 12, sm: 13 }, color: "text.secondary" }}>within</Typography>
                      <Box sx={{ display: "flex", flexDirection: "row", gap: 0.5 }}>
                        {RADIUS_OPTIONS.map((r) => {
                          const isActive = appliedFilters.radiusMi === r.value;
                          return (
                            <Chip
                              key={String(r.value)}
                              label={r.label}
                              clickable
                              onClick={() => updateFilterAndApply("radiusMi", r.value)}
                              sx={pillChipSx(isActive, {
                                fontWeight: 700,
                                height: { xs: 28, sm: 30 },
                              })}
                            />
                          );
                        })}
                      </Box>
                    </Box>
                  )}
                </Box>

                <Typography sx={{ fontSize: { xs: 11.5, sm: 12.5 }, color: "text.secondary", mt: { xs: 1.25, sm: 1.75 }, lineHeight: 1.5 }}>
                  {searchScope === "all"
                    ? `Showing ${sortedVisibleRides.length} ride${sortedVisibleRides.length === 1 ? "" : "s"} across all locations.`
                    : hasSearchLocation
                      ? `${sortedVisibleRides.length} ride${sortedVisibleRides.length === 1 ? "" : "s"} ${activeGps ? `within ${appliedFilters.radiusMi} mi of your current location` : `near ${effectiveSearchFrom}`}.`
                      : "Add a city to your profile or enter a search location to find rides."}
                  {" "}Your location is used only for this search and is not stored.
                </Typography>

                {searchScope === "local" && locationError && (
                  <Typography sx={{ fontSize: { xs: 11.5, sm: 12 }, color: "#929595ff", mt: 0.75 }}>
                    {locationError}
                  </Typography>
                )}
              </Paper>

              {activeFilters.length > 0 && (
                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                  {activeFilters.map((f) => (
                    <Chip
                      key={f.key}
                      label={f.label}
                      onDelete={f.clear}
                      size="small"
                      sx={{
                        bgcolor: "#fff",
                        border: `1px solid ${RUST}`,
                        color: RUST,
                        fontWeight: 600,
                        fontSize: { xs: 11, sm: 11.5 },
                        height: { xs: 24, sm: 26 },
                        maxWidth: "100%",
                        "& .MuiChip-deleteIcon": { color: RUST, fontSize: 16 },
                      }}
                    />
                  ))}
                </Stack>
              )}

              <Box ref={resultsRef} onScroll={handleResultsScroll} sx={{ maxHeight: "none", overflowY: "visible", overflowX: "clip" }}>
                {loading ? (
                  <Box sx={{ display: "flex", justifyContent: "center", py: { xs: 5, sm: 8 } }}>
                    <CircularProgress sx={{ color: saffron[500] }} />
                  </Box>
                ) : sortedVisibleRides.length > 0 ? (
                  <>
                    <Stack spacing={{ xs: 1.25, sm: 1.5 }}>
                      {sortedVisibleRides.map((ride) => (
                        <RideList
                          key={ride._id}
                          ride={ride}
                          onIcanHelp={(requestRide) => {
                            if (!isProfileComplete) {
                              setProfileGateOpen(true);
                              return;
                            }
                            setRequestRideToHelp(requestRide);
                            setOpen(true);
                          }}
                        />
                      ))}
                    </Stack>

                    {loadingMore && (
                      <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
                        <CircularProgress size={26} sx={{ color: saffron[500] }} />
                      </Box>
                    )}

                    {!hasMore && (
                      <Typography
                        sx={{
                          textAlign: "center",
                          color: "text.secondary",
                          fontSize: { xs: "0.75rem", sm: "0.8rem" },
                          py: 2,
                        }}
                      >
                        No more rides
                      </Typography>
                    )}
                  </>
                ) : (
                  <Paper
                    variant="outlined"
                    sx={{ borderRadius: 2.5, borderColor: "divider", textAlign: "center", py: { xs: 3.5, sm: 5 }, px: { xs: 2, sm: 4 } }}
                  >
                    <Typography variant="h6" fontWeight={700} color="text.primary" sx={{ fontSize: { xs: 15, sm: 16, md: 17 } }}>
                      No rides match your search.
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontSize: { xs: 12.5, sm: 14 } }}>
                      Try a wider radius or post a request so drivers can find you.
                    </Typography>
                    <Button
                      variant="contained"
                      onClick={tryOpenOfferRide}
                      disabled={!isProfileComplete}
                      title={!isProfileComplete ? "Complete your profile to post a ride" : ""}
                      sx={{
                        mt: 2.5,
                        px: 3,
                        py: { xs: 0.8, sm: 1 },
                        borderRadius: 999,
                        backgroundColor: RUST,
                        color: "#fff",
                        fontWeight: 700,
                        fontSize: { xs: 13, sm: 14 },
                        textTransform: "none",
                        boxShadow: "none",
                        "&:hover": { backgroundColor: RUST_DARK, boxShadow: "none" },
                      }}
                    >
                      Post a Ride
                    </Button>
                  </Paper>
                )}
              </Box>

              <Box sx={{ mt: 2, p: { xs: 1.25, sm: 1.75 }, borderRadius: 2, bgcolor: "#EAF3FB", border: "1px solid #CFE2F3" }}>
                <Typography sx={{ fontSize: { xs: 11.5, sm: 12.5 }, color: "#1A3E8A", lineHeight: 1.55 }}>
                  Cards show city or airport only. The exact pickup address will be shared after the driver accepts your request.
                </Typography>
              </Box>
            </Box>
          </Box>
        </Container>
      </Box>

      <Dialog
        open={open}
        onClose={(event, reason) => {
          if (reason === "backdropClick") return;
          setOpen(false);
          setRequestRideToHelp(null);
        }}
        fullWidth
        maxWidth="sm"
        fullScreen={isMobile}
        PaperProps={{
          sx: {
            width: { xs: "100%", sm: "80%", md: "90%" },
            maxWidth: { sm: 600, md: 800 },
            borderRadius: { xs: 0, sm: 3 },
            m: { xs: 0, sm: 3 },
            overflow: "hidden",
          },
        }}
      >
        <DialogTitle sx={{ position: "relative", fontWeight: 700, fontSize: { xs: "1.05rem", sm: "1.25rem" }, py: 2, pr: 6 }}>
          {requestRideToHelp ? "Offer Ride — Help with Request" : "Offer Ride"}
          <IconButton
            aria-label="close"
            onClick={() => { setOpen(false); setRequestRideToHelp(null); }}
            sx={{ position: "absolute", top: 12, right: 12, color: "text.secondary" }}
          >
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: { xs: 1, sm: 2 }, overflowY: "auto", maxHeight: { xs: "100vh", sm: "75vh" } }}>
          <OfferRide
            setOpen={setOpen}
            requestRide={requestRideToHelp}
            onClose={() => {
              setOpen(false);
              setRequestRideToHelp(null);
              fetchRides({ pageNumber: 1, reset: true });
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}