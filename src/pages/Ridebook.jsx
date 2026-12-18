import { getDriverStats } from "../utils/driverStats";
import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  TextField,
  Button,
  IconButton,
  Box,
  useMediaQuery,
  useTheme,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import Api from "../Api";
import { toast } from "react-toastify";
import { useUser } from "../context/userConetext";
import AddCircleOutlineIcon from "@mui/icons-material/Add";
import { Chip, Stack } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import RemoveCircle from "@mui/icons-material/RemoveCircle";
import ToastConfig from "../components/ToastConfig";
import StarRoundedIcon from "@mui/icons-material/StarRounded";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import DirectionsCarOutlinedIcon from "@mui/icons-material/DirectionsCarOutlined";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import ProtectedAvatar from "../components/ProtectedAvatar";
// import { formatDate } from "../utils/formatDate";

const ORANGE = "#FF9933";
const ORANGE_DIVIDER = "rgba(255,153,51,0.2)";
const GREEN_BG = "#F5FFF5";
const GREEN_AVATAR_BG = "#C8F5D0";
const GREEN_AVATAR_TEXT = "#1B5E20";

const FLEX_TO_MS = {
  "± 15 min": 15 * 60 * 1000,
  "± 30 min": 30 * 60 * 1000,
  "± 1 hour": 60 * 60 * 1000,
  "± 2 hours": 120 * 60 * 1000,
};

