import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Doctor, DoctorsResponse, Specialization } from '@/types/types';
import Header from './Header';
import API_BASE_URL from '@/utils/api';
import { useNavigate } from 'react-router-dom';




interface DropdownsResponse {
    isSuccess: boolean;
    specializations: Specialization[];
}

const DoctorsPage = () => {
    const [selectedSpecialty, setSelectedSpecialty] = useState<string>('All');
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [filteredDoctors, setFilteredDoctors] = useState<Doctor[]>([]);
    const [specializations, setSpecializations] = useState<Specialization[]>([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();
    // Fetch doctors and specializations
    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);

                // Fetch doctors (without pagination for this page)
                const doctorsResponse = await fetch(`${API_BASE_URL}/getdoctors?per_page=100`);
                const doctorsData: DoctorsResponse = await doctorsResponse.json();

                // Fetch specializations from dropdown endpoint
                const dropdownsResponse = await fetch(`${API_BASE_URL}/dropdown/getspecializations`);
                const dropdownsData: DropdownsResponse = await dropdownsResponse.json();

                if (doctorsData.isSuccess) {
                    setDoctors(doctorsData.data);
                    setFilteredDoctors(doctorsData.data);
                }

                if (dropdownsData.isSuccess) {
                    setSpecializations(dropdownsData.specializations);
                }
            } catch (error) {
                console.error('Error fetching data:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    // Filter doctors when specialty changes
    useEffect(() => {
        if (selectedSpecialty === 'All') {
            setFilteredDoctors(doctors);
        } else {
            setFilteredDoctors(
                doctors.filter((doctor) =>
                    doctor.specialization?.specialization_name === selectedSpecialty
                )
            );
        }
    }, [selectedSpecialty, doctors]);

    // Horizontal scroll functions
    const scrollLeft = () => {
        const container = document.getElementById('specialty-scroller');
        if (container) {
            container.scrollBy({ left: -200, behavior: 'smooth' });
        }
    };

    const scrollRight = () => {
        const container = document.getElementById('specialty-scroller');
        if (container) {
            container.scrollBy({ left: 200, behavior: 'smooth' });
        }
    };

    const getSpecialtyIcon = (specialtyName: string): string => {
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
            'Endocrinology': '🩺',
            'Gastroenterology': '🍽️',
            'Urology': '💧',
            'Rheumatology': '🦵',
            'Pulmonology': '🫁',
            'Nephrology': '🥤'
        };
        return iconMap[specialtyName] || '👨‍⚕️';
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-white">
                <Header />
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                    <div className="animate-pulse">
                        <div className="h-8 bg-gray-300 rounded w-1/3 mb-8"></div>

                        {/* Loading for specialty filter */}
                        <div className="flex gap-3 mb-12 overflow-hidden">
                            {[...Array(8)].map((_, i) => (
                                <div key={i} className="h-10 bg-gray-300 rounded-full w-24 flex-shrink-0"></div>
                            ))}
                        </div>

                        {/* Loading for doctor cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                            {[...Array(8)].map((_, i) => (
                                <div key={i} className="bg-white rounded-lg overflow-hidden border border-gray-200">
                                    <div className="aspect-[3/4] bg-gray-300"></div>
                                    <div className="p-4">
                                        <div className="h-4 bg-gray-300 rounded mb-2"></div>
                                        <div className="h-3 bg-gray-300 rounded w-3/4 mb-2"></div>
                                        <div className="h-3 bg-gray-300 rounded w-1/2"></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-white">
            <Header />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                <h1 className="text-3xl md:text-4xl mb-8">Browse through the doctors specialist.</h1>

                {/* Specialty Filter with Horizontal Scroll */}
                <div className="relative mb-12">
                    {/* Scroll Buttons */}
                    <button
                        onClick={scrollLeft}
                        className="absolute left-0 top-1/2 transform -translate-y-1/2 z-10 bg-white border border-gray-300 rounded-full p-2 shadow-md hover:bg-gray-50 transition-all"
                    >
                        <ChevronLeft size={20} />
                    </button>

                    <button
                        onClick={scrollRight}
                        className="absolute right-0 top-1/2 transform -translate-y-1/2 z-10 bg-white border border-gray-300 rounded-full p-2 shadow-md hover:bg-gray-50 transition-all"
                    >
                        <ChevronRight size={20} />
                    </button>

                    {/* Horizontal Scroller Container */}
                    <div
                        id="specialty-scroller"
                        className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide scroll-smooth"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                    >
                        <button
                            onClick={() => setSelectedSpecialty('All')}
                            className={`px-6 py-3 rounded-full border transition-all flex-shrink-0 whitespace-nowrap ${selectedSpecialty === 'All'
                                ? 'bg-indigo-600 text-white border-indigo-600'
                                : 'bg-white text-gray-700 border-gray-300 hover:border-indigo-600'
                                }`}
                        >
                            All Specialties
                        </button>

                        {specializations.map((specialty) => (
                            <button
                                key={specialty.id}
                                onClick={() => setSelectedSpecialty(specialty.specialization_name)}
                                className={`px-6 py-3 rounded-full border transition-all flex-shrink-0 whitespace-nowrap flex items-center gap-2 ${selectedSpecialty === specialty.specialization_name
                                    ? 'bg-indigo-600 text-white border-indigo-600'
                                    : 'bg-white text-gray-700 border-gray-300 hover:border-indigo-600'
                                    }`}
                            >
                                <span className="text-lg">{getSpecialtyIcon(specialty.specialization_name)}</span>
                                {specialty.specialization_name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Doctors Count */}
                <div className="mb-6">
                    <p className="text-gray-600">
                        Showing {filteredDoctors.length} doctor{filteredDoctors.length !== 1 ? 's' : ''}
                        {selectedSpecialty !== 'All' && ` in ${selectedSpecialty}`}
                    </p>
                </div>

                {/* Doctors Grid */}
                {filteredDoctors.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {filteredDoctors.map((doctor) => (
                            <div
                                key={doctor.id}
                                onClick={() => navigate(`/doctors-profile/${doctor.id}`)}
                                className="bg-white rounded-lg overflow-hidden cursor-pointer hover:shadow-xl transition-all hover:-translate-y-1 border border-gray-200"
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
                                    <p className="text-sm text-gray-600 mb-2">
                                        {doctor.specialization?.specialization_name || 'General Physician'}
                                    </p>
                                    <p className="text-xs text-gray-500 mb-2">{doctor.qualifications}</p>
                                    <div className="flex justify-between items-center text-sm">
                                        <span className="text-gray-700 font-medium">
                                            ${doctor.consultation_fee}
                                        </span>
                                        <span className="text-gray-500">
                                            {doctor.years_of_experience} {doctor.years_of_experience === 1 ? 'yr' : 'yrs'} exp
                                        </span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12">
                        <p className="text-gray-600 text-lg">No doctors found for {selectedSpecialty}.</p>
                        <button
                            onClick={() => setSelectedSpecialty('All')}
                            className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition-colors"
                        >
                            View All Doctors
                        </button>
                    </div>
                )}
            </div>

            {/* Custom scrollbar hide CSS */}
            <style>{`
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>
        </div>
    );
};

export default DoctorsPage;