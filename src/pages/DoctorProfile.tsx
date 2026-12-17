import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Briefcase, GraduationCap, DollarSign, Calendar, Mail } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import API_BASE_URL from '@/utils/api';
import type { Doctor } from '@/types/types'
import Header from './components/Header';

interface User {
    id: number;
    full_name: string;
    email: string;
    role: string;
    address?: string;
    age?: number;
    gender?: string;
    phone_number?: string;
    profile_img?: string;
}

interface PendingAppointment {
    doctor_id?: number | string;
    doctor_email?: string;
    appointment_date: string;
    appointment_time: string;
    status: string;
}

interface PendingAppointmentsResponse {
    isSuccess: boolean;
    message?: string;
    data: PendingAppointment[];
}

const DoctorProfile = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [doctor, setDoctor] = useState<Doctor>();
    const [loading, setLoading] = useState(true);
    const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
    const [bookingStep, setBookingStep] = useState(1);
    const [checkingPendingAppointments, setCheckingPendingAppointments] = useState(false);
    const [pendingAppointmentSlots, setPendingAppointmentSlots] = useState<{ date: string; time: string }[]>([]);
    const [bookedAppointmentSlots, setBookedAppointmentSlots] = useState<{ date: string; time: string }[]>([]);
    const [selectedDate, setSelectedDate] = useState('');
    const [selectedTime, setSelectedTime] = useState('');
    const [reasonForVisit, setReasonForVisit] = useState('');
    const [notes, setNotes] = useState('');
    const [bookingLoading, setBookingLoading] = useState(false);
    const [user, setUser] = useState<User | null>(null);

    // Check if user is logged in
    useEffect(() => {
        const userData = localStorage.getItem('user');
        if (!userData) {
            toast.error('Please login to book an appointment', {
                description: 'You need to be logged in to book appointments'
            });
            navigate('/patient');
            return;
        }

        try {
            const parsedUser = JSON.parse(userData);
            setUser(parsedUser);
            toast.success(`Welcome back, ${parsedUser.full_name}!`);
        } catch (error) {
            console.error('Error parsing user data:', error);
            toast.error('Invalid user data', {
                description: 'Please login again'
            });
            navigate('/patient');
        }
    }, [navigate]);

    // Fetch doctor data
    useEffect(() => {
        const fetchDoctor = async () => {
            try {
                setLoading(true);
                toast.loading('Loading doctor profile...');

                const response = await fetch(`${API_BASE_URL}/getdoctors/${id}`);
                const result = await response.json();

                if (result.isSuccess && result.data) {
                    setDoctor(result.data);
                    toast.success('Doctor profile loaded successfully');
                } else {
                    toast.error("Doctor not found", {
                        description: "The doctor you're looking for doesn't exist"
                    });
                    navigate("/doctors-list");
                }
            } catch (error) {
                console.error("Error fetching doctor:", error);
                toast.error("Failed to load doctor profile", {
                    description: "Please check your connection and try again"
                });
                navigate("/doctors-list");
            } finally {
                setLoading(false);
                toast.dismiss();
            }
        };

        if (id) {
            fetchDoctor();
        }
    }, [id, navigate]);

    const timeSlots = [
        '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
        '11:00 AM', '11:30 AM', '02:00 PM', '02:30 PM',
        '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM',
    ];

    const getNextDates = () => {
        const dates = [];
        for (let i = 0; i < 14; i++) {
            const date = new Date();
            date.setDate(date.getDate() + i);
            dates.push(date);
        }
        return dates;
    };

    const isDateAvailable = (date: Date): boolean => {
        if (!doctor?.available_days) return false;

        const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
        return doctor.available_days.some(day => day.day_of_week === dayName);
    };

    const convertTo24Hour = (time12h: string): string => {
        const [time, modifier] = time12h.split(' ');
        let [hours, minutes] = time.split(':');

        if (modifier === 'PM' && hours !== '12') {
            hours = String(parseInt(hours, 10) + 12);
        }
        if (modifier === 'AM' && hours === '12') {
            hours = '00';
        }

        return `${hours.padStart(2, '0')}:${minutes}`;
    };

    const formatDateForDisplay = (dateStr: string): string => {
        const [year, month, day] = dateStr.split('T')[0].split('-').map(Number);
        const date = new Date(year, month - 1, day);
        return date.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    const formatDateForButton = (date: Date): string => {
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
        const month = date.toLocaleDateString('en-US', { month: 'short' });
        const day = date.getDate();
        return `${dayName}, ${month} ${day}`;
    };

    const handleBooking = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!user) {
            toast.error('Please login to book an appointment', {
                description: 'You need to be logged in to book appointments'
            });
            return;
        }

        if (!selectedDate || !selectedTime) {
            toast.error('Please select date and time', {
                description: 'Both date and time are required to book an appointment'
            });
            return;
        }

        if (!reasonForVisit.trim()) {
            toast.error('Please provide reason for visit', {
                description: 'This helps the doctor prepare for your appointment'
            });
            return;
        }

        try {
            setBookingLoading(true);

            const appointmentData = {
                patient_id: user.id,
                doctor_id: id,
                appointment_date: selectedDate,
                appointment_time: convertTo24Hour(selectedTime),
                reason_for_visit: reasonForVisit,
                notes: notes.trim() || null,
            };

            const bookingPromise = fetch(`${API_BASE_URL}/createappointment`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(appointmentData),
            }).then(async (response) => {
                const result = await response.json();
                const message = result.message || 'Failed to book appointment';

                if (message.toLowerCase().includes('already booked')) {
                    setBookedAppointmentSlots((slots) => (
                        slots.some(slot => slot.date === selectedDate && slot.time === convertTo24Hour(selectedTime))
                            ? slots
                            : [...slots, { date: selectedDate, time: convertTo24Hour(selectedTime) }]
                    ));
                    setSelectedTime('');
                    setBookingStep(2);
                }

                if (!response.ok) {
                    throw new Error(message);
                }

                if (!result.isSuccess) {
                    throw new Error(message);
                }

                return result;
            });

            toast.promise(bookingPromise, {
                loading: 'Booking your appointment...',
                success: () => {
                    setBookingDialogOpen(false);
                    setBookingStep(1);
                    // Reset form
                    setSelectedDate('');
                    setSelectedTime('');
                    setReasonForVisit('');
                    setNotes('');

                    setTimeout(() => {
                        navigate('/appointments');
                    }, 1000);

                    return {
                        title: 'Appointment Request Sent!',
                        description: 'Your appointment request has been submitted and is awaiting doctor approval.',
                    };
                },
                error: (error: any) => {
                    return {
                        title: 'Booking Failed',
                        description: error.message || 'Failed to book appointment. Please try again.',
                    };
                },
            });

        } catch (error) {
            console.error('Error booking appointment:', error);
            toast.error('Unexpected error occurred', {
                description: 'Please try again later'
            });
        } finally {
            setBookingLoading(false);
        }
    };

    const handleOpenBookingDialog = async () => {
        if (!user) {
            toast.error('Please login to book an appointment', {
                description: 'You need to be logged in to book appointments'
            });
            return;
        }

        const token = localStorage.getItem('token');
        if (!token) {
            toast.error('Please login to book an appointment');
            return;
        }

        setCheckingPendingAppointments(true);
        try {
            const params = new URLSearchParams({ status: 'Pending', per_page: '50' });
            const response = await fetch(`${API_BASE_URL}/getmyappointments?${params.toString()}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json',
                },
            });
            const result: PendingAppointmentsResponse = await response.json();

            if (!response.ok || !result.isSuccess) {
                throw new Error(result.message || 'Could not check pending appointments');
            }

            setPendingAppointmentSlots((result.data || [])
                .filter(appointment =>
                    ((appointment.doctor_id != null && String(appointment.doctor_id) === String(id))
                        || (appointment.doctor_email && doctor?.email
                            && appointment.doctor_email.toLowerCase() === doctor.email.toLowerCase()))
                    && appointment.status === 'Pending'
                )
                .map(appointment => {
                    const time = appointment.appointment_time.trim();
                    return {
                        date: appointment.appointment_date.split('T')[0],
                        time: time.includes(' AM') || time.includes(' PM')
                            ? convertTo24Hour(time)
                            : time.slice(0, 5),
                    };
                }));
            setBookingStep(1);
            setBookingDialogOpen(true);
        } catch (error) {
            console.error('Error checking pending appointments:', error);
            toast.error('Could not check appointment availability', {
                description: error instanceof Error ? error.message : 'Please try again later',
            });
        } finally {
            setCheckingPendingAppointments(false);
        }
    };

    const handleCloseBookingDialog = () => {
        setBookingDialogOpen(false);
        setBookingStep(1);
        toast.info('Booking cancelled', {
            description: 'You can book an appointment anytime'
        });
    };

    const handleDateSelect = (dateStr: string) => {
        setSelectedDate(dateStr);
        setSelectedTime('');
    };

    const handleTimeSelect = (time: string) => {
        setSelectedTime(time);

    };

    const handleBackClick = () => {
        navigate(-1);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50">
                <Header />
                <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                    <div className="animate-pulse">
                        <div className="mb-6 h-5 w-32 rounded bg-slate-200"></div>
                        <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-[0.8fr_1.2fr]">
                            <div className="aspect-[4/3] bg-slate-200 lg:aspect-auto"></div>
                            <div className="space-y-4 p-6 sm:p-8">
                                <div className="h-4 w-28 rounded bg-slate-200"></div>
                                <div className="h-8 w-1/2 rounded bg-slate-200"></div>
                                <div className="h-4 w-2/3 rounded bg-slate-200"></div>
                                <div className="h-20 rounded-xl bg-slate-100"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!doctor) {
        return (
            <div className="min-h-screen bg-slate-50">
                <Header />
                <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-24 text-center">
                    <p className="text-xl font-semibold text-slate-900">Doctor not found</p>
                    <p className="mt-2 text-sm text-slate-600">This profile may no longer be available.</p>
                    <Button onClick={() => navigate('/doctors-list')} className="mt-5 min-h-11 bg-indigo-700 hover:bg-indigo-800">
                        Back to doctors
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Header />
            <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
                <button
                    type="button"
                    onClick={handleBackClick}
                    className="mb-5 inline-flex min-h-10 items-center gap-2 rounded-md pr-3 text-sm font-medium text-slate-600 transition-colors hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                    <ArrowLeft size={18} aria-hidden="true" />
                    Back to doctors
                </button>

                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="grid lg:grid-cols-[minmax(280px,0.8fr)_1.2fr]">
                        <div className="relative aspect-[4/3] overflow-hidden bg-indigo-50 lg:aspect-auto lg:min-h-[540px]">
                            <img
                                src={doctor.profile_img}
                                alt={doctor.doctor_name}
                                className="absolute inset-0 h-full w-full object-cover"
                            />
                        </div>

                        <div className="flex flex-col p-5 sm:p-8 lg:p-10">
                            <div>
                                <p className="inline-flex rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-800">
                                    {doctor.specialization?.specialization_name || 'General Physician'}
                                </p>
                                <h1 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                                    {doctor.doctor_name}
                                </h1>
                                <p className="mt-2 text-sm leading-6 text-slate-600">
                                    {doctor.qualifications}
                                </p>
                            </div>

                            <div className="mt-6 grid grid-cols-2 gap-3">
                                <div className="rounded-xl bg-slate-50 p-4">
                                    <div className="flex items-center gap-2 text-sm text-slate-500">
                                        <Briefcase className="h-4 w-4" aria-hidden="true" />
                                        Experience
                                    </div>
                                    <p className="mt-2 text-lg font-semibold text-slate-900">
                                        {doctor.years_of_experience} {doctor.years_of_experience === 1 ? 'year' : 'years'}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-slate-50 p-4">
                                    <div className="flex items-center gap-2 text-sm text-slate-500">
                                        <DollarSign className="h-4 w-4" aria-hidden="true" />
                                        Consultation fee
                                    </div>
                                    <p className="mt-2 text-lg font-semibold text-slate-900">
                                        ${doctor.consultation_fee}
                                    </p>
                                </div>
                            </div>

                            {doctor.university_graduated && (
                                <div className="mt-5 flex items-start gap-3">
                                    <GraduationCap className="mt-0.5 h-5 w-5 shrink-0 text-indigo-700" aria-hidden="true" />
                                    <div>
                                        <p className="text-xs font-medium text-slate-500">Education</p>
                                        <p className="mt-1 text-sm text-slate-800">{doctor.university_graduated}</p>
                                    </div>
                                </div>
                            )}

                            {doctor.about && (
                                <div className="mt-6">
                                    <h2 className="text-base font-semibold text-slate-900">About</h2>
                                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">{doctor.about}</p>
                                </div>
                            )}

                            {doctor.email && (
                                <a
                                    href={`mailto:${doctor.email}`}
                                    className="mt-5 inline-flex min-h-10 w-fit items-center gap-2 text-sm text-slate-600 transition-colors hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                >
                                    <Mail className="h-4 w-4" aria-hidden="true" />
                                    {doctor.email}
                                </a>
                            )}

                            <Button
                                onClick={handleOpenBookingDialog}
                                className="mt-7 min-h-12 w-full bg-indigo-700 text-base font-semibold hover:bg-indigo-800 sm:w-fit sm:px-8"
                                disabled={checkingPendingAppointments}
                            >
                                {checkingPendingAppointments ? 'Checking availability...' : 'Book an appointment'}
                            </Button>
                        </div>
                    </div>
                </section>

                {doctor.available_days && doctor.available_days.length > 0 && (
                    <section aria-labelledby="clinic-days-title" className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex items-start gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                                <Calendar className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <div>
                                <h2 id="clinic-days-title" className="text-base font-semibold text-slate-900">Clinic days</h2>
                                <p className="mt-1 text-sm text-slate-600">Regular days this doctor sees patients.</p>
                            </div>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-2">
                            {doctor.available_days.map((day) => (
                                <span
                                    key={day.id}
                                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700"
                                >
                                    {day.day_of_week}
                                </span>
                            ))}
                        </div>
                    </section>
                )}
            </main>

            {/* Booking Dialog */}
            <Dialog
                open={bookingDialogOpen}
                onOpenChange={(open) => {
                    setBookingDialogOpen(open);
                    if (!open) setBookingStep(1);
                }}
            >
                <DialogContent className="w-[calc(100vw-2rem)] !max-w-3xl max-h-[calc(100vh-2rem)] gap-0 overflow-hidden p-0">
                    <DialogHeader className="border-b px-5 py-4 pr-12">
                        <DialogTitle className="text-lg">Book Appointment with {doctor.doctor_name}</DialogTitle>
                        <div className="mt-3" aria-label={`Step ${bookingStep} of 3`}>
                            <p className="mb-2 text-xs font-medium text-gray-600">
                                {bookingStep === 1 ? 'Select date' : bookingStep === 2 ? 'Select time' : 'Visit details'}
                                <span className="text-gray-400"> — Step {bookingStep} of 3</span>
                            </p>
                            <div className="flex gap-2">
                                {[1, 2, 3].map((step) => (
                                    <div
                                        key={step}
                                        className={`h-1.5 flex-1 rounded-full ${step <= bookingStep ? 'bg-indigo-600' : 'bg-gray-200'}`}
                                    />
                                ))}
                            </div>
                        </div>
                    </DialogHeader>

                    <form onSubmit={handleBooking} className="flex min-h-0 flex-col">
                        <div className="min-h-0 overflow-y-auto px-5 py-5">
                            {bookingStep === 1 && (
                                <div>
                                    <Label className="text-gray-900">Select Date *</Label>
                                    <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                                        {getNextDates().map((date) => {
                                            const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
                                            const isAvailable = isDateAvailable(date);
                                            const isToday = date.toDateString() === new Date().toDateString();

                                            return (
                                                <button
                                                    key={dateStr}
                                                    type="button"
                                                    disabled={!isAvailable}
                                                    onClick={() => handleDateSelect(dateStr)}
                                                    className={`min-h-16 rounded-lg border p-2 text-center text-sm transition-all ${selectedDate === dateStr
                                                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-md'
                                                        : isAvailable
                                                            ? 'border-gray-300 bg-white hover:border-indigo-600 hover:bg-indigo-50'
                                                            : 'cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400'
                                                        } ${isToday ? 'ring-2 ring-indigo-200' : ''}`}
                                                >
                                                    <div className="font-medium">{formatDateForButton(date)}</div>
                                                    {isToday && (
                                                        <div className={`mt-1 text-xs font-medium ${selectedDate === dateStr ? 'text-indigo-200' : 'text-indigo-600'}`}>
                                                            Today
                                                        </div>
                                                    )}
                                                    {!isAvailable && <div className="mt-1 text-xs">Not Available</div>}
                                                </button>
                                            );
                                        })}
                                    </div>
                                    {doctor.available_days && (
                                        <p className="mt-3 text-xs text-gray-500">
                                            Available on: {doctor.available_days.map(day => day.day_of_week).join(', ')}
                                        </p>
                                    )}
                                </div>
                            )}

                            {bookingStep === 2 && (
                                <div>
                                    <Label className="text-gray-900">Select Time *</Label>
                                    <p className="mt-1 text-sm text-gray-600">
                                        Date: {formatDateForDisplay(selectedDate)}
                                    </p>
                                    <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                                        {timeSlots.map((time) => {
                                            const isPending = pendingAppointmentSlots.some(slot =>
                                                slot.date === selectedDate && slot.time === convertTo24Hour(time)
                                            );
                                            const isBooked = bookedAppointmentSlots.some(slot =>
                                                slot.date === selectedDate && slot.time === convertTo24Hour(time)
                                            );
                                            const isUnavailable = isPending || isBooked;

                                            return (
                                                <button
                                                    key={time}
                                                    type="button"
                                                    disabled={isUnavailable}
                                                    onClick={() => handleTimeSelect(time)}
                                                    className={`rounded-lg border p-3 text-center text-sm transition-all ${isUnavailable
                                                        ? 'cursor-not-allowed border-gray-200 bg-gray-100 text-gray-400'
                                                        : selectedTime === time
                                                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-md'
                                                            : 'border-gray-300 bg-white hover:border-indigo-600 hover:bg-indigo-50'
                                                        }`}
                                                >
                                                    {time}
                                                <span className={`mt-1 block text-xs ${isUnavailable
                                                    ? 'text-gray-500'
                                                    : selectedTime === time
                                                        ? 'text-indigo-100'
                                                        : 'text-green-700'
                                                    }`}>
                                                    {isBooked ? 'Already booked' : isPending ? 'Awaiting approval' : 'Available'}
                                                </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {bookingStep === 3 && (
                                <div className="grid gap-4 md:grid-cols-2">
                                    {user && (
                                        <div className="md:col-span-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-800">
                                            <span className="font-medium">{user.full_name}</span>
                                            <span className="mx-2 text-blue-300">/</span>
                                            <span>{user.email}</span>
                                        </div>
                                    )}

                                    <div>
                                        <Label htmlFor="reason" className="text-gray-900">Reason for Visit *</Label>
                                        <Textarea
                                            id="reason"
                                            placeholder="Describe the reason for your visit..."
                                            value={reasonForVisit}
                                            onChange={(e) => setReasonForVisit(e.target.value)}
                                            required
                                            rows={3}
                                            className="mt-1"
                                        />
                                    </div>

                                    <div>
                                        <Label htmlFor="notes" className="text-gray-900">Additional Notes (Optional)</Label>
                                        <Textarea
                                            id="notes"
                                            placeholder="Share additional information..."
                                            value={notes}
                                            onChange={(e) => setNotes(e.target.value)}
                                            rows={3}
                                            className="mt-1"
                                        />
                                    </div>

                                    {selectedDate && selectedTime && (
                                        <div className="md:col-span-2 rounded-lg border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-800">
                                            <p className="mb-1 font-medium text-indigo-900">Appointment Summary</p>
                                            <p>{formatDateForDisplay(selectedDate)} at {selectedTime}</p>
                                            <p>Fee: ${doctor.consultation_fee}</p>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="flex gap-3 border-t bg-white px-5 py-4">
                            {bookingStep === 1 ? (
                                <Button type="button" variant="outline" onClick={handleCloseBookingDialog} className="flex-1" disabled={bookingLoading}>
                                    Cancel
                                </Button>
                            ) : (
                                <Button type="button" variant="outline" onClick={() => setBookingStep((step) => step - 1)} className="flex-1" disabled={bookingLoading}>
                                    Back
                                </Button>
                            )}

                            {bookingStep < 3 ? (
                                <Button
                                    type="button"
                                    className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                                    onClick={() => setBookingStep((step) => step + 1)}
                                    disabled={bookingStep === 1 ? !selectedDate : !selectedTime}
                                >
                                    Next
                                </Button>
                            ) : (
                                <Button
                                    type="submit"
                                    className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                                    disabled={bookingLoading || !selectedDate || !selectedTime || !reasonForVisit.trim()}
                                >
                                    {bookingLoading ? 'Booking...' : 'Confirm Booking'}
                                </Button>
                            )}
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default DoctorProfile;