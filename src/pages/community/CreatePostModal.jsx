import React, { useEffect, useState } from "react";
import {
  Box, Paper, Typography, IconButton, Chip, Stack, TextField, Button,
  FormControlLabel, Checkbox, Divider,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import axios from "axios";
import { toast } from "react-toastify";

import Api from "../../Api.jsx";
import { useUser } from "../../context/userConetext.jsx";
import ToastConfig from "../../components/ToastConfig.jsx";
import uploadImageToS3 from "../../utils/s3Upload.js";
import ImagePicker from "./ImagePicker.jsx";
import { ALL_ROOMS, SUB_CATEGORIES } from "./rooms.js";

const POST_TYPES = [
  { id: "question", label: "Ask a question", icon: "❓", hint: "Get advice from people who've been there." },
  { id: "looking_for", label: "I'm looking for...", icon: "🔍", hint: "Find a person, place or service." },
  { id: "offering", label: "I'm offering...", icon: "🤝", hint: "Share a service or help others." },
  { id: "recommend", label: "Recommend", icon: "⭐", hint: "Tell the community what worked for you." },
];

const HOUSING_TAGS = ["Handyman", "Plumbing", "Electrical", "HVAC", "Cleaning", "Movers", "Pest control", "Lawn"];

/* ─────────────────────────────────────────────────────────────
   TC-12 fix — room-aware placeholders
   Each room gets its own example title/details so a member in
   "Schools & Kids" doesn't see a plumbing example.
   Adjust the keys here to match the ids in rooms.js.
   ───────────────────────────────────────────────────────────── */
const ROOM_PLACEHOLDERS = {
  general: {
    title: "What would you like to ask the community?",
    details: "Add any details that help people respond…",
  },
  housing: {
    title: "Handyman this weekend for a kitchen sink leak",
    details: "Slow leak under the sink...",
  },
  services: {
    title: "Looking for a reliable plumber in the area",
    details: "Any recommendations from neighbors?",
  },
  schools: {
    title: "Good preschool near Plano for a 3-year-old?",
    details: "Looking for a warm, play-based program…",
  },
  recommendations: {
    title: "Recommend a good doctor, plumber, or restaurant",
    details: "Tell us what worked for you…",
  },
  jobs: {
    title: "Hiring — or looking for a role in your field",
    details: "Share a job opening or ask about careers…",
  },
  events: {
    title: "Community event, festival, or meetup",
    details: "What's happening and where…",
  },
  buynsell: {
    title: "What are you selling or looking for?",
    details: "Describe the item, condition, and price…",
  },
};

const GENERIC_PLACEHOLDER = {
  title: "Add a short title",
  details: "Add any details…",
};

/* Shared responsive tokens */
const BODY_PX = { xs: 1.75, sm: 3 };
const H_SIZE = { xs: "1.2rem", sm: "1.4rem", md: "1.5rem" };
const chipSx = {
  height: { xs: 30, sm: 32 },
  fontSize: { xs: "0.78rem", sm: "0.8125rem" },
  mt: { xs: 0.25, sm: 0.5 },
  maxWidth: "100%",
  "& .MuiChip-label": { px: { xs: 1.1, sm: 1.5 } },
};

export default function CreatePostModal({
  open,
  onClose,
  onPosted,
  defaultRoom = "general",
  defaultSubCategory = "",
}) {
  const { currentUser } = useUser();
  const toasts = ToastConfig();

  const [step, setStep] = useState(1);
  const [postType, setPostType] = useState("question");
  const [room, setRoom] = useState(defaultRoom);
  const [subCategory, setSubCategory] = useState(defaultSubCategory);
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [tags, setTags] = useState([]);
  const [timeframe, setTimeframe] = useState("");
  const [zipcode, setZipcode] = useState("");
  const [price, setPrice] = useState("");
  const [isInsured, setIsInsured] = useState(false);
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fresh form every time the modal opens
  useEffect(() => {
    if (!open) return;
    setStep(1);
    setPostType("question");
    setRoom(defaultRoom);
    setSubCategory(defaultSubCategory);
    setTitle("");
    setDetails("");
    setTags([]);
    setTimeframe("");
    // ★ TC-12 — zip comes from the member's profile, never hardcoded
    setZipcode(currentUser?.zipcode || "");
    setPrice("");
    setIsInsured(false);
    setImage(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const subOptions = (SUB_CATEGORIES[room] || []).filter((s) => s !== "All");

  const handlePost = async () => {
    if (!title.trim()) return toast.error("Please add a title", toasts);

    try {
      setLoading(true);

      let imageKey;
      if (image) {
        const { key } = await uploadImageToS3(image, "community");
        imageKey = key;
      }

      await axios.post(`${Api}/community/`, {
        room,
        postType,
        title: title.trim(),
        description: details.trim(),
        tags,
        timeframe,
        zipcode,
        authorId: currentUser._id,
        ...(subCategory && { subCategory }),
        ...(imageKey && { postImage: imageKey }),
        ...(postType === "offering" && {
          providerDetails: { price: price.trim() || undefined, isInsured },
        }),
      });

      toast.success("Posted successfully!", toasts);
      onPosted?.();
      onClose();
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.message || "Failed to post", toasts);
    } finally {
      setLoading(false);
    }
  };

  const typeInfo = POST_TYPES.find((t) => t.id === postType);
  const roomLabel = ALL_ROOMS.find((r) => r.id === room)?.label || room;
  const fieldProps = { fullWidth: true, InputLabelProps: { shrink: true } };

  // ★ TC-12 — resolved placeholders for the current room
  const placeholders = ROOM_PLACEHOLDERS[room] || GENERIC_PLACEHOLDER;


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


  return (
    <Box
      sx={{
        position: "fixed", inset: 0, bgcolor: "rgba(0,0,0,0.5)", zIndex: 1300,
        display: "flex", justifyContent: "center", alignItems: { xs: "center", md: "center" },
        p: { xs: 1, md: 2 },
        boxSizing: "border-box",
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: "100%", maxWidth: { xs: "100%", sm: 600 }, display: "flex", flexDirection: "column", overflow: "hidden",
          boxSizing: "border-box",
          height: { xs: "92dvh", md: "auto" }, maxHeight: { xs: "92dvh", md: "90dvh" },
          borderRadius: { xs: "10px", sm: "20px 20px 0 0", md: "20px" },
        }}
      >

        {/* Header */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            px: { xs: 0.75, sm: 1.5 },
            py: { xs: 0.75, sm: 1.25 },
            borderBottom: "1px solid #F0E6DC",
            flexShrink: 0,
          }}
        >
          {/* Left: Title and progress */}
          <Box sx={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <Typography
              fontWeight={700}
              noWrap
              sx={{ fontSize: { xs: "0.85rem", sm: "0.95rem" } }}
            >
              {step === 1 ? "New post" : "Post details"}
            </Typography>

            <Box
              sx={{
                display: "flex",
                gap: 0.75,
                mt: 0.5,
              }}
            >
              <Box
                sx={{
                  width: { xs: 24, sm: 28 },
                  height: 3,
                  borderRadius: 2,
                  bgcolor: "#E8650A",
                }}
              />

              <Box
                sx={{
                  width: { xs: 24, sm: 28 },
                  height: 3,
                  borderRadius: 2,
                  bgcolor: step === 2 ? "#E8650A" : "#E0E0E0",
                }}
              />
            </Box>
          </Box>

          {/* Right: Cancel / Back */}
          <Button
            onClick={step === 1 ? onClose : () => setStep(1)}
            disabled={loading}
            sx={{
              minWidth: "auto",
              textTransform: "none",
              fontSize: { xs: "12px", sm: "13px" },
              fontWeight: 600,
              color: "#E8650A",
              px: 1,
            }}
          >
            {step === 1 ? "Cancel" : "Back"}
          </Button>
        </Box>

        {/* Scrollable body */}
        <Box
          sx={{
            flex: 1, overflowY: "auto", overflowX: "hidden", minHeight: 0,
            px: BODY_PX, py: { xs: 2, sm: 3 },
            WebkitOverflowScrolling: "touch",
          }}
        >
          {step === 1 ? (
            <>
              <Typography fontWeight={800} mb={0.5} sx={{ fontSize: H_SIZE, lineHeight: 1.25 }}>
                What would you like to do?
              </Typography>
              <Typography color="text.secondary" mb={{ xs: 2, sm: 3 }} sx={{ fontSize: { xs: "0.82rem", sm: "0.9rem" }, m: 1 }}>
                Picking one helps the right people find it.
              </Typography>

              <Stack spacing={{ xs: 1, sm: 1.5 }} mb={{ xs: 3, sm: 4 }}>
                {POST_TYPES.map((t) => (
                  <Paper
                    key={t.id}
                    onClick={() => setPostType(t.id)}
                    sx={{
                      p: { xs: 1.25, sm: 2 }, borderRadius: { xs: 2.5, sm: 3 }, boxShadow: "none", cursor: "pointer",
                      display: "flex", gap: { xs: 1.25, sm: 2 }, alignItems: "center", minWidth: 0,
                      border: postType === t.id ? "2px solid #E8650A" : "1px solid #E0E0E0",
                      // keep the box size constant when the border width changes
                      m: postType === t.id ? 0 : "1px",
                      bgcolor: postType === t.id ? "#FFF8F2" : "#fff",
                    }}
                  >
                    <Box
                      sx={{
                        width: { xs: 36, sm: 40 }, height: { xs: 36, sm: 40 }, flexShrink: 0,
                        borderRadius: 2, bgcolor: "#F5F5F5",
                        display: "flex", alignItems: "center", justifyContent: "center",
                        fontSize: { xs: "1.05rem", sm: "1.2rem" },
                      }}
                    >
                      {t.icon}
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography fontWeight={700} sx={{ fontSize: { xs: "0.92rem", sm: "1rem" } }}>{t.label}</Typography>
                      <Typography color="text.secondary" sx={{ fontSize: { xs: "0.74rem", sm: "0.8rem" }, lineHeight: 1.4 }}>
                        {t.hint}
                      </Typography>
                    </Box>
                  </Paper>
                ))}
              </Stack>

              <Typography fontWeight={700} mb={{ xs: 1, sm: 1.5 }} sx={{ fontSize: { xs: "0.92rem", sm: "1rem" }, m: 1.2 }}>
                Which room?
              </Typography>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: { xs: 0.75, sm: 1 }, mb: subOptions.length ? { xs: 2.5, sm: 3 } : 1 }}>
                {ALL_ROOMS.map((r) => (
                  <Chip
                    key={r.id}
                    label={r.label}
                    onClick={() => { setRoom(r.id); setSubCategory(""); }}
                    sx={{ ...chipSx, bgcolor: room === r.id ? "#333" : "#F5F5F5", color: room === r.id ? "#fff" : "#333", fontWeight: 600, "&:hover": { bgcolor: room === r.id ? "#333" : "#EAEAEA" } }}
                  />
                ))}
              </Box>

              {subOptions.length > 0 && (
                <>
                  <Typography fontWeight={700} mb={{ xs: 1, sm: 1.5 }} sx={{ fontSize: { xs: "0.92rem", sm: "1rem" } }}>
                    Topic <Typography component="span" color="text.secondary" sx={{ fontSize: { xs: "0.78rem", sm: "0.85rem" } }}>(optional)</Typography>
                  </Typography>
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: { xs: 0.75, sm: 1 } }}>
                    {subOptions.map((s) => (
                      <Chip
                        key={s}
                        label={s}
                        onClick={() => setSubCategory((prev) => (prev === s ? "" : s))}
                        sx={{ ...chipSx, bgcolor: subCategory === s ? "#E8650A" : "#F5F5F5", color: subCategory === s ? "#fff" : "#333", fontWeight: 600, "&:hover": { bgcolor: subCategory === s ? "#E8650A" : "#EAEAEA" } }}
                      />
                    ))}
                  </Box>
                </>
              )}
            </>
          ) : (
            <Stack spacing={{ xs: 2.25, sm: 3 }}>
              <Box>
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "row",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 0.75,
                    mb: { xs: 1, sm: 1.5 },
                    width: "100%",
                  }}
                >
                  <Chip
                    size="small"
                    label={typeInfo?.label.replace("...", "")}
                    sx={{
                      bgcolor: "#FFF0E5",
                      color: "#B33A00",
                      fontWeight: 700,
                      maxWidth: "100%",
                      fontSize: { xs: "0.72rem", sm: "0.8125rem" },
                    }}
                  />

                  <Chip
                    size="small"
                    label={roomLabel}
                    sx={{
                      bgcolor: "#E8F5E9",
                      fontWeight: 600,
                      maxWidth: "100%",
                      fontSize: { xs: "0.72rem", sm: "0.8125rem" },
                    }}
                  />

                  {subCategory && (
                    <Chip
                      size="small"
                      label={subCategory}
                      sx={{
                        bgcolor: "#F5F5F5",
                        fontWeight: 600,
                        maxWidth: "100%",
                        fontSize: { xs: "0.72rem", sm: "0.8125rem" },
                      }}
                    />
                  )}
                </Box>
                <Typography fontWeight={800} sx={{ fontSize: H_SIZE, lineHeight: 1.25, wordBreak: "break-word" }}>
                  Tell {currentUser?.city || "your city"} what you need
                </Typography>
              </Box>

              {["housing", "services"].includes(room) && (
                <Box>
                  <Typography fontWeight={700} mb={{ xs: 1, sm: 1.25 }} sx={{ fontSize: { xs: "0.92rem", sm: "1rem" } }}>
                    Type of help
                  </Typography>
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: { xs: 0.75, sm: 1 } }}>
                    {HOUSING_TAGS.map((t) => (
                      <Chip
                        key={t}
                        label={t}
                        onClick={() => setTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))}
                        sx={{ ...chipSx, bgcolor: tags.includes(t) ? "#1B5E20" : "#F5F5F5", color: tags.includes(t) ? "#fff" : "#333", fontWeight: 600, "&:hover": { bgcolor: tags.includes(t) ? "#1B5E20" : "#EAEAEA" } }}
                      />
                    ))}
                  </Box>
                </Box>
              )}

              <TextField
                {...fieldProps}
                label="In one line"
                required
                value={title}
                onChange={(e) => setTitle(sanitizeNotes(e.target.value))}
                // ★ TC-12: room-aware placeholder, no more hardcoded plumber hint
                placeholder={placeholders.title}
                inputProps={{ maxLength: 100 }}
                helperText={`${title.length}/100`}
                FormHelperTextProps={{ sx: { textAlign: "right", mx: 0 } }}
                sx={{ "& .MuiInputBase-input": { fontSize: { xs: "0.92rem", sm: "1rem" } } }}
              />

              <Stack direction={{ xs: "column", sm: "row" }} spacing={{ xs: 2.25, sm: 2 }}>
                <TextField {...fieldProps} label="When" value={timeframe} onChange={(e) => setTimeframe(e.target.value)} placeholder="This weekend" sx={{ "& .MuiInputBase-input": { fontSize: { xs: "0.92rem", sm: "1rem" } } }} />
                <TextField {...fieldProps} label="Zip code" disabled value={zipcode} onChange={(e) => setZipcode(e.target.value)} placeholder="75034" sx={{ "& .MuiInputBase-input": { fontSize: { xs: "0.92rem", sm: "1rem" } } }} />
              </Stack>
              <TextField
                {...fieldProps}
                fullWidth
                multiline
                minRows={4}
                label="Details (optional)"
                value={details}
                onChange={(e) => {
                  setDetails(sanitizeNotes(e.target.value));
                }}
                placeholder={placeholders.details}
                sx={{
                  "& .MuiInputBase-input": {
                    fontSize: {
                      xs: "0.92rem",
                      sm: "1rem",
                    },
                  },
                }}
              />
              <Box sx={{ width: "100%", minWidth: 0, "& img": { maxWidth: "100%", height: "auto" } }}>
                <Typography fontWeight={700} mb={{ xs: 1, sm: 1.25 }} sx={{ fontSize: { xs: "0.92rem", sm: "1rem" } }}>
                  Photo <Typography component="span" color="text.secondary" sx={{ fontSize: { xs: "0.78rem", sm: "0.85rem" } }}>(optional)</Typography>
                </Typography>
                <ImagePicker file={image} onChange={setImage} disabled={loading} />
              </Box>
            </Stack>
          )}
        </Box>

        {/* Sticky footer */}
        <Divider />
        <Box
          sx={{
            px: BODY_PX, pt: { xs: 1.25, sm: 2 },
            pb: { xs: "calc(10px + env(safe-area-inset-bottom, 0px))", sm: 2 },
            flexShrink: 0,
          }}
        >
          {step === 1 ? (
            <Button fullWidth variant="contained" onClick={() => setStep(2)} sx={primaryBtn}>Continue</Button>
          ) : (
            <Button fullWidth variant="contained" onClick={handlePost} disabled={loading || !title.trim()} sx={primaryBtn}>
              {loading ? (image ? "Uploading..." : "Posting...") : `Post to ${currentUser?.city || "your city"}`}
            </Button>
          )}
        </Box>
      </Paper>
    </Box>
  );
}

const primaryBtn = {
  bgcolor: "#B33A00",
  py: { xs: 1.1, sm: 1.4 },
  borderRadius: { xs: 2.5, sm: 3 },
  fontWeight: 700,
  fontSize: { xs: "0.92rem", sm: "1rem" },
  textTransform: "none", boxShadow: "none",
  "&:hover": { bgcolor: "#8f2e00", boxShadow: "none" },
  "&.Mui-disabled": { bgcolor: "#E5D5CB", color: "#fff" },
};