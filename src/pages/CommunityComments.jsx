import React, { useEffect, useState, useRef } from "react";
import {
  Box,
  Typography,
  useMediaQuery,
  useTheme,
  Stack,
  Divider,
  TextField,
  Menu,
  MenuItem,
  ListItemIcon,
  CircularProgress,
  IconButton,
} from "@mui/material";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import SendIcon from "@mui/icons-material/Send";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import Api from "../Api";
import axios from "axios";
import moment from "moment/moment";
import ThumbUpAltOutlinedIcon from "@mui/icons-material/ThumbUpAltOutlined";
import ThumbUpAltIcon from "@mui/icons-material/ThumbUpAlt";
import { toast } from "react-toastify"; // remove if you use a different toast lib
import ToastConfig from "../components/ToastConfig";
import ProfileModal from "./Avatar";
import ProtectedAvatar from "../components/ProtectedAvatar";

/* ════════════════════════════════════════════════════════════
   CONTENT FILTER (profanity / email / phone)
   Lives in this same file – no separate config file needed.
   ════════════════════════════════════════════════════════════ */
const FILTER_SETTINGS = {
  profanity: true,
  email: false, // true = remove email addresses
  phoneNumber: false, // true = remove phone numbers (10+ digits)
};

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

// 1. ESCAPE REGEX SPECIAL CHARACTERS
const escapeRegex = (word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// 2. NORMALIZE TEXT FOR OBFUSCATION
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

// computed once instead of on every call
const NORMALIZED_BAD_WORDS = new Set(
  BAD_WORDS.map((word) => normalizeProfanityText(word))
);

// 3. PROFANITY FILTER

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
  return value.replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "");
};

// 5. PHONE NUMBER FILTER
const sanitizePhoneNumber = (value = "") => {
  if (!value) return "";

  return value.replace(/(?<!\d)(?:\+?\d[\s().-]*){10,}(?!\d)/g, (match) => {
    const digits = match.replace(/\D/g, "");
    return digits.length >= 10 ? "" : match;
  });
};

// 6. COMBINED SANITIZATION
const sanitizeNotes = (value = "") => {
  if (!value) return "";

  let sanitized = value;

  if (FILTER_SETTINGS.profanity) sanitized = sanitizeProfanity(sanitized);
  if (FILTER_SETTINGS.email) sanitized = sanitizeEmail(sanitized);
  if (FILTER_SETTINGS.phoneNumber) sanitized = sanitizePhoneNumber(sanitized);

  return sanitized.trim();
};

// 7. LIVE (AS-YOU-TYPE) SANITIZATION
// A bad word is erased as soon as the user finishes it (types a space,
// punctuation or Enter after it). It does NOT trim, so the user can still
// type spaces normally. The full sanitizeNotes() still runs on submit.
const sanitizeProfanityLive = (value = "") => {
  if (!value) return "";

  let sanitized = value;

  BAD_WORDS.forEach((word) => {
    if (!word) return;
    const regex = new RegExp(
      `(?<![a-z0-9])${escapeRegex(word)}(?=[^a-z0-9])`,
      "gi"
    );
    sanitized = sanitized.replace(regex, "");
  });

  // obfuscated words (s3x, f*ck style), only once the word is finished
  sanitized = sanitized.replace(
    /[a-z0-9@!|$]+(?:[._-]?[a-z0-9@!|$]+)*/gi,
    (word, offset, str) => {
      const isFinished = offset + word.length < str.length;
      if (!isFinished) return word;
      return NORMALIZED_BAD_WORDS.has(normalizeProfanityText(word)) ? "" : word;
    }
  );

  return sanitized.replace(/[ \t]{2,}/g, " ");
};

const sanitizeLive = (value = "") => {
  if (!value) return "";

  let sanitized = value;

  if (FILTER_SETTINGS.profanity) sanitized = sanitizeProfanityLive(sanitized);
  if (FILTER_SETTINGS.email) sanitized = sanitizeEmail(sanitized);
  if (FILTER_SETTINGS.phoneNumber) sanitized = sanitizePhoneNumber(sanitized);

  return sanitized;
};

