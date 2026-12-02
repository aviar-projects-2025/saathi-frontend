import React from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
  Box,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

const RUST = "#C83F08";
const TEXT_PRIMARY = "#1F2937";
const TEXT_MUTED = "#6B7280";
const BG = "#FAF8F5";
const BORDER = "#E5E7EB";

export default function LegalModal({
  open,
  onClose,
  title,
  content,
  lastUpdated = "October 29, 2026",
}) {
  if (!open) return null;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      scroll="paper"
      aria-labelledby="legal-modal-title"
      PaperProps={{
        sx: {
          m: { xs: 0, sm: 3 },
          width: { xs: "100%", sm: "calc(100% - 48px)" },
          maxHeight: { xs: "100dvh", sm: "90dvh" },
          height: { xs: "100dvh", sm: "auto" },
          borderRadius: { xs: 0, sm: 2.5 },
          bgcolor: "#fff",
          overflow: "hidden",
          boxShadow: "0 24px 48px rgba(0,0,0,0.15)",
        },
      }}
    >
      {/* Header */}
      <DialogTitle
        component="div"
        sx={{
          m: 0,
          p: { xs: 1.75, sm: 2.5, md: 3 },
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 2,
          flexShrink: 0,
          borderBottom: `1px solid ${BORDER}`,
          bgcolor: "#F9FAFB",
        }}
      >
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            id="legal-modal-title"
            component="h2"
            sx={{
              fontSize: { xs: 17, sm: 20, md: 22 },
              fontWeight: 800,
              color: TEXT_PRIMARY,
              letterSpacing: -0.3,
              lineHeight: 1.3,
              overflowWrap: "anywhere",
            }}
          >
            {title}
          </Typography>
          <Typography
            sx={{ fontSize: { xs: 11, sm: 12 }, color: TEXT_MUTED, mt: 0.5 }}
          >
            Last updated: {lastUpdated}
          </Typography>
        </Box>
        <IconButton
          aria-label="Close dialog"
          onClick={onClose}
          sx={{
            flexShrink: 0,
            width: { xs: 36, sm: 40 },
            height: { xs: 36, sm: 40 },
            color: TEXT_MUTED,
            bgcolor: "#fff",
            border: `1px solid ${BORDER}`,
            "&:hover": { bgcolor: "#FFF1EB", color: RUST, borderColor: RUST },
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      {/* Content */}
      <DialogContent
        sx={{
          p: { xs: 1.5, sm: 3, md: 4 },
          bgcolor: BG,
          overflowX: "hidden",
          WebkitOverflowScrolling: "touch",
        }}
      >
        <Box
          sx={{
            maxWidth: 760,
            mx: "auto",
            bgcolor: "#fff",
            p: { xs: 2, sm: 3.5, md: 5 },
            borderRadius: { xs: 1.5, sm: 2 },
            border: `1px solid ${BORDER}`,
            boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
            boxSizing: "border-box",
            overflowWrap: "anywhere",

            "& h1": {
              fontSize: { xs: 20, sm: 24 },
              fontWeight: 800,
              color: TEXT_PRIMARY,
              lineHeight: 1.35,
              mt: 0,
              mb: 2,
            },
            "& h2": {
              fontSize: { xs: 16, sm: 18 },
              fontWeight: 700,
              color: TEXT_PRIMARY,
              lineHeight: 1.4,
              mt: { xs: 3, sm: 4 },
              mb: 1.5,
            },
            "& h3": {
              fontSize: { xs: 15, sm: 16 },
              fontWeight: 700,
              color: TEXT_PRIMARY,
              mt: 3,
              mb: 1,
            },
            "& p": {
              fontSize: { xs: 13.5, sm: 15 },
              color: "#374151",
              lineHeight: { xs: 1.65, sm: 1.75 },
              mt: 0,
              mb: 2,
            },
            "& ul, & ol": { pl: { xs: 2.5, sm: 3 }, mt: 1, mb: 2 },
            "& li": {
              fontSize: { xs: 13.5, sm: 15 },
              color: "#374151",
              lineHeight: 1.7,
              mb: 0.75,
            },
            "& strong, & b": { fontWeight: 700, color: TEXT_PRIMARY },
            "& a": {
              color: RUST,
              fontWeight: 600,
              textDecoration: "none",
              "&:hover": { textDecoration: "underline" },
            },
            "& hr": { border: 0, borderTop: `1px solid ${BORDER}`, my: 3 },

            // Tables scroll sideways on small screens
            "& table": {
              display: "block",
              width: "100%",
              overflowX: "auto",
              borderCollapse: "collapse",
              WebkitOverflowScrolling: "touch",
              mb: 2.5,
            },
            "& th, & td": {
              border: `1px solid ${BORDER}`,
              p: { xs: 1, sm: 1.5 },
              fontSize: { xs: 12, sm: 14 },
              textAlign: "left",
              color: "#374151",
              verticalAlign: "top",
            },
            "& th": { bgcolor: "#F9FAFB", fontWeight: 700 },
          }}
        >
          {content}
        </Box>
      </DialogContent>
    </Dialog>
  );
}