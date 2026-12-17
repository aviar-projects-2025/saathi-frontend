// import React, { useEffect, useRef, useState } from "react";
// import { Box, Typography, Button, CircularProgress, Dialog, DialogTitle, DialogContent, DialogActions, Alert } from "@mui/material";
// import BlockIcon from "@mui/icons-material/Block";
// import axios from "axios";
// import socket from "../../socket";
// import ProtectedAvatar from "../../components/ProtectedAvatar";
// import { API_BASE, authHeaders, getUserName, getInitials, SAFFRON } from "./chatUtils";
// export default function BlockedUsers(){
//   const [users,setUsers]=useState([]),[loading,setLoading]=useState(true),[selected,setSelected]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
//   const reload=useRef(()=>{});
//   useEffect(()=>{
//     let active=true,version=0;
//     const load=async()=>{const v=++version;try{const res=await axios.get(`${API_BASE}/blocks`,{headers:authHeaders()});if(active&&v===version){setUsers(res.data?.data||[]);setError("");}}catch(e){if(active&&v===version)setError(e.response?.data?.message||"Unable to load blocked users.");}finally{if(active&&v===version)setLoading(false);}};
//     reload.current=load;load();
//     const events=["chat:blocked","chat:unblocked","connect"];
//     events.forEach(e=>socket.on(e,load));
//     return()=>{active=false;reload.current=()=>{};events.forEach(e=>socket.off(e,load));};
//   },[]);
//   const unblock=async()=>{if(!selected?._id||busy)return;setBusy(true);setError("");try{await axios.delete(`${API_BASE}/blocks/${selected._id}`,{headers:authHeaders()});setUsers(prev=>prev.filter(u=>String(u._id)!==String(selected._id)));setSelected(null);await reload.current();}catch(e){setError(e.response?.data?.message||"Unable to unblock user.");}finally{setBusy(false);}};
//   return <Box sx={{flex:1,minHeight:0,overflowY:"auto",p:2}}>
//     <Typography sx={{fontSize:".85rem",color:"#888",mb:2}}>Manage people you have blocked.</Typography>
//     {error&&<Alert severity="error" sx={{mb:2}}>{error}</Alert>}
//     {loading?<Box sx={{textAlign:"center",py:5}}><CircularProgress size={28} sx={{color:SAFFRON}}/></Box>:users.length===0?<Box sx={{textAlign:"center",py:6}}><BlockIcon sx={{fontSize:48,color:"#ccc"}}/><Typography fontWeight={600}>No blocked users</Typography></Box>:users.map(user=><Box key={user._id} sx={{display:"flex",alignItems:"center",gap:1.5,py:1.5,borderBottom:"1px solid #eee"}}><ProtectedAvatar src={user.profileImageUrl||""} sx={{width:48,height:48,bgcolor:SAFFRON}}>{getInitials(user)}</ProtectedAvatar><Box sx={{flex:1,minWidth:0}}><Typography noWrap fontWeight={700}>{getUserName(user)}</Typography><Typography sx={{fontSize:".75rem",color:"#888"}}>Blocked</Typography></Box><Button variant="outlined" size="small" onClick={()=>setSelected(user)} sx={{textTransform:"none",borderColor:SAFFRON,color:"#E68A00"}}>Unblock</Button></Box>)}
//     <Dialog open={Boolean(selected)} onClose={()=>!busy&&setSelected(null)}><DialogTitle>Unblock {getUserName(selected)}?</DialogTitle><DialogContent><Typography>You can communicate again if this user has not blocked you.</Typography>{error&&<Alert severity="error">{error}</Alert>}</DialogContent><DialogActions><Button disabled={busy} onClick={()=>setSelected(null)}>Cancel</Button><Button disabled={busy} onClick={unblock}>{busy?"Unblocking...":"Unblock"}</Button></DialogActions></Dialog>
//   </Box>;
// }




import React, { useEffect, useRef, useState } from "react";
import { Box, Typography, Button, CircularProgress, Dialog, DialogContent, DialogActions, Alert, TextField, InputAdornment } from "@mui/material";
import BlockIcon from "@mui/icons-material/Block";
import SearchIcon from "@mui/icons-material/Search";
import axios from "axios";
import socket from "../../socket";
import ProtectedAvatar from "../../components/ProtectedAvatar";
import { API_BASE, authHeaders, getUserName, getInitials, SAFFRON } from "./chatUtils";

const SAFFRON_DARK = "#B86E00";

