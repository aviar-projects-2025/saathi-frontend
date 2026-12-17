import React, { useState } from "react";
import {
  Box,
  Button,
  Chip,
  Link,
  Paper,
  Stack,
  Avatar,
  Typography,
  CssBaseline,
  ThemeProvider,
  createTheme,
} from "@mui/material";
import { useNavigate } from "react-router-dom";
/* ---------- Theme ---------- */
const colors = {
  bg: "#FAF8F4",
  navy: "#10255A",
  green: "#14653A",
  greenLight: "#DDF7E6",
  red: "#BF1E1E",
  orange: "#D4410F",
  blueTint: "#D9EEFB",
  blueText: "#0B5C8E",
  border: "#E4E1DA",
  muted: "#6B6B6B",
};

const theme = createTheme({
  palette: {
    background: { default: colors.bg },
    primary: { main: colors.navy },
    success: { main: colors.green },
    error: { main: colors.red },
  },
  typography: {
    fontFamily: '"DM Sans", system-ui, -apple-system, "Segoe UI", sans-serif',
    button: { textTransform: "none", fontWeight: 700 },
  },
  shape: { borderRadius: 8 },
});

const BTN = {
  height: { xs: 40, sm: 44, md: 46 },
  minHeight: { xs: 40, sm: 44, md: 46 },
  px: { xs: 1.5, sm: 2 },
  py: 0,
  borderRadius: 2,
  fontSize: { xs: 12.5, sm: 13.5, md: 15 },
  fontWeight: 700,
  lineHeight: 1.2,
  textAlign: "center",
  boxShadow: "none",
  width: "100%",
  minWidth: 0,
};

const gridTwo = {
  display: "grid",
  gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", sm: "repeat(2, minmax(0, 1fr))" },
  gap: { xs: 1, sm: 1.5 },
};
const gridResponsive = (cols) => ({
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: `repeat(${cols}, minmax(0, 1fr))` },
  gap: { xs: 1, sm: 1.5 },
});

const pageSx = {
  minHeight: "100vh",
  "@supports (min-height: 100dvh)": { minHeight: "100dvh" },
  width: "100%",
  boxSizing: "border-box",
  overflowX: "hidden",
  pt: { xs: 1.5, sm: 2.5, md: 4 },
  pb: {
    xs: "calc(12px + env(safe-area-inset-bottom, 0px))",
    sm: "calc(16px + env(safe-area-inset-bottom, 0px))",
    md: 4,
  },
  pl: { xs: "max(12px, env(safe-area-inset-left, 0px))", sm: 2.5, md: 4 },
  pr: { xs: "max(12px, env(safe-area-inset-right, 0px))", sm: 2.5, md: 4 },
};

/* ---------- Small helpers ---------- */
const SectionLabel = ({ children, color = colors.muted }) => (
  <Typography
    sx={{
      fontSize: { xs: 10, sm: 11 },
      fontWeight: 700,
      letterSpacing: 0.3,
      textTransform: "uppercase",
      color,
      mb: { xs: 1, sm: 1.5 },
      lineHeight: 1.4,
      overflowWrap: "anywhere",
    }}
  >
    {children}
  </Typography>
);

const cardSx = {
  p: { xs: 1.5, sm: 2, md: 2.5 },
  borderRadius: 2,
  border: `1px solid ${colors.border}`,
  bgcolor: "#fff",
  boxShadow: "none",
  minWidth: 0,
};

const bodyText = {
  fontSize: { xs: 12.5, sm: 13.5, md: 14 },
  overflowWrap: "anywhere",
  lineHeight: 1.5,
};

