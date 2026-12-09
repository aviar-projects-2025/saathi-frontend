import React, { useState, useRef, useEffect } from "react";
import {
    Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Box,
    IconButton, TextField, Radio, RadioGroup, FormControlLabel, Chip, useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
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

const RATING_TAGS = ["On time", "Friendly", "Safe driving", "Clean car"];
const REPORT_OPTIONS = [
    "Unsafe driving or behavior",
    "Harassment or inappropriate messages",
    "Asked for more than the cost share",
    "No-show or cancelled last minute",
    "Fake profile or not who they said",
    "Other",
];

// Fluid sizes: scale smoothly from 320px phones to desktop
const FS = {
    title: "clamp(0.95rem, 0.88rem + 0.3vw, 1.1rem)",
    body: "clamp(0.8rem, 0.77rem + 0.15vw, 0.875rem)",
    sub: "clamp(0.7rem, 0.68rem + 0.12vw, 0.8rem)",
};
const PX = { xs: 2, sm: 3 };
const AVATAR = { xs: 36, sm: 40, md: 44 };

const titleSx = {
    display: "flex", justifyContent: "space-between", alignItems: "center",
    gap: 1, px: PX, pt: { xs: 1.5, sm: 2.5 }, pb: 1,
};
const headingSx = {
    fontWeight: 800, color: "#1A2B4C", fontSize: FS.title,
    minWidth: 0, overflowWrap: "anywhere",
};
const contentSx = { px: PX, pb: 2, overflowX: "hidden", overscrollBehavior: "contain" };
const actionsSx = {
    display: "flex",
    flexDirection: { xs: "column-reverse", sm: "row" },
    justifyContent: "space-between",
    alignItems: { xs: "stretch", sm: "center" },
    gap: 1,
    px: PX,
    pt: 1.5,
    pb: { xs: "calc(12px + env(safe-area-inset-bottom, 0px))", sm: 2.5 },
    borderTop: "1px solid #F3F4F6",
};
const btnSx = {
    minWidth: 0,
    minHeight: { xs: 34, sm: 30, md: 32 },
    px: { xs: 1.25, sm: 1.5 },
    py: 0.25,
    fontSize: { xs: "0.72rem", sm: "0.75rem", md: "0.8rem" },
    fontWeight: 700,
    borderRadius: 1.5,
    textTransform: "none",
    whiteSpace: "nowrap",
};
const textBtnSx = { ...btnSx, color: "#6B7280", fontWeight: 600 };
const labelSx = { fontWeight: 700, fontSize: FS.body, mb: 1 };
const fieldSx = {
    "& .MuiOutlinedInput-root": { borderRadius: 2 },
    // 16px on phones stops iOS from zooming in on focus
    "& .MuiInputBase-input": { fontSize: { xs: "16px", sm: "0.85rem" } },
};

const Optional = ({ children = "(optional)" }) => (
    <Box component="span" sx={{ fontSize: FS.sub, fontWeight: 400, color: "text.secondary" }}>
        {children}
    </Box>
);

export default function RideRatingReportModal({ open, onClose, ride, targetUser, onSuccess, onLater }) {
    const [view, setView] = useState("rating");
    const [rating, setRating] = useState(5);
    const [hoverRating, setHoverRating] = useState(0);
    const [selectedTags, setSelectedTags] = useState([]);
    const [comment, setComment] = useState("");
    const [reportReason, setReportReason] = useState("");
    const [reportDetails, setReportDetails] = useState("");
    const [loading, setLoading] = useState(false);

    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
    const toasts = ToastConfig();
    const closingRef = useRef(false);

    // Self-rating guard: never allow rating yourself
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

    // Unlock the buttons each time the modal opens
    useEffect(() => {
        if (open) closingRef.current = false;
    }, [open, ride?._id]);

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

    const resetFields = () => {
        setView("rating");
        setRating(5);
        setHoverRating(0);
        setSelectedTags([]);
        setComment("");
        setReportReason("");
        setReportDetails("");
    };

    const finish = (callback) => {
        if (callback) {
            try { callback(ride._id); } catch (err) { console.warn("callback failed:", err); }
        }
        resetFields();
        onClose();
    };

    const handleLater = () => {
        if (closingRef.current) return;
        closingRef.current = true;
        finish(onLater);
    };

    const post = (path, body) =>
        axios.post(`${Api}${path}`, body, {
            headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });

    const submitRating = async () => {
        if (closingRef.current) return;
        closingRef.current = true;
        try {
            setLoading(true);
            await post("/reviews", {
                rideId: ride._id,
                revieweeId: targetUser._id || targetUser.id,
                rating,
                tags: selectedTags,
                comment,
            });
            toast.success("Rating submitted successfully!", toasts);
            finish(onSuccess);
        } catch (error) {
            const message = error?.response?.data?.message;
            if (message?.includes("already reviewed")) {
                toast.info("You have already rated this ride.", toasts);
                finish(onSuccess);
            } else {
                toast.error(message || "Failed to submit rating", toasts);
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
            await post("/reports", {
                rideId: ride._id,
                reportedUserId: targetUser._id || targetUser.id,
                reason: reportReason,
                details: reportDetails,
            });
            toast.success("Report submitted. Our team will review it.", toasts);
            finish(onSuccess);
        } catch (error) {
            toast.error(error?.response?.data?.message || "Failed to submit report", toasts);
            closingRef.current = false;
        } finally {
            setLoading(false);
        }
    };

    const userInitials =
        `${targetUser.firstName?.[0] || ""}${targetUser.lastName?.[0] || ""}`.toUpperCase() || "U";
    const userName =
        `${targetUser.firstName || ""} ${targetUser.lastName || ""}`.trim() || "Community Member";
    const routeLabel = `${ride.from?.split(",")[0] || "Origin"} to ${ride.destination?.split(",")[0] || "Destination"}`;
    const dateLabel = formatDate(ride.startTime);
    const isRating = view === "rating";

    const toggleTag = (tag) =>
        setSelectedTags((prev) =>
            prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
        );

    return (
        <Dialog
            open={open}
            onClose={handleLater}
            // fullWidth
            maxWidth={false}
            scroll="paper"
            sx={{ "& .MuiDialog-container": { alignItems: { xs: "flex-end", sm: "center" } } }}
            PaperProps={{
                sx: {
                    // Bottom sheet on phones, centered card on larger screens
                    m: { xs: 0, sm: 3 },
                    width: "100%",
                    maxWidth: { xs: "100%", sm: 360, md: 500 },
                    maxHeight: { xs: "92%", sm: "calc(100% - 48px)" },
                    borderRadius: { xs: "20px 20px 0 0", sm: 3 },
                },
            }}
        >
            <DialogTitle component="div" sx={titleSx}>
                <Typography component="h2" sx={headingSx}>
                    {isRating ? "Rate your ride" : `Report ${userName.split(" ")[0]}`}
                </Typography>
                <IconButton onClick={handleLater} aria-label="Close" sx={{ flexShrink: 0, mr: -1 }}>
                    <CloseIcon fontSize="small" />
                </IconButton>
            </DialogTitle>

            {isRating ? (
                <>
                    <DialogContent key="rating" sx={contentSx}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 2.5 }}>
                            <ProtectedAvatar
                                src={targetUser.profileImageUrl}
                                sx={{
                                    width: AVATAR, height: AVATAR, flexShrink: 0,
                                    bgcolor: "#E3F2FD", color: "#1565C0", fontWeight: 700,
                                }}
                            >
                                {userInitials}
                            </ProtectedAvatar>
                            <Box sx={{ minWidth: 0, overflowWrap: "anywhere" }}>
                                <Typography sx={{ fontWeight: 700, fontSize: FS.body }}>{userName}</Typography>
                                <Typography color="text.secondary" sx={{ fontSize: FS.sub }}>
                                    {routeLabel}
                                    {dateLabel ? ` • ${dateLabel}` : ""}
                                </Typography>
                            </Box>
                        </Box>

                        <Typography sx={labelSx}>Overall</Typography>
                        <Box sx={{ display: "flex", justifyContent: { xs: "center", sm: "flex-start" }, mb: 2.5 }}>
                            {[1, 2, 3, 4, 5].map((star) => {
                                const filled = star <= (hoverRating || rating);
                                const Icon = filled ? StarIcon : StarBorderIcon;
                                return (
                                    <IconButton
                                        key={star}
                                        onClick={() => setRating(star)}
                                        onMouseEnter={() => !isMobile && setHoverRating(star)}
                                        onMouseLeave={() => setHoverRating(0)}
                                        aria-label={`${star} star${star > 1 ? "s" : ""}`}
                                        aria-pressed={rating === star}
                                        sx={{ p: "clamp(3px, 1vw, 4px)" }}
                                    >
                                        <Icon sx={{
                                            color: filled ? "#FFB300" : "#D1D5DB",
                                            fontSize: "clamp(28px, 8vw, 34px)",
                                        }} />
                                    </IconButton>
                                );
                            })}
                        </Box>

                        <Typography sx={labelSx}>What went well <Optional /></Typography>
                        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 2.5 }}>
                            {RATING_TAGS.map((tag) => {
                                const selected = selectedTags.includes(tag);
                                return (
                                    <Chip
                                        key={tag}
                                        label={tag}
                                        onClick={() => toggleTag(tag)}
                                        aria-pressed={selected}
                                        sx={{
                                            height: { xs: 30, sm: 28 },
                                            borderRadius: 5,
                                            fontSize: FS.sub,
                                            fontWeight: 600,
                                            bgcolor: selected ? "#C83F08" : "#fff",
                                            color: selected ? "#fff" : "#333",
                                            border: `1px solid ${selected ? "#C83F08" : "#D1D5DB"}`,
                                            "&:hover": { bgcolor: selected ? "#A93205" : "#F3F4F6" },
                                        }}
                                    />
                                );
                            })}
                        </Box>

                        <Typography sx={labelSx}>
                            Comment <Optional>(optional, public on their Trust Profile)</Optional>
                        </Typography>
                        <TextField
                            fullWidth
                            multiline
                            minRows={isMobile ? 2 : 3}
                            maxRows={6}
                            placeholder="Write a comment..."
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            sx={{ ...fieldSx, mb: 2 }}
                        />

                        <Box sx={{ display: "flex", gap: 1, p: 1.5, borderRadius: 2, bgcolor: "#E3F2FD", color: "#1565C0" }}>
                            <InfoOutlinedIcon sx={{ fontSize: 17, flexShrink: 0 }} />
                            <Typography sx={{ fontSize: FS.sub, lineHeight: 1.45 }}>
                                You can rate for 48 hours after the ride. Ratings can't be edited after you submit.
                                Had a problem? Use Report instead.
                            </Typography>
                        </Box>
                    </DialogContent>

                    <DialogActions disableSpacing sx={actionsSx}>
                        <Button onClick={() => setView("report")} disabled={loading} sx={textBtnSx}>
                            Report instead
                        </Button>
                        <Box sx={{ display: "flex", gap: 1 }}>
                            <Button
                                onClick={handleLater}
                                disabled={loading}
                                variant="outlined"
                                sx={{ ...btnSx, flex: { xs: 1, sm: "none" }, color: "#374151", borderColor: "#D1D5DB" }}
                            >
                                Maybe later
                            </Button>
                            <Button
                                onClick={submitRating}
                                disabled={loading}
                                variant="contained"
                                sx={{ ...btnSx, flex: { xs: 1, sm: "none" }, bgcolor: "#C83F08", "&:hover": { bgcolor: "#A93205" } }}
                            >
                                {loading ? "Submitting..." : "Submit"}
                            </Button>
                        </Box>
                    </DialogActions>
                </>
            ) : (
                <>
                    <DialogContent key="report" sx={contentSx}>
                        <Typography color="text.secondary" sx={{ fontSize: FS.sub, mb: 2 }}>
                            Reports are private. The member is not told who reported them.
                        </Typography>

                        <RadioGroup value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                            {REPORT_OPTIONS.map((option) => {
                                const active = reportReason === option;
                                return (
                                    <FormControlLabel
                                        key={option}
                                        value={option}
                                        control={<Radio size="small" sx={{ color: "#C83F08", "&.Mui-checked": { color: "#C83F08" } }} />}
                                        label={<Typography sx={{ fontSize: FS.body, fontWeight: active ? 700 : 500 }}>{option}</Typography>}
                                        sx={{
                                            m: 0, mb: 1, px: 0.5, minHeight: { xs: 38, sm: 36 }, borderRadius: 2,
                                            border: `1px solid ${active ? "#C83F08" : "#E5E7EB"}`,
                                            // inset shadow thickens the border without shifting layout
                                            boxShadow: active ? "inset 0 0 0 1px #C83F08" : "none",
                                            bgcolor: active ? "#FFF3E0" : "#fff",
                                        }}
                                    />
                                );
                            })}
                        </RadioGroup>

                        <Typography sx={{ ...labelSx, mt: 1 }}>Details <Optional /></Typography>
                        <TextField
                            fullWidth
                            multiline
                            minRows={3}
                            maxRows={6}
                            placeholder="Tell us what happened."
                            value={reportDetails}
                            onChange={(e) => setReportDetails(e.target.value)}
                            sx={{ ...fieldSx, mb: 2 }}
                        />

                        <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: "#FEF3C7", color: "#92400E" }}>
                            <Typography sx={{ fontSize: FS.sub, lineHeight: 1.45 }}>
                                If you are in danger, call 911. After 3 reports from different members the account is
                                suspended automatically and a moderator reviews it within 24 hours.
                            </Typography>
                        </Box>
                    </DialogContent>

                    <DialogActions disableSpacing sx={actionsSx}>
                        <Button onClick={() => setView("rating")} disabled={loading} sx={textBtnSx}>
                            Back to rating
                        </Button>
                        <Button
                            onClick={submitReport}
                            disabled={loading || !reportReason}
                            variant="contained"
                            sx={{
                                ...btnSx,
                                bgcolor: "#D32F2F",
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