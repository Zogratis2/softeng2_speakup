import { useState, useEffect, useCallback } from 'react';
import * as localStorageService from '../services/localStorageService';

export const useLocalReports = () => {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchReports = async () => {
        setLoading(true);
        try {
            const allReports = localStorageService.getReports();
            setReports(allReports);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const createReport = async (reportData) => {
        try {
            const newReport = localStorageService.saveReport(reportData);
            await fetchReports();
            return { data: newReport, error: null };
        } catch (err) {
            return { data: null, error: err.message };
        }
    };

    const addMessage = useCallback((reportId, message, senderType = 'user') => {
        try {
            const newMessage = localStorageService.addMessageToReport(reportId, message, senderType);
            return { data: newMessage, error: null };
        } catch (err) {
            return { data: null, error: err.message };
        }
    }, []);

    const updateStatus = async (reportId, status) => {
        try {
            const updatedReport = localStorageService.updateReportStatus(reportId, status);
            await fetchReports();
            return { data: updatedReport, error: null };
        } catch (err) {
            return { data: null, error: err.message };
        }
    };

    const toggleSharing = async (reportId, allowSharing) => {
        try {
            const updatedReport = localStorageService.toggleReportSharing(reportId, allowSharing);
            await fetchReports();
            return { data: updatedReport, error: null };
        } catch (err) {
            return { data: null, error: err.message };
        }
    };

    const getReport = useCallback((reportId) => {
        return localStorageService.getReportById(reportId);
    }, [])

    const saveDraft = async (draftData) => {
        try {
            const draft = localStorageService.saveDraft(draftData);
            return { data: draft, error: null };
        } catch (err) {
            return { data: null, error: err.message };
        }
    };

    const getDrafts = () => {
        return localStorageService.getDrafts();
    };

    // For demo purposes - add demo data
    const addDemoData = () => {
        localStorageService.addDemoData();
        fetchReports();
    };

    useEffect(() => {
        fetchReports();
    }, []);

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
        addDemoData
    };
};