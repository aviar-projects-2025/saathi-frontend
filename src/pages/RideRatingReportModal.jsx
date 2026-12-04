import React, { useState, useRef, useEffect } from "react";
import {
    Dialog, DialogTitle, DialogContent, DialogActions, Button,
    Typography, Box, IconButton, TextField, Radio, RadioGroup,
    FormControlLabel, Chip,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import StarIcon from "@mui/icons-material/Star";
import StarBorderIcon from "@mui/icons-material/StarBorder";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import axios from "axios";
import Api from "../Api";
import { toast } from "react-toastify";
import ToastConfig from "../components/ToastConfig.jsx";
import ProtectedAvatar from "../components/ProtectedAvatar.jsx";
import { formatDate } from "../utils/formatDate";

// ───────────────────────────────────────────────────────────
// Responsive tokens
// xs: 0+ (small phones)   sm: 600+ (large phones / tablets)
// md: 900+ (laptops)      lg: 1200+ (desktops)
// ───────────────────────────────────────────────────────────
const FS = {
    title: { xs: "1rem", sm: "1.15rem", md: "1.25rem", lg: "1.3rem" },
    label: { xs: "0.82rem", sm: "0.9rem", md: "0.95rem", lg: "1rem" },
    name: { xs: "0.9rem", sm: "0.95rem", md: "1rem", lg: "1.05rem" },
    sub: { xs: "0.72rem", sm: "0.8rem", md: "0.85rem", lg: "0.875rem" },
    info: { xs: "0.72rem", sm: "0.8rem", md: "0.85rem", lg: "0.875rem" },
    btn: { xs: "0.8rem", sm: "0.85rem", md: "0.9rem", lg: "0.95rem" },
    chip: { xs: "0.72rem", sm: "0.8rem", md: "0.85rem", lg: "0.875rem" },
    input: { xs: "0.85rem", sm: "0.9rem", md: "0.95rem" },
    avatar: { xs: "0.9rem", sm: "1rem", md: "1.1rem" },
};
const AVATAR_SIZE = { xs: 40, sm: 46, md: 52, lg: 56 };
const STAR_SIZE = { xs: 30, sm: 36, md: 40, lg: 42 };

export default function RideRatingReportModal({
    open,
    onClose,
    ride,
    targetUser,
    onSuccess,
    onLater,
}) {
    const [view, setView] = useState("rating");
    const [rating, setRating] = useState(5);
    const [hoverRating, setHoverRating] = useState(0);
    const [selectedTags, setSelectedTags] = useState([]);
    const [comment, setComment] = useState("");
    const [reportReason, setReportReason] = useState("");
    const [reportDetails, setReportDetails] = useState("");
    const [loading, setLoading] = useState(false);

    const toasts = ToastConfig();
    const token = localStorage.getItem("token");
    const closingRef = useRef(false);

    // ───────────────────────────────────────────────────────────
    // ★ Self-rating guard — never allow rating yourself
    // ───────────────────────────────────────────────────────────
    const currentUserId = (() => {
        try {
            const u = JSON.parse(localStorage.getItem("user") || "null");
            return String(u?.id || u?._id || "");
        } catch {
            return "";
        }
    })();
    const targetUserId = String(targetUser?._id || targetUser?.id || "");
    const isSelfTarget = Boolean(currentUserId && targetUserId && currentUserId === targetUserId);

    useEffect(() => {
        if (!open || !isSelfTarget) return;
        console.warn("[RATING MODAL] refusing to rate self — closing");
        if (onLater && ride?._id) {
            try { onLater(ride._id); } catch { /* ignore */ }
        }
        onClose();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, isSelfTarget]);

    if (!ride || !targetUser || isSelfTarget) return null;

    // ───────────────────────────────────────────────────────────
    // Helpers
    // ───────────────────────────────────────────────────────────
    const resetFields = () => {
        setView("rating");
        setRating(5);
        setHoverRating(0);
        setSelectedTags([]);
        setComment("");
        setReportReason("");
        setReportDetails("");
    };

    const handleLater = () => {
        if (closingRef.current) return;
        closingRef.current = true;
        if (onLater && ride?._id) {
            try { onLater(ride._id); } catch (err) { console.warn("onLater failed:", err); }
        }
        resetFields();
        onClose();
        setTimeout(() => { closingRef.current = false; }, 300);
    };

    const submitRating = async () => {
        if (closingRef.current) return;
        closingRef.current = true;

        try {
            setLoading(true);
            await axios.post(
                `${Api}/reviews`,
                {
                    rideId: ride._id,
                    revieweeId: targetUser._id || targetUser.id,
                    rating,
                    tags: selectedTags,
                    comment,
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            toast.success("Rating submitted successfully!", toasts);
            if (onSuccess) onSuccess(ride._id);
            resetFields();
            onClose();
        } catch (error) {
            if (error?.response?.data?.message?.includes("already reviewed")) {
                toast.info("You have already rated this ride.", toasts);
                if (onSuccess) onSuccess(ride._id);
                resetFields();
                onClose();
            } else {
                toast.error(error?.response?.data?.message || "Failed to submit rating", toasts);
                closingRef.current = false;
            }
        } finally {
            setLoading(false);
        }
    };

    const submitReport = async () => {
        if (!reportReason) {
            toast.error("Please select a reason for the report", toasts);
            return;
        }
        if (closingRef.current) return;
        closingRef.current = true;

        try {
            setLoading(true);
            await axios.post(
                `${Api}/reports`,
                {
                    rideId: ride._id,
                    reportedUserId: targetUser._id || targetUser.id,
                    reason: reportReason,
                    details: reportDetails,
                },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            toast.success("Report submitted. Our team will review it.", toasts);
            if (onSuccess) onSuccess(ride._id);
            resetFields();
            onClose();
        } catch (error) {
            toast.error(error?.response?.data?.message || "Failed to submit report", toasts);
            closingRef.current = false;
        } finally {
            setLoading(false);
        }
    };

    const handleDialogClose = () => handleLater();

    // ───────────────────────────────────────────────────────────
    // Derived display values
    // ───────────────────────────────────────────────────────────
    const userInitials = `${targetUser?.firstName?.[0] || ""}${targetUser?.lastName?.[0] || ""}`.toUpperCase() || "U";
    const userName = `${targetUser?.firstName || ""} ${targetUser?.lastName || ""}`.trim() || "Community Member";
    const routeLabel = `${ride?.from?.split(",")[0] || "Origin"} to ${ride?.destination?.split(",")[0] || "Destination"}`;

    // ★ TC-11: shared MM/DD/YYYY formatter, always consistent
    const dateLabel = formatDate(ride?.startTime);

    const RATING_TAGS = ["On time", "Friendly", "Safe driving", "Clean car"];

    const toggleTag = (tag) =>
        setSelectedTags((prev) =>
            prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
        );

    const REPORT_OPTIONS = [
        "Unsafe driving or behavior",
        "Harassment or inappropriate messages",
        "Asked for more than the cost share",
        "No-show or cancelled last minute",
        "Fake profile or not who they said",
        "Other",
    ];

    // ───────────────────────────────────────────────────────────
    // Shared responsive styles
    // ───────────────────────────────────────────────────────────
    const sectionGap = { xs: 2, sm: 2.5, md: 3 };

    const titleSx = {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 1,
        pb: 1,
        px: { xs: 1.5, sm: 2.5, md: 3 },
        pt: { xs: 1.5, sm: 2, md: 2.5 },
    };

    const contentSx = {
        pb: 1,
        px: { xs: 1.5, sm: 2.5, md: 3 },
        overflowX: "hidden",
    };

    const actionsSx = {
        p: { xs: 1.5, sm: 2, md: 2.5 },
        pt: 1,
        display: "flex",
        justifyContent: "space-between",
        alignItems: { xs: "stretch", sm: "center" },
        flexDirection: { xs: "column-reverse", sm: "row" },
        flexWrap: "wrap",
        gap: 1,
        "& > :not(style)": { m: 0 },
    };

    const textFieldSx = {
        "& .MuiOutlinedInput-root": { borderRadius: 2 },
        "& .MuiInputBase-input, & .MuiInputBase-inputMultiline": {
            fontSize: FS.input,
        },
    };

    const labelSx = { fontWeight: 700, fontSize: FS.label, mb: 1 };
    const optionalSx = { fontSize: FS.sub };

    const closeBtnSx = {
        flexShrink: 0,
        p: { xs: 0.75, sm: 1 },
        "& svg": { fontSize: { xs: 20, sm: 22, md: 24 } },
    };

    const textBtnSx = {
        color: "#6B7280",
        fontWeight: 600,
        fontSize: FS.btn,
        width: { xs: "100%", sm: "auto" },
        minHeight: { xs: 40, sm: 36 },
    };

    return (
        <Dialog
            open={open}
            onClose={handleDialogClose}
            maxWidth="xs"
            fullWidth
            scroll="paper"
            PaperProps={{
                sx: {
                    borderRadius: { xs: 2, sm: 3 },
                    p: { xs: 0.5, sm: 1 },
                    maxWidth: { xs: "none", sm: 450, md: 480 },
                    width: { xs: "calc(100% - 24px)", sm: "100%" },
                    m: { xs: 1.5, sm: 3 },
                    mx: "auto",
                    maxHeight: { xs: "calc(100% - 24px)", sm: "calc(100% - 48px)" },
                    boxSizing: "border-box",
                },
            }}
        >
            {view === "rating" ? (
                <>
                    <DialogTitle component="div" sx={titleSx}>
                        <Typography variant="h6" component="h2" sx={{ fontWeight: 800, color: "#1A2B4C", fontSize: FS.title }}>
                            Rate your ride
                        </Typography>
                        <IconButton onClick={handleLater} size="small" aria-label="Close" sx={closeBtnSx}>
                            <CloseIcon />
                        </IconButton>
                    </DialogTitle>

                    <DialogContent sx={contentSx}>
                        {/* User header */}
                        <Box
                            sx={{
                                display: "flex",
                                flexDirection: "row",
                                alignItems: "center",
                                gap: { xs: 1.5, sm: 2 },
                                mb: sectionGap,
                                minWidth: 0,
                            }}
                        >
                            <ProtectedAvatar
                                src={targetUser?.profileImageUrl}
                                sx={{
                                    bgcolor: "#E3F2FD",
                                    color: "#1565C0",
                                    fontWeight: 700,
                                    width: AVATAR_SIZE,
                                    height: AVATAR_SIZE,
                                    fontSize: FS.avatar,
                                    flexShrink: 0,
                                }}
                            >
                                {userInitials}
                            </ProtectedAvatar>
                            <Box sx={{ minWidth: 0, flex: 1 }}>
                                <Typography sx={{ fontWeight: 700, fontSize: FS.name, overflowWrap: "anywhere" }}>
                                    {userName}
                                </Typography>
                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    sx={{ fontSize: FS.sub, overflowWrap: "anywhere" }}
                                >
                                    {routeLabel}
                                    {dateLabel ? ` • ${dateLabel}` : ""}
                                </Typography>
                            </Box>
                        </Box>

                        {/* Stars */}
                        <Typography sx={labelSx}>Overall</Typography>
                        <Box
                            sx={{
                                display: "flex",
                                flexWrap: "nowrap",
                                justifyContent: { xs: "center", sm: "flex-start" },
                                gap: { xs: 0.25, sm: 0.5 },
                                mb: sectionGap,
                            }}
                        >
                            {[1, 2, 3, 4, 5].map((star) => (
                                <IconButton
                                    key={star}
                                    onClick={() => setRating(star)}
                                    onMouseEnter={() => setHoverRating(star)}
                                    onMouseLeave={() => setHoverRating(0)}
                                    aria-label={`${star} star${star > 1 ? "s" : ""}`}
                                    sx={{ p: { xs: 0.25, sm: 0.5 } }}
                                >
                                    {star <= (hoverRating || rating) ? (
                                        <StarIcon sx={{ color: "#FFB300", fontSize: STAR_SIZE }} />
                                    ) : (
                                        <StarBorderIcon sx={{ color: "#D1D5DB", fontSize: STAR_SIZE }} />
                                    )}
                                </IconButton>
                            ))}
                        </Box>

                        {/* Tags */}
                        <Typography sx={labelSx}>
                            What went well{" "}
                            <Typography component="span" variant="body2" color="text.secondary" sx={optionalSx}>
                                (optional)
                            </Typography>
                        </Typography>
                        <Box sx={{ display: "flex", flexWrap: "wrap", gap: { xs: 0.75, sm: 1 }, mb: sectionGap }}>
                            {RATING_TAGS.map((tag) => {
                                const isSelected = selectedTags.includes(tag);
                                return (
                                    <Chip
                                        key={tag}
                                        label={tag}
                                        onClick={() => toggleTag(tag)}
                                        sx={{
                                            bgcolor: isSelected ? "#C83F08" : "#fff",
                                            color: isSelected ? "#fff" : "#333",
                                            border: isSelected ? "1px solid #C83F08" : "1px solid #D1D5DB",
                                            fontWeight: 600,
                                            fontSize: FS.chip,
                                            height: { xs: 30, sm: 32, md: 34 },
                                            "&:hover": { bgcolor: isSelected ? "#A93205" : "#F3F4F6" },
                                        }}
                                    />
                                );
                            })}
                        </Box>

                        {/* Comment */}
                        <Typography sx={labelSx}>
                            Comment{" "}
                            <Typography component="span" variant="body2" color="text.secondary" sx={optionalSx}>
                                (optional, public on their Trust Profile)
                            </Typography>
                        </Typography>
                        <TextField
                            fullWidth
                            multiline
                            minRows={3}
                            maxRows={6}
                            placeholder="Write a comment..."
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            sx={{ mb: sectionGap, ...textFieldSx }}
                        />

                        {/* Info box */}
                        <Box
                            sx={{
                                bgcolor: "#E3F2FD",
                                p: { xs: 1, sm: 1.5 },
                                borderRadius: 2,
                                display: "flex",
                                alignItems: "flex-start",
                                gap: 1,
                            }}
                        >
                            <InfoOutlinedIcon sx={{ color: "#1565C0", fontSize: { xs: 18, sm: 20 }, mt: 0.2, flexShrink: 0 }} />
                            <Typography sx={{ fontSize: FS.info, color: "#1565C0", lineHeight: 1.4 }}>
                                You can rate for 48 hours after the ride. Ratings can't be edited after you submit. Had a problem? Use Report instead.
                            </Typography>
                        </Box>
                    </DialogContent>

                    <DialogActions sx={actionsSx}>
                        <Button onClick={() => setView("report")} variant="text" sx={textBtnSx}>
                            Report instead
                        </Button>

                        <Box
                            sx={{
                                display: "flex",
                                flexDirection: "row",
                                gap: 1,
                                width: { xs: "100%", sm: "auto" },
                            }}
                        >
                            <Button
                                onClick={handleLater}
                                variant="outlined"
                                sx={{
                                    flex: { xs: 1, sm: "none" },
                                    borderColor: "#D1D5DB",
                                    color: "#374151",
                                    fontWeight: 700,
                                    fontSize: FS.btn,
                                    py: { xs: 0.9, sm: 1 },
                                    px: { xs: 1, sm: 2 },
                                    borderRadius: 2,
                                    whiteSpace: "nowrap",
                                    "&:hover": { bgcolor: "#F3F4F6" },
                                }}
                            >
                                Maybe later
                            </Button>

                            <Button
                                onClick={submitRating}
                                disabled={loading}
                                variant="contained"
                                sx={{
                                    flex: { xs: 1, sm: "none" },
                                    bgcolor: "#C83F08",
                                    color: "#fff",
                                    fontWeight: 700,
                                    fontSize: FS.btn,
                                    py: { xs: 0.9, sm: 1 },
                                    px: { xs: 1, sm: 2.5 },
                                    borderRadius: 2,
                                    whiteSpace: "nowrap",
                                    "&:hover": { bgcolor: "#A93205" },
                                }}
                            >
                                {loading ? "Submitting..." : "Submit"}
                            </Button>
                        </Box>
                    </DialogActions>
                </>
            ) : (
                <>
                    <DialogTitle component="div" sx={titleSx}>
                        <Typography
                            variant="h6"
                            component="h2"
                            sx={{ fontWeight: 800, color: "#1A2B4C", fontSize: FS.title, overflowWrap: "anywhere" }}
                        >
                            Report {userName.split(" ")[0]}
                        </Typography>
                        <IconButton onClick={handleLater} size="small" aria-label="Close" sx={closeBtnSx}>
                            <CloseIcon />
                        </IconButton>
                    </DialogTitle>

                    <DialogContent sx={contentSx}>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontSize: FS.sub }}>
                            Reports are private. The member is not told who reported them.
                        </Typography>

                        <RadioGroup value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                            {REPORT_OPTIONS.map((option) => {
                                const active = reportReason === option;
                                return (
                                    <Box
                                        key={option}
                                        sx={{
                                            border: active ? "2px solid #C83F08" : "1px solid #E5E7EB",
                                            bgcolor: active ? "#FFF3E0" : "#fff",
                                            borderRadius: 2,
                                            mb: 1,
                                            px: { xs: 0.5, sm: 1 },
                                            // keep box size stable when border width changes
                                            m: 0,
                                            marginBottom: 1,
                                        }}
                                    >
                                        <FormControlLabel
                                            value={option}
                                            control={
                                                <Radio
                                                    size="small"
                                                    sx={{ color: "#C83F08", "&.Mui-checked": { color: "#C83F08" } }}
                                                />
                                            }
                                            label={
                                                <Typography sx={{ fontWeight: active ? 700 : 500, fontSize: FS.label }}>
                                                    {option}
                                                </Typography>
                                            }
                                            sx={{
                                                width: "100%",
                                                m: 0,
                                                py: { xs: 0.25, sm: 0.5 },
                                                alignItems: "center",
                                            }}
                                        />
                                    </Box>
                                );
                            })}
                        </RadioGroup>

                        <Typography sx={{ ...labelSx, mt: 2 }}>
                            Details{" "}
                            <Typography component="span" variant="body2" color="text.secondary" sx={optionalSx}>
                                (optional)
                            </Typography>
                        </Typography>
                        <TextField
                            fullWidth
                            multiline
                            minRows={3}
                            maxRows={6}
                            placeholder="Tell us what happened."
                            value={reportDetails}
                            onChange={(e) => setReportDetails(e.target.value)}
                            sx={{ mb: 2, ...textFieldSx }}
                        />

                        <Box sx={{ bgcolor: "#FEF3C7", p: { xs: 1, sm: 1.5 }, borderRadius: 2 }}>
                            <Typography sx={{ fontSize: FS.info, color: "#92400E", lineHeight: 1.4 }}>
                                If you are in danger, call 911. After 3 reports from different members the account is suspended automatically and a moderator reviews it within 24 hours.
                            </Typography>
                        </Box>
                    </DialogContent>

                    <DialogActions sx={actionsSx}>
                        <Button onClick={() => setView("rating")} variant="text" sx={textBtnSx}>
                            Back to rating
                        </Button>
                        <Button
                            onClick={submitReport}
                            disabled={loading || !reportReason}
                            variant="contained"
                            sx={{
                                flex: { xs: "none", sm: 1 },
                                width: { xs: "100%", sm: "auto" },
                                bgcolor: "#D32F2F",
                                color: "#fff",
                                fontWeight: 700,
                                fontSize: FS.btn,
                                py: { xs: 0.9, sm: 1 },
                                borderRadius: 2,
                                "&:hover": { bgcolor: "#B71C1C" },
                                "&.Mui-disabled": { bgcolor: "#E5E7EB", color: "#9CA3AF" },
                            }}
                        >
                            {loading ? "Submitting..." : "Submit report"}
                        </Button>
                    </DialogActions>
                </>
            )}
        </Dialog>
    );
}