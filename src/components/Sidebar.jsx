import React, { useEffect, useState } from "react";
import {
  Paper,
  Stack,
  Typography,
  Box,
  Button,
  CircularProgress,
  Collapse,
  Dialog,
  DialogContent,
  DialogActions,
} from "@mui/material";
import TelegramIcon from "@mui/icons-material/Telegram";
import SearchIcon from "@mui/icons-material/Search";
import RouteIcon from "@mui/icons-material/Route";
import SettingsIcon from "@mui/icons-material/Settings";
import DashboardIcon from "@mui/icons-material/Dashboard";
import LogoutIcon from "@mui/icons-material/Logout";
import HandshakeIcon from "@mui/icons-material/Handshake";
import PersonIcon from "@mui/icons-material/Person";
import { useUser } from "../context/userConetext";
import { useLocation, useNavigate } from "react-router-dom";
import { useReferral } from "../context/ReferralContext";

import ProfileModal from "../pages/Avatar";
import ProtectedAvatar from "./ProtectedAvatar";

export default function Sidebar({ onItemClick, isMobile = false }) {
  const { currentUser, completion } = useUser();
  const navigate = useNavigate();
  const location = useLocation();
  const { notificationLengthcount } = useReferral();

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [selectedProfile, setSelectedProfile] = useState(null);

  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);

  const SAFFRON = "#109210";
  const CARD_BORDER = "1px solid #F0E6DC";

  const menuItems = [
    {
      id: "find-ride",
      label: "Find Ride",
      icon: <SearchIcon />,
      children: [
        {
          id: "search-ride",
          label: "Search Ride",
          link: "/find-ride",
        },
        {
          id: "requested-rides",
          label: "Requested Rides",
          link: "/request-ride",
        },
      ],
    },
    {
      id: "travel-buddy",
      label: "Travel Buddy",
      icon: <TelegramIcon />,
      link: "/travelbuddy",
    },
    {
      id: "my-rides",
      label: "My Rides",
      icon: <RouteIcon />,
      link: "/myride",
    },
    {
      id: "community",
      label: "Community",
      icon: <DashboardIcon />,
      link: "/community",
    },
    {
      id: "referrals",
      label: (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
          }}
        >
          <span>My Referrals</span>

          {notificationLengthcount > 0 && (
            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 700,
                color: "#ff0000",
              }}
            >
              ({notificationLengthcount})
            </Typography>
          )}
        </Box>
      ),
      icon: <HandshakeIcon />,
      link: "/my-referrals",
    },
    {
      id: "my-profile",
      label: "My Profile",
      icon: <PersonIcon />,
      link: "/user-profile",
    },
    {
      id: "settings",
      label: "Settings",
      icon: <SettingsIcon />,
      link: "/myprofile",
    },
  ];


  useEffect(() => {
    const activeDropdown = menuItems.find(
      (item) =>
        item.children &&
        item.children.some((child) => child.link === location.pathname)
    );

    if (activeDropdown) {
      setOpenDropdown(activeDropdown.id);
    }

  }, [location.pathname]);

  const goTo = (link) => {
    navigate(link);
    onItemClick?.();
  };

  const handleLogout = () => {
    setLogoutDialogOpen(true);
  };

  const confirmLogout = () => {
    localStorage.clear();
    setLogoutDialogOpen(false);
    navigate("/login");
  };

  const cancelLogout = () => {
    setLogoutDialogOpen(false);
  };

  return (
    <Paper
      elevation={0}
      sx={{
        width: isMobile ? "100%" : { sm: 220, md: 240, lg: 260 },
        minWidth: isMobile ? "100%" : { sm: 220, md: 240, lg: 260 },
        height: "100%",
        maxHeight: "100%",
        bgcolor: "#ffffff",
        borderRadius: 0,
        display: "flex",
        flexDirection: "column",
        borderRight: isMobile ? "none" : "1px solid #f1e4d7",
        zIndex: 200,
        overflow: "hidden",
        boxSizing: "border-box",
      }}
    >
      {/* ---------- HEADER ---------- */}
      <Box
        sx={{
          flexShrink: 0,
          p: {
            xs: "12px 14px",
            sm: "16px 18px",
            md: "20px",
          },
        }}
      >
        <Stack
          direction="row"
          spacing={2}
          alignItems="center"
          sx={{ cursor: "pointer", mt: { xs: 0.5, sm: 1.5 } }}
        >
          <Box
            sx={{
              position: "relative",
              width: 40,
              height: 60,
              flexShrink: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
            onClick={(event) => {
              event.stopPropagation();
              setSelectedProfile(currentUser);
              setProfileModalOpen(true);
            }}
          >
            <CircularProgress
              variant="determinate"
              value={100}
              size={60}
              thickness={3}
              sx={{
                color: "#fffffe",
                position: "absolute",
              }}
            />

            <CircularProgress
              variant="determinate"
              value={completion}
              size={60}
              thickness={3}
              sx={{
                color: completion === 100 ? "#119200" : "#f74040c2",
                position: "absolute",
                transform: "rotate(-90deg)",
              }}
            />

            <ProtectedAvatar
              src={currentUser?.profileImageUrl}
              sx={{
                width: 52,
                height: 52,
                bgcolor: SAFFRON,
              }}
            >
              {currentUser?.firstName?.[0]}
              {currentUser?.lastName?.[0]}
            </ProtectedAvatar>
          </Box>

          <Box
            sx={{
              minWidth: 0,
              width: "100%",
              maxWidth: {
                xs: 100,
                sm: 135,
                md: 150,
              },
              overflow: "hidden",
            }}
            onClick={() => navigate("/user-profile")}
          >
            <Typography
              sx={{
                fontWeight: 700,
                fontSize: {
                  xs: "0.8rem",
                  sm: "1rem",
                },
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {currentUser?.firstName} {currentUser?.lastName}
            </Typography>

            <Typography
              sx={{
                fontSize: {
                  xs: "0.75rem",
                  sm: "0.7rem",
                },
                color: "text.secondary",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                mt: 0.25,
              }}
            >
              {currentUser?.city}
            </Typography>

            <Typography
              sx={{
                fontSize: { xs: "0.75rem", sm: "0.7rem" },
                color: "text.secondary",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                mt: 0.25,
              }}
            >
              {Array.isArray(currentUser?.language)
                ? currentUser.language.join(", ")
                : currentUser?.language || ""}
            </Typography>

            {completion !== 100 && (
              <Typography
                sx={{
                  fontSize: {
                    xs: "0.7rem",
                    sm: "0.75rem",
                  },
                  fontWeight: 700,
                  color: "#f74040",
                  mt: 0.5,
                }}
              >
                {Math.round(completion)}% completed
              </Typography>
            )}
          </Box>

          <ProfileModal
            open={profileModalOpen}
            selectedProfile={selectedProfile}
            currentUser={currentUser}
            onClose={() => {
              setProfileModalOpen(false);
            }}
          />
        </Stack>
      </Box>

      {/* ---------- MENU (scrolls) ---------- */}
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          px: {
            xs: 1.5,
            sm: 2,
          },
          py: 1,
        }}
      >
        <Stack spacing={2}>
          {menuItems.map((item) => {
            const isDropdown = Boolean(item.children);


            const hasActiveChild =
              isDropdown &&
              item.children.some((child) => child.link === location.pathname);


            const isOpen = openDropdown === item.id || hasActiveChild;

            const isParentActive =
              location.pathname === item.link || hasActiveChild;

            const handleMenuClick = () => {
              if (isDropdown) {

                if (hasActiveChild) {
                  setOpenDropdown(item.id);
                  return;
                }

                setOpenDropdown(openDropdown === item.id ? null : item.id);
              } else {
                goTo(item.link);
              }
            };

            return (
              <Box key={item.id}>

                {/* ---------- PARENT MENU ---------- */}

                <Box
                  onClick={handleMenuClick}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 2,
                    px: 2,
                    py: 1,
                    borderRadius: 7,
                    cursor: "pointer",
                    bgcolor: isParentActive ? "#fff0df" : "transparent",
                    transition: "background-color 0.2s ease",
                    "&:hover": {
                      bgcolor: "#fff0df",
                    },
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 2,
                    }}
                  >
                    {item.icon}

                    <Typography
                      component="div"
                      sx={{
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {item.label}
                    </Typography>
                  </Box>

                  {isDropdown && (
                    <Typography sx={{ fontSize: 12 }}>
                      {isOpen ? "▲" : "▼"}
                    </Typography>
                  )}
                </Box>

                {/* ---------- DROPDOWN CHILDREN ---------- */}
                {isDropdown && (
                  <Collapse in={isOpen} timeout={250} unmountOnExit>
                    <Stack
                      sx={{
                        pl: 2,
                        pr: 1,
                        mt: 1,
                        mb: 0.5,
                        ml: 2,
                      }}
                    >
                      {item.children.map((sub) => {
                        const active = location.pathname === sub.link;

                        return (
                          <Box
                            key={sub.id}
                            onClick={() => goTo(sub.link)}
                            sx={{
                              py: 1,
                              px: 1.5,
                              mb: 0.3,
                              cursor: "pointer",
                              borderRadius: 1.5,
                              position: "relative",
                              transition:
                                "background-color 0.2s ease, color 0.2s ease",

                              "&:hover": {
                                bgcolor: "#fff7ed",
                              },

                              "&::before": {
                                content: '""',
                                position: "absolute",
                                left: -2,
                                top: "50%",
                                transform: "translateY(-50%)",
                                width: 2,
                                height: active ? "70%" : 0,
                                backgroundColor: "#d97706",
                                borderRadius: 2,
                                transition: "height 0.2s ease",
                              },
                            }}
                          >
                            <Typography
                              sx={{
                                fontSize: 12.5,
                                color: active ? "#d97706" : "#5f4632",
                                fontWeight: active ? 700 : 500,
                              }}
                            >
                              {sub.label}
                            </Typography>
                          </Box>
                        );
                      })}
                    </Stack>
                  </Collapse>
                )}
              </Box>
            );
          })}
        </Stack>
      </Box>

      {/* ---------- FOOTER (pinned) ---------- */}
      <Box
        onClick={handleLogout}
        sx={{
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          px: 2.5,
          py: 1.5,
          cursor: "pointer",
          color: "#b42318",
          borderTop: CARD_BORDER,
          transition: "0.2s ease",
          "&:hover": {
            bgcolor: "#fee4e2",
          },
        }}
      >
        <LogoutIcon sx={{ fontSize: 21 }} />

        <Typography
          sx={{
            fontSize: 14,
            fontWeight: 700,
          }}
        >
          Logout
        </Typography>
      </Box>

      {/* ---------- LOGOUT DIALOG ---------- */}

      <Dialog
        open={logoutDialogOpen}
        onClose={(event, reason) => {
          if (reason === "backdropClick") return;
          cancelLogout();
        }}
        fullWidth
        maxWidth="xs"
        PaperProps={{
          sx: {
            width: "calc(100% - 32px)",
            maxWidth: 370,
            mx: "auto",
            borderRadius: "18px",
            overflow: "hidden",
            bgcolor: "#FFFFFF",
            boxShadow: "0 20px 55px rgba(0,0,0,0.14)",
          },
        }}
      >
        {/* Top accent */}
        <Box
          sx={{
            height: 4,
            background: "linear-gradient(90deg, #FF9933, #E85D26)",
          }}
        />

        <DialogContent
          sx={{
            px: 3,
            pt: 3.5,
            pb: 2,
            textAlign: "center",
          }}
        >
          {/* Logout icon */}
          <Box
            sx={{
              width: 58,
              height: 58,
              mx: "auto",
              mb: 2,
              borderRadius: "50%",
              bgcolor: "#FFF1E6",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <LogoutIcon sx={{ fontSize: 27, color: "#E85D26" }} />
          </Box>

          <Typography
            sx={{
              fontSize: { xs: "19px", sm: "21px" },
              fontWeight: 750,
              color: "#1F2430",
              mb: 1,
            }}
          >
            Sign out?
          </Typography>

          <Typography
            sx={{
              fontSize: "13px",
              color: "#737B89",
              lineHeight: 1.7,
            }}
          >
            Are you sure you want to sign out of your
            Saathi account?
          </Typography>
        </DialogContent>

        <DialogActions
          sx={{
            px: 3,
            pb: 3,
            pt: 1.5,
            gap: 1.2,
            justifyContent: "center",
          }}
        >
          <Button
            onClick={cancelLogout}
            variant="outlined"
            sx={{
              flex: 1,
              maxWidth: 140,
              minHeight: 40,
              borderRadius: "9px",
              borderColor: "#E5E7EB",
              color: "#475569",
              bgcolor: "#FFFFFF",
              textTransform: "none",
              fontSize: "13px",
              fontWeight: 650,
              "&:hover": {
                bgcolor: "#F8FAFC",
                borderColor: "#CBD5E1",
              },
            }}
          >
            Cancel
          </Button>

          <Button
            onClick={confirmLogout}
            variant="contained"
            startIcon={<LogoutIcon sx={{ fontSize: 16 }} />}
            sx={{
              flex: 1,
              maxWidth: 140,
              minHeight: 40,
              borderRadius: "9px",
              background: "linear-gradient(135deg, #F47721, #E85D26)",
              color: "#FFFFFF",
              textTransform: "none",
              fontSize: "13px",
              fontWeight: 700,
              boxShadow: "0 3px 10px rgba(232,93,38,0.20)",
              "&:hover": {
                background: "linear-gradient(135deg, #E85D26, #D65A00)",
              },
            }}
          >
            Sign Out
          </Button>
        </DialogActions>
      </Dialog>

    </Paper>
  );
}