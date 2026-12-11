import React, { useCallback, useEffect, useState } from "react";
import { Dialog, Box, Typography, IconButton, Avatar, useMediaQuery, useTheme, Tabs, Tab } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlineOutlined";
import { SAFFRON } from "./chat/chatUtils";
import ChatList from "./chat/ChatList";
import ChatConversation from "./chat/ChatConversation";
import BlockedUsers from "./chat/BlockedUsers";
import { useChatSocket } from "../context/ChatSocketContext";

export default function ChatModal({ open, onClose, selectedUser: initialUser }) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));
  const [selectedUser, setSelectedUser] = useState(null);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("messages");
  const { unreadByChat, clearChatUnread } = useChatSocket();
  useEffect(() => {
    if (open && initialUser?._id) setSelectedUser(initialUser);
  }, [open, initialUser?._id]);
  useEffect(() => {
    if (!open) { setSelectedUser(null); setSearch(""); setActiveTab("messages"); }
  }, [open]);
  const back = useCallback(() => { setSelectedUser(null); setActiveTab("messages"); }, []);
  const handleClose = () => { back(); setSearch(""); onClose?.(); };
  return (
    <Dialog open={open} onClose={handleClose} fullScreen={isMobile} maxWidth="sm" fullWidth
      PaperProps={{ sx: { width:"100%", height:isMobile?"100%":"min(720px, 88vh)", maxHeight:isMobile?"100%":"88vh", borderRadius:isMobile?0:"20px", overflow:"hidden", m:isMobile?0:2, display:"flex", flexDirection:"column", bgcolor:"#fff", boxShadow:"0 24px 60px rgba(0,0,0,.25)" } }}
      slotProps={{ backdrop:{ sx:{ backgroundColor:"rgba(15,20,30,.55)", backdropFilter:"blur(4px)" } } }}>
      {!selectedUser && <>
        <Box sx={{ px:2.5, py:2, display:"flex", alignItems:"center", gap:1.5, background:"linear-gradient(135deg,#FFF8EE,#FFFFFF)", borderBottom:"1px solid #F1E4D7", flexShrink:0 }}>
          <Avatar sx={{ width:46,height:46,borderRadius:"14px",background:`linear-gradient(135deg,${SAFFRON},#E68A00)` }}><ChatBubbleOutlineIcon /></Avatar>
          <Box sx={{ flex:1,minWidth:0 }}><Typography sx={{fontSize:"1.1rem",fontWeight:800,color:"#1F2430"}}>Messages</Typography><Typography sx={{fontSize:".72rem",color:"#888"}}>Chat with your community</Typography></Box>
          <IconButton onClick={handleClose}><CloseIcon /></IconButton>
        </Box>
        <Tabs value={activeTab} onChange={(_,v)=>setActiveTab(v)} variant="fullWidth" sx={{flexShrink:0,borderBottom:"1px solid #eee","& .MuiTabs-indicator":{backgroundColor:SAFFRON},"& .Mui-selected":{color:`${SAFFRON} !important`}}}>
          <Tab label="Messages" value="messages" sx={{textTransform:"none",fontWeight:700}} />
          <Tab label="Blocked Users" value="blocked" sx={{textTransform:"none",fontWeight:700}} />
        </Tabs>
      </>}
      <Box sx={{flex:1,minHeight:0,display:"flex",flexDirection:"column",bgcolor:"#fff"}}>
        {open && (selectedUser ? <ChatConversation user={selectedUser} onBack={back} onClose={handleClose} /> : activeTab === "blocked" ? <BlockedUsers /> : <ChatList search={search} setSearch={setSearch} unreadByChat={unreadByChat} onSelectUser={user=>{setSelectedUser(user);if(user?.chatId)clearChatUnread(user.chatId);if(user?._id)clearChatUnread(user._id);}} />)}
      </Box>
    </Dialog>
  );
}
