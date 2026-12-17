import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react';
import axios from 'axios';
import Api from '../Api';
import RideRatingReportModal from '../pages/RideRatingReportModal';
import { useUser } from './userConetext';
import socket from '../socket';
const RatingContext = createContext();
export const useRating = () => useContext(RatingContext);
const DISMISS_MS = 60 * 60 * 1000;
const keyOf = (ride, user) => `${ride?._id}:${user?._id || user?.id}`;
export function RatingProvider({ children }) {
    const { currentUser } = useUser();
    const userId = String(currentUser?.id || currentUser?._id || '');
    const [task, setTask] = useState(null);
    const active = useRef(null), checking = useRef(false), generation = useRef(0), finished = useRef(new Set());
    const check = useCallback(async () => {
        if (!userId || checking.current || active.current)
            return;
        const token = localStorage.getItem('token');
        if (!token)
            return;
        const gen = generation.current;
        checking.current = true;
        try {
            const res = await axios.get(`${Api}/reviews/pending`, { headers: { Authorization: `Bearer ${token}` } });
            if (gen !== generation.current || active.current)
                return;
            let dismissed = {};
            try {
                dismissed = JSON.parse(localStorage.getItem(`dismissedRatingPairs_${userId}`) || '{}') || {};
            }
            catch { }
            const next = (Array.isArray(res.data?.data) ? res.data.data : []).find(t => { const k = keyOf(t.ride, t.targetUser); return !finished.current.has(k) && !(Date.now() - Number(dismissed[k]) < DISMISS_MS); });
            if (next) {
                active.current = next;
                setTask(next);
            }
        }
        catch (e) {
            if (e.response?.status !== 401)
                console.error('[RATING]', e.message);
        }
        finally {
            if (gen === generation.current)
                checking.current = false;
        }
    }, [userId]);
    useEffect(() => { generation.current++; checking.current = false; active.current = null; finished.current = new Set(); setTask(null); return () => { generation.current++; }; }, [userId]);
    useEffect(() => { const t = setTimeout(check, 1500); return () => clearTimeout(t); }, [check, task]);
    useEffect(() => {
        if (!userId)
            return;
        const notify = p => {
            if (['ride_completed', 'ride_status'].includes(p?.type))
                check();
        };
        socket.on('ride_completed', check);
        socket.on('notification', notify);
        window.addEventListener('rideDataChanged', check);
        const timer = setInterval(check, 60000);
        return () => { socket.off('ride_completed', check); socket.off('notification', notify); window.removeEventListener('rideDataChanged', check); clearInterval(timer); };
    }, [check, userId]);
    const finish = useCallback((dismiss) => {
        const current = active.current;
        if (!current)
            return;
        const k = keyOf(current.ride, current.targetUser);
        if (dismiss) {
            try {
                const storageKey = `dismissedRatingPairs_${userId}`;
                const old = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
                old[k] = Date.now();
                localStorage.setItem(storageKey, JSON.stringify(old));
            }
            catch {
                finished.current.add(k);
            }
        }
        else
            finished.current.add(k);
        active.current = null;
        setTask(null);
    }, [userId]);
    return <RatingContext.Provider value={{ triggerRatingCheck: check }}>{children}{task && <RideRatingReportModal key={`${userId}:${keyOf(task.ride, task.targetUser)}`} open={true} ride={task.ride} targetUser={task.targetUser} onSuccess={() => finish(false)} onLater={() => finish(true)} onClose={() => finish(true)}/>}</RatingContext.Provider>;
}