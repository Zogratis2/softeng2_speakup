import { useState } from 'react';
import { supabase } from '../supabaseClient';
import { useAuth } from '../contexts/AuthContext';

export const useReports = () => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const createReport = async (reportData) => {
        if (!user) {
            setError('You must be logged in to create a report');
            return { error: 'Not authenticated' };
        }

        setLoading(true);
        setError(null);

        try {
            // 1. Create the report
            const { data: report, error: reportError } = await supabase
                .from('reports')
                .insert({
                    user_id: user.id,
                    author_email: user.email,
                    recipient: reportData.recipient,
                    subject: reportData.subject,
                    message: reportData.message, // You might want to add this column
                    icon: reportData.icon || '📝',
                    status: 'submitted',
                    allow_sharing: reportData.allowSharing || false
                })
                .select()
                .single();

            if (reportError) throw reportError;

            // 2. Add the initial message
            const { error: messageError } = await supabase
                .from('messages')
                .insert({
                    report_id: report.id,
                    sender_email: user.email,
                    sender_type: 'user',
                    message: reportData.message
                });

            if (messageError) throw messageError;

            // 3. Add system confirmation message
            await supabase
                .from('messages')
                .insert({
                    report_id: report.id,
                    sender_email: 'system@speakup.com',
                    sender_type: 'system',
                    message: '✅ Your report has been submitted. The team will review it shortly.',
                    icon: '✅'
                });

            // 4. Handle file attachments if any
            if (reportData.files && reportData.files.length > 0) {
                await uploadAttachments(report.id, reportData.files);
            }

            return { data: report, error: null };

        } catch (err) {
            console.error('Error creating report:', err);
            setError(err.message);
            return { data: null, error: err.message };
        } finally {
            setLoading(false);
        }
    };

    const uploadAttachments = async (reportId, files) => {
        const uploadPromises = files.map(async (file) => {
            const fileExt = file.name.split('.').pop();
            const fileName = `${reportId}/${Date.now()}_${Math.random()}.${fileExt}`;
            const filePath = `attachments/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('report-attachments')
                .upload(filePath, file);

            if (uploadError) throw uploadError;

            // Save attachment reference in database
            const { error: dbError } = await supabase
                .from('attachments')
                .insert({
                    report_id: reportId,
                    file_name: file.name,
                    file_path: filePath,
                    file_size: file.size,
                    file_type: file.type,
                    uploaded_by: user.id
                });

            if (dbError) throw dbError;
        });

        await Promise.all(uploadPromises);
    };

    return {
        createReport,
        loading,
        error
    };
};