import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { supabase } from '../supabaseClient';
import { useNavigate } from 'react-router-dom';

const AuthContext = createContext({});

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [role, setRole] = useState(null);
    const [department, setDepartment] = useState(null);
    const initialized = useRef(false); // ← now actually used to prevent double-init
    const navigate = useNavigate();

    const fetchUserRole = async (userId) => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', userId)
                .maybeSingle();

            if (!error && data) {
                setRole(data.role);
            } else {
                setRole('user');
            }

            const { data: deptData } = await supabase
                .from('department_admins')
                .select('department')
                .eq('user_id', userId)
                .maybeSingle();

            if (deptData) {
                setDepartment(deptData.department);
                if (!data?.role || data.role === 'user') {
                    setRole('department_admin');
                }
            }
        } catch (err) {
            console.error('Error fetching user role:', err);
            setRole('user');
        }
    };

    useEffect(() => {
        // Safety timeout — forces splash screen to disappear after 8s
        const safetyTimer = setTimeout(() => {
            setLoading(false);
            console.warn('Auth check timed out: Forcing loading to false.');
        }, 8000);

        // ─── Handle onAuthStateChange FIRST ────────────────────────────────
        // This must be registered before initialize() so that the SIGNED_IN
        // event fired by the PKCE code exchange is never missed.
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
                setUser(session?.user ?? null);
                if (session?.user) {
                    await fetchUserRole(session.user.id);
                }
                clearTimeout(safetyTimer);
                setLoading(false);

                // If we're still on the callback URL (has ?code=), navigate home
                if (window.location.search.includes('code=')) {
                    navigate('/', { replace: true });
                }
            } else if (event === 'INITIAL_SESSION') {
                // INITIAL_SESSION fires with the session if one already exists.
                // If it's null here AND there's a ?code= in the URL, the PKCE
                // exchange hasn't finished yet — keep loading and wait for SIGNED_IN.
                if (session?.user) {
                    setUser(session.user);
                    await fetchUserRole(session.user.id);
                    clearTimeout(safetyTimer);
                    setLoading(false);
                } else if (!window.location.search.includes('code=')) {
                    // No session and no OAuth callback in progress → not logged in
                    clearTimeout(safetyTimer);
                    setLoading(false);
                }
                // else: ?code= is present → PKCE exchange in progress → keep loading
            } else if (event === 'SIGNED_OUT') {
                clearTimeout(safetyTimer);
                setUser(null);
                setRole(null);
                setDepartment(null);
                setLoading(false);
                navigate('/login', { replace: true });
            }
        });

        // ─── initialize() ──────────────────────────────────────────────────
        // Only run once. Skip getSession() when a ?code= is in the URL —
        // that means a PKCE exchange is in progress and onAuthStateChange
        // will fire SIGNED_IN when it completes. Calling getSession() early
        // would race with the exchange and return null in Chrome/Safari.
        const initialize = async () => {
            if (initialized.current) return;
            initialized.current = true;

            const isPKCECallback = window.location.search.includes('code=');
            if (isPKCECallback) {
                // Let onAuthStateChange handle it — do not call getSession() here
                return;
            }

            try {
                const { data: { session } } = await supabase.auth.getSession();
                if (session?.user) {
                    setUser(session.user);
                    await fetchUserRole(session.user.id);
                }
            } catch (err) {
                console.error('Auth init error:', err);
            } finally {
                clearTimeout(safetyTimer);
                setLoading(false);
            }
        };

        initialize();

        return () => {
            clearTimeout(safetyTimer);
            subscription.unsubscribe();
        };
    }, []); // ← removed `navigate` from deps to prevent unnecessary re-runs

    const signOut = async () => {
        const { error } = await supabase.auth.signOut();
        if (!error) {
            setUser(null);
            setRole(null);
            setDepartment(null);
        }
        return { error };
    };

    const value = {
        user,
        role,
        department,
        loading,
        signOut,
        isAdmin: role === 'admin',
        isSuperAdmin: role === 'super_admin',
        isDepartmentAdmin: role === 'department_admin',
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};