export default function BlockedUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const reload = useRef(() => {});

  useEffect(() => {
    let active = true;
    let version = 0;
    const load = async () => {
      const v = ++version;
      try {
        const res = await axios.get(`${API_BASE}/blocks`, { headers: authHeaders() });
        if (active && v === version) {
          setUsers(res.data?.data || []);
          setLoadError("");
        }
      } catch (e) {
        if (active && v === version) setLoadError(e.response?.data?.message || "Unable to load blocked users.");
      } finally {
        if (active && v === version) setLoading(false);
      }
    };
    reload.current = load;
    load();
    const events = ["chat:blocked", "chat:unblocked", "connect"];
    events.forEach((e) => socket.on(e, load));
    return () => {
      active = false;
      reload.current = () => {};
      events.forEach((e) => socket.off(e, load));
    };
  }, []);

  const askUnblock = (user) => {
    setSelected(user);
    setActionError("");
    setOpen(true);
  };

  const close = () => {
    if (!busy) setOpen(false);
  };

  const unblock = async () => {
    if (!selected?._id || busy) return;
    setBusy(true);
    setActionError("");
    try {
      await axios.delete(`${API_BASE}/blocks/${selected._id}`, { headers: authHeaders() });
      setUsers((prev) => prev.filter((u) => String(u._id) !== String(selected._id)));
      setOpen(false);
      await reload.current();
    } catch (e) {
      setActionError(e.response?.data?.message || "Unable to unblock user.");
    } finally {
      setBusy(false);
    }
  };

  const visible = users.filter((u) =>
    String(getUserName(u)).toLowerCase().includes(query.trim().toLowerCase())
  );

  const groups = [...visible]
    .sort((a, b) => String(getUserName(a)).localeCompare(String(getUserName(b))))
    .reduce((acc, user) => {
      const letter = String(getUserName(user)).trim().charAt(0).toUpperCase() || "#";
      (acc[letter] = acc[letter] || []).push(user);
      return acc;
    }, {});

  const avatar = (user, size) => (
    <ProtectedAvatar src={user?.profileImage || ""} sx={{ width: size, height: size, bgcolor: SAFFRON }}>
      {getInitials(user)}
    </ProtectedAvatar>
  );

  const emptyState = (title, text) => (
    <Box sx={{ textAlign: "center", py: 7 }}>
      <BlockIcon sx={{ fontSize: 44, color: "text.disabled", mb: 1 }} />
      <Typography fontWeight={700}>{title}</Typography>
      <Typography variant="body2" color="text.secondary">{text}</Typography>
    </Box>
  );

  let content;
  if (loading) {
    content = (
      <Box sx={{ textAlign: "center", py: 7 }}>
        <CircularProgress size={28} sx={{ color: SAFFRON }} />
      </Box>
    );
  } else if (users.length === 0) {
    content = loadError ? null : emptyState("No blocked users", "People you block will appear here.");
  } else if (visible.length === 0) {
    content = emptyState("No matches", "Try a different name.");
  } else {
    content = Object.entries(groups).map(([letter, list]) => (
      <Box key={letter} sx={{ mb: 2 }}>
        <Typography variant="body2" fontWeight={700} sx={{ color: SAFFRON_DARK, px: 1, mb: 0.75 }}>
          {letter}
        </Typography>
        <Box sx={{ border: 1, borderColor: "divider", borderRadius: 3, bgcolor: "background.paper", overflow: "hidden" }}>
          {list.map((user) => (
            <Box key={user._id} sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 1.5, py: 1.25, "&:not(:last-of-type)": { borderBottom: 1, borderColor: "divider" }, "&:hover": { bgcolor: "action.hover" } }}>
              {avatar(user, 44)}
              <Typography noWrap fontWeight={600} title={getUserName(user)} sx={{ flex: 1, minWidth: 0 }}>
                {getUserName(user)}
              </Typography>
              <Button size="small" onClick={() => askUnblock(user)} sx={{ flexShrink: 0, textTransform: "none", fontWeight: 600, borderRadius: 5, px: 2, color: SAFFRON_DARK, bgcolor: "rgba(255,153,0,.12)", "&:hover": { bgcolor: "rgba(255,153,0,.22)" } }}>
                Unblock
              </Button>
            </Box>
          ))}
        </Box>
      </Box>
    ));
  }

  return (
    <Box sx={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
      <Box sx={{ position: "sticky", top: 0, zIndex: 2, bgcolor: "background.paper", px: 2, pt: 2, pb: 1.5, borderBottom: 1, borderColor: "divider" }}>
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mb: 1.5 }}>
          <Typography variant="h6" fontWeight={800}>Blocked users</Typography>
          {!loading && users.length > 0 && (
            <Typography variant="body2" color="text.secondary">{users.length} blocked</Typography>
          )}
        </Box>
        <TextField
          fullWidth
          size="small"
          placeholder="Search by name"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          inputProps={{ "aria-label": "Search blocked users" }}
          InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> }}
          sx={{ "& .MuiOutlinedInput-root": { borderRadius: 3 } }}
        />
      </Box>

      <Box sx={{ p: 2 }}>
        {loadError && (
          <Alert severity="error" sx={{ mb: 2 }} action={<Button color="inherit" size="small" onClick={() => reload.current()}>Retry</Button>}>
            {loadError}
          </Alert>
        )}
        {content}
      </Box>

      <Dialog open={open} onClose={close} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: 4 } }}>
        <DialogContent sx={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", pt: 3 }}>
          {avatar(selected, 64)}
          <Typography variant="h6" fontWeight={800} sx={{ mt: 1.5, mb: 0.5, overflowWrap: "anywhere" }}>
            Unblock {getUserName(selected)}?
          </Typography>
          <Typography variant="body2" color="text.secondary">
            You can communicate again if this user has not blocked you.
          </Typography>
          {actionError && <Alert severity="error" sx={{ mt: 2, width: "100%" }}>{actionError}</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3, gap: 1 }}>
          <Button fullWidth variant="outlined" color="inherit" disabled={busy} onClick={close} sx={{ textTransform: "none", borderRadius: 2 }}>
            Cancel
          </Button>
          <Button fullWidth variant="contained" disableElevation disabled={busy} onClick={unblock} sx={{ textTransform: "none", borderRadius: 2, bgcolor: "#FF9933", "&:hover": { bgcolor: "#995C00" } }}>
            {busy ? "Unblocking..." : "Unblock"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}