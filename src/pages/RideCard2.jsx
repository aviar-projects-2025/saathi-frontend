import { getDriverStats } from "../utils/driverStats";
// components/RideCard2.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Avatar, Box, Button, Chip, Paper, Stack, Tooltip, Typography,
} from "@mui/material";
import Ridebook from "./Ridebook.jsx";
import ProfileModal from "./Avatar.jsx";
import RideDetailsModal from "./RideDetails.jsx";
import { useUser } from "../context/userConetext.jsx";
import { useRide } from "../context/RideContext";
import Api from "../Api";
import ProtectedAvatar from "../components/ProtectedAvatar.jsx";
import ChatModal from "./ChatModal";
import { formatDate } from "../utils/formatDate";
import { derivePublicLocationLabel } from "../utils/location";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import DirectionsCarOutlinedIcon from "@mui/icons-material/DirectionsCarOutlined";
import StarRoundedIcon from "@mui/icons-material/StarRounded";

const FONT = '"DM Sans", "Inter", "Segoe UI", Roboto, Arial, sans-serif';
const BRAND = "#B5440F";
const BRAND_HOVER = "#9A380B";

const FS = {
  route: { xs: 11, sm: 12, md: 13, lg: 14 },
  subtitle: { xs: 9, sm: 10, md: 11, lg: 12 },
  chip: { xs: 8.5, sm: 9, md: 9.5, lg: 10 },
  date: { xs: 10, sm: 11, md: 11.5, lg: 12 },
  time: { xs: 9, sm: 9.5, md: 10, lg: 10.5 },
  button: { xs: 10, sm: 10.5, md: 11, lg: 11.5 },
  avatar: { xs: 10, sm: 11, md: 12 },
};

const CHIP = {
  blue: { bg: "#C9E2FA", color: "#134F85" },
  green: { bg: "#C8EFD2", color: "#176128" },
  slate: { bg: "#D3DEE9", color: "#2B4258" },
  pink: { bg: "#F6C9E0", color: "#9A1F63" },
  amber: { bg: "#F5DDB3", color: "#7A4200" },
  red: { bg: "#F7C8C3", color: "#A82219" },
  info: { bg: "#C6DDF5", color: "#0B54A8" },
};

const getRideId = (rideId) =>
  rideId && typeof rideId === "object" ? rideId._id : rideId;

