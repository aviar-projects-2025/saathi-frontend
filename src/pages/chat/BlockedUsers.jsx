import React, { useEffect, useRef, useState } from "react";
import { Box, Typography, Button, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions, Alert } from "@mui/material";
import BlockIcon from "@mui/icons-material/Block";
import axios from "axios";
import socket from "../../socket";
import ProtectedAvatar from "../../components/ProtectedAvatar";
import { API_BASE, authHeaders, getUserName, getInitials, SAFFRON } from "./chatUtils";
export default function BlockedUsers(){
  const [users,setUsers]=useState([]),[loading,setLoading]=useState(true),[selected,setSelected]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
  const reload=useRef(()=>{});
  useEffect(()=>{
    let active=true,version=0;
    const load=async()=>{const v=++version;try{const res=await axios.get(`${API_BASE}/blocks`,{headers:authHeaders()});if(active&&v===version){setUsers(res.data?.data||[]);setError("");}}catch(e){if(active&&v===version)setError(e.response?.data?.message||"Unable to load blocked users.");}finally{if(active&&v===version)setLoading(false);}};
    reload.current=load;load();
    const events=["chat:blocked","chat:unblocked","connect"];
    events.forEach(e=>socket.on(e,load));
    return()=>{active=false;reload.current=()=>{};events.forEach(e=>socket.off(e,load));};
  },[]);
  const unblock=async()=>{if(!selected?._id||busy)return;setBusy(true);setError("");try{await axios.delete(`${API_BASE}/blocks/${selected._id}`,{headers:authHeaders()});setUsers(prev=>prev.filter(u=>String(u._id)!==String(selected._id)));setSelected(null);await reload.current();}catch(e){setError(e.response?.data?.message||"Unable to unblock user.");}finally{setBusy(false);}};
  return <Box sx={{flex:1,minHeight:0,overflowY:"auto",p:2}}>
    <Typography sx={{fontSize:".85rem",color:"#888",mb:2}}>Manage people you have blocked.</Typography>
    {error&&<Alert severity="error" sx={{mb:2}}>{error}</Alert>}
    {loading?<Box sx={{textAlign:"center",py:5}}><CircularProgress size={28} sx={{color:SAFFRON}}/></Box>:users.length===0?<Box sx={{textAlign:"center",py:6}}><BlockIcon sx={{fontSize:48,color:"#ccc"}}/><Typography fontWeight={600}>No blocked users</Typography></Box>:users.map(user=><Box key={user._id} sx={{display:"flex",alignItems:"center",gap:1.5,py:1.5,borderBottom:"1px solid #eee"}}><ProtectedAvatar src={user.profileImageUrl||""} sx={{width:48,height:48,bgcolor:SAFFRON}}>{getInitials(user)}</ProtectedAvatar><Box sx={{flex:1,minWidth:0}}><Typography noWrap fontWeight={700}>{getUserName(user)}</Typography><Typography sx={{fontSize:".75rem",color:"#888"}}>Blocked</Typography></Box><Button variant="outlined" size="small" onClick={()=>setSelected(user)} sx={{textTransform:"none",borderColor:SAFFRON,color:"#E68A00"}}>Unblock</Button></Box>)}
    <Dialog open={Boolean(selected)} onClose={()=>!busy&&setSelected(null)}><DialogTitle>Unblock {getUserName(selected)}?</DialogTitle><DialogContent><Typography>You can communicate again if this user has not blocked you.</Typography>{error&&<Alert severity="error">{error}</Alert>}</DialogContent><DialogActions><Button disabled={busy} onClick={()=>setSelected(null)}>Cancel</Button><Button disabled={busy} onClick={unblock}>{busy?"Unblocking...":"Unblock"}</Button></DialogActions></Dialog>
  </Box>;
}
