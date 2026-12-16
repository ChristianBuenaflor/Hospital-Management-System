import { useState, useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Doctor, Specialization, DoctorsResponse } from '@/types/types';
import { useNavigate } from 'react-router-dom';
import Header from './components/Header';
import API_BASE_URL from '@/utils/api';

interface SpecializationsResponse {
    isSuccess: boolean;
    message: string;
    data?: Specialization[];
    specializations?: Specialization[];
}

export function HomePage() {
    const navigate = useNavigate();
    const [topDoctors, setTopDoctors] = useState<Doctor[]>([]);
    const [specializations, setSpecializations] = useState<Specialization[]>([]);
    const [loadingDoctors, setLoadingDoctors] = useState(true);
    const [loadingSpecializations, setLoadingSpecializations] = useState(true);

    // Fetch top doctors
    const fetchTopDoctors = async () => {
        try {
            setLoadingDoctors(true);
            const response = await fetch(`${API_BASE_URL}/getdoctors?per_page=5`);
            const data: DoctorsResponse = await response.json();

            if (data.isSuccess && data.data) {
                setTopDoctors(data.data.slice(0, 5));
            } else {
                console.error('Failed to fetch doctors:', data.message);
            }
        } catch (error) {
            console.error('Error fetching doctors:', error);
        } finally {
            setLoadingDoctors(false);
        }
    };

    // Fetch specializations
    const fetchSpecializations = async () => {
        try {
            setLoadingSpecializations(true);
            const response = await fetch(`${API_BASE_URL}/dropdown/getspecializations`);
            const data: SpecializationsResponse = await response.json();

            if (data.isSuccess) {
                // Handle both response structures
                const specs = data.data || data.specializations || [];
                setSpecializations(specs);
            } else {
                console.error('Failed to fetch specializations:', data.message);
            }
        } catch (error) {
            console.error('Error fetching specializations:', error);
        } finally {
            setLoadingSpecializations(false);
        }
    };

    useEffect(() => {
        fetchTopDoctors();
        fetchSpecializations();
    }, []);

    return (
        <div className="min-h-screen bg-white">
            <Header />

            {/* Hero Section */}
            <section className="bg-indigo-600 text-white">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
                    <div className="grid md:grid-cols-2 gap-8 items-center">
                        <div className="space-y-6">
                            <h1 className="text-4xl md:text-5xl lg:text-6xl">
                                Book Appointment
                                <br />
                                With Trusted Doctors
                            </h1>
                            <div className="flex items-center gap-4">
                                <div className="flex -space-x-2">
                                    {topDoctors.slice(0, 3).map((doctor, i) => (
                                        <img
                                            key={i}
                                            src={doctor.profile_img}
                                            alt=""
                                            className="w-10 h-10 rounded-full border-2 border-white object-cover"
                                        />
                                    ))}
                                </div>
                                <p className="text-sm">
                                    Simply browse through our extensive list of trusted doctors,
                                    schedule your appointment hassle-free.
                                </p>
                            </div>
                            <Button
                                onClick={() => navigate('/doctors-list')}
                                className="bg-white text-indigo-600 hover:bg-gray-100 rounded-full gap-2"
                            >
                                Book appointment <ArrowRight size={16} />
                            </Button>
                        </div>
                        <div className="relative">
                            <img
                                src="https://images.unsplash.com/photo-1565647946321-a146ac24a220?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=800"
                                alt="Trusted Doctors"
                                className="rounded-lg object-cover w-full h-[400px]"
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* Specialties Section */}
            <section className="py-16 md:py-24">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl mb-4">Find by Speciality</h2>
                        <p className="text-gray-600 max-w-2xl mx-auto">
                            Browse through our medical specialties and find the right doctor for your needs.
                        </p>
                    </div>
                    {loadingSpecializations ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-6">
                            {[...Array(6)].map((_, i) => (
                                <div key={i} className="flex flex-col items-center gap-3 p-6 rounded-lg bg-blue-50 animate-pulse">
                                    <div className="w-16 h-16 bg-gray-300 rounded-full"></div>
                                    <div className="h-4 bg-gray-300 rounded w-3/4"></div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-6">
                            {specializations.map((specialty) => (
                                <button
                                    key={specialty.id}
                                    onClick={() => navigate(`/doctors-list?specialty=${encodeURIComponent(specialty.specialization_name)}`)}
                                    className="flex flex-col items-center gap-3 p-6 rounded-lg bg-blue-50 hover:bg-indigo-100 transition-all hover:scale-105"
                                >
                                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center text-3xl">
                                        {/* You can add icons based on specialization name */}
                                        {getSpecialtyIcon(specialty.specialization_name)}
                                    </div>
                                    <span className="text-sm text-center text-gray-700">
                                        {specialty.specialization_name}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* Top Doctors Section */}
            <section className="py-16 md:py-24 bg-gray-50">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl mb-4">Top Doctors to Book</h2>
                        <p className="text-gray-600">
                            Meet our experienced and trusted medical professionals.
                        </p>
                    </div>

                    {loadingDoctors ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="bg-white rounded-lg overflow-hidden border border-gray-200 animate-pulse">
                                    <div className="aspect-[3/4] bg-gray-300"></div>
                                    <div className="p-4">
                                        <div className="h-4 bg-gray-300 rounded mb-2"></div>
                                        <div className="h-3 bg-gray-300 rounded w-3/4"></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                                {topDoctors.slice(0, 5).map((doctor) => (
                                    <DoctorCard
                                        key={doctor.id}
                                        doctor={doctor}
                                        onClick={() => navigate(`/doctors-list/${doctor.id}`)}
                                    />
                                ))}
                            </div>
                            <div className="text-center mt-12">
                                <Button
                                    onClick={() => navigate('/doctors-list')}
                                    className="bg-indigo-50 text-indigo-600 hover:bg-indigo-100"
                                >
                                    View all doctors
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </section>
        </div>
    );
}

function DoctorCard({ doctor, }: { doctor: Doctor; onClick: () => void }) {
    const navigate = useNavigate()
    return (
        <div
            onClick={() => navigate(`/doctors-profile/${doctor.id}`)}
            className="bg-white rounded-lg overflow-hidden cursor-pointer hover:shadow-lg transition-all hover:-translate-y-1 border border-gray-200"
        >
            <div className="aspect-[3/4] bg-blue-50 relative">
                <img
                    src={doctor.profile_img}
                    alt={doctor.doctor_name}
                    className="w-full h-full object-cover"
                />
                <div className="absolute top-2 left-2 bg-white/90 backdrop-blur-sm px-2 py-1 rounded text-xs text-green-600">
                    Available
                </div>
            </div>
            <div className="p-4">
                <h3 className="text-gray-900 mb-1 font-medium">{doctor.doctor_name}</h3>
                <p className="text-sm text-gray-600 mb-1">
                    {doctor.specialization?.specialization_name || 'General Physician'}
                </p>
                <p className="text-xs text-gray-500">{doctor.qualifications}</p>
                <div className="mt-2 flex justify-between items-center">
                    <span className="text-sm text-gray-700">
                        ${doctor.consultation_fee}
                    </span>
                    <span className="text-xs text-gray-500">
                        {doctor.years_of_experience} {doctor.years_of_experience === 1 ? 'yr' : 'yrs'} exp
                    </span>
                </div>
            </div>
        </div>
    );
}

// Helper function to get icons for specialties
function getSpecialtyIcon(specialtyName: string): string {
    const iconMap: { [key: string]: string } = {
        'Cardiology': '❤️',
        'Neurology': '🧠',
        'Dermatology': '🔬',
        'Pediatrics': '👶',
        'Orthopedics': '🦴',
        'Gynecology': '🌸',
        'Dentistry': '🦷',
        'Psychiatry': '🧘',
        'Ophthalmology': '👁️',
        'Endocrinology': '🩺'
    };

    return iconMap[specialtyName] || '👨‍⚕️';
}