export default function RideList({ ride, onIcanHelp }) {
  const { completion, currentUser } = useUser();
  const { refreshRide } = useRide();

  const [myRequestedRides, setMyRequestedRides] = useState([]);
  const [myHelpProposals, setMyHelpProposals] = useState([]);
  const [selectedRide, setSelectedRide] = useState(null);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [openEditModal, setOpenEditModal] = useState(false);
  const [selectedRideModal, setSelectedRideModal] = useState(null);

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);
  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [chatUser, setChatUser] = useState(null);

  const storedUser = JSON.parse(localStorage.getItem("user"));

  const user = ride?.createdBy || {};
  const stats = getDriverStats(user);
  const totalSeat = ride?.totalSeats;
  const isFlight = ride?.modeOfTravel === "Flight";
  const isProfileComplete = completion === 100;

  const rideType = (ride?.kind || "").toLowerCase();
  const isOffer = rideType === "offer";
  const isRequest = rideType === "request";

  const myReqRides = async () => {
    try {
      const token = localStorage.getItem("token");
      const id = currentUser?._id || currentUser?.id || storedUser?.id;
      if (!token || !id) return;
      const res = await axios.get(`${Api}/bookride/${id}?type=requested`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.data.success) setMyRequestedRides(res.data.data || []);
    } catch (error) {
      console.log(error.message);
    }
  };

  const fetchMyHelpProposals = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${Api}/help-proposals/sent`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const body = res?.data;
      const list = Array.isArray(body?.data)
        ? body.data
        : Array.isArray(body?.proposals)
          ? body.proposals
          : Array.isArray(body)
            ? body
            : [];
      setMyHelpProposals(list);
    } catch (error) {
      console.warn("[help-proposals/sent]", error?.response?.status, error.message);
      setMyHelpProposals([]);
    }
  };

  useEffect(() => {
    myReqRides();
    fetchMyHelpProposals();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshRide, currentUser?._id, currentUser?.id]);

  const userName =
    `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Saathi User";
  const initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`;
  const userProfile = user?.profileImageUrl;

  // ★ TC-1: public labels only, never the street address
  const routeFrom = isFlight
    ? ride.fromAirport || ride.fromPublic || derivePublicLocationLabel(ride.from)
    : ride.fromPublic || derivePublicLocationLabel(ride.from);
  const routeTo = isFlight
    ? ride.toAirport || ride.destinationPublic || derivePublicLocationLabel(ride.destination)
    : ride.destinationPublic || derivePublicLocationLabel(ride.destination);

  // ★ TC-11: MM/DD/YYYY
  const dateStr = formatDate(ride.startTime) || "No date";
  const timeStr =
    ride.startTime && !isNaN(new Date(ride.startTime).getTime())
      ? new Date(ride.startTime).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      })
      : "";

  const languages = Array.isArray(ride?.createdBy?.language)
    ? ride.createdBy?.language.join(", ")
    : "";

  const pendingRequest = myRequestedRides.find(
    (item) => String(getRideId(item.rideId)) === String(ride._id),
  );
  const pendingReqSeats = pendingRequest?.pendingReqSeats ?? 0;

  const currentRequest = myRequestedRides.find(
    (req) => String(getRideId(req.rideId)) === String(ride._id) && !["CANCELLED", "AUTO_REJECTED"].includes(req.status),
  );
  const alreadyRequested = !!currentRequest;

  const myRequest = currentRequest;
  // console.log(myRequest,'myRequest')
  const isRejected = myRequest?.status === "REJECTED";
  const isAutoRejected = !myRequest && myRequestedRides.some(item => String(getRideId(item.rideId)) === String(ride._id) && item.status === "AUTO_REJECTED");
  const isAccepted = myRequest?.status === "ACCEPTED";
  const requestedByMe = Number(myRequest?.seatsRequested || 0);
  const approvedSeats = myRequest?.approvedSeats || 0;

  // TC-02: requestedBy may be a populated user object.
  const currentUserId = currentUser?._id || storedUser?.id;
  const cancelledRequestCount = myRequestedRides.filter((item) => {
    const requesterId = item.requestedBy?._id || item.requestedBy;
    return Boolean(currentUserId) &&
      String(getRideId(item.rideId)) === String(ride._id) &&
      String(requesterId) === String(currentUserId) &&
      item.status === "CANCELLED";
  }).length;
  const isBlocked = !isRequest && !alreadyRequested && cancelledRequestCount >= 3;

  const myProposalForThisRide = myHelpProposals.find((p) => {
    const reqRideId =
      typeof p?.requestRideId === "object" ? p.requestRideId?._id : p?.requestRideId;
    return String(reqRideId) === String(ride?._id);
  });
  const myProposalStatus = String(myProposalForThisRide?.status || "").toUpperCase();
  const alreadyOfferedHelp =
    !!myProposalForThisRide && ["PENDING", "ACCEPTED"].includes(myProposalStatus);
  const myHelpWasRejected = myProposalStatus === "REJECTED";
  const myHelpWasCancelled = myProposalStatus === "CANCELLED";

  const isRequestClosed =
    isRequest && String(ride?.status || "").toUpperCase() === "CLOSED";

  const availableSeats = Math.max(Number(ride.availableSeats || 0), 0);
  const remainingSeatsForUser = isFlight ? 1 : availableSeats;
  const noSeats = !isFlight && availableSeats <= 0;

  const maxSeatsForDialog = isFlight
    ? Infinity
    : alreadyRequested
      ? availableSeats + Number(currentRequest?.seatsRequested || 0)
      : availableSeats;

  const womenOnlyMismatch =
    ride.womenOnly === true && currentUser?.gender !== "Female";

  const genderMismatch =
    (ride.genderPreference &&
      ride.genderPreference !== "Any" &&
      ride.genderPreference !== currentUser?.gender) ||
    womenOnlyMismatch;

  const isFlightBookingClosed =
    isFlight &&
    ride.startTime &&
    new Date() >= new Date(new Date(ride.startTime).getTime() - 2 * 60 * 60 * 1000);

  const subtitle = [
    userName,
    isFlight ? "Flight companion" : ride.modeOfTravel,
    languages,
  ]
    .filter(Boolean)
    .join(" · ");

  const durationText =
    ride?.duration != null
      ? ride.duration >= 60
        ? `${Math.floor(ride.duration / 60)} hr ${ride.duration % 60} min`
        : `${ride.duration} min`
      : null;
  const chips = [];

  if (isFlight) {
    chips.push({ label: "Flight companion", ...CHIP.blue });
    if (ride.airlineName) chips.push({ label: ride.airlineName, ...CHIP.slate });
    if (ride.flightNumber) chips.push({ label: `Flight ${ride.flightNumber}`, ...CHIP.slate });
  } else {
    if (ride.kind === "offer") chips.push({ label: "Offer", ...CHIP.green });
    else if (ride.kind === "request") chips.push({ label: "Request", ...CHIP.amber });

    if (ride.modeOfTravel) chips.push({ label: ride.modeOfTravel, ...CHIP.blue });
    if (ride.category) chips.push({ label: ride.category, ...CHIP.blue });
    if (ride.womenOnly === true) chips.push({ label: "Women riders only", ...CHIP.pink });
    if (ride.childFriendly === true) chips.push({ label: "Child Friendly", ...CHIP.amber });

    if (Number(ride.costPerSeat) === 0) chips.push({ label: "Free", ...CHIP.green });
    else if (Number(ride.costPerSeat) > 0) chips.push({ label: `Cost share $${ride.costPerSeat}`, ...CHIP.green });

    if (!noSeats) {
      chips.push({
        label: `${availableSeats} seat${availableSeats > 1 ? "s" : ""}${totalSeat ? ` of ${totalSeat}` : ""}`,
        ...CHIP.slate,
      });
    }
    if (ride.luggageSpace && ride.luggageSpace.trim().toLowerCase() !== "none") {
      chips.push({ label: ride.luggageSpace, ...CHIP.blue });
    }
  }

  if (durationText) chips.push({ label: durationText, ...CHIP.slate });

  if (isAutoRejected) chips.push({ label: "Auto-rejected", ...CHIP.red });
  if (isRejected) chips.push({ label: "Rejected", ...CHIP.red });

  if (myRequest && !isRejected) {
    const mainText = isFlight
      ? isAccepted ? "You've been accepted for a companion" : "You requested a companion"
      : isAccepted
        ? `You have ${approvedSeats} approved seat${approvedSeats > 1 ? "s" : ""}`
        : `You applied for ${requestedByMe} seat${requestedByMe > 1 ? "s" : ""}`;
    const pendingText =
      !isFlight && isAccepted && pendingReqSeats > 0
        ? ` and ${pendingReqSeats} pending`
        : "";
    chips.push({
      label: `${mainText}${pendingText}`,
      ...(isAccepted ? CHIP.green : CHIP.info),
    });
  }

  if (isRequest && alreadyOfferedHelp) {
    chips.push({
      label: myProposalStatus === "ACCEPTED" ? "Your help was accepted" : "Help offer sent",
      ...(myProposalStatus === "ACCEPTED" ? CHIP.green : CHIP.info),
    });
  }
  if (isRequest && isRequestClosed && !alreadyOfferedHelp) {
    chips.push({ label: "Request closed", ...CHIP.red });
  }

  const isDanger = isRejected || isBlocked;

  const buttonDisabled =
    genderMismatch ||
    isRejected ||
    isBlocked ||
    !isProfileComplete ||
    isFlightBookingClosed ||
    (isOffer && !isFlight && !alreadyRequested && availableSeats <= 0) ||
    (isRequest && alreadyOfferedHelp) ||
    (isRequest && isRequestClosed && !alreadyOfferedHelp) ||
    (isRequest && myHelpWasCancelled);

  let baseLabel = isOffer ? "Request seat" : "I can drive";

  let buttonLabel;
  if (womenOnlyMismatch) buttonLabel = "Women riders only";
  else if (genderMismatch) buttonLabel = `Only ${ride.genderPreference} allowed`;
  else if (isRejected) buttonLabel = "Rejected";
  else if (isBlocked) buttonLabel = "Request limit reached";
  else if (isFlightBookingClosed) buttonLabel = "Booking closed";
  else if (isRequest && alreadyOfferedHelp) buttonLabel = myProposalStatus === "ACCEPTED" ? "Offer accepted" : "Offer sent";
  else if (isRequest && isRequestClosed) buttonLabel = "Request closed";
  else if (isRequest && myHelpWasRejected) buttonLabel = "Offer rejected";
  else if (isRequest && myHelpWasCancelled) buttonLabel = "Offer cancelled";
  else if (alreadyRequested) {
    if (isOffer) {
      buttonLabel = availableSeats > 0 ? `Edit request (${availableSeats} left)` : "View request";
    } else {
      buttonLabel = "View request";
    }
  } else if (isFlight) buttonLabel = "Request companion";
  else if (!isOffer && !isRequest) buttonLabel = "Request seat";
  else if (isOffer && availableSeats <= 0) buttonLabel = "No seats available";
  else buttonLabel = baseLabel;

  const handleButtonClick = (event) => {
    event.stopPropagation();
    if (buttonDisabled) return;
    if (isRequest) {
      if (typeof onIcanHelp === "function") onIcanHelp(ride);
      return;
    }
    setSelectedRide(ride);
    setSelectedRequest(alreadyRequested ? currentRequest : null);
    setOpenEditModal(true);
  };

  if (ride.travelStatus === "Cancelled") return null;


  // console.log("ride", ride)

  const TrustLine = ({
    invitedBy,
    rideLabel,
    ratingLabel,
  }) => {
    return (
      <Box
        sx={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          flexWrap: "wrap",
          gap: { xs: 0.35, sm: 0.5 },
          // px: { xs: 0.5, sm: 0.8 },
          py: 0.4,
          width: "fit-content",
          maxWidth: "100%",
          minWidth: 0,
          overflow: "hidden",
          borderRadius: 2,
        }}
      >
        {/* Trust / Invitation */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.4,
            flexShrink: 0,
          }}
        >
          <ShieldOutlinedIcon
            sx={{
              fontSize: {
                xs: 11,
                sm: 12,
                md: 13,
              },
              color: "#39834D",
              flexShrink: 0,
            }}
          />

          <Typography
            sx={{
              fontSize: {
                xs: "0.57rem",
                sm: "0.62rem",
                md: "0.68rem",
              },
              fontWeight: 600,
              color: "#327447",
              whiteSpace: "nowrap",
              lineHeight: 1.3,
            }}
          >
            {ride?.createdBy?.referredBy
              ? `Invited by ${invitedBy}`
              : "Founding Member"}
          </Typography>
        </Box>

        {/* Separator */}
        <Typography
          sx={{
            fontSize: {
              xs: "0.58rem",
              sm: "0.65rem",
            },
            color: "#A0A8B0",
            flexShrink: 0,
          }}
        >
          ·
        </Typography>

        {/* Ride and Rating details */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            flexWrap: "nowrap",
            gap: { xs: 0.5, sm: 0.8 },
            flexShrink: 0,
          }}
        >
          {/* Rides */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.3,
              flexShrink: 0,
            }}
          >
            <DirectionsCarOutlinedIcon
              sx={{
                fontSize: {
                  xs: 11,
                  sm: 12,
                  md: 13,
                },
                color: "#64748B",
              }}
            />

            <Typography
              sx={{
                fontSize: {
                  xs: "0.57rem",
                  sm: "0.62rem",
                  md: "0.68rem",
                },
                color: "#64748B",
                whiteSpace: "nowrap",
                lineHeight: 1.3,
              }}
            >
              {rideLabel}
            </Typography>
          </Box>

          <Typography
            sx={{
              fontSize: {
                xs: "0.58rem",
                sm: "0.65rem",
              },
              color: "#A0A8B0",
              flexShrink: 0,
            }}
          >
            ·
          </Typography>

          {/* Rating */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.2,
              flexShrink: 0,
            }}
          >
            <StarRoundedIcon
              sx={{
                fontSize: {
                  xs: 11,
                  sm: 12,
                  md: 13,
                },
                color: "#D69A19",
              }}
            />

            <Typography
              sx={{
                fontSize: {
                  xs: "0.57rem",
                  sm: "0.62rem",
                  md: "0.68rem",
                },
                fontWeight: 600,
                color: "#8A6515",
                whiteSpace: "nowrap",
                lineHeight: 1.3,
              }}
            >
              {ratingLabel}
            </Typography>
          </Box>
        </Box>
      </Box>
    );
  };


  return (
    <>
      <Box sx={{ width: "100%", mb: { xs: 0.75, sm: 1, md: 1.25 } }}>
        <Paper
          elevation={0}
          onClick={() => setSelectedRideModal(ride)}
          sx={{
            display: "flex",
            flexDirection: "row",
            alignItems: "stretch",
            gap: { xs: 1, sm: 1.5, md: 2 },
            px: { xs: 1, sm: 1.5, md: 2 },
            py: { xs: 0.75, sm: 1, md: 1.25 },
            width: "100%",
            boxSizing: "border-box",
            borderRadius: { xs: "8px", md: "10px" },
            border: "1px solid #E6E6E6",
            boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
            bgcolor: "#fff",
            fontFamily: FONT,
            cursor: "pointer",
            overflow: "hidden",
          }}
        >
          {/* {console.log(user, 'user')} */}
          <ProtectedAvatar
            src={userProfile || ""}
            alt={userName}
            onClick={(event) => {
              event.stopPropagation();
              setSelectedProfile(user);
              setProfileModalOpen(true);
            }}
            sx={{
              width: { xs: 28, sm: 32, md: 36 },
              height: { xs: 28, sm: 32, md: 36 },
              bgcolor: "#FDE5D0",
              color: "#C2531B",
              fontSize: FS.avatar,
              fontWeight: 600,
              fontFamily: FONT,
              flexShrink: 0,
              cursor: "pointer",
              alignSelf: "center",
            }}
          >
            {initials}
          </ProtectedAvatar>

          <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 0.25 }}>
            <Typography
              sx={{
                fontFamily: FONT,
                fontSize: FS.route,
                fontWeight: 700,
                color: "#1A1A1A",
                lineHeight: 1.3,
                whiteSpace: "normal",
                wordBreak: "break-word",
              }}
            >
              {isRequest && "Looking for : "}
              {`${routeFrom || "—"} → ${routeTo || "—"}`}
            </Typography>

            <Typography noWrap sx={{ fontFamily: FONT, fontSize: FS.subtitle, color: "#6B6B6B" }}>
              {subtitle}
            </Typography>

            {/* {console.log(ride, 'rider')} */}

            <TrustLine
              invitedBy={ride?.createdBy?.referredBy ? ride?.createdBy?.referredBy?.firstName + " " + ride?.createdBy?.referredBy?.lastName : "Founding Member"}
              rideLabel={stats.rideLabel}
              ratingLabel={stats.ratingLabel}
            />

            <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", mt: 0.5, gap: { xs: 0.55, md: 0.85 }, width: "100%", minWidth: 0 }}>
              {chips.map((chip) => (
                <Chip
                  key={chip.label}
                  label={chip.label}
                  size="small"
                  sx={{
                    flexShrink: 1,
                    minWidth: 0,
                    maxWidth: { xs: 120, sm: 150, md: 180 },
                    height: { xs: 16, sm: 18, md: 20 },
                    borderRadius: "10px",
                    bgcolor: chip.bg,
                    color: chip.color,
                    fontFamily: FONT,
                    fontSize: FS.chip,
                    fontWeight: 500,
                    "& .MuiChip-label": {
                      display: "block",
                      minWidth: 0,
                      px: { xs: 0.75, md: 1 },
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    },
                  }}
                />
              ))}
            </Box>
          </Box>

          <Box sx={{ flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "flex-end", justifyContent: "space-between", gap: 0.75, textAlign: "right", whiteSpace: "nowrap" }}>
            <Box>
              <Typography sx={{ fontFamily: FONT, fontSize: FS.date, fontWeight: 700, color: "#1A1A1A", lineHeight: 1.3 }}>
                {dateStr}
              </Typography>
              <Typography sx={{ fontFamily: FONT, fontSize: FS.time, color: "#6B6B6B", lineHeight: 1.3 }}>
                {timeStr} {ride?.timeZone?.match(/\(([^)]+)\)/)?.[1]}
              </Typography>
            </Box>

            <Tooltip title={isBlocked ? "You have cancelled this ride request 3 times. You cannot request it again." : !isProfileComplete ? "Complete your profile to 100% before requesting a ride." : ""} arrow>
              <Box component="span">
                <Button
                  variant="contained"
                  disableElevation
                  disabled={buttonDisabled}
                  onClick={handleButtonClick}
                  sx={{
                    px: { xs: 1, sm: 1, md: 1 },
                    py: { xs: 0.8, sm: 1, md: 1 },
                    minHeight: { xs: 32, sm: 35, md: 40 },
                    minWidth: { xs: 80, sm: 100, md: 12 },
                    borderRadius: "6px",
                    textTransform: "none",
                    fontFamily: FONT,
                    fontSize: { xs: "10px", sm: "12px", md: "14px" },
                    fontWeight: 700,
                    lineHeight: 1,
                    whiteSpace: "nowrap",
                    color: isDanger || isOffer ? "#fff" : BRAND,
                    border: isOffer ? "none" : `1px solid ${BRAND}`,
                    bgcolor: isDanger ? "#D32F2F" : isOffer ? BRAND : "#ffffff",
                    "&:hover": {
                      bgcolor: isDanger ? "#D32F2F" : isOffer ? BRAND_HOVER : "#FDF0E8",
                      color: isDanger || isOffer ? "#fff" : BRAND,
                    },
                    "&.Mui-disabled": {
                      bgcolor: isDanger ? "#EF9A9A" : isOffer ? "#E0E0E0" : "#F5F5F5",
                      color: isDanger || isOffer ? "#fff" : "#A0A0A0",
                      border: isOffer ? "none" : "1px solid #E0E0E0",
                    },
                  }}
                >
                  {buttonLabel}
                </Button>
              </Box>
            </Tooltip>
          </Box>
        </Paper>
      </Box>

      <ProfileModal
        open={profileModalOpen}
        selectedProfile={selectedProfile}
        onClose={() => setProfileModalOpen(false)}
        onMessage={(user) => {
          setProfileModalOpen(false);
          setChatUser(user);
          setChatModalOpen(true);
        }}
      />

      <ChatModal
        open={chatModalOpen}
        selectedUser={chatUser}
        onClose={() => { setChatModalOpen(false); setChatUser(null); }}
      />

      {selectedRideModal && (
        <RideDetailsModal
          onClose={() => setSelectedRideModal(null)}
          ride={selectedRideModal}
          viewerIsAcceptedPassenger={isAccepted}
        />
      )}

      <Ridebook
        open={openEditModal}
        onClose={() => setOpenEditModal(false)}
        ride={selectedRide}
        allMyRequests={myRequestedRides}
        myRequestedRides={myRequestedRides}
        setMyRequestedRides={setMyRequestedRides}
        setAllMyRequests={setMyRequestedRides}
        maxSeats={maxSeatsForDialog}
        remainingSeatsForUser={remainingSeatsForUser}
        totalSeat={totalSeat}
        requestToEdit={selectedRequest}
        onRequestUpdated={() => { myReqRides(); fetchMyHelpProposals(); }}
      />
    </>
  );
}