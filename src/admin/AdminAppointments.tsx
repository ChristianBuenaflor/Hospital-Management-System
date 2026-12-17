import { useState, useEffect, useCallback, useDeferredValue } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Eye, Mail, Phone, Search, Stethoscope, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { AdminTableActionMenu } from './components/AdminTableActionMenu';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import API_BASE_URL from '@/utils/api';
import type { Appointment, AppointmentsResponse } from '@/types/types';

type AdminAppointment = Appointment & {
    payment_status?: string | null;
    cancellation_reason?: string | null;
    rejection_reason?: string | null;
    requested_appointment_date?: string | null;
    requested_appointment_time?: string | null;
};

interface AppointmentActionMenuProps {
    appointment: AdminAppointment;
    isProcessing: boolean;
    onViewDetails: (appointment: AdminAppointment) => void;
    onApprove: (appointment: AdminAppointment) => void;
    onReject: (appointment: AdminAppointment) => void;
    onCancel: (appointment: AdminAppointment) => void;
}

function AppointmentActionMenu({
    appointment,
    isProcessing,
    onViewDetails,
    onApprove,
    onReject,
    onCancel,
}: AppointmentActionMenuProps) {
    const status = appointment.status.toLowerCase();
    const isReschedulePending = status === 'reschedule pending';

    return (
        <AdminTableActionMenu ariaLabel={`Actions for appointment ${appointment.appointment_no}`}>
                    <Button
                        type="button"
                        variant="ghost"
                        className="h-10 justify-start"
                        onClick={() => onViewDetails(appointment)}
                    >
                        <Eye className="mr-2 h-4 w-4" aria-hidden="true" />
                        {isReschedulePending ? 'View reschedule request' : 'View details'}
                    </Button>
                    {status === 'pending' && (
                        <>
                            <Button
                                type="button"
                                variant="ghost"
                                className="h-10 justify-start text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                                disabled={isProcessing}
                                onClick={() => onApprove(appointment)}
                            >
                                <Check className="mr-2 h-4 w-4" aria-hidden="true" />
                                Approve
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                className="h-10 justify-start text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                                disabled={isProcessing}
                                onClick={() => onReject(appointment)}
                            >
                                <X className="mr-2 h-4 w-4" aria-hidden="true" />
                                Reject
                            </Button>
                        </>
                    )}
                    {['approved', 'confirmed', 'scheduled'].includes(status) && (
                        <Button
                            type="button"
                            variant="ghost"
                            className="h-10 justify-start text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                            disabled={isProcessing}
                            onClick={() => onCancel(appointment)}
                        >
                            <X className="mr-2 h-4 w-4" aria-hidden="true" />
                            Cancel appointment
                        </Button>
                    )}
                    {isReschedulePending && (
                        <>
                            <Button type="button" variant="ghost" disabled className="h-10 justify-start">
                                <Check className="mr-2 h-4 w-4" aria-hidden="true" />
                                Approve new schedule
                            </Button>
                            <Button type="button" variant="ghost" disabled className="h-10 justify-start">
                                <X className="mr-2 h-4 w-4" aria-hidden="true" />
                                Reject new schedule
                            </Button>
                            <p className="px-3 pb-1 text-xs leading-5 text-slate-500">
                                Reschedule actions are not supported by the current API.
                            </p>
                        </>
                    )}
        </AdminTableActionMenu>
    );
}