/* ── defined OUTSIDE so React never remounts it on re-render ── */
const CommentInput = ({ value, onChange, onSend, placeholder, loading }) => (
  <Box
    sx={{
      display: "flex",
      alignItems: "center",
      gap: { xs: 0.5, sm: 1 },
    }}
  >
    <TextField
      fullWidth
      multiline
      minRows={1}
      maxRows={4}
      size="small"
      value={value}
      onChange={(e) => {
        const sanitizedValue = sanitizeLive(e.target.value);

        onChange({
          ...e,
          target: {
            ...e.target,
            value: sanitizedValue,
          },
        });
      }}
      placeholder={placeholder}
      disabled={loading}
      variant="outlined"
      sx={{
        "& .MuiOutlinedInput-root": {
          borderRadius: 3,
          fontSize: { xs: "0.72rem", sm: "0.78rem", md: "0.82rem" },
          py: 0.3,
          px: 0.5,
        },
        "& .MuiOutlinedInput-input": {
          py: 0.6,
        },
      }}
    />

    <IconButton
      size="small"
      onClick={onSend}
      disabled={loading || !value.trim()}
      color="primary"
      sx={{
        p: { xs: 0.5, sm: 0.75 },
        flexShrink: 0,
        "&.Mui-disabled": {
          color: "#9E9E9E",
          opacity: 0.6,
        },
      }}
    >
      {loading ? (
        <CircularProgress size={18} thickness={5} />
      ) : (
        <SendIcon
          sx={{
            fontSize: { xs: "0.9rem", sm: "1rem", md: "1.1rem" },
          }}
        />
      )}
    </IconButton>
  </Box>
);

/* ── inline edit box for a comment/reply, also defined OUTSIDE ── */
const EditCommentInput = ({ value, onChange, onSave, onCancel, load }) => (
  <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
    <TextField
      fullWidth
      multiline
      minRows={1}
      maxRows={4}
      size="small"
      autoFocus
      disabled={load}
      value={value}
      onChange={onChange}
      variant="outlined"
      sx={{
        "& .MuiOutlinedInput-root": {
          borderRadius: 2.5,
          fontSize: { xs: "0.72rem", sm: "0.78rem", md: "0.82rem" },
        },
      }}
    />
    <IconButton
      size="small"
      color="primary"
      onClick={onSave}
      disabled={load || !value.trim()}
    >
      {load ? (
        <CircularProgress size={16} thickness={5} />
      ) : (
        <CheckIcon sx={{ fontSize: "1rem" }} />
      )}
    </IconButton>
    <IconButton size="small" onClick={onCancel} disabled={load}>
      <CloseIcon sx={{ fontSize: "1rem" }} />
    </IconButton>
  </Box>
);

