import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';

export const useAnnouncements = () => {
    const { user, role } = useAuth();
    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchAnnouncements = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            let query = supabase
                .from('reports')
                .select('*')
                .eq('is_announcement', true)
                .order('created_at', { ascending: false });

            const { data, error: fetchError } = await query;

            if (fetchError) throw fetchError;
            setAnnouncements(data || []);
        } catch (err) {
            console.error('Error fetching announcements:', err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, []);

    const createAnnouncement = async (announcementData) => {
        try {
            const { data: { user: authUser } } = await supabase.auth.getUser();
            if (!authUser) throw new Error('Not authenticated');

            // Check if user is admin or super_admin
            const { data: profile } = await supabase
                .from('profiles')
                .select('role')
                .eq('id', authUser.id)
                .single();

            if (profile?.role !== 'admin' && profile?.role !== 'super_admin') {
                throw new Error('Only admins can create announcements');
            }

            const { data, error } = await supabase
                .from('reports')
                .insert([{
                    user_id: authUser.id,
                    author_email: authUser.email,
                    recipient: "Announcement",
                    subject: announcementData.subject,
                    message: announcementData.message,
                    icon: announcementData.icon || '📢',
                    status: 'published',
                    allow_sharing: false,
                    is_announcement: true,
                    visible_to: null, // Everyone can see
                }])
                .select()
                .single();

            if (error) throw error;
            await fetchAnnouncements();
            return { data, error: null };
        } catch (err) {
            return { data: null, error: err.message };
        }
    };

    useEffect(() => {
        fetchAnnouncements();
    }, [fetchAnnouncements]);

    return {
        announcements,
        loading,
        error,
        fetchAnnouncements,
        createAnnouncement,
    };
};