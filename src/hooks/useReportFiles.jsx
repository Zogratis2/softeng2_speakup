import { useState } from 'react';
import { supabase } from '../supabaseClient';

const ALLOWED_TYPES = [
    'image/png',
    'image/jpeg',
    'image/jpg',
    'application/pdf',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

export const useReportFiles = () => {
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState(null);

    const uploadFiles = async (files, reportId, userId) => {
        setUploading(true);
        setError(null);
        const uploadedFiles = [];

        try {
            for (const file of files) {
                // Validate file type
                if (!ALLOWED_TYPES.includes(file.type)) {
                    throw new Error(`File type not allowed: ${file.name}`);
                }

                // Validate file size
                if (file.size > MAX_FILE_SIZE) {
                    throw new Error(`File too large (max 10MB): ${file.name}`);
                }

                // Upload to Supabase Storage
                // Path: userId/reportId/filename
                const storagePath = `${userId}/${reportId}/${Date.now()}_${file.name}`;

                const { data: storageData, error: storageError } = await supabase.storage
                    .from('report-files')
                    .upload(storagePath, file);

                if (storageError) throw storageError;

                // Get signed URL (valid for 1 year)
                const { data: urlData } = await supabase.storage
                    .from('report-files')
                    .createSignedUrl(storagePath, 60 * 60 * 24 * 365);

                // Save file record to report_files table
                const { data: fileRecord, error: dbError } = await supabase
                    .from('report_files')
                    .insert({
                        report_id: reportId,
                        user_id: userId,
                        file_name: file.name,
                        file_type: file.type,
                        file_size: file.size,
                        storage_path: storagePath,
                        public_url: urlData?.signedUrl || null,
                    })
                    .select()
                    .single();

                if (dbError) throw dbError;
                uploadedFiles.push(fileRecord);
            }

            return { data: uploadedFiles, error: null };
        } catch (err) {
            setError(err.message);
            return { data: null, error: err.message };
        } finally {
            setUploading(false);
        }
    };

    const getFilesForReport = async (reportId) => {
        try {
            const { data, error } = await supabase
                .from('report_files')
                .select('*')
                .eq('report_id', reportId)
                .order('created_at', { ascending: true });

            if (error) throw error;
            return { data, error: null };
        } catch (err) {
            return { data: null, error: err.message };
        }
    };

    const deleteFile = async (fileId, storagePath) => {
        try {
            // Delete from storage
            const { error: storageError } = await supabase.storage
                .from('report-files')
                .remove([storagePath]);

            if (storageError) throw storageError;

            // Delete from table
            const { error: dbError } = await supabase
                .from('report_files')
                .delete()
                .eq('id', fileId);

            if (dbError) throw dbError;
            return { error: null };
        } catch (err) {
            return { error: err.message };
        }
    };

    return {
        uploading,
        error,
        uploadFiles,
        getFilesForReport,
        deleteFile,
    };
};