const CommunityComments = ({ post, user, onCommentsChanged }) => {
  const currentUser = JSON.parse(localStorage.getItem("user"));
  const [comment, setComment] = useState("");
  const theme = useTheme();
  const [commentsFetched, setCommentsFetched] = useState([]);

  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState("");
  const [isReply, setIsReply] = useState(null);
  const [visibleReplies, setVisibleReplies] = useState({});
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const SAFFRON = "#E8650A";

  const toasts = ToastConfig();

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);

  const avatarSize = isMobile ? 30 : 35;
  const avatarFontSize = isMobile ? "0.6rem" : "1.1rem";

  const [menuAnchor, setMenuAnchor] = useState(null);
  const [menuComment, setMenuComment] = useState(null);

  // inline editing state
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editText, setEditText] = useState("");

  /* ── separate loading state per action ── */
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // instant double-click guard (state updates are async, a ref is not)
  const lockRef = useRef({});

  useEffect(() => {
    getComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post]);

  const getComments = async () => {
    try {
      const res = await axios.get(
        Api + `/community/comments/${post?._id}/${user.id}`
      );
      const list = res.data.data.comments;

      setCommentsFetched(list);
      onCommentsChanged?.(list.length);
    } catch (error) {
      console.log(error.message);
    } finally {
      setLoading(false);
    }
  };

  // runs fn only once at a time per key, and drives the loading state
  const runOnce = async (key, setter, fn) => {
    if (lockRef.current[key]) return;
    lockRef.current[key] = true;
    setter(true);
    try {
      await fn();
    } finally {
      lockRef.current[key] = false;
      setter(false);
    }
  };

  // sanitizes text; returns null (and shows a toast) if nothing is left
  const cleanOrReject = (text) => {
    const cleaned = sanitizeNotes(text);
    if (!cleaned) {
      toast.error("Your message contains words that are not allowed.", toasts);
      return null;
    }
    return cleaned;
  };

  /* ── CREATE COMMENT ── */
  const sendComment = (postId) => {
    if (!comment.trim()) return;
    const cleaned = cleanOrReject(comment);
    if (!cleaned) return;

    return runOnce("comment", setCommentSubmitting, async () => {
      try {
        await axios.post(Api + `/community/comments/${postId}/${user.id}`, {
          comment: cleaned,
        });
        setComment("");
        await getComments();
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Failed to post comment",
          toasts
        );
      }
    });
  };

  /* ── CREATE REPLY ── */
  const replySend = (postId, parentId) => {
    if (!reply.trim()) return;
    const cleaned = cleanOrReject(reply);
    if (!cleaned) return;

    return runOnce("reply", setReplySubmitting, async () => {
      try {
        await axios.post(
          Api + `/community/comments/${postId}/reply/${parentId}/${user.id}`,
          { reply: cleaned }
        );
        setReply("");
        setIsReply(null);
        await getComments();
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Failed to post reply",
          toasts
        );
      }
    });
  };

  const toggleReplies = (commentId) => {
    setVisibleReplies((prev) => ({ ...prev, [commentId]: !prev[commentId] }));
  };

  const likeComment = async (commentId) => {
    try {
      const res = await axios.post(
        `${Api}/community/likes/comment/${commentId}/${user.id}`
      );

      setCommentsFetched((prev) =>
        prev.map((item) =>
          item._id === commentId
            ? {
              ...item,
              likes: res.data.likes,
              likedByCurrentUser: res.data.liked,
            }
            : item
        )
      );
    } catch (error) {
      console.log(error.message);
    }
  };

  /* ── three-dot menu handlers ── */
  const handleMenuOpen = (event, commentItem) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
    setMenuComment(commentItem);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setMenuComment(null);
  };

  /* ── edit handlers (used for both comments and replies) ── */
  const handleEditClick = () => {
    if (!menuComment) return;
    setEditingCommentId(menuComment._id);
    setEditText(menuComment.comment);
    handleMenuClose();
  };

  const handleEditCancel = () => {
    if (editSubmitting) return;
    setEditingCommentId(null);
    setEditText("");
  };

  /* ── EDIT COMMENT / EDIT REPLY ── */
  const handleEditSave = (commentId) => {
    if (!editText.trim()) return;
    const cleaned = cleanOrReject(editText);
    if (!cleaned) return;

    return runOnce("edit", setEditSubmitting, async () => {
      try {
        await axios.patch(`${Api}/community/comments/${commentId}/${user.id}`, {
          comment: cleaned,
        });
        toast.success("Comment Updated", toasts);
        setEditingCommentId(null);
        setEditText("");
        await getComments();
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Failed to update comment",
          toasts
        );
      }
    });
  };

  const handleDeleteClick = () => {
    if (!menuComment) return;
    const target = menuComment;
    return runOnce("delete", setDeleteLoading, async () => {
      try {
        await axios.delete(`${Api}/community/comments/${target._id}/${user.id}`);
        toast.success("Comment deleted", toasts);
        handleMenuClose();
        setReply("");
        setIsReply(null);
        await getComments();
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Failed to delete comment",
          toasts
        );
      }
    });
  };

  const parentComments = commentsFetched.filter(
    (c) => c.parentCommentId === null
  );
  const getReplies = (parentId, replyItem) =>
    commentsFetched.filter(
      (c) =>
        c.parentCommentId === parentId && c.parentCommentId !== replyItem?._id
    );

  /* ── reusable renderer for a comment/reply bubble, with menu + edit ── */

  const renderCommentBody = (item, isChild = false) => {
    const isOwner = item.userId?._id === user.id;
    const isEditing = editingCommentId === item._id;

    return (
      <Box
        sx={{
          bgcolor: "#F7F7F7",
          borderRadius: 2.5,
          px: {
            xs: isChild ? 0.9 : 1,
            sm: isChild ? 1.1 : 1.25,
          },
          py: {
            xs: isChild ? 0.4 : 0.5,
            sm: isChild ? 0.6 : 0.75,
          },
          position: "relative",
        }}
      >
        {isEditing ? (
          <EditCommentInput
            value={editText}
            onChange={(e) =>
              setEditText(sanitizeLive(e.target.value))
            }
            onSave={() => handleEditSave(item._id)}
            onCancel={handleEditCancel}
            load={editSubmitting}
          />
        ) : (
          <Stack
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 0.4,
              width: "100%",
              minWidth: 0,
            }}
          >
            {/* Name left + MoreVert right */}
            <Stack
              sx={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%",
                minWidth: 0,
              }}
            >
              <Typography
                noWrap
                sx={{
                  flex: 1,
                  minWidth: 0,
                  fontWeight: 700,
                  fontSize: {
                    xs: isChild ? "0.65rem" : "0.7rem",
                    sm: isChild ? "0.7rem" : "0.75rem",
                    md: isChild ? "0.75rem" : "0.8rem",
                  },
                }}
              >
                {item.userId?.firstName} {item.userId?.lastName}
              </Typography>

              {isOwner && (
                <IconButton
                  size="small"
                  onClick={(e) => handleMenuOpen(e, item)}
                  sx={{
                    p: 0.25,
                    ml: 0.5,
                    flexShrink: 0,
                  }}
                >
                  <MoreVertIcon sx={{ fontSize: "1rem" }} />
                </IconButton>
              )}
            </Stack>

            {/* Comment below */}
            <Typography
              sx={{
                fontSize: {
                  xs: isChild ? "0.68rem" : "0.72rem",
                  sm: isChild ? "0.74rem" : "0.78rem",
                  md: isChild ? "0.78rem" : "0.82rem",
                },
                lineHeight: 1.4,
                wordBreak: "break-word",
                whiteSpace: "pre-wrap",
              }}
            >
              {item.comment}
            </Typography>
          </Stack>
        )}
      </Box>
    );
  };

  return (
    <Box sx={{ px: { xs: 0.5, sm: 1 } }}>
      {/* top comment input */}
      <Box sx={{ mb: 0.75 }}>
        <CommentInput
          value={comment}
          onChange={(e) => setComment(sanitizeLive(e.target.value))}
          onSend={() => sendComment(post._id)}
          placeholder="Write a comment…"
          loading={commentSubmitting}
        />
      </Box>

      <Typography
        variant="caption"
        color="text.secondary"
        sx={{ fontSize: { xs: "0.68rem", sm: "0.72rem" }, fontWeight: 600 }}
      >
        {commentsFetched.length > 0 && (
          <>Comments ({commentsFetched.length})</>
        )}
      </Typography>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
          <CircularProgress size={28} />
        </Box>
      ) : (
        <Box
          sx={{
            mt: 0.75,
            maxHeight: { xs: 280, sm: 320, md: 360 }, // ≈ height of ~5 comments
            overflowY: "auto",
            overflowX: "hidden",
            pr: 0.5, // avoid content hiding under scrollbar
            "&::-webkit-scrollbar": { width: 4 },
            "&::-webkit-scrollbar-thumb": {
              backgroundColor: "#E0D4C8",
              borderRadius: 4,
            },
            scrollbarWidth: "thin",
            scrollbarColor: "#E0D4C8 transparent",
          }}
        >
          {parentComments.map((item, index) => {
            const replies = getReplies(item._id);

            return (
              <Box key={item._id}>
                {/* parent comment */}
                <Stack
                  direction="row"
                  spacing={{ xs: 0.75, sm: 1 }}
                  sx={{ py: 0.75 }}
                >
                  <ProtectedAvatar
                    src={item.userId?.profileImageUrl}
                    onClick={() => {
                      setSelectedProfile(item.userId);
                      setProfileModalOpen(true);
                    }}
                    sx={{
                      width: avatarSize,
                      height: avatarSize,
                      bgcolor: SAFFRON,
                      color: "#fff",
                      fontWeight: 800,
                      fontSize: avatarFontSize,
                      flexShrink: 0,
                      mt: { xs: 0.4, sm: 0.5 },
                    }}
                  >
                    {/* initials of the comment's author (was currentUser) */}
                    {!item.userId?.profileImageUrl &&
                      `${item.userId?.firstName?.[0] || ""}${item.userId?.lastName?.[0] || ""}`}
                  </ProtectedAvatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    {renderCommentBody(item, false)}

                    <Box
                      sx={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        mt: 0.2,
                        ml: 0.5,
                      }}
                    >
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ fontSize: { xs: "0.62rem", sm: "0.65rem" } }}
                      >
                        {moment(item.createdAt).fromNow()}
                      </Typography>
                      <Typography
                        variant="caption"
                        color={
                          item.likedByCurrentUser ? "primary" : "text.secondary"
                        }
                        onClick={() => likeComment(item._id)}
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 0.4,
                          fontSize: { xs: "0.62rem", sm: "0.65rem" },
                          ml: 0.75,
                          cursor: "pointer",
                          userSelect: "none",
                        }}
                      >
                        {item.likedByCurrentUser ? (
                          <ThumbUpAltIcon sx={{ fontSize: 14 }} />
                        ) : (
                          <ThumbUpAltOutlinedIcon sx={{ fontSize: 14 }} />
                        )}
                        {item.likes > 0 ? `${item.likes}` : ""}
                      </Typography>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        onClick={() =>
                          setIsReply((pre) =>
                            pre === item._id ? null : item._id
                          )
                        }
                        sx={{
                          fontSize: { xs: "0.62rem", sm: "0.65rem" },
                          ml: 0.75,
                          cursor: "pointer",
                          userSelect: "none",
                          color: "#0085e4"
                        }}
                      >
                        Reply
                      </Typography>
                    </Box>
                  </Box>
                </Stack>

                {/* reply input for parent */}
                {isReply === item._id && (
                  <Box sx={{ ml: { xs: 3.5, sm: 4.5, md: 5 }, mb: 0.75 }}>
                    <CommentInput
                      value={reply}
                      onChange={(e) => setReply(sanitizeLive(e.target.value))}
                      onSend={() => replySend(post._id, item._id)}
                      placeholder="Write a reply…"
                      loading={replySubmitting}
                    />
                  </Box>
                )}

                {/* toggle replies */}
                {replies.length > 0 && (
                  <Typography
                    variant="caption"
                    onClick={() => toggleReplies(item._id)}
                    sx={{
                      ml: { xs: 3.5, sm: 4.5, md: 5 },
                      display: "block",
                      cursor: "pointer",
                      fontWeight: 600,
                      color: "#0085e4",
                      fontSize: { xs: "0.62rem", sm: "0.65rem" },
                      mb: 0.5,
                    }}
                  >
                    {visibleReplies[item._id]
                      ? "Hide replies"
                      : `View ${replies.length} ${replies.length === 1 ? "reply" : "replies"}`}
                  </Typography>
                )}

                {/* reply list */}
                {visibleReplies[item._id] &&
                  replies.map((replyItem) => (
                    <Box
                      key={replyItem._id}
                      sx={{ ml: { xs: 3.5, sm: 4.5, md: 5 }, mt: 0.5 }}
                    >
                      <Stack direction="row" spacing={{ xs: 0.5, sm: 0.75 }}>
                        <ProtectedAvatar
                          src={replyItem?.userId?.profileImageUrl}
                          onClick={() => {
                            setSelectedProfile(replyItem.userId);
                            setProfileModalOpen(true);
                          }}
                          sx={{
                            width: { xs: 20, sm: 22, md: 24 },
                            height: { xs: 20, sm: 22, md: 24 },
                            flexShrink: 0,
                            mt: 0.25,
                          }}
                        />
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          {renderCommentBody(replyItem, true)}

                          <Box
                            sx={{
                              display: "flex",
                              flexWrap: "wrap",
                              alignItems: "center",
                              mt: 0.2,
                              ml: 0.5,
                            }}
                          >
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{
                                fontSize: { xs: "0.58rem", sm: "0.62rem" },
                              }}
                            >
                              {moment(replyItem.createdAt).fromNow()}
                            </Typography>
                            <Typography
                              variant="caption"
                              color={
                                replyItem.likedByCurrentUser
                                  ? "primary"
                                  : "text.secondary"
                              }
                              onClick={() => likeComment(replyItem._id)}
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                gap: 0.4,
                                fontSize: { xs: "0.58rem", sm: "0.62rem" },
                                ml: 0.75,
                                cursor: "pointer",
                                userSelect: "none",
                              }}
                            >
                              {replyItem.likedByCurrentUser ? (
                                <ThumbUpAltIcon sx={{ fontSize: 14 }} />
                              ) : (
                                <ThumbUpAltOutlinedIcon sx={{ fontSize: 13 }} />
                              )}
                              {replyItem.likes > 0 ? `${replyItem.likes}` : ""}
                            </Typography>
                          </Box>
                        </Box>
                      </Stack>
                    </Box>
                  ))}

                {index < parentComments.length - 1 && (
                  <Divider sx={{ mt: 0.75 }} />
                )}
              </Box>
            );
          })}
        </Box>
      )}

      <ProfileModal
        open={profileModalOpen}
        selectedProfile={selectedProfile}
        onClose={() => {
          setProfileModalOpen(false);
        }}
      />

      {/* three-dot menu (shared across all comments/replies) */}
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "left",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: "left",
        }}
        slotProps={{
          paper: {
            elevation: 0,
            sx: {
              borderRadius: "12px",
              minWidth: { xs: 110, sm: 140 },
              bgcolor: "#F8FAFC",
              border: "1px solid #E2E8F0",
              boxShadow: "0px 12px 32px rgba(0, 0, 0, 0.14)",
              p: 0.5,
            },
          },
        }}
      >
        {/* Edit */}
        <MenuItem
          onClick={handleEditClick}
          sx={{
            borderRadius: "10px",
            bgcolor: "#FFFFFF",
            mb: 0.5,
            "&:hover": {
              bgcolor: "#EEF2FF",
            },
          }}
        >
          <ListItemIcon sx={{ minWidth: { xs: 24, sm: 30 } }}>
            <EditIcon
              sx={{
                color: "#6C63FF",
                fontSize: { xs: 15, sm: 18, md: 20 },
              }}
            />
          </ListItemIcon>

          <Typography
            fontWeight={600}
            sx={{ fontSize: { xs: 12, sm: 13, md: 14 } }}
            color="text.primary"
          >
            Edit
          </Typography>
        </MenuItem>

        {/* Delete */}
        <MenuItem
          onClick={handleDeleteClick}
          disabled={deleteLoading}
          sx={{
            borderRadius: "10px",
            bgcolor: "#FFFFFF",
            "&:hover": {
              bgcolor: "#FFF1F2",
            },
            "&.Mui-disabled": {
              opacity: 0.6,
            },
          }}
        >
          <ListItemIcon sx={{ minWidth: { xs: 24, sm: 30 } }}>
            <DeleteIcon
              sx={{
                color: "#E53935",
                fontSize: { xs: 15, sm: 18, md: 20 },
              }}
            />
          </ListItemIcon>

          <Typography
            fontWeight={600}
            sx={{ fontSize: { xs: 12, sm: 13, md: 14 } }}
            color="error.main"
          >
            {deleteLoading ? "Deleting..." : "Delete"}
          </Typography>
        </MenuItem>
      </Menu>
    </Box>
  );
};

export default CommunityComments;