import React, { useEffect, useState } from "react";
import { Box, Typography, TextField, InputAdornment, Badge, Skeleton, Alert } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutlineOutlined";
import axios from "axios";
import socket from "../../socket";
import ProtectedAvatar from "../../components/ProtectedAvatar";
import { API_BASE, authHeaders, getUserName, getInitials, formatListTime, SAFFRON, normalizeMessage, getCurrentUserId } from "./chatUtils";

export default function ChatList({search,setSearch,onSelectUser,unreadByChat={}}) {
  const [people,setPeople]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{
    let active=true, version=0, timer;
    const load=async()=>{
      const v=++version;
      try {
        const res=await axios.get(`${API_BASE}/chat/users`,{headers:authHeaders(),params:{search,page:1,limit:50}});
        if(active&&v===version){setPeople(res.data?.data?.users||[]);setError("");}
      } catch(err){if(active&&v===version)setError(err.response?.data?.message||"Unable to load people.");}
      finally{if(active&&v===version)setLoading(false);}
    };
    const refresh=()=>{clearTimeout(timer);load();};
    const blocked=payload=>{setPeople(prev=>prev.map(p=>String(p._id)===String(payload?.blockedId)?{...p,isBlocked:true,blockedByMe:payload.blockedByMe||p.blockedByMe,blockedMe:!payload.blockedByMe||p.blockedMe}:p));refresh();};
    const incoming=raw=>{
      const me=getCurrentUserId(); const m=normalizeMessage(raw,me);
      const other=m.sender==="me"?String(raw?.receiverId?._id||raw?.receiverId||""):m.senderId;
      setPeople(prev=>prev.map(p=>String(p._id)===other?{...p,lastMessage:m.text,lastMessageAt:m.createdAt||new Date().toISOString()}:p).sort((a,b)=>new Date(b.lastMessageAt||0)-new Date(a.lastMessageAt||0)));
    };
    timer=setTimeout(load,300);
    socket.on("chat:blocked",blocked);socket.on("chat:unblocked",refresh);socket.on("connect",refresh);socket.on("chat:message",incoming);
    return()=>{active=false;version++;clearTimeout(timer);socket.off("chat:blocked",blocked);socket.off("chat:unblocked",refresh);socket.off("connect",refresh);socket.off("chat:message",incoming);};
  },[search]);
  return <Box sx={{display:"flex",flexDirection:"column",height:"100%",minHeight:0}}>
    <Box sx={{px:2.5,py:2,flexShrink:0}}><TextField fullWidth size="small" placeholder="Search people..." value={search} onChange={e=>setSearch(e.target.value)} InputProps={{startAdornment:<InputAdornment position="start"><SearchIcon sx={{color:"#aaa"}}/></InputAdornment>}} sx={{"& .MuiOutlinedInput-root":{borderRadius:"12px",bgcolor:"#F5F5F5",height:44,"& fieldset":{border:"none"},"&.Mui-focused fieldset":{border:`1.5px solid ${SAFFRON}`}}}}/></Box>
    <Box sx={{flex:1,overflowY:"auto",px:1.5,pb:2}}>
      {error&&<Alert severity="error">{error}</Alert>}
      {loading&&people.length===0?Array.from({length:6},(_,i)=><Box key={i} sx={{display:"flex",gap:2,p:1.5}}><Skeleton variant="circular" width={52} height={52}/><Box sx={{flex:1}}><Skeleton width="40%"/><Skeleton width="70%"/></Box></Box>):people.length===0?<Box sx={{textAlign:"center",mt:6}}><ChatBubbleOutlineIcon sx={{fontSize:56,color:"#ddd"}}/><Typography fontWeight={600}>No people found</Typography></Box>:people.map(p=>{
        const count=unreadByChat[p._id]||0;
        return <Box key={p._id} onClick={()=>onSelectUser(p)} sx={{px:1.5,py:1.25,mb:.5,display:"flex",alignItems:"center",cursor:"pointer",borderRadius:"14px","&:hover":{bgcolor:"#FFF8EE"}}}>
          <Badge color="success" badgeContent={count} invisible={!count}><ProtectedAvatar src={p.profileImageUrl||""} sx={{width:52,height:52,bgcolor:SAFFRON,fontWeight:700,border:"2px solid #FFEAD1"}}>{getInitials(p)}</ProtectedAvatar></Badge>
          <Box sx={{ml:2,flex:1,minWidth:0}}><Box sx={{display:"flex",justifyContent:"space-between",gap:1}}><Typography noWrap fontWeight={count?800:700} sx={{fontSize:".95rem",flex:1}}>{getUserName(p)}</Typography><Typography sx={{fontSize:".72rem",color:count?"#25D366":"#999",whiteSpace:"nowrap"}}>{formatListTime(p.lastMessageAt)}</Typography></Box><Typography noWrap sx={{fontSize:".85rem",color:count?"#111":"#888",mt:.4}}>{p.blockedByMe ? "You blocked this user" : p.blockedMe ? "Messaging unavailable" : p.lastMessage||"Start a conversation"}</Typography></Box>
        </Box>;
      })}
    </Box>
  </Box>;
}
