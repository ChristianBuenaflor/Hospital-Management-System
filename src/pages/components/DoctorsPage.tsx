import { useState, useEffect } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Stethoscope } from 'lucide-react';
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

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50">
                <Header />
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                    <div className="animate-pulse">
                        <div className="h-8 bg-slate-200 rounded w-1/3 mb-3"></div>
                        <div className="h-4 bg-slate-200 rounded w-1/2 mb-8"></div>

                        {/* Loading for specialty filter */}
                        <div className="flex gap-3 mb-12 overflow-hidden">
                            {[...Array(6)].map((_, i) => (
                                <div key={i} className="h-10 bg-slate-200 rounded-full w-24 flex-shrink-0"></div>
                            ))}
                        </div>

                        {/* Loading for doctor cards */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                            {[...Array(6)].map((_, i) => (
                                <div key={i} className="bg-white rounded-xl overflow-hidden border border-slate-200">
                                    <div className="aspect-[4/3] bg-slate-200"></div>
                                    <div className="p-4">
                                        <div className="h-4 bg-slate-200 rounded mb-3"></div>
                                        <div className="h-3 bg-slate-200 rounded w-3/4 mb-2"></div>
                                        <div className="h-3 bg-slate-200 rounded w-1/2"></div>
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
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <Header />
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
                <section className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-3xl font-semibold tracking-tight text-slate-900 md:text-4xl">
                            Find a doctor
                        </h1>
                        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                            Browse specialties, compare experience and fees, then open a profile to book.
                        </p>
                    </div>
                    <div className="flex items-center gap-3 text-sm text-slate-600">
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-700">
                            <Stethoscope className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span>
                            <strong className="block text-base font-semibold text-slate-900">{filteredDoctors.length}</strong>
                            {selectedSpecialty === 'All' ? 'doctors listed' : `${selectedSpecialty} doctors`}
                        </span>
                    </div>
                </section>

                <section aria-labelledby="specialty-title" className="mb-7 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                    <div className="mb-3 flex items-center justify-between gap-4">
                        <div>
                            <h2 id="specialty-title" className="text-base font-semibold text-slate-900">Browse by specialty</h2>
                            <p className="mt-1 text-sm text-slate-500">Choose a field of care to narrow the list.</p>
                        </div>
                        <div className="hidden gap-2 sm:flex">
                            <button
                                type="button"
                                onClick={scrollLeft}
                                aria-label="Scroll specialties left"
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                                <ChevronLeft size={18} aria-hidden="true" />
                            </button>
                            <button
                                type="button"
                                onClick={scrollRight}
                                aria-label="Scroll specialties right"
                                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            >
                                <ChevronRight size={18} aria-hidden="true" />
                            </button>
                        </div>
                    </div>

                    <div
                        id="specialty-scroller"
                        role="group"
                        aria-label="Filter doctors by specialty"
                        className="flex gap-2 overflow-x-auto pb-1 scroll-smooth"
                    >
                        <button
                            type="button"
                            aria-pressed={selectedSpecialty === 'All'}
                            onClick={() => setSelectedSpecialty('All')}
                            className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${selectedSpecialty === 'All'
                                ? 'border-indigo-700 bg-indigo-700 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                                }`}
                        >
                            All specialties
                        </button>

                        {specializations.map((specialty) => (
                            <button
                                key={specialty.id}
                                type="button"
                                aria-pressed={selectedSpecialty === specialty.specialization_name}
                                onClick={() => setSelectedSpecialty(specialty.specialization_name)}
                                className={`min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${selectedSpecialty === specialty.specialization_name
                                    ? 'border-indigo-700 bg-indigo-700 text-white'
                                    : 'border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50'
                                    }`}
                            >
                                {specialty.specialization_name}
                            </button>
                        ))}
                    </div>
                </section>

                <section aria-labelledby="doctor-list-title">
                    <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                        <div>
                            <h2 id="doctor-list-title" className="text-lg font-semibold text-slate-900">
                                {selectedSpecialty === 'All' ? 'Doctors' : selectedSpecialty}
                            </h2>
                            <p className="mt-1 text-sm text-slate-500">
                                Showing {filteredDoctors.length} of {doctors.length} doctors
                            </p>
                        </div>
                    </div>

                    {filteredDoctors.length > 0 ? (
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {filteredDoctors.map((doctor) => (
                                <article
                                    key={doctor.id}
                                    className="group overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-colors hover:border-indigo-200"
                                >
                                    <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                                        <img
                                            src={doctor.profile_img}
                                            alt={doctor.doctor_name}
                                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                                        />
                                    </div>

                                    <div className="p-5">
                                        <p className="text-xs font-semibold text-indigo-700">
                                            {doctor.specialization?.specialization_name || 'General Physician'}
                                        </p>
                                        <h3 className="mt-1 text-lg font-semibold text-slate-900">
                                            {doctor.doctor_name}
                                        </h3>
                                        <p className="mt-1 min-h-10 text-sm leading-5 text-slate-600">
                                            {doctor.qualifications}
                                        </p>

                                        {doctor.available_days && doctor.available_days.length > 0 && (
                                            <p className="mt-3 text-xs text-slate-500">
                                                Clinic days: {doctor.available_days.map(day => day.day_of_week).join(', ')}
                                            </p>
                                        )}

                                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                                            <div>
                                                <p className="text-xs text-slate-500">Consultation</p>
                                                <p className="mt-0.5 text-base font-semibold text-slate-900">
                                                    ${doctor.consultation_fee}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-xs text-slate-500">Experience</p>
                                                <p className="mt-0.5 text-sm font-medium text-slate-800">
                                                    {doctor.years_of_experience} {doctor.years_of_experience === 1 ? 'year' : 'years'}
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => navigate(`/doctors-profile/${doctor.id}`)}
                                            aria-label={`View ${doctor.doctor_name}'s profile`}
                                            className="mt-4 flex min-h-11 w-full items-center justify-between rounded-lg bg-indigo-50 px-4 text-sm font-semibold text-indigo-800 transition-colors hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                        >
                                            View profile
                                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-slate-200 bg-white px-5 py-14 text-center shadow-sm">
                            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-700">
                                <Stethoscope className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <h3 className="mt-4 text-lg font-semibold text-slate-900">
                                No doctors in {selectedSpecialty}
                            </h3>
                            <p className="mt-2 text-sm text-slate-600">
                                Choose another specialty to see more doctors.
                            </p>
                            <button
                                type="button"
                                onClick={() => setSelectedSpecialty('All')}
                                className="mt-5 min-h-11 rounded-lg bg-indigo-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                            >
                                View all specialties
                            </button>
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
};

export default DoctorsPage;