/* ---------- Component ---------- */
export default function TripMatched({
  data,
  onBack,
  onCall,
  onText,
  onAddRide,
  onArrived,
  onNeedHelp,
  onRate,
  onReport,
  onCancel,
}) {
  const [checkIn, setCheckIn] = useState(null); // null | "arrived" | "help"
  const navigate = useNavigate();
  const handleBack = onBack ?? (() => navigate(-1));
  const handleArrived = () => {
    setCheckIn("arrived");
    onArrived?.();
  };
  const handleHelp = () => {
    setCheckIn("help");
    onNeedHelp?.();
  };

  if (!data) {
    return (
      <Box sx={{ ...pageSx, p: { xs: 1.5, sm: 3 }, bgcolor: "#FAF8F4" }}>
        <Box sx={{ maxWidth: 860, mx: "auto" }}>
          <Typography variant="h6" sx={{ fontSize: { xs: 16, sm: 18, md: 20 } }}>
            No confirmed companion details available
          </Typography>
          <Typography sx={{ mt: 1, color: "text.secondary", fontSize: { xs: 13, sm: 14, md: 16 }, lineHeight: 1.5 }}>
            Companion details will appear here after the trip owner approves
            a Travel Buddy request.
          </Typography>
          <Button
            onClick={() => navigate("/travelbuddy")}
            sx={{ mt: 2, minHeight: { xs: 40, sm: 44 } }}
          >
            Back to Travel Buddy
          </Button>
        </Box>
      </Box>
    );
  }

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ ...pageSx, bgcolor: "background.default" }}>
        <Box
          sx={{
            width: "100%",
            maxWidth: { xs: "100%", sm: 720, md: 860 },
            mx: "auto",
          }}
        >
          {/* Back link */}
          <Link
            component="button"
            underline="none"
            onClick={handleBack}
            sx={{
              color: colors.orange,
              fontWeight: 700,
              fontSize: { xs: 12.5, sm: 14 },
              mb: { xs: 0.5, sm: 1 },
              minHeight: { xs: 40, sm: 44 },
              display: "inline-flex",
              alignItems: "center",
              textAlign: "left",
            }}
          >
            Back to Travel Buddy
          </Link>

          {/* Title row */}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={{ xs: 0.75, sm: 2 }}
            sx={{ mb: { xs: 1.5, sm: 2, md: 2.5 } }}
          >
            <Typography
              component="h1"
              sx={{
                fontSize: { xs: 17, sm: 21, md: 26 },
                fontWeight: 700,
                color: colors.navy,
                lineHeight: 1.25,
                minWidth: 0,
                overflowWrap: "anywhere",
              }}
            >
              {data.title} · {data.status}
            </Typography>
            <Chip
              label="COMPANION ACCEPTED"
              size="small"
              sx={{
                bgcolor: colors.greenLight,
                color: colors.green,
                fontWeight: 700,
                fontSize: { xs: 10, sm: 11 },
                letterSpacing: 0.3,
                flexShrink: 0,
                maxWidth: "100%",
                height: { xs: 22, sm: 24 },
              }}
            />
          </Stack>

          {/* Journey + Companion */}
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1.2fr) minmax(0, 1fr)" },
              gap: { xs: 1.25, sm: 1.75, md: 2 },
              mb: { xs: 1.25, sm: 1.75, md: 2 },
              alignItems: "stretch",
            }}
          >
            {/* Journey */}
            <Paper sx={cardSx}>
              <SectionLabel>Journey (local times)</SectionLabel>

              <Stack spacing={{ xs: 0.75, sm: 1.25 }}>
                <Typography sx={bodyText}>
                  <b>{data.legs[0].flight}</b>&nbsp;&nbsp;{data.legs[0].route}
                </Typography>
                <Typography sx={{ ...bodyText, color: colors.muted }}>
                  {data.layover}
                </Typography>
                <Typography sx={bodyText}>
                  <b>{data.legs[1].flight}</b>&nbsp;&nbsp;{data.legs[1].route}
                </Typography>
                <Typography sx={{ ...bodyText, color: colors.muted }}>
                  Total {data.total} · {data.date}
                </Typography>
              </Stack>

              <Box
                sx={{
                  mt: { xs: 1.5, sm: 2 },
                  p: { xs: 1, sm: 1.5 },
                  borderRadius: 1.5,
                  bgcolor: colors.blueTint,
                  color: colors.blueText,
                  fontSize: { xs: 11.5, sm: 12.5, md: 13 },
                  lineHeight: 1.55,
                  overflowWrap: "anywhere",
                }}
              >
                {data.pickup}{" "}
                <Link
                  component="button"
                  onClick={onAddRide}
                  sx={{
                    color: colors.blueText,
                    fontWeight: 700,
                    fontSize: { xs: 11.5, sm: 12.5, md: 13 },
                    textAlign: "left",
                    verticalAlign: "baseline",
                  }}
                >
                  Or add an airport-pickup ride
                </Link>
              </Box>
            </Paper>

            {/* Companion */}
            <Paper sx={cardSx}>
              <SectionLabel>Companion</SectionLabel>

              <Stack direction="row" spacing={{ xs: 1, sm: 1.5, md: 2 }} alignItems="center">
                <Avatar
                  sx={{
                    width: { xs: 40, sm: 50, md: 60 },
                    height: { xs: 40, sm: 50, md: 60 },
                    bgcolor: colors.greenLight,
                    color: colors.green,
                    fontWeight: 700,
                    fontSize: { xs: 13, sm: 14, md: 16 },
                    flexShrink: 0,
                  }}
                >
                  {data.companion.initials}
                </Avatar>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography sx={{ fontWeight: 700, fontSize: { xs: 13.5, sm: 15, md: 16 }, overflowWrap: "anywhere" }}>
                    {data.companion.name}
                  </Typography>
                  <Typography sx={{ fontSize: { xs: 11, sm: 12 }, color: colors.muted, overflowWrap: "anywhere" }}>
                    {data.companion.phone} · {data.companion.languages}
                  </Typography>
                </Box>
              </Stack>

              <Box sx={{ ...gridTwo, mt: { xs: 1.5, sm: 2, md: 2.5 } }}>
                <Button
                  variant="contained"
                  onClick={onCall}
                  sx={{
                    ...BTN,
                    bgcolor: colors.green,
                    "&:hover": { bgcolor: "#0F4F2D" },
                  }}
                >
                  Call
                </Button>
                <Button
                  variant="outlined"
                  onClick={onText}
                  sx={{
                    ...BTN,
                    color: colors.green,
                    borderColor: colors.green,
                    borderWidth: 2,
                    "&:hover": { borderWidth: 2, borderColor: colors.green },
                  }}
                >
                  Text
                </Button>
              </Box>

              <Typography sx={{ fontSize: { xs: 11, sm: 12 }, color: colors.muted, mt: { xs: 1, sm: 1.5 }, lineHeight: 1.5 }}>
                Contact visible only for this trip. Ends 7 days after arrival.
              </Typography>
            </Paper>
          </Box>

          {/* Arrival check-in */}
          <Paper
            sx={{
              ...cardSx,
              border: `2px solid ${colors.orange}`,
              mb: { xs: 1.25, sm: 1.75, md: 2 },
            }}
          >
            <SectionLabel color={colors.orange}>
              Arrival check-in (text sent at arrival + 1 hour)
            </SectionLabel>

            <Typography sx={{ fontSize: { xs: 13, sm: 14, md: 15 }, mb: { xs: 1, sm: 1.5 }, overflowWrap: "anywhere", lineHeight: 1.5 }}>
              {checkIn === "arrived"
                ? "Thanks — Mother arrived safely. Please leave a rating."
                : checkIn === "help"
                  ? "Help is on the way. A moderator and the family contact have been notified."
                  : "Did Mother reach her pickup safely?"}
            </Typography>

            <Box sx={{ ...gridResponsive(2), mb: { xs: 1, sm: 1.5 } }}>
              <Button
                variant="contained"
                onClick={handleArrived}
                disabled={checkIn !== null}
                sx={{
                  ...BTN,
                  bgcolor: colors.green,
                  "&:hover": { bgcolor: "#0F4F2D" },
                }}
              >
                Arrived safely
              </Button>
              <Button
                variant="contained"
                onClick={handleHelp}
                disabled={checkIn !== null}
                sx={{
                  ...BTN,
                  bgcolor: colors.red,
                  "&:hover": { bgcolor: "#9E1818" },
                }}
              >
                Need help
              </Button>
            </Box>

            <Typography sx={{ fontSize: { xs: 11, sm: 12 }, color: colors.muted, lineHeight: 1.5 }}>
              "Need help" creates an urgent moderator item and texts the family
              contact. No reply after 2 hours also escalates. After "Arrived
              safely", both sides are asked to leave a rating.
            </Typography>
          </Paper>

          {/* Footer actions */}
          <Box sx={gridResponsive(3)}>
            <Button
              variant="contained"
              onClick={onRate}
              sx={{
                ...BTN,
                bgcolor: colors.navy,
                "&:hover": { bgcolor: "#0B1A42" },
              }}
            >
              Rate {data.companion.name.split(" ")[0]}
            </Button>
            <Button
              variant="outlined"
              color="error"
              onClick={onReport}
              sx={{
                ...BTN,
                borderColor: colors.red,
                color: colors.red,
              }}
            >
              Report
            </Button>
            <Button
              variant="outlined"
              onClick={onCancel}
              sx={{
                ...BTN,
                color: "#333",
                borderColor: colors.border,
                bgcolor: "#F3F1EC",
                fontWeight: 600,
              }}
            >
              Cancel match
            </Button>
          </Box>
        </Box>
      </Box>
    </ThemeProvider>
  );
}