export function AdminAppointmentsTab() {
    const [appointments, setAppointments] = useState<AdminAppointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const deferredSearchTerm = useDeferredValue(searchTerm);
    const [statusFilter, setStatusFilter] = useState('all');
    const [paymentFilter, setPaymentFilter] = useState('');
    const [doctorFilter, setDoctorFilter] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedAppointment, setSelectedAppointment] = useState<AdminAppointment | null>(null);
    const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
    const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false);
    const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
    const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
    const [rejectionReason, setRejectionReason] = useState('');
    const [isProcessing, setIsProcessing] = useState(false);

    const fetchAppointments = useCallback(async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            // shortcut: loads all pages for local filters; move filters server-side if appointment volume grows.
            const params = new URLSearchParams({ page: '1', per_page: '50' });
            const response = await fetch(`${API_BASE_URL}/getappointments?${params}`, {
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                }
            });

            const data: AppointmentsResponse = await response.json();

            if (!response.ok || !data.isSuccess || !data.data || !data.pagination) {
                throw new Error(data.message || 'Failed to fetch appointments');
            }

            const allAppointments: AdminAppointment[] = [...data.data];
            for (let page = 2; page <= data.pagination.last_page; page += 1) {
                const pageParams = new URLSearchParams({ page: page.toString(), per_page: '50' });
                const pageResponse = await fetch(`${API_BASE_URL}/getappointments?${pageParams}`, {
                    headers: {
                        "Authorization": `Bearer ${token}`,
                        "Content-Type": "application/json"
                    }
                });
                const pageData: AppointmentsResponse = await pageResponse.json();
                if (!pageResponse.ok || !pageData.isSuccess || !pageData.data) {
                    throw new Error(pageData.message || 'Failed to load all appointment pages');
                }
                allAppointments.push(...pageData.data);
            }

            setAppointments(allAppointments);
        } catch (error) {
            console.error('Error fetching appointments:', error);
            toast.error(error instanceof Error ? error.message : 'Failed to load appointments');
            setAppointments([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAppointments();
    }, [fetchAppointments]);

    const handleSearchChange = (value: string) => {
        setSearchTerm(value);
        setCurrentPage(1);
    };

    const handleClearFilters = () => {
        setSearchTerm('');
        setStatusFilter('all');
        setPaymentFilter('');
        setDoctorFilter('');
        setDateFrom('');
        setDateTo('');
        setCurrentPage(1);
    };

    // shortcut: client checks cannot prevent concurrent approvals; the API must enforce conflicts too.
    const hasScheduleConflict = (appointment: AdminAppointment) =>
        appointments.some(other =>
            other.id !== appointment.id
            && other.doctor_id === appointment.doctor_id
            && other.appointment_date.slice(0, 10) === appointment.appointment_date.slice(0, 10)
            && other.appointment_time === appointment.appointment_time
            && ['approved', 'confirmed', 'scheduled', 'reschedule pending'].includes(other.status.toLowerCase())
        );

    const openApproveDialog = (appointment: AdminAppointment) => {
        setSelectedAppointment(appointment);
        setIsDetailsDialogOpen(false);
        setIsApproveDialogOpen(true);
    };

    const handleApprove = async () => {
        if (!selectedAppointment) return;
        if (hasScheduleConflict(selectedAppointment)) {
            toast.error('This doctor already has an appointment at that time.');
            return;
        }

        try {
            setIsProcessing(true);
            const token = localStorage.getItem('token');

            const response = await fetch(`${API_BASE_URL}/approveappointment/${selectedAppointment.id}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
            });
            const data = await response.json();
            if (!response.ok || !data.isSuccess) {
                throw new Error(data.message || 'Failed to approve appointment');
            }
            toast.success(data.message || 'Appointment approved successfully!');
            setIsApproveDialogOpen(false);
            setSelectedAppointment(null);
            setCurrentPage(1);
            await fetchAppointments();
        } catch (error) {
            console.error('Error approving appointment:', error);
            toast.error(error instanceof Error ? error.message : 'Error approving appointment. Please try again.');
        } finally {
            setIsProcessing(false);
        }
    };

    const handleReject = async () => {
        if (!selectedAppointment || !rejectionReason.trim()) return;
        try {
            setIsProcessing(true);
            const token = localStorage.getItem('token');

            const response = await fetch(`${API_BASE_URL}/rejectappointment/${selectedAppointment.id}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
                body: JSON.stringify({
                    rejection_reason: rejectionReason.trim()
                }),
            });

            const data = await response.json();
            if (!response.ok || !data.isSuccess) {
                throw new Error(data.message || 'Failed to reject appointment');
            }
            toast.success(data.message || 'Appointment rejected successfully!');
            setIsRejectDialogOpen(false);
            setRejectionReason('');
            setSelectedAppointment(null);
            setCurrentPage(1);
            await fetchAppointments();
        } catch (error) {
            console.error('Error rejecting appointment:', error);
            toast.error(error instanceof Error ? error.message : 'Error rejecting appointment. Please try again.');
        } finally {
            setIsProcessing(false);
        }
    };

    const openRejectDialog = (appointment: AdminAppointment) => {
        setSelectedAppointment(appointment);
        setIsDetailsDialogOpen(false);
        setIsRejectDialogOpen(true);
    };

    const closeRejectDialog = () => {
        setIsRejectDialogOpen(false);
        setRejectionReason('');
        setSelectedAppointment(null);
    };

    const openCancelDialog = (appointment: AdminAppointment) => {
        setSelectedAppointment(appointment);
        setIsDetailsDialogOpen(false);
        setIsCancelDialogOpen(true);
    };

    const handleCancel = async () => {
        if (!selectedAppointment) return;
        try {
            setIsProcessing(true);
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_BASE_URL}/cancelappointment/${selectedAppointment.id}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                },
            });
            const data = await response.json();
            if (!response.ok || !data.isSuccess) {
                throw new Error(data.message || 'Failed to cancel appointment');
            }
            toast.success(data.message || 'Appointment cancelled successfully!');
            setIsCancelDialogOpen(false);
            setSelectedAppointment(null);
            setCurrentPage(1);
            await fetchAppointments();
        } catch (error) {
            console.error('Error cancelling appointment:', error);
            toast.error(error instanceof Error ? error.message : 'Failed to cancel appointment');
        } finally {
            setIsProcessing(false);
        }
    };

    const handlePageChange = (newPage: number) => {
        setCurrentPage(newPage);
    };

    const formatDate = (dateString: string) => {
        if (!dateString) return 'Date unavailable';
        const [year, month, day] = dateString.split(/[T ]/)[0].split('-').map(Number);
        const date = new Date(year, month - 1, day);
        return date.toLocaleDateString('en-US', {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    };

    const formatTime = (timeString: string) => {
        if (!timeString) return 'Time unavailable';
        const [hours, minutes] = timeString.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const displayHour = hour % 12 || 12;
        return `${displayHour}:${minutes.padStart(2, '0')} ${ampm}`;
    };

    const getStatusGroup = (status: string) => {
        const statusLower = status.toLowerCase();
        if (statusLower === 'confirmed' || statusLower === 'scheduled') return 'approved';
        return statusLower;
    };

    const getStatusBadge = (status: string) => {
        const statusLower = status.toLowerCase();
        const classNames = {
            pending: 'border-amber-200 bg-amber-50 text-amber-800',
            approved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
            confirmed: 'border-emerald-200 bg-emerald-50 text-emerald-800',
            scheduled: 'border-emerald-200 bg-emerald-50 text-emerald-800',
            'reschedule pending': 'border-violet-200 bg-violet-50 text-violet-800',
            cancelled: 'border-rose-200 bg-rose-50 text-rose-800',
            rejected: 'border-rose-200 bg-rose-50 text-rose-800',
            completed: 'border-slate-200 bg-slate-100 text-slate-700',
        };
        const className = classNames[statusLower as keyof typeof classNames] ?? 'border-slate-200 bg-white text-slate-700';
        return <Badge variant="outline" className={className}>{status}</Badge>;
    };

    const getPaymentBadge = (paymentStatus?: string | null) => {
        if (!paymentStatus) {
            return <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-500">Unavailable</Badge>;
        }
        const normalized = paymentStatus.toLowerCase();
        const classes = normalized === 'paid'
            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
            : normalized === 'refunded'
                ? 'border-violet-200 bg-violet-50 text-violet-800'
                : normalized === 'unpaid'
                    ? 'border-amber-200 bg-amber-50 text-amber-800'
                    : 'border-slate-200 bg-slate-50 text-slate-700';
        const label = normalized === 'paid' ? 'Paid'
            : normalized === 'unpaid' ? 'Unpaid'
                : normalized === 'refunded' ? 'Refunded' : paymentStatus;
        return <Badge variant="outline" className={classes}>{label}</Badge>;
    };

    const openDetailsDialog = (appointment: AdminAppointment) => {
        setSelectedAppointment(appointment);
        setIsDetailsDialogOpen(true);
    };

    const getStatusActions = (appointment: AdminAppointment, inDetails = false) => {
        const status = appointment.status.toLowerCase();
        const isReschedulePending = status === 'reschedule pending';
        if (!inDetails) {
            return (
                <AppointmentActionMenu
                    appointment={appointment}
                    isProcessing={isProcessing}
                    onViewDetails={openDetailsDialog}
                    onApprove={openApproveDialog}
                    onReject={openRejectDialog}
                    onCancel={openCancelDialog}
                />
            );
        }

        return (
            <div className="flex flex-wrap items-center gap-2">
                {status === 'pending' && (
                    <>
                        <Button
                            type="button"
                            size="sm"
                            className="h-9 bg-emerald-600 hover:bg-emerald-700"
                            onClick={() => openApproveDialog(appointment)}
                            disabled={isProcessing}
                        >
                            <Check className="mr-1.5 h-4 w-4" aria-hidden="true" />
                            Approve
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-9 border-rose-200 text-rose-700 hover:bg-rose-50"
                            onClick={() => openRejectDialog(appointment)}
                            disabled={isProcessing}
                        >
                            <X className="mr-1.5 h-4 w-4" aria-hidden="true" />
                            Reject
                        </Button>
                    </>
                )}
                {['approved', 'confirmed', 'scheduled'].includes(status) && (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 border-rose-200 text-rose-700 hover:bg-rose-50"
                        onClick={() => openCancelDialog(appointment)}
                        disabled={isProcessing}
                    >
                        <X className="mr-1.5 h-4 w-4" aria-hidden="true" />
                        Cancel appointment
                    </Button>
                )}
                {isReschedulePending && (
                    <>
                        <Button
                            type="button"
                            size="sm"
                            disabled
                            title="Reschedule approval is not supported by the current appointment API."
                        aria-describedby={`reschedule-action-note-${appointment.id}`}
                            className="h-9"
                        >
                            Approve new schedule
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled
                            title="Reschedule rejection is not supported by the current appointment API."
                            aria-describedby={`reschedule-action-note-${appointment.id}`}
                            className="h-9"
                        >
                            Reject new schedule
                        </Button>
                        <span id={`reschedule-action-note-${appointment.id}`} className="text-xs text-slate-500">
                            Reschedule actions are not supported by the current API.
                        </span>
                    </>
                )}
            </div>
        );
    };

    const statusTabs = [
        { value: 'all', label: 'All' },
        { value: 'pending', label: 'Pending' },
        { value: 'approved', label: 'Approved' },
        { value: 'reschedule pending', label: 'Reschedule Pending' },
        { value: 'completed', label: 'Completed' },
        { value: 'cancelled', label: 'Cancelled' },
        { value: 'rejected', label: 'Rejected' },
    ];

    const doctorOptions = [...new Map(
        appointments.map(appointment => [appointment.doctor_id, appointment.doctor.doctor_name])
    )].sort((a, b) => a[1].localeCompare(b[1]));

    const baseFilteredAppointments = appointments.filter(appointment => {
        const search = deferredSearchTerm.trim().toLowerCase();
        const matchesSearch = !search
            || appointment.patient.full_name.toLowerCase().includes(search)
            || appointment.doctor.doctor_name.toLowerCase().includes(search)
            || appointment.appointment_no.toLowerCase().includes(search);
        const paymentStatus = appointment.payment_status?.toLowerCase() ?? '';
        const matchesPayment = !paymentFilter
            || (paymentFilter === 'unavailable' ? !paymentStatus : paymentStatus === paymentFilter);
        const appointmentDate = appointment.appointment_date.split(/[T ]/)[0];
        const matchesDates = (!dateFrom || appointmentDate >= dateFrom)
            && (!dateTo || appointmentDate <= dateTo);
        return matchesSearch
            && (!doctorFilter || appointment.doctor_id === doctorFilter)
            && matchesPayment
            && matchesDates;
    });

    const getStatusCount = (status: string) => {
        if (status === 'all') return baseFilteredAppointments.length;
        return baseFilteredAppointments.filter(appointment => getStatusGroup(appointment.status) === status).length;
    };

    const filteredAppointments = statusFilter === 'all'
        ? baseFilteredAppointments
        : baseFilteredAppointments.filter(appointment => getStatusGroup(appointment.status) === statusFilter);
    const pageSize = 10;
    const totalPages = Math.max(1, Math.ceil(filteredAppointments.length / pageSize));
    const pageAppointments = filteredAppointments.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    const firstResult = filteredAppointments.length === 0 ? 0 : (currentPage - 1) * pageSize + 1;
    const lastResult = Math.min(currentPage * pageSize, filteredAppointments.length);
    const hasActiveFilters = Boolean(searchTerm || statusFilter !== 'all' || paymentFilter || doctorFilter || dateFrom || dateTo);

    if (loading) {
        return (
            <div className="flex min-h-64 items-center justify-center p-8">
                <div className="flex items-center gap-3 text-sm text-slate-600">
                    <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                    Loading appointments...
                </div>
            </div>
        );
    }

    return (
        <div className="p-4 sm:p-6 lg:p-8">
            <section className="mb-6 flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-slate-900">All Appointments</h1>
                    <p className="mt-1 text-sm text-slate-600">Review appointment requests and schedules.</p>
                </div>
                <div className="relative w-full xl:max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <Input
                        type="search"
                        aria-label="Search patients, doctors, or appointment numbers"
                        placeholder="Search patient, doctor, or reference"
                        value={searchTerm}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        className="h-11 border-slate-200 bg-white pl-10 focus-visible:ring-indigo-500"
                    />
                </div>
            </section>

            <section aria-label="Appointment filters" className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                    <div className="space-y-1.5">
                        <Label htmlFor="admin-payment-filter" className="text-xs font-medium text-slate-600">Payment status</Label>
                        <select
                            id="admin-payment-filter"
                            value={paymentFilter}
                            onChange={(e) => { setPaymentFilter(e.target.value); setCurrentPage(1); }}
                            className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                            <option value="">All payment statuses</option>
                            <option value="paid">Paid</option>
                            <option value="unpaid">Unpaid</option>
                            <option value="refunded">Refunded</option>
                            <option value="unavailable">Not provided</option>
                        </select>
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="admin-doctor-filter" className="text-xs font-medium text-slate-600">Doctor</Label>
                        <select
                            id="admin-doctor-filter"
                            value={doctorFilter}
                            onChange={(e) => { setDoctorFilter(e.target.value); setCurrentPage(1); }}
                            className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                            <option value="">All doctors</option>
                            {doctorOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                        </select>
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="admin-date-from" className="text-xs font-medium text-slate-600">From date</Label>
                        <Input
                            id="admin-date-from"
                            type="date"
                            value={dateFrom}
                            onChange={(e) => { setDateFrom(e.target.value); setCurrentPage(1); }}
                            className="h-10 border-slate-200 focus-visible:ring-indigo-500"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="admin-date-to" className="text-xs font-medium text-slate-600">To date</Label>
                        <Input
                            id="admin-date-to"
                            type="date"
                            value={dateTo}
                            onChange={(e) => { setDateTo(e.target.value); setCurrentPage(1); }}
                            className="h-10 border-slate-200 focus-visible:ring-indigo-500"
                        />
                    </div>
                    <div className="flex items-end">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleClearFilters}
                            disabled={!hasActiveFilters}
                            className="h-10 w-full border-slate-200"
                        >
                            Clear filters
                        </Button>
                    </div>
                </div>
            </section>

            <nav aria-label="Filter appointments by status" className="mb-4 flex gap-2 overflow-x-auto pb-2">
                {statusTabs.map(tab => (
                    <button
                        key={tab.value}
                        type="button"
                        aria-pressed={statusFilter === tab.value}
                        onClick={() => { setStatusFilter(tab.value); setCurrentPage(1); }}
                        className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${statusFilter === tab.value
                            ? 'border-indigo-700 bg-indigo-700 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                            }`}
                    >
                        {tab.label}
                        <span className={`rounded-full px-2 py-0.5 text-xs ${statusFilter === tab.value ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'}`}>
                            {getStatusCount(tab.value)}
                        </span>
                    </button>
                ))}
            </nav>

            <section aria-label="Appointment results" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                {filteredAppointments.length === 0 ? (
                    <div className="px-5 py-16 text-center">
                        <CalendarDays className="mx-auto h-9 w-9 text-indigo-300" aria-hidden="true" />
                        <h2 className="mt-3 text-base font-semibold text-slate-900">No appointments found</h2>
                        <p className="mt-1 text-sm text-slate-600">
                            {appointments.length === 0 ? 'Appointments will appear here when available.' : 'Try adjusting your search or filters.'}
                        </p>
                        {hasActiveFilters && (
                            <Button type="button" variant="outline" onClick={handleClearFilters} className="mt-4">
                                Clear filters
                            </Button>
                        )}
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[1480px] border-collapse text-left">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50">
                                        {['Patient', 'Doctor', 'Appointment date & time', 'Contact', 'Reason', 'Appointment status', 'Payment status', 'Actions'].map(label => (
                                            <th key={label} scope="col" className="px-4 py-3.5 text-xs font-semibold text-slate-600">
                                                {label}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {pageAppointments.map(appointment => (
                                        <tr key={appointment.id} className="odd:bg-white even:bg-slate-50/50 hover:bg-indigo-50/40">
                                            <td className="px-4 py-4">
                                                <div className="flex min-w-[170px] items-center gap-3">
                                                    {appointment.patient.profile_img ? (
                                                        <img
                                                            src={appointment.patient.profile_img}
                                                            alt=""
                                                            className="h-10 w-10 shrink-0 rounded-full bg-slate-100 object-cover"
                                                        />
                                                    ) : (
                                                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-semibold text-indigo-700">
                                                            {appointment.patient.full_name.split(' ').map(part => part[0]).join('').slice(0, 2)}
                                                        </span>
                                                    )}
                                                    <span>
                                                        <span className="block font-medium text-slate-900">{appointment.patient.full_name}</span>
                                                        <span className="mt-0.5 block text-xs text-slate-500">
                                                            {appointment.patient.age ? `${appointment.patient.age} yrs` : 'Age unavailable'}
                                                            {appointment.patient.gender ? ` · ${appointment.patient.gender}` : ''}
                                                        </span>
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="flex min-w-[165px] items-center gap-2.5">
                                                    {appointment.doctor.profile_img ? (
                                                        <img src={appointment.doctor.profile_img} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
                                                    ) : (
                                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-700">
                                                            <Stethoscope className="h-4 w-4" aria-hidden="true" />
                                                        </span>
                                                    )}
                                                    <span>
                                                        <span className="block font-medium text-slate-800">{appointment.doctor.doctor_name}</span>
                                                        <span className="block text-xs text-slate-500">
                                                            {appointment.doctor.specialization?.specialization_name || appointment.doctor.qualifications || 'Specialty unavailable'}
                                                        </span>
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="min-w-[170px] space-y-1.5 text-sm">
                                                    <div className="flex items-center gap-2 text-slate-700">
                                                        <CalendarDays className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                                                        {formatDate(appointment.appointment_date)}
                                                    </div>
                                                    <div className="flex items-center gap-2 text-slate-600">
                                                        <Clock3 className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                                                        {formatTime(appointment.appointment_time)}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="min-w-[190px] space-y-1.5 text-xs">
                                                    <a href={`mailto:${appointment.patient.email}`} className="flex items-center gap-2 text-slate-700 hover:text-indigo-700">
                                                        <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                                                        <span className="break-all">{appointment.patient.email || 'Email unavailable'}</span>
                                                    </a>
                                                    {appointment.patient.phone_number ? (
                                                        <a href={`tel:${appointment.patient.phone_number}`} className="flex items-center gap-2 text-slate-600 hover:text-indigo-700">
                                                            <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                                                            {appointment.patient.phone_number}
                                                        </a>
                                                    ) : (
                                                        <span className="flex items-center gap-2 text-slate-400">
                                                            <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                                            Phone unavailable
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-4 py-4">
                                                <p title={appointment.reason_for_visit} className="line-clamp-2 min-w-[140px] max-w-[190px] text-sm leading-5 text-slate-700">
                                                    {appointment.reason_for_visit || 'Not provided'}
                                                </p>
                                            </td>
                                            <td className="px-4 py-4">{getStatusBadge(appointment.status)}</td>
                                            <td className="px-4 py-4">{getPaymentBadge(appointment.payment_status)}</td>
                                            <td className="px-4 py-4">{getStatusActions(appointment)}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-sm text-slate-500">
                                Showing {firstResult}–{lastResult} of {filteredAppointments.length} appointments
                            </p>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={currentPage === 1}
                                    onClick={() => handlePageChange(currentPage - 1)}
                                    className="border-slate-200"
                                >
                                    <ChevronLeft className="mr-1 h-4 w-4" aria-hidden="true" />
                                    Previous
                                </Button>
                                <span className="px-2 text-sm text-slate-600">Page {currentPage} of {totalPages}</span>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={currentPage >= totalPages}
                                    onClick={() => handlePageChange(currentPage + 1)}
                                    className="border-slate-200"
                                >
                                    Next
                                    <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
                                </Button>
                            </div>
                        </div>
                    </>
                )}
            </section>

            <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                    {selectedAppointment && (
                        <>
                            <DialogHeader>
                                <DialogTitle className="flex flex-wrap items-center gap-2">
                                    Appointment details
                                    {getStatusBadge(selectedAppointment.status)}
                                </DialogTitle>
                                <DialogDescription>
                                    Reference {selectedAppointment.appointment_no}
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="rounded-lg border border-slate-200 p-4">
                                    <h3 className="text-sm font-semibold text-slate-900">Patient</h3>
                                    <p className="mt-2 font-medium text-slate-800">{selectedAppointment.patient.full_name}</p>
                                    <p className="mt-1 text-sm text-slate-600">
                                        {selectedAppointment.patient.age ? `${selectedAppointment.patient.age} years` : 'Age unavailable'}
                                        {selectedAppointment.patient.gender ? ` · ${selectedAppointment.patient.gender}` : ''}
                                    </p>
                                    <p className="mt-1 text-sm text-slate-600">{selectedAppointment.patient.email}</p>
                                    <p className="text-sm text-slate-600">{selectedAppointment.patient.phone_number || 'Phone unavailable'}</p>
                                </div>
                                <div className="rounded-lg border border-slate-200 p-4">
                                    <h3 className="text-sm font-semibold text-slate-900">Doctor</h3>
                                    <p className="mt-2 font-medium text-slate-800">{selectedAppointment.doctor.doctor_name}</p>
                                    <p className="mt-1 text-sm text-slate-600">
                                        {selectedAppointment.doctor.specialization?.specialization_name || selectedAppointment.doctor.qualifications || 'Specialty unavailable'}
                                    </p>
                                    <p className="mt-1 text-sm text-slate-600">{selectedAppointment.doctor.email || 'Email unavailable'}</p>
                                </div>
                                <div className="rounded-lg border border-slate-200 p-4">
                                    <h3 className="text-sm font-semibold text-slate-900">Schedule</h3>
                                    <p className="mt-2 text-sm text-slate-700">
                                        {formatDate(selectedAppointment.appointment_date)} at {formatTime(selectedAppointment.appointment_time)}
                                    </p>
                                    {selectedAppointment.status.toLowerCase() === 'reschedule pending' && (
                                        <div className="mt-3 rounded-md bg-violet-50 p-3">
                                            <p className="text-xs font-semibold text-violet-900">Requested new schedule</p>
                                            <p className="mt-1 text-sm text-violet-800">
                                                {selectedAppointment.requested_appointment_date && selectedAppointment.requested_appointment_time
                                                    ? `${formatDate(selectedAppointment.requested_appointment_date)} at ${formatTime(selectedAppointment.requested_appointment_time)}`
                                                    : 'Requested schedule details are not included in the appointment response.'}
                                            </p>
                                        </div>
                                    )}
                                </div>
                                <div className="rounded-lg border border-slate-200 p-4">
                                    <h3 className="text-sm font-semibold text-slate-900">Payment status</h3>
                                    <div className="mt-2">{getPaymentBadge(selectedAppointment.payment_status)}</div>
                                </div>
                                <div className="rounded-lg border border-slate-200 p-4 sm:col-span-2">
                                    <h3 className="text-sm font-semibold text-slate-900">Reason for visit</h3>
                                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                                        {selectedAppointment.reason_for_visit || 'Not provided'}
                                    </p>
                                    <h4 className="mt-4 text-sm font-semibold text-slate-900">Additional notes</h4>
                                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                                        {selectedAppointment.notes || 'No additional notes provided.'}
                                    </p>
                                    {selectedAppointment.rejection_reason && (
                                        <>
                                            <h4 className="mt-4 text-sm font-semibold text-rose-800">Rejection reason</h4>
                                            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-rose-800">{selectedAppointment.rejection_reason}</p>
                                        </>
                                    )}
                                    {selectedAppointment.cancellation_reason && (
                                        <>
                                            <h4 className="mt-4 text-sm font-semibold text-rose-800">Cancellation reason</h4>
                                            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-rose-800">{selectedAppointment.cancellation_reason}</p>
                                        </>
                                    )}
                                </div>
                                <div className="rounded-lg border border-slate-200 p-4 sm:col-span-2">
                                    <h3 className="text-sm font-semibold text-slate-900">Appointment history</h3>
                                    <div className="mt-3 space-y-3 border-l border-slate-200 pl-4">
                                        <div className="relative">
                                            <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-indigo-500 ring-4 ring-white" />
                                            <p className="text-sm font-medium text-slate-800">Appointment created</p>
                                            <p className="text-xs text-slate-500">{new Date(selectedAppointment.created_at).toLocaleString()}</p>
                                        </div>
                                        <div className="relative">
                                            <span className="absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full bg-slate-400 ring-4 ring-white" />
                                            <p className="text-sm font-medium text-slate-800">Current status: {selectedAppointment.status}</p>
                                            <p className="text-xs text-slate-500">Last updated {new Date(selectedAppointment.updated_at).toLocaleString()}</p>
                                        </div>
                                    </div>
                                    <p className="mt-3 text-xs leading-5 text-slate-500">
                                        The appointment service provides creation and last-updated timestamps only; intermediate status changes are not available.
                                    </p>
                                </div>
                            </div>
                            <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                                {getStatusActions(selectedAppointment, true)}
                                <Button type="button" variant="outline" onClick={() => setIsDetailsDialogOpen(false)}>
                                    Close
                                </Button>
                            </DialogFooter>
                        </>
                    )}
                </DialogContent>
            </Dialog>

            <Dialog open={isApproveDialogOpen} onOpenChange={setIsApproveDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Approve appointment?</DialogTitle>
                        <DialogDescription>
                            Confirm the appointment request for {selectedAppointment?.patient.full_name}.
                        </DialogDescription>
                    </DialogHeader>
                    {selectedAppointment && (
                        <div className="rounded-lg bg-slate-50 p-4 text-sm">
                            <p className="font-medium text-slate-900">{selectedAppointment.doctor.doctor_name}</p>
                            <p className="mt-1 text-slate-600">
                                {formatDate(selectedAppointment.appointment_date)} at {formatTime(selectedAppointment.appointment_time)}
                            </p>
                        </div>
                    )}
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button type="button" variant="outline" onClick={() => setIsApproveDialogOpen(false)} disabled={isProcessing}>
                            Keep pending
                        </Button>
                        <Button type="button" onClick={handleApprove} disabled={isProcessing} className="bg-emerald-600 hover:bg-emerald-700">
                            {isProcessing ? 'Approving...' : 'Confirm approval'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={isRejectDialogOpen} onOpenChange={closeRejectDialog}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Reject appointment?</DialogTitle>
                        <DialogDescription>
                            Are you sure you want to reject the appointment with {selectedAppointment?.patient.full_name}?
                            Enter a reason that will be included in the rejection request.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2">
                        <Label htmlFor="rejectionReason">Reason for rejection</Label>
                        <Textarea
                            id="rejectionReason"
                            placeholder="Enter the reason for rejecting this appointment..."
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            rows={3}
                        />
                    </div>
                    <DialogFooter className="flex gap-2 sm:gap-0">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={closeRejectDialog}
                            disabled={isProcessing}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleReject}
                            disabled={isProcessing || !rejectionReason.trim()}
                        >
                            {isProcessing ? 'Rejecting...' : 'Reject Appointment'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Cancel appointment?</DialogTitle>
                        <DialogDescription>
                            This will cancel the approved appointment for {selectedAppointment?.patient.full_name} and cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2">
                        <Label htmlFor="admin-cancellation-reason">Cancellation reason</Label>
                        <Textarea
                            id="admin-cancellation-reason"
                            disabled
                            rows={3}
                            placeholder="Reason capture is not available yet."
                        />
                        <p className="text-xs leading-5 text-slate-500">
                            The current cancellation API does not accept a reason.
                        </p>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button type="button" variant="outline" onClick={() => setIsCancelDialogOpen(false)} disabled={isProcessing}>
                            Keep appointment
                        </Button>
                        <Button type="button" variant="destructive" onClick={handleCancel} disabled={isProcessing}>
                            {isProcessing ? 'Cancelling...' : 'Confirm cancellation'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}