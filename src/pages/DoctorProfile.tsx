import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, GraduationCap, DollarSign, Calendar, Check } from 'lucide-react';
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

const DoctorProfile = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [doctor, setDoctor] = useState<Doctor>();
    const [loading, setLoading] = useState(true);
    const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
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
        const date = new Date(dateStr);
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

                if (!response.ok) {
                    throw new Error(result.message || 'Failed to book appointment');
                }

                if (!result.isSuccess) {
                    throw new Error(result.message || 'Failed to book appointment');
                }

                return result;
            });

            toast.promise(bookingPromise, {
                loading: 'Booking your appointment...',
                success: () => {
                    setBookingDialogOpen(false);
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

    const handleOpenBookingDialog = () => {
        if (!user) {
            toast.error('Please login to book an appointment', {
                description: 'You need to be logged in to book appointments'
            });
            return;
        }
        setBookingDialogOpen(true);
        toast.info('Booking appointment', {
            description: 'Please select your preferred date and time'
        });
    };

    const handleCloseBookingDialog = () => {
        setBookingDialogOpen(false);
        toast.info('Booking cancelled', {
            description: 'You can book an appointment anytime'
        });
    };

    const handleDateSelect = (dateStr: string) => {
        setSelectedDate(dateStr);

    };

    const handleTimeSelect = (time: string) => {
        setSelectedTime(time);

    };

    const handleBackClick = () => {
        toast.info('Returning to doctors list');
        navigate(-1);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-white">
                <Header />
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    <div className="animate-pulse">
                        <div className="h-6 bg-gray-300 rounded w-32 mb-8"></div>
                        <div className="grid md:grid-cols-3 gap-8 mb-12">
                            <div className="md:col-span-1">
                                <div className="bg-gray-300 rounded-lg aspect-[3/4]"></div>
                            </div>
                            <div className="md:col-span-2 space-y-4">
                                <div className="h-8 bg-gray-300 rounded w-1/2"></div>
                                <div className="h-4 bg-gray-300 rounded w-1/3"></div>
                                <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                                <div className="h-4 bg-gray-300 rounded w-2/3"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!doctor) {
        return (
            <div className="min-h-screen bg-white flex items-center justify-center">
                <Header />
                <div className="text-center">
                    <p className="text-gray-600 text-lg">Doctor not found</p>
                    <Button
                        onClick={() => navigate('/doctors-list')}
                        className="mt-4"
                    >
                        Back to Doctors List
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white">
            <Header />
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Back Button */}
                <button
                    onClick={handleBackClick}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-8 transition-colors"
                >
                    <ArrowLeft size={20} />
                    Back to doctors
                </button>

                {/* Doctor Info */}
                <div className="grid md:grid-cols-3 gap-8 mb-12">
                    {/* Doctor Image */}
                    <div className="md:col-span-1">
                        <div className="bg-indigo-600 rounded-lg overflow-hidden aspect-[3/4] shadow-lg">
                            <img
                                src={doctor.profile_img}
                                alt={doctor.doctor_name}
                                className="w-full h-full object-cover"
                            />
                        </div>
                    </div>

                    {/* Doctor Details */}
                    <div className="md:col-span-2 space-y-6">
                        <div>
                            <div className="flex items-center gap-3 mb-2">
                                <h1 className="text-3xl font-bold text-gray-900">{doctor.doctor_name}</h1>
                                <div className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm flex items-center gap-1">
                                    <Check size={14} />
                                    Verified
                                </div>
                            </div>
                            <p className="text-gray-600 text-lg">{doctor.specialization?.specialization_name || 'General Physician'}</p>
                        </div>

                        <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                            <div className="flex items-center gap-2">
                                <GraduationCap size={18} />
                                <span>{doctor.qualifications}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <Calendar size={18} />
                                <span>{doctor.years_of_experience} years experience</span>
                            </div>
                            {doctor.university_graduated && (
                                <div className="flex items-center gap-2">
                                    <GraduationCap size={18} />
                                    <span>{doctor.university_graduated}</span>
                                </div>
                            )}
                        </div>

                        {doctor.about && (
                            <div>
                                <h3 className="mb-2 font-medium text-gray-900">About</h3>
                                <p className="text-gray-600 leading-relaxed">{doctor.about}</p>
                            </div>
                        )}

                        <div className="flex items-center gap-2 text-gray-700">
                            <DollarSign size={18} />
                            <span className="font-medium">Appointment fee: ${doctor.consultation_fee}</span>
                        </div>

                        <div className="flex items-start gap-2 text-gray-600">
                            <MapPin size={18} className="mt-1 flex-shrink-0" />
                            <span>Contact: {doctor.email}</span>
                        </div>

                        <Button
                            onClick={handleOpenBookingDialog}
                            className="bg-indigo-600 hover:bg-indigo-700 rounded-full px-8 py-3 text-lg font-medium transition-all hover:scale-105"
                            size="lg"
                        >
                            Book an appointment
                        </Button>
                    </div>
                </div>

                {/* Available Days */}
                {doctor.available_days && doctor.available_days.length > 0 && (
                    <div className="border-t pt-8">
                        <h3 className="mb-4 font-medium text-gray-900">Available Days</h3>
                        <div className="flex flex-wrap gap-3">
                            {doctor.available_days.map((day) => (
                                <div
                                    key={day.id}
                                    className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg font-medium"
                                >
                                    {day.day_of_week}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Booking Dialog */}
            <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-xl">Book Appointment with {doctor.doctor_name}</DialogTitle>
                    </DialogHeader>

                    <form onSubmit={handleBooking} className="space-y-6">
                        {/* Patient Information Display */}
                        {user && (
                            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                                <h4 className="font-medium mb-2 text-blue-900">Your Information</h4>
                                <div className="text-sm text-blue-800 space-y-1">
                                    <p><strong>Name:</strong> {user.full_name}</p>
                                    <p><strong>Email:</strong> {user.email}</p>
                                    {user.phone_number && <p><strong>Phone:</strong> {user.phone_number}</p>}
                                    {user.age && <p><strong>Age:</strong> {user.age}</p>}
                                    {user.gender && <p><strong>Gender:</strong> {user.gender}</p>}
                                </div>
                            </div>
                        )}

                        {/* Date Selection */}
                        <div>
                            <Label className="text-gray-900">Select Date *</Label>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 mt-2">
                                {getNextDates().map((date) => {
                                    const dateStr = date.toISOString().split('T')[0];
                                    const isAvailable = isDateAvailable(date);
                                    const isToday = date.toDateString() === new Date().toDateString();

                                    return (
                                        <button
                                            key={dateStr}
                                            type="button"
                                            disabled={!isAvailable}
                                            onClick={() => handleDateSelect(dateStr)}
                                            className={`p-3 rounded-lg border text-center transition-all text-sm ${selectedDate === dateStr
                                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                                                : isAvailable
                                                    ? 'bg-white border-gray-300 hover:border-indigo-600 hover:bg-indigo-50 hover:shadow-sm'
                                                    : 'bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed'
                                                } ${isToday ? 'ring-2 ring-indigo-200' : ''}`}
                                        >
                                            <div className="font-medium">{formatDateForButton(date)}</div>
                                            {isToday && (
                                                <div className={`text-xs mt-1 font-medium ${selectedDate === dateStr ? 'text-indigo-200' : 'text-indigo-600'}`}>
                                                    Today
                                                </div>
                                            )}
                                            {!isAvailable && (
                                                <div className="text-xs mt-1">Not Available</div>
                                            )}
                                        </button>
                                    );
                                })}
                            </div>
                            {doctor.available_days && (
                                <p className="text-xs text-gray-500 mt-2">
                                    Available on: {doctor.available_days.map(day => day.day_of_week).join(', ')}
                                </p>
                            )}
                        </div>

                        {/* Time Selection */}
                        <div>
                            <Label className="text-gray-900">Select Time *</Label>
                            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mt-2">
                                {timeSlots.map((time) => (
                                    <button
                                        key={time}
                                        type="button"
                                        onClick={() => handleTimeSelect(time)}
                                        className={`p-3 rounded-lg border text-center transition-all ${selectedTime === time
                                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                                            : 'bg-white border-gray-300 hover:border-indigo-600 hover:bg-indigo-50 hover:shadow-sm'
                                            }`}
                                    >
                                        {time}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Reason for Visit */}
                        <div>
                            <Label htmlFor="reason" className="text-gray-900">Reason for Visit *</Label>
                            <Textarea
                                id="reason"
                                placeholder="Please describe the reason for your visit..."
                                value={reasonForVisit}
                                onChange={(e) => setReasonForVisit(e.target.value)}
                                required
                                rows={3}
                                className="mt-1"
                            />
                        </div>

                        {/* Additional Notes */}
                        <div>
                            <Label htmlFor="notes" className="text-gray-900">Additional Notes (Optional)</Label>
                            <Textarea
                                id="notes"
                                placeholder="Any additional information you'd like to share..."
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                rows={2}
                                className="mt-1"
                            />
                        </div>

                        {/* Appointment Summary */}
                        {selectedDate && selectedTime && (
                            <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-200">
                                <h4 className="mb-2 font-medium text-indigo-900">Appointment Summary</h4>
                                <div className="text-sm text-indigo-800 space-y-1">
                                    <p><strong>Doctor:</strong> {doctor.doctor_name}</p>
                                    <p><strong>Date:</strong> {formatDateForDisplay(selectedDate)}</p>
                                    <p><strong>Time:</strong> {selectedTime}</p>
                                    <p><strong>Fee:</strong> ${doctor.consultation_fee}</p>
                                </div>
                            </div>
                        )}

                        <div className="flex gap-3 pt-4">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleCloseBookingDialog}
                                className="flex-1"
                                disabled={bookingLoading}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                                disabled={bookingLoading || !selectedDate || !selectedTime || !reasonForVisit.trim()}
                            >
                                {bookingLoading ? 'Booking...' : 'Confirm Booking'}
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default DoctorProfile;