export default function Ridebook({
  open,
  onClose,
  ride,
  totalSeat,
  maxSeats = Infinity,
  requestToEdit = null,
  remainingSeatsForUser,
  setAllMyRequests,
  allMyRequests,
  myRequestedRides,
  setMyRequestedRides,
  onRequestUpdated,
}) {
  const theme = useTheme();
  const { currentUser } = useUser();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const stats = getDriverStats(ride?.createdBy);
  const isFlight = ride?.modeOfTravel === "Flight";
  const isEditMode = Boolean(requestToEdit);
  const [requestLoading, setRequestLoading] = useState(false);
  const [conflictMsg, setConflictMsg] = useState("");
  const [checkingConflict, setCheckingConflict] = useState(false);

  const [existingMembers, setExistingMembers] = useState([]);
  const [newMembers, setNewMembers] = useState([]);
  const isTab = useMediaQuery(theme.breakpoints.down("sm"));

  const [memberErrors, setMemberErrors] = useState([]);
  const [memberListError, setMemberListError] = useState("");

  const isSubmittingRef = React.useRef(false);

  const calculateAge = (dob) => {
    if (!dob) return "";
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const defaultSelfMember = () => ({
    name: `${currentUser?.firstName || ""} ${currentUser?.lastName || ""}`.trim(),
    age: calculateAge(currentUser?.dob),
  });
  const selfAge = calculateAge(currentUser?.dob);
  const emptyRequestData = {
    seatsRequested: 1,
    message: "",
    membersCount: 1,
    members: [defaultSelfMember()],
  };
  const [requestData, setRequestData] = useState(emptyRequestData);
  const totalOccupied = isEditMode
    ? existingMembers.length + newMembers.length
    : requestData.members.length;

  const remainingSeats = isEditMode
    ? Math.max(maxSeats - existingMembers.length - newMembers.length, 0)
    : Math.max(maxSeats - requestData?.members.length, 0);

  const TOASTS = ToastConfig();

  const handleAddMember = () => {
    setMemberListError("");
    if (isEditMode) {
      setNewMembers((prev) => {
        const usedSeats = existingMembers.length - requestToEdit.pendingReqSeats;
        if (!isFlight && usedSeats >= maxSeats) {
          setMemberListError(`Maximum ${maxSeats} seats allowed.`);
          return prev;
        }
        return [...prev, { name: "", age: "" }];
      });
      return;
    }
    setRequestData((prev) => {
      if (!isFlight && prev.members.length >= maxSeats) {
        setMemberListError(`Maximum ${maxSeats} seats allowed.`);
        return prev;
      }
      const updatedMembers = [...prev.members, { name: "", age: "" }];
      return { ...prev, members: updatedMembers, seatsRequested: updatedMembers.length, membersCount: updatedMembers.length };
    });
  };

  const handleRemoveMember = (index) => {
    if (isEditMode) {
      setNewMembers((prev) => prev.filter((_, i) => i !== index));
      return;
    }
    setRequestData((prev) => {
      const updatedMembers = prev.members.filter((_, i) => i !== index);
      return { ...prev, members: updatedMembers, seatsRequested: updatedMembers.length, membersCount: updatedMembers.length };
    });
  };

  const handleSeatsChange = (value) => {
    let seats = parseInt(value, 10);
    if (isNaN(seats) || seats < 1) seats = 1;
    if (!isFlight && seats > maxSeats) seats = maxSeats;

    setRequestData((prev) => {
      const currentMembers = [...prev.members];
      const diff = seats - currentMembers.length;
      if (seats < currentMembers.length) {
        seats = currentMembers.length;
      } else if (diff > 0) {
        for (let i = 0; i < diff; i++) {
          currentMembers.push({ name: "", age: "" });
        }
      }
      return { ...prev, seatsRequested: seats, membersCount: currentMembers.length, members: currentMembers };
    });
  };

  const handleMemberChange = (index, field, value) => {
    setMemberErrors((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: "" };
      return updated;
    });
    if (isEditMode) {
      setNewMembers((prev) => {
        const updated = [...prev];
        updated[index] = { ...updated[index], [field]: value };
        return updated;
      });
      return;
    }
    setRequestData((prev) => {
      const updatedMembers = [...prev.members];
      updatedMembers[index] = { ...updatedMembers[index], [field]: value };
      return { ...prev, members: updatedMembers, seatsRequested: updatedMembers.length, membersCount: updatedMembers.length };
    });
  };

  const [editingRequest, setEditingRequest] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (editingRequest) {
      setRequestData((prev) => ({
        ...prev,
        message: editingRequest.message || "",
        phone: editingRequest.phone || "",
      }));
    }
  }, [editingRequest?.id]);

  useEffect(() => {
    if (isEditMode && requestToEdit) {
      setExistingMembers(requestToEdit.members || []);
      setNewMembers(
        requestToEdit.pendingMembers?.length ? requestToEdit.pendingMembers : []
      );
    } else {
      setExistingMembers([]);
      setNewMembers([]);
    }
  }, [isEditMode, requestToEdit, currentUser]);

  useEffect(() => {
    if (!open) return;
    setConflictMsg("");
    if (requestToEdit) {
      setRequestData((prev) => ({
        ...prev,
        message: requestToEdit.message || "",
        phone: requestToEdit.phone || "",
      }));
    } else {
      setRequestData({
        seatsRequested: 1,
        message: "",
        membersCount: 1,
        members: [defaultSelfMember()],
      });
    }
  }, [open, ride, requestToEdit, currentUser]);

  const handleMembersCountChange = (value) => {
    if (isEditMode) return;
    if (value === "") {
      setRequestData((prev) => ({ ...prev, membersCount: "", members: [] }));
      return;
    }
    const count = Number(value);
    const limit = isFlight ? 20 : maxSeats;
    if (count < 1) return;
    if (count > limit) {
      toast.warning(`Maximum ${limit} member(s) allowed`, TOASTS);
      return;
    }
    setRequestData((prev) => ({
      ...prev,
      membersCount: count,
      seatsRequested: count,
      members: Array.from(
        { length: count },
        (_, i) => prev.members[i] || defaultSelfMember()
      ),
    }));
  };

  const validate = () => {
    const membersToValidate = isEditMode ? newMembers : requestData.members;

    if (isEditMode) {
      const totalSeats = existingMembers.length + newMembers.length;
      if (!isFlight && totalSeats > maxSeats) {
        toast.error(`Only ${maxSeats} seat(s) available`, TOASTS);
        return false;
      }
    } else {
      if (!isFlight && Number(requestData.seatsRequested) > maxSeats) {
        toast.error(`Only ${maxSeats} seat(s) available`, TOASTS);
        return false;
      }
      if (!isFlight && Number(requestData.membersCount) > maxSeats) {
        toast.error(`Only ${maxSeats} member(s) allowed`, TOASTS);
        return false;
      }
    }

    if (membersToValidate.length === 0) {
      setMemberListError("Please add at least one member");
      return false;
    }
    setMemberListError("");

    const errors = [];
    for (let i = 0; i < membersToValidate.length; i++) {
      errors[i] = {};
      if (!membersToValidate[i].name?.trim()) errors[i].name = "Name is required";
      if (!membersToValidate[i].age) errors[i].age = "Age required";
    }
    setMemberErrors(errors);
    if (errors.some((e) => e.name || e.age)) return false;
    return true;
  };

  const myRequest = requestToEdit || (myRequestedRides || allMyRequests || []).find(
    (item) => ride?._id && String(item.rideId?._id || item.rideId) === String(ride._id) && ["PENDING", "ACCEPTED"].includes(item.status)
  );
  const isAccepted = myRequest?.status === "ACCEPTED";
  const requestedByMe = Number(myRequest?.seatsRequested || 0);
  const pendingSeatsByMe = Number(myRequest?.pendingReqSeats ?? (isAccepted ? 0 : requestedByMe));

  /* ★ CONFLICT PREFLIGHT — fetch current + upcoming rides and check overlap */
  const checkConflictWithMyRides = async () => {
    if (!ride?.startTime) return null;
    try {
      setCheckingConflict(true);
      const token = localStorage.getItem("token");
      const headers = { Authorization: `Bearer ${token}` };

      const [currentRes, upcomingRes] = await Promise.all([
        axios.get(`${Api}/rides/get`, {
          params: { type: "my", category: "current", limit: 50 },
          headers,
        }),
        axios.get(`${Api}/rides/get`, {
          params: { type: "my", category: "upcoming", limit: 50 },
          headers,
        }),
      ]);

      const current = Array.isArray(currentRes.data?.data)
        ? currentRes.data.data
        : [];
      const upcoming = Array.isArray(upcomingRes.data?.data)
        ? upcomingRes.data.data
        : [];

      const seen = new Set();
      const myRides = [...current, ...upcoming].filter((r) => {
        const id = String(r?._id || "");
        if (!id || seen.has(id)) return false;
        seen.add(id);
        return true;
      });

      const proposedStart = new Date(ride.startTime).getTime();
      if (!Number.isFinite(proposedStart)) return null;
      const proposedDurationMin = ride.duration || 60;
      const proposedEnd = proposedStart + proposedDurationMin * 60 * 1000;

      for (const other of myRides) {
        const otherId = String(other._id || "");
        if (otherId === String(ride._id || "")) continue;
        if (["Cancelled", "Completed", "Expired"].includes(other.travelStatus))
          continue;

        const exStart = new Date(other.startTime).getTime();
        if (!Number.isFinite(exStart)) continue;

        const exFlex =
          other.kind === "request" ? (FLEX_TO_MS[other.flexibility] ?? 0) : 0;
        const exEnd = exStart + (other.duration || 60) * 60 * 1000;

        const exStartWindow = exStart - exFlex;
        const exEndWindow = exEnd + exFlex;

        if (proposedStart < exEndWindow && proposedEnd > exStartWindow) {
          const fmt = (ts) =>
            new Date(ts).toLocaleString("en-US", {
              month: "short",
              day: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            });
          return `This ride overlaps with your existing ${other.kind === "request" ? "ride request" : "ride"
            } from ${other.from} → ${other.destination} on ${fmt(
              exStart
            )}. Please cancel or reschedule before requesting this one.`;
        }
      }
      return null;
    } catch (err) {
      console.error("Conflict check failed", err);
      return null;
    } finally {
      setCheckingConflict(false);
    }
  };

  const handleRequestSubmit = async () => {
    if (!ride) return;
    if (isSubmittingRef.current) return;
    if (!validate()) return;

    isSubmittingRef.current = true;
    setRequestLoading(true);
    /* ★ Conflict preflight */
    setConflictMsg("");
    const conflict = await checkConflictWithMyRides();
    if (conflict) {
      setConflictMsg(conflict);
      toast.error(conflict, TOASTS);
      isSubmittingRef.current = false;
      setRequestLoading(false);
      return;
    }

    const userMobile = currentUser?.mobile;
    const storedUser = JSON.parse(localStorage.getItem("user"));
    const membersToSubmit = isEditMode ? newMembers : requestData.members;
    const seatsRequested = membersToSubmit.length;

    const payload = {
      firstName: storedUser?.firstName,
      requestedBy: currentUser?._id || currentUser?.id || storedUser?.id,
      seatsRequested: isFlight ? null : seatsRequested,
      membersCount: seatsRequested,
      pendingMembers: membersToSubmit,
      phone: userMobile,
      message: requestData.message,
      requestType: isFlight ? "COMPANION" : "SEAT",
    };

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        toast.error("Please sign in again.", TOASTS);
        return;
      }

      const config = {
        headers: { Authorization: `Bearer ${token}` },
      };

      const res = isEditMode
        ? await axios.put(`${Api}/bookride/edit/${requestToEdit._id}`, payload, config)
        : await axios.post(`${Api}/bookride/${ride._id}`, payload, config);

      toast.success(
        res.data.message || (isEditMode ? "Request updated" : "Request sent"),
        TOASTS
      );

      setRequestData(emptyRequestData);
      setNewMembers([]);
      setExistingMembers([]);
      onRequestUpdated?.();
      onClose?.();
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message || "Request failed", TOASTS);
    } finally {
      setRequestLoading(false);
      isSubmittingRef.current = false;
    }
  };

  const handleReset = () => {
    setMemberListError("");
    setConflictMsg("");
    if (isEditMode && requestToEdit) {
      setExistingMembers(requestToEdit.members || []);
      setNewMembers(requestToEdit.pendingMembers || []);
      setRequestData((prev) => ({
        ...prev,
        message: requestToEdit.message || "",
        phone: requestToEdit.phone || "",
      }));
    } else {
      setExistingMembers([]);
      setNewMembers([]);
      setRequestData({
        seatsRequested: 1,
        message: "",
        membersCount: 1,
        members: [defaultSelfMember()],
      });
    }
  };

  const titleText = isFlight
    ? isEditMode
      ? "Edit Travel Companion Request"
      : "Request Travel Companion"
    : isEditMode
      ? "Edit Seat Request"
      : "Request Seat";

  const editableMembers = isEditMode ? newMembers : requestData.members;

  const selfFullName = `${currentUser?.firstName || ""} ${currentUser?.lastName || ""}`
    .trim()
    .toLowerCase();

  const isSelfMember = (m) =>
    (m?.name || "").trim().toLowerCase() === selfFullName;

  const isSelfAlreadyConfirmed = existingMembers?.some(isSelfMember);

  const availableSeatsForAdd = Math.max(
    Number(ride?.availableSeats || 0) - pendingSeatsByMe,
    0
  );

  const isAddMemberDisabled =
    !isFlight && newMembers.length >= availableSeatsForAdd;

  const editableMembersWithMeta = editableMembers.map(
    (member, originalIndex) => ({
      ...member,
      originalIndex,
      isSelf: isSelfMember(member) && !isSelfAlreadyConfirmed,
    })
  );

  const visibleMembers = editableMembersWithMeta.filter(
    (member) => !(member.isSelf && isSelfAlreadyConfirmed)
  );

  const formatingDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleDateString("en-US", {
      month: "2-digit",
      day: "2-digit",
      year: "numeric",
    });
  };


  const TrustLine = ({
    invitedBy,
    rideLabel,
    memberSince,
  }) => {

    // console.log(memberSince, 'memberSince')

    const textStyle = {
      fontSize: {
        xs: "0.55rem",
        sm: "0.565rem",
        md: "0.7rem",
      },
      color: "#64748B",
      whiteSpace: "nowrap",
      lineHeight: 1.2,
    };

    const iconStyle = {
      fontSize: {
        xs: 9,
        sm: 11,
        md: 12,
      },
      flexShrink: 0,
    };

    return (
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: { xs: 0.35, sm: 0.7 },
          width: "100%",
          minWidth: 0,
          overflow: "hidden",
          whiteSpace: "nowrap",
        }}
      >
        {/* Invited By */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.25, flexShrink: 0 }}>
          <ShieldOutlinedIcon sx={{ ...iconStyle, color: "#39834D" }} />
          <Typography sx={{ ...textStyle, color: "#327447" }}>
            {ride?.createdBy?.referredBy
              ? `Invited by ${invitedBy}`
              : "Founding Member"}
          </Typography>
        </Box>

        <Typography sx={{ ...textStyle, flexShrink: 0 }}>·</Typography>

        {/* Rides */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.25, flexShrink: 0 }}>
          <DirectionsCarOutlinedIcon sx={{ ...iconStyle, color: "#64748B" }} />
          <Typography sx={textStyle}>
            {rideLabel}
          </Typography>
        </Box>

        <Typography sx={{ ...textStyle, flexShrink: 0 }}>·</Typography>

        {/* Member Since */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 0.25, flexShrink: 0 }}>
          <CalendarMonthOutlinedIcon sx={{ ...iconStyle, color: "#64748B" }} />
          <Typography sx={textStyle}>
            Member since : {memberSince}
          </Typography>
        </Box>
      </Box >
    );
  };

  return (
    <Dialog
      open={open}
      onClose={(event, reason) => {
        if (reason === "backdropClick") return;
        onClose();
      }}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: { borderRadius: isMobile ? 0 : 4, m: isMobile ? 0 : 2, width: "100%" },
      }}
    >
      <DialogTitle
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: { xs: "1rem", sm: "1.25rem" },
          fontWeight: 700,
          letterSpacing: "-0.01em",
          fontFamily: "'Inter', 'Poppins', sans-serif",
          py: { xs: 1.75, sm: 2.25 },
          px: { xs: 2.5, sm: 3 },
          bgcolor: "#FFF8F0",
          borderBottom: `1px solid ${ORANGE_DIVIDER}`,
        }}
      >
        {titleText}
        <IconButton
          onClick={onClose}
          size={isMobile ? "small" : "medium"}
          sx={{ bgcolor: "rgba(0,0,0,0.04)", "&:hover": { bgcolor: "rgba(0,0,0,0.08)" } }}
        >
          <CloseIcon sx={{ fontSize: { xs: 18, sm: 20 } }} />
        </IconButton>
      </DialogTitle>

      <DialogContent
        sx={{
          px: { xs: 2.5, sm: 3 },
          pt: "20px !important",
          pb: 3,
          width: "100%",
          maxWidth: "100%",
          boxSizing: "border-box",
          overflowX: "hidden",
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            mb: 3,
            p: 1.5,
            borderRadius: 2.5,
            bgcolor: "#FAFAFA",
            border: "1px solid #EEE",
            width: "100%",
            maxWidth: { xs: "100%", sm: 600, md: 700 },
            boxSizing: "border-box",
            overflow: "hidden",
          }}
        >
          <Typography
            sx={{
              fontSize: { xs: "0.6rem", sm: "0.7rem", md: "0.8rem", lg: "0.9rem" },
              fontWeight: 600,
              fontFamily: "'Inter', sans-serif",
              color: "#333",
              minWidth: 0,
              width: "100%",
              maxWidth: "100%",
              whiteSpace: "normal",
              overflow: "visible",
              textOverflow: "clip",
              overflowWrap: "anywhere",
              wordBreak: "break-word",
            }}
          >
            {ride?.fromPublic || ride?.fromAirport || "—"}
          </Typography>

          <ArrowForwardIcon sx={{ fontSize: 16, color: ORANGE, flexShrink: 0 }} />

          <Typography
            sx={{
              fontSize: { xs: "0.6rem", sm: "0.7rem", md: "0.8rem", lg: "0.9rem" },
              fontWeight: 600,
              fontFamily: "'Inter', sans-serif",
              color: "#333",
              minWidth: 0,
              width: "100%",
              maxWidth: "100%",
              whiteSpace: "normal",
              overflow: "visible",
              textOverflow: "clip",
              overflowWrap: "anywhere",
              wordBreak: "break-word",
            }}
          >
            {ride?.destinationPublic || ride?.toAirport || "—"}
          </Typography>
        </Box>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            backgroundColor: "#FFF7ED",
            border: "1px solid #FED7AA",
            borderRadius: 2,
            p: 1,
            mb: 2,
            minWidth: 0,
          }}
        >
          {/* LEFT: Avatar */}
          <ProtectedAvatar
            src={ride?.createdBy?.profileImageUrl || ""}
            sx={{
              width: 38,
              height: 38,
              fontSize: "0.85rem",
              flexShrink: 0,
            }}
          >
            {ride?.createdBy?.firstName?.[0]}
          </ProtectedAvatar>

          {/* RIGHT: Two rows */}
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 0.3,
              minWidth: 0,
              flex: 1,
            }}
          >
            {/* Row 1: Name · Rating */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.6,
                minWidth: 0,
                flexWrap: "wrap",
              }}
            >
              <Typography
                sx={{
                  fontSize: "0.85rem",
                  fontWeight: 700,
                  color: "#263238",
                  whiteSpace: "nowrap",
                }}
              >
                {ride?.createdBy?.firstName} {ride?.createdBy?.lastName}
              </Typography>

              <Typography sx={{ fontSize: "0.7rem", color: "#A0A8B0" }}>
                ·
              </Typography>

              <Box sx={{ display: "flex", alignItems: "center", gap: 0.25 }}>
                <StarRoundedIcon sx={{ fontSize: 14, color: "#D69A19" }} />
                <Typography
                  sx={{ fontSize: "0.7rem", fontWeight: 600, color: "#8A6515" }}
                >
                  {stats.ratingLabel}
                </Typography>

              </Box>
            </Box>

            {/* Row 2: Trust info */}
            <Box sx={{ minWidth: 0 }}>
              {/* <TrustLine
              invitedBy={"Sakthivel Ayyanar"}
              ridesGiven={ride?.createdBy?.totalRides || 12}
              // rating={stats.ratingLabel}
             
            /> */}

              {/* {console.log(ride, 'ridee')} */}

              <TrustLine
                invitedBy={ride?.createdBy?.referredBy?.firstName + " " + ride?.createdBy?.referredBy?.lastName}
                rideLabel={stats.rideLabel}
                // rating={Number(ride?.createdBy?.ratingAvg || 0).toFixed(1)}
                // reviewCount={ride?.createdBy?.ratingCount || 0}
                memberSince={formatingDate(ride?.createdBy?.createdAt)}
              />
            </Box>
          </Box>
        </Box>

        {/* {console.log("Current User ", ride)} */}


        {!isFlight && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              mb: 2.5,
              px: 2,
              py: 1.25,
              borderRadius: 2.5,
              bgcolor: "#FFF3E6",
            }}
          >
            <Typography
              sx={{
                fontSize: { xs: "0.75rem", sm: "0.85rem" },
                fontWeight: 600,
                fontFamily: "'Inter', sans-serif",
                color: "#7A4A00",
              }}
            >
              Available Seats
            </Typography>
            <Chip
              label={`${Math.max(
                Number(ride?.availableSeats || 0) -
                pendingSeatsByMe -
                (isEditMode ? newMembers.length : requestData.members.length),
                0
              )}`}
              size="small"
              sx={{
                bgcolor: ORANGE,
                color: "#fff",
                fontWeight: 700,
                fontSize: "0.75rem",
                fontFamily: "'Inter', sans-serif",
              }}
            />
          </Box>
        )}


        {isEditMode && existingMembers.length > 0 && (
          <>
            <Typography
              sx={{
                fontSize: "0.7rem",
                fontWeight: 700,
                letterSpacing: "0.06em",
                textTransform: "uppercase",
                color: "text.secondary",
                mb: 1.25,
                fontFamily: "'Inter', sans-serif",
              }}
            >
              Confirmed Members
            </Typography>

            <Stack spacing={1.25} sx={{ mb: 3 }}>
              {existingMembers.map((member, index) => (
                <Box
                  key={`existing-${index}`}
                  sx={{
                    display: "flex",
                    gap: 1.25,
                    alignItems: "center",
                    p: 1.25,
                    borderRadius: 2.5,
                    border: "1px solid #E0F2E0",
                    bgcolor: GREEN_BG,
                  }}
                >
                  <Avatar
                    sx={{
                      width: 30,
                      height: 30,
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      bgcolor: GREEN_AVATAR_BG,
                      color: GREEN_AVATAR_TEXT,
                    }}
                  >
                    {index + 1}
                  </Avatar>
                  <Typography
                    sx={{
                      flex: 1,
                      fontSize: "0.85rem",
                      fontFamily: "'Inter', sans-serif",
                      fontWeight: 500,
                      color: "#333",
                    }}
                  >
                    {member.name}
                  </Typography>
                  <Typography
                    sx={{
                      width: 56,
                      textAlign: "center",
                      fontSize: "0.85rem",
                      fontFamily: "'Inter', sans-serif",
                      color: "#666",
                    }}
                  >
                    {member.age}
                  </Typography>
                  <Chip
                    label="Confirmed"
                    size="small"
                    sx={{
                      bgcolor: "#4CAF50",
                      color: "#fff",
                      fontWeight: 600,
                      fontSize: "0.65rem",
                    }}
                  />
                </Box>
              ))}
            </Stack>
          </>
        )}

        <Typography
          sx={{
            fontSize: "0.7rem",
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "text.secondary",
            mb: 1.25,
            fontFamily: "'Inter', sans-serif",
          }}
        >
          {isEditMode ? "Requested Members" : "Traveling Members"}
        </Typography>


        <Stack spacing={1.25}>
          {visibleMembers.map((member) => {
            const index = member.originalIndex;
            const isLockedSelfSlot = member.isSelf;
            return (
              <Box
                key={index}
                sx={{
                  display: "flex",
                  gap: 1.25,
                  alignItems: "flex-start",
                  p: { xs: 1.25, sm: 1.5 },
                  borderRadius: 2.5,
                  border: "1px solid #EEE",
                  bgcolor: "#FCFCFC",
                  "&:hover": { borderColor: ORANGE },
                }}
              >
                <Avatar
                  sx={{
                    width: 30,
                    height: 30,
                    fontSize: "0.8rem",
                    fontWeight: 700,
                    bgcolor: "#FFE3C2",
                    color: "#8A5200",
                    mt: 0.5,
                  }}
                >
                  {index + 1}
                </Avatar>

                <TextField
                  placeholder="Full name"
                  fullWidth
                  size="small"
                  variant="standard"
                  InputProps={{ disableUnderline: true }}
                  value={
                    isLockedSelfSlot
                      ? `${currentUser?.firstName || ""} ${currentUser?.lastName || ""}`.trim()
                      : member.name
                  }
                  disabled={isLockedSelfSlot}
                  error={!isLockedSelfSlot && !!memberErrors[index]?.name}
                  helperText={
                    !isLockedSelfSlot && memberErrors[index]?.name
                      ? isMobile
                        ? "Required"
                        : "Name is required"
                      : ""
                  }
                  sx={{
                    mt: 0.5,
                    "& .MuiInputBase-input": {
                      fontSize: "0.85rem",
                      fontFamily: "'Inter', sans-serif",
                      fontWeight: 500,
                    },
                    "& .MuiInputBase-input.Mui-disabled": {
                      WebkitTextFillColor: "#555",
                      opacity: 1,
                    },
                    "& .MuiFormHelperText-root": { marginLeft: 0 },
                  }}
                  onChange={(e) => {
                    if (isLockedSelfSlot) return;
                    const value = e.target.value.replace(/[^a-zA-Z\s]/g, "");
                    handleMemberChange(index, "name", value);
                  }}
                />

                <Box sx={{ width: 80, flexShrink: 0 }}>

                  <TextField
                    placeholder="Age"
                    type="number"
                    size="small"
                    variant="standard"
                    InputProps={{ disableUnderline: true }}
                    sx={{
                      width: "100%",
                      mt: 0.5,
                      "& .MuiInputBase-input": {
                        fontSize: "0.85rem",
                        textAlign: "center",
                      },
                    }}
                    value={member.age}
                    error={
                      !!memberErrors[index]?.age ||
                      (member.age !== "" &&
                        (Number(member.age) < 18 || Number(member.age) > 120))
                    }
                    helperText={
                      memberErrors[index]?.age
                        ? isMobile
                          ? "Required"
                          : "Age required"
                        : member.age !== "" && Number(member.age) < 18
                          ? "Age must be at least 18"
                          : member.age !== "" && Number(member.age) > 100
                            ? "Age cannot exceed 100"
                            : ""
                    }
                    inputProps={{ min: 18, max: 120 }}
                    onChange={(e) => {
                      const value = e.target.value;

                      if (
                        value === "" ||
                        (Number(value) >= 1 && Number(value) <= 120)
                      ) {
                        handleMemberChange(index, "age", value);
                      }
                    }}
                  />

                </Box>

                <IconButton
                  color="error"
                  onClick={() => handleRemoveMember(index)}
                  disabled={isLockedSelfSlot}
                  size="small"
                  sx={{ mt: 0.25, flexShrink: 0 }}
                >
                  <RemoveCircle fontSize="small" />
                </IconButton>
              </Box>
            );
          })}
        </Stack>

        <Button
          startIcon={<AddCircleOutlineIcon />}
          onClick={handleAddMember}
          disabled={isAddMemberDisabled}
          sx={{
            mt: { xs: 1.5, sm: 1.5 },
            mb: { xs: 2.5, sm: 2.5 },
            textTransform: "none",
            fontWeight: 700,
            fontFamily: "'Inter', sans-serif",
            color: ORANGE,
            "&:hover": { bgcolor: "#FFF3E6" },
          }}
          size="small"
        >
          Add Member
        </Button>

        {memberListError && (
          <Typography
            variant="caption"
            sx={{
              display: "block",
              alignItems: "center",
              mt: { xs: 0, sm: 0 },
              mb: { xs: 3, sm: 3 },
              px: 1.5,
              py: 0.75,
              borderRadius: 1,
              bgcolor: "#FEE2E2",
              color: "#D32F2F",
              border: "1px solid #FCA5A5",
              fontWeight: 600,
              fontSize: { xs: "0.75rem", sm: "0.85rem" },
            }}
          >
            {memberListError}
          </Typography>
        )}

        <TextField
          fullWidth
          label="Phone Number"
          disabled
          size={isMobile ? "small" : "medium"}
          value={currentUser?.mobile}
          sx={{
            mb: 2,
            "& .MuiInputBase-input.Mui-disabled": {
              fontFamily: "'Inter', sans-serif",
              fontWeight: 300,
              WebkitTextFillColor: "#8e8d8d",
            },
          }}
          onChange={(e) =>
            setRequestData({ ...requestData, mobile: e.target.value })
          }
        />

        {/* ★ Conflict message */}
        {conflictMsg && (
          <Box
            sx={{
              mb: 2,
              p: 1.5,
              borderRadius: 2,
              bgcolor: "#FEE2E2",
              border: "1px solid #FCA5A5",
              color: "#B91C1C",
              fontSize: { xs: "0.82rem", sm: "0.88rem" },
              fontWeight: 600,
              lineHeight: 1.5,
            }}
          >
            {conflictMsg}
          </Box>
        )}

        <Typography
          sx={{
            fontSize: "0.7rem",
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "text.secondary",
            mb: 1.25,
            fontFamily: "'Inter', sans-serif",
          }}
        >
          Contact Details
        </Typography>

        <TextField
          fullWidth
          multiline
          rows={isMobile ? 3 : 4}
          size={isMobile ? "small" : "medium"}
          label={"Message to Driver"}
          value={requestData.message}
          sx={{
            "& .MuiInputBase-input": {
              fontFamily: "'Inter', sans-serif",
              fontSize: "0.9rem",
            },
          }}
          onChange={(e) =>
            setRequestData({ ...requestData, message: e.target.value })
          }
        />
      </DialogContent>

      <DialogActions
        sx={{
          px: { xs: 2, sm: 3 },
          py: { xs: 1.5, sm: 2 },
          gap: 1,
          borderTop: `1px solid ${ORANGE_DIVIDER}`,
          flexDirection: { xs: "row", sm: "row" },
        }}
      >
        <Button
          variant="contained"
          fullWidth={isMobile}
          size={isMobile ? "small" : "medium"}
          onClick={handleReset}
          sx={{
            textTransform: "none",
            borderRadius: 2.5,
            fontWeight: 700,
            fontFamily: "'Inter', sans-serif",
            color: "#ffff",
            bgcolor: "#757575",
          }}
        >
          Reset
        </Button>
        <Button
          variant="contained"
          fullWidth={isMobile}
          size={isMobile ? "small" : "medium"}
          onClick={handleRequestSubmit}
          disabled={requestLoading || checkingConflict}
          sx={{
            bgcolor: ORANGE,
            "&:hover": { bgcolor: "#FF9933" },
            fontWeight: 700,
            textTransform: "none",
            borderRadius: 2.5,
            boxShadow: "none",
            fontFamily: "'Inter', sans-serif",
            px: 3,
          }}
        >
          {requestLoading
            ? isEditMode
              ? "Updating..."
              : "Submitting..."
            : checkingConflict
              ? "Checking conflicts..."
              : isEditMode
                ? "Update "
                : "Submit "}
        </Button>
      </DialogActions>
    </Dialog>
  );
}