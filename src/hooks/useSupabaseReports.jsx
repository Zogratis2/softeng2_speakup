import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';

export const useSupabaseReports = () => {
    const { user, role } = useAuth();
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchReports = useCallback(async () => {
        if (!user) {
            setReports([]);
            setLoading(false);
            return;
        }

        console.log('Fetching reports for user:', user.id);
        console.log('User role:', role);

        setLoading(true);
        setError(null);

        try {
            // ✅ FIX: select only needed columns for list views (faster than select('*'))
            const LIST_COLUMNS = 'id, subject, message, recipient, status, icon, created_at, is_announcement, user_id, visible_to, allow_sharing';
            let query = supabase.from('reports').select(LIST_COLUMNS);

            if (role === 'super_admin') {
                query = query.eq('is_announcement', false);

            } else if (role === 'admin') {
                query = query
                    .eq('is_announcement', false)
                    .or(
                        `user_id.eq.${user.id},` +
                        `visible_to.cs.{${user.id}}`
                    );

            } else {
                query = query
                    .eq('is_announcement', false)
                    .or(
                        `user_id.eq.${user.id},` +
                        `visible_to.cs.{${user.id}}`
                    );
            }

            // ✅ FIX: limit to 500 rows — prevents full-table scans on large datasets
            const { data, error: fetchError } = await query
                .order('created_at', { ascending: false })
                .limit(500);

            if (fetchError) throw fetchError;
            setReports(data || []);

        } catch (err) {
            console.error('Error fetching reports:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [user, role]);

    // ── Fixed createReport ────────────────────────────────────────────────────
    const createReport = async (reportData) => {
        try {
            const { data, error } = await supabase
                .from("reports")
                .insert({
                    subject: reportData.subject,
                    message: reportData.message,
                    recipient: reportData.recipient,  // fixed: was reportData.department
                    user_id: user.id,
                    status: 'submitted',
                    icon: reportData.icon || '📝',
                    allow_sharing: reportData.allowSharing ?? false,
                    is_announcement: reportData.recipient === 'Announcement',
                })
                .select('*')  // fixed: plain select, no foreign key join
                .single();

            if (error) {
                console.error('Error creating report:', error);
                return { data: null, error };
            }

            return { data, error: null };

        } catch (err) {
            console.error('Unexpected error creating report:', err);
            return { data: null, error: err };
        }
    };

    // Add a user to the visible_to array
    const addUserToVisible = async (reportId, userId) => {
        try {
            const { data, error } = await supabase
                .from('reports')
                .update({
                    visible_to: supabase.sql`array_append(visible_to, ${userId})`
                })
                .eq('id', reportId)
                .select()
                .single();

            if (error) throw error;
            return { data, error: null };
        } catch (err) {
            return { data: null, error: err.message };
        }
    };

    // Remove a user from the visible_to array
    const removeUserFromVisible = async (reportId, userId) => {
        try {
            const { data, error } = await supabase
                .from('reports')
                .update({
                    visible_to: supabase.sql`array_remove(visible_to, ${userId})`
                })
                .eq('id', reportId)
                .select()
                .single();

            if (error) throw error;
            return { data, error: null };
        } catch (err) {
            return { data: null, error: err.message };
        }
    };

    const canUserSeeReport = async (reportId, userId) => {
        const { data, error } = await supabase
            .from('reports')
            .select('user_id, visible_to')
            .eq('id', reportId)
            .single();

        if (error) return false;

        return data.user_id === userId ||
            (data.visible_to && data.visible_to.includes(userId));
    };

    const getReport = useCallback(async (reportId) => {
        try {
            const { data, error } = await supabase
                .from('reports')
                .select('*')
                .eq('id', reportId)
                .single();

            if (error) throw error;
            return data;
        } catch (err) {
            console.error('Error fetching report:', err.message);
            return null;
        }
    }, []);

    const updateStatus = async (reportId, status) => {
        try {
            const { data, error } = await supabase
                .from('reports')
                .update({ status })
                .eq('id', reportId)
                .select()
                .single();

            if (error) throw error;
            await fetchReports();
            return { data, error: null };
        } catch (err) {
            return { data: null, error: err.message };
        }
    };

    const toggleSharing = async (reportId, allowSharing) => {
        try {
            const { data, error } = await supabase
                .from('reports')
                .update({ allow_sharing: allowSharing })
                .eq('id', reportId)
                .select()
                .single();

            if (error) throw error;
            await fetchReports();
            return { data, error: null };
        } catch (err) {
            return { data: null, error: err.message };
        }
    };

    const addMessage = useCallback((reportId, message, senderType = 'user') => {
        console.warn('addMessage: not yet implemented in Supabase');
        return { data: null, error: null };
    }, []);

    const saveDraft = async (draftData) => {
        console.warn('saveDraft: not yet implemented in Supabase');
        return { data: null, error: null };
    };

    const getDrafts = () => {
        console.warn('getDrafts: not yet implemented in Supabase');
        return [];
    };

    const addDemoData = () => {
        console.warn('addDemoData: not available in Supabase mode');
    };

    useEffect(() => {
        if (user) {
            fetchReports();
        }
    }, [user, role, fetchReports]);

    // Add this useEffect below the existing one at the bottom of the hook
useEffect(() => {
    if (!user) return;

    const channel = supabase
        .channel('reports-list-changes')
        .on(
            'postgres_changes',
            { event: 'UPDATE', schema: 'public', table: 'reports' },
            (payload) => {
                setReports(prev =>
                    prev.map(r => r.id === payload.new.id ? { ...r, ...payload.new } : r)
                );
            }
        )
        .subscribe();

    return () => supabase.removeChannel(channel);
}, [user]);

    return {
        reports,
        loading,
        error,
        fetchReports,
        createReport,
        addMessage,
        updateStatus,
        toggleSharing,
        getReport,
        saveDraft,
        getDrafts,
        addDemoData,
    };
};