import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import FlightIcon from "@mui/icons-material/Flight";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import Api from "../../Api";
import ProtectedAvatar from "../../components/ProtectedAvatar";

const touchBtn = {
  minHeight: { xs: 32, sm: 36, md: 40 },
  px: { xs: 1.25, sm: 1.75, md: 2 },
  fontSize: { xs: 10, sm: 11, md: 12 },
  fontWeight: 600,
  lineHeight: 1.2,
  textTransform: "none",
  borderRadius: "50px",
  border: "1px solid #C94F00",
  boxShadow: "none",
  whiteSpace: "nowrap",

  "&.MuiButton-contained": {
    bgcolor: "#C94F00",
    color: "#FFFFFF",
    "&:hover": {
      bgcolor: "#FFFFFF",
      color: "#C94F00",
      border: "1px solid #C94F00",
      boxShadow: "none",
    },
  },

  "&.MuiButton-outlined": {
    bgcolor: "#FFFFFF",
    color: "#C94F00",
    "&:hover": {
      bgcolor: "#C94F00",
      color: "#FFFFFF",
      boxShadow: "none",
    },
  },
};

const wrapText = { overflowWrap: "anywhere", minWidth: 0 };

const TravelBuddyRequests = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [tab, setTab] = useState(location.state?.tab === "sent" ? "sent" : "received");
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [confirmRequest, setConfirmRequest] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  const token = localStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };

  const getItems = (response) => {
    const data = response?.data?.data ?? response?.data;
    return Array.isArray(data) ? data : [];
  };

  const fetchRequests = useCallback(async () => {
    if (!token) {
      setError("Please log in to view your requests.");
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError("");
      const [receivedRes, sentRes] = await Promise.all([
        axios.get(`${Api}/travel-buddy/requests/received`, { headers }),
        axios.get(`${Api}/travel-buddy/requests/sent`, { headers }),
      ]);
      setReceived(getItems(receivedRes));
      setSent(getItems(sentRes));
    } catch (err) {
      console.error("Failed to fetch Travel Buddy requests:", err);
      setError(err.response?.data?.message || "Could not load Travel Buddy requests.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchRequests(); }, [fetchRequests]);

  useEffect(() => {
    if (["sent", "received"].includes(location.state?.tab)) {
      setTab(location.state.tab);
    }
  }, [location.state?.tab]);

  const respondToRequest = async (request, action, contactConsent = false) => {
    const requestId = request?._id;
    if (!requestId || busyId) return;
    try {
      setBusyId(requestId);
      setError("");
      await axios.patch(
        `${Api}/travel-buddy/requests/${requestId}/respond`,
        { action, ...(action === "accept" ? { contactConsent } : {}) },
        { headers }
      );
      setConfirmRequest(null);
      await fetchRequests();
    } catch (err) {
      console.error("Failed to respond:", err);
      setError(err.response?.data?.message || `Failed to ${action} this request. Please try again.`);
    } finally {
      setBusyId(null);
    }
  };

  const handleCancel = async (request, kind) => {
    const requestId = request?._id;
    if (!requestId || busyId) return;
    try {
      setBusyId(requestId);
      setError("");
      await axios.patch(`${Api}/travel-buddy/requests/${requestId}/cancel`, {}, { headers });
      setConfirmAction(null);
      await fetchRequests();
    } catch (err) {
      console.error(`Failed to ${kind} request:`, err);
      setError(err.response?.data?.message || `Failed to ${kind} this request. Please try again.`);
    } finally {
      setBusyId(null);
    }
  };

  const getUserName = (user) =>
    !user ? "Community member" : [user.firstName, user.lastName].filter(Boolean).join(" ") || "Community member";

  const getRoute = (trip) => {
    const flights = trip?.flights || [];
    if (!flights.length) return "Flight details unavailable";
    return [flights[0]?.fromCode, ...flights.map((flight) => flight?.toCode)].filter(Boolean).join(" → ");
  };

  const getFlightNumbers = (trip) =>
    trip?.flights?.map((flight) => flight.flightNumber).filter(Boolean).join(" · ") || "No flight numbers";

  const formatStatus = (status) => status ? status.replaceAll("_", " ") : "UNKNOWN";

  const activeItems = tab === "received" ? received : sent;
  const requestedId = location.state?.requestId;

  const sortedItems = [...activeItems].sort((a, b) =>
    a._id === requestedId ? -1 : b._id === requestedId ? 1 : new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
  );

  return (
    <Box
      sx={{
        width: "100%",
        maxWidth: { xs: "100%", sm: 720, md: 900 },
        mx: "auto",
        boxSizing: "border-box",
        overflowX: "hidden",
        minHeight: "100vh",
        "@supports (min-height: 100dvh)": { minHeight: "100dvh" },
        pt: { xs: 1.5, sm: 3, md: 4 },
        pb: {
          xs: "calc(16px + env(safe-area-inset-bottom, 0px))",
          sm: "calc(24px + env(safe-area-inset-bottom, 0px))",
        },
        pl: { xs: "max(12px, env(safe-area-inset-left, 0px))", sm: 3 },
        pr: { xs: "max(12px, env(safe-area-inset-right, 0px))", sm: 3 },
      }}
    >
      <Typography component="h1" sx={{ fontSize: { xs: 19, sm: 22, md: 27 }, fontWeight: 800, color: "#1B2A5C", lineHeight: 1.2 }}>
        Travel Buddy Requests
      </Typography>
      <Typography sx={{ color: "text.secondary", mt: 0.5, mb: { xs: 1.5, sm: 2.5, md: 3 }, fontSize: { xs: 12.5, sm: 14, md: 16 }, lineHeight: 1.5 }}>
        Review requests from community members and track your submitted requests.
      </Typography>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(2, max-content)" }, gap: { xs: 0.75, sm: 1 }, mb: { xs: 1.5, sm: 2.5, md: 3 } }}>
        <Button variant={tab === "received" ? "contained" : "outlined"} onClick={() => setTab("received")} sx={{ ...touchBtn, px: { xs: 1, sm: 2, md: 3 } }}>
          Received ({received.length})
        </Button>
        <Button variant={tab === "sent" ? "contained" : "outlined"} onClick={() => setTab("sent")} sx={{ ...touchBtn, px: { xs: 1, sm: 2, md: 3 } }}>
          Sent ({sent.length})
        </Button>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2, fontSize: { xs: 12, sm: 13, md: 14 }, ...wrapText }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: { xs: 5, sm: 6, md: 8 } }}>
          <CircularProgress size={28} />
        </Box>
      ) : sortedItems.length === 0 ? (
        <Paper variant="outlined" sx={{ p: { xs: 2.25, sm: 3, md: 4 }, textAlign: "center" }}>
          <Typography sx={{ fontWeight: 700, fontSize: { xs: 14, sm: 15, md: 16 } }}>
            {tab === "received" ? "No incoming requests" : "You haven't sent any requests"}
          </Typography>
          <Typography color="text.secondary" sx={{ mt: 1, mb: 2, fontSize: { xs: 12.5, sm: 14, md: 16 }, lineHeight: 1.5 }}>
            {tab === "received"
              ? "New requests to connect with your trip will appear here."
              : "Requests you submit to other travellers will appear here."}
          </Typography>
          <Button variant="outlined" onClick={() => navigate("/travelBuddy")} sx={{ ...touchBtn, width: { xs: "100%", sm: "auto" } }}>
            Browse trips
          </Button>
        </Paper>
      ) : (
        <Box
          sx={{
            display: "grid",
            width: "100%",
            gridTemplateColumns: "minmax(0, 1fr)",
            gap: 1,
          }}
        >
          {sortedItems.map((request) => {
            const isPending = request.status === "PENDING";
            const isAccepted = request.status === "ACCEPTED";
            const isReceived = tab === "received";
            const isBusy = busyId === request._id;
            const isHighlighted = request._id === requestedId;
            const otherUser = isReceived ? request.requesterId : request.recipientId;
            const submittedTrip = request.submittedTripId;
            const targetTrip = request.targetTripId;

            const labelSx = { display: "block", fontSize: { xs: 10, sm: 10.5 }, color: "text.secondary" };
            const routeSx = { fontWeight: 700, fontSize: { xs: 12, sm: 13 }, ...wrapText };
            const metaSx = { fontSize: { xs: 10.5, sm: 11.5 }, color: "text.secondary", ...wrapText };
            const btnSx = { ...touchBtn, minHeight: 32, py: 0.25, fontSize: { xs: 11.5, sm: 12.5 } };
            const alertSx = { py: 0, fontSize: { xs: 11, sm: 12 }, ...wrapText };
            const tripBoxSx = { minWidth: 0, px: 1, py: 0.5, bgcolor: "#FAF9F6", border: "1px solid #E4E0D8", borderRadius: 1.5 };

            const renderRoute = (trip) => {
              const route = getRoute(trip);
              const stops = String(route).split("→").map((part) => part.trim());
              if (stops.length < 2) return <Typography sx={routeSx}>{route}</Typography>;

              const via = stops.slice(1, -1).join(", ");
              const endpoint = (label, code, align) => (
                <Box sx={{ textAlign: align, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 800, fontSize: { xs: 13, sm: 14 }, letterSpacing: 0.5, lineHeight: 1.2, ...wrapText }}>
                    {code}
                  </Typography>
                  <Typography sx={labelSx}>{label}</Typography>
                </Box>
              );

              return (
                <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 0.5, sm: 1 }, maxWidth: 260 }}>
                  {endpoint("Departure", stops[0], "left")}
                  <Box sx={{ flex: 1, minWidth: 24 }}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, color: "#C2410C" }}>
                      <Box sx={{ flex: 1, borderTop: "1px dashed #CFC9BC" }} />
                      <FlightIcon sx={{ fontSize: { xs: 12, sm: 14 }, transform: "rotate(90deg)" }} />
                      <Box sx={{ flex: 1, borderTop: "1px dashed #CFC9BC" }} />
                    </Box>
                    {via && <Typography sx={{ ...labelSx, textAlign: "center" }}>via {via}</Typography>}
                  </Box>
                  {endpoint("Arrival", stops[stops.length - 1], "right")}
                </Box>
              );
            };

            return (
              <Paper
                key={request._id}
                variant="outlined"
                sx={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0, 1fr)",
                  alignItems: "center",
                  gap: 0.75,
                  width: "100%",
                  boxSizing: "border-box",
                  p: { xs: 0.75, sm: 1 },
                  minWidth: 0,
                  borderRadius: 2,
                  borderColor: isHighlighted ? "#C2410C" : "#E4E0D8",
                  borderWidth: isHighlighted ? 2 : 1,
                }}
              >
                {/* Header */}
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <ProtectedAvatar
                    src={otherUser?.profileImageUrl || undefined}
                    sx={{ flexShrink: 0, width: 32, height: 32, fontSize: 12 }}
                  >
                    {getUserName(otherUser).charAt(0)}
                  </ProtectedAvatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 800, fontSize: { xs: 12, sm: 13 }, ...wrapText }}>
                      {getUserName(otherUser)}
                    </Typography>
                    <Typography sx={metaSx}>
                      {isReceived ? "Wants to connect with your trip" : "Your Travel Buddy request"}
                    </Typography>
                  </Box>
                  <Chip
                    size="small"
                    label={formatStatus(request.status)}
                    color={isAccepted ? "success" : request.status === "REJECTED" ? "error" : "warning"}
                    sx={{ flexShrink: 0, maxWidth: { xs: 96, sm: "none" }, height: 20, fontSize: { xs: 9.5, sm: 10.5 } }}
                  />
                </Box>

                {/* Trips: two separate boxes */}
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: isReceived ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)" },
                    gap: 0.75,
                    minWidth: 0,
                  }}
                >
                  {isReceived && (
                    <Box sx={tripBoxSx}>
                      <Typography variant="caption" sx={labelSx}>Their submitted trip</Typography>
                      {renderRoute(submittedTrip)}
                      <Typography sx={metaSx}>{getFlightNumbers(submittedTrip)}</Typography>
                    </Box>
                  )}
                  <Box sx={tripBoxSx}>
                    <Typography variant="caption" sx={labelSx}>
                      {isReceived ? "Your original trip" : "Trip you requested to connect with"}
                    </Typography>
                    {renderRoute(targetTrip)}
                    <Typography sx={metaSx}>{getFlightNumbers(targetTrip)}</Typography>
                  </Box>
                </Box>

                {/* Status messages */}
                {isAccepted && (
                  <Alert severity="success" sx={alertSx}>
                    Request approved. Both trips are now matched. Contact details are available only if both members consented.
                  </Alert>
                )}
                {request.status === "REJECTED" && (
                  <Alert severity="info" sx={alertSx}>
                    This request was declined. You cannot request this trip again. You can
                    still post a new trip from the Travel Buddy page, and the declined entry
                    will appear under <strong>History</strong> on your Travel Buddy dashboard.
                  </Alert>
                )}
                {request.status === "CANCELLED" && (
                  <Alert severity="warning" sx={alertSx}>
                    This request was cancelled. Your trip is back in the search pool — you
                    can browse again or post a fresh trip.
                  </Alert>
                )}

                {/* Actions */}
                {isReceived && isPending && (
                  <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1, width: "100%", maxWidth: { sm: 320 }, justifySelf: "end", mt: 1 }}>
                    <Button fullWidth variant="contained" disabled={Boolean(busyId)} onClick={() => setConfirmRequest(request)} sx={btnSx}>
                      {isBusy ? <CircularProgress size={16} color="inherit" /> : "Approve"}
                    </Button>
                    <Button fullWidth variant="outlined" color="inherit" disabled={Boolean(busyId)} onClick={() => respondToRequest(request, "reject")} sx={btnSx}>
                      Not Now
                    </Button>
                  </Box>
                )}

                {tab === "sent" && isPending && (
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}>
                    <Typography sx={metaSx}>Waiting for the trip owner to respond.</Typography>
                    <Button size="small" variant="outlined" color="error" disabled={Boolean(busyId)} onClick={() => setConfirmAction({ kind: "withdraw", request })} sx={btnSx}>
                      Withdraw request
                    </Button>
                  </Box>
                )}

                {isAccepted && (
                  <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                    <Button size="small" variant="outlined" color="error" disabled={Boolean(busyId)} onClick={() => setConfirmAction({ kind: "cancel", request })} sx={btnSx}>
                      Cancel match
                    </Button>
                  </Box>
                )}
              </Paper>
            );
          })}
        </Box>
      )}

      <Dialog
        open={Boolean(confirmRequest)}
        onClose={() => { if (!busyId) setConfirmRequest(null); }}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { m: { xs: 2, sm: 4 }, width: { xs: "calc(100% - 32px)", sm: "100%" } } }}
      >
        <DialogTitle sx={{ fontWeight: 800, fontSize: { xs: 16, sm: 18, md: 20 }, px: { xs: 2, sm: 3 } }}>Approve Travel Buddy request?</DialogTitle>
        <DialogContent sx={{ px: { xs: 2, sm: 3 } }}>
          <DialogContentText sx={{ fontSize: { xs: 13, sm: 14.5, md: 16 }, lineHeight: 1.5 }}>
            If you approve this request, your registered contact details may be shared with this matched traveller so you can coordinate your journey. Your details will be available only after both members have consented and the request is approved.
          </DialogContentText>
          <Alert severity="info" sx={{ mt: 2, fontSize: { xs: 12, sm: 13, md: 14 } }}>
            Only continue if you are comfortable sharing your contact details with this traveller.
          </Alert>
        </DialogContent>
        <DialogActions
          sx={{
            p: { xs: 1.5, sm: 2 }, pt: 0, gap: { xs: 0.75, sm: 1 },
            flexDirection: { xs: "column-reverse", sm: "row" },
            alignItems: "stretch",
            "& > :not(style) ~ :not(style)": { ml: 0 },
          }}
        >
          <Button onClick={() => setConfirmRequest(null)} disabled={Boolean(busyId)} color="inherit" sx={{ ...touchBtn, width: { xs: "100%", sm: "auto" } }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            disabled={Boolean(busyId)}
            onClick={() => { if (confirmRequest) respondToRequest(confirmRequest, "accept", true); }}
            sx={{ ...touchBtn, width: { xs: "100%", sm: "auto" } }}
          >
            {busyId === confirmRequest?._id ? <CircularProgress size={18} color="inherit" /> : "Agree & Approve"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(confirmAction)} onClose={() => !busyId && setConfirmAction(null)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 800, fontSize: { xs: 16, sm: 18 }, px: { xs: 2, sm: 3 } }}>
          {confirmAction?.kind === "withdraw" ? "Withdraw request?" : "Cancel match?"}
        </DialogTitle>
        <DialogContent sx={{ px: { xs: 2, sm: 3 } }}>
          <DialogContentText sx={{ fontSize: { xs: 13, sm: 14 }, lineHeight: 1.5 }}>
            {confirmAction?.kind === "withdraw"
              ? "Your request will be withdrawn. The trip owner's trip stays open for other requests."
              : "The match will be cancelled. Both trips will return to OPEN, and the other member will be notified. Your trip will re-enter the search pool immediately."}
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ p: { xs: 1.5, sm: 2 }, gap: { xs: 0.75, sm: 1 }, flexDirection: { xs: "column-reverse", sm: "row" }, alignItems: "stretch" }}>
          <Button onClick={() => setConfirmAction(null)} disabled={Boolean(busyId)} sx={{ ...touchBtn, width: { xs: "100%", sm: "auto" } }}>
            Keep
          </Button>
          <Button
            variant="contained"
            color="error"
            disabled={Boolean(busyId)}
            onClick={() => confirmAction && handleCancel(confirmAction.request, confirmAction.kind)}
            sx={{ ...touchBtn, width: { xs: "100%", sm: "auto" } }}
          >
            {confirmAction?.kind === "withdraw" ? "Withdraw request" : "Cancel match"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default TravelBuddyRequests;