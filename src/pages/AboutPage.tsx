import { Heart, Users, Award, Clock } from 'lucide-react';
import Header from './components/Header';
const AboutPage = () => {
    return (
        <div className="min-h-screen bg-white">
            <Header />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
                <div className="max-w-3xl mx-auto">
                    <h1 className="text-4xl md:text-5xl mb-6 text-center">About SNL DOCTOR</h1>
                    <p className="text-gray-600 text-center mb-12 text-lg">
                        Your trusted partner in healthcare, connecting patients with the best medical professionals.
                    </p>

                    <div className="mb-16">
                        <img
                            src="https://images.unsplash.com/photo-1565647946321-a146ac24a220?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1200"
                            alt="Medical team"
                            className="w-full rounded-lg object-cover h-[400px]"
                        />
                    </div>

                    <div className="prose prose-lg max-w-none mb-16">
                        <h2>Our Mission</h2>
                        <p className="text-gray-700">
                            At SNL Doctor, we believe that quality healthcare should be accessible to everyone.
                            Our platform bridges the gap between patients and healthcare providers, making it easier
                            than ever to find and book appointments with trusted medical professionals.
                        </p>

                        <h2>Why Choose SNL Doctor?</h2>
                        <p className="text-gray-700">
                            We've built a comprehensive network of verified healthcare professionals across various
                            specialties. Our platform offers a seamless booking experience, transparent pricing,
                            and detailed doctor profiles to help you make informed decisions about your healthcare.
                        </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-8 mb-16">
                        <div className="text-center p-6 bg-indigo-50 rounded-lg">
                            <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Users className="text-white" size={32} />
                            </div>
                            <h3 className="mb-2">Trusted Doctors</h3>
                            <p className="text-gray-600">All our doctors are verified and highly qualified professionals</p>
                        </div>

                        <div className="text-center p-6 bg-indigo-50 rounded-lg">
                            <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Clock className="text-white" size={32} />
                            </div>
                            <h3 className="mb-2">Easy Scheduling</h3>
                            <p className="text-gray-600">Book appointments quickly and manage them with ease</p>
                        </div>

                        <div className="text-center p-6 bg-indigo-50 rounded-lg">
                            <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Award className="text-white" size={32} />
                            </div>
                            <h3 className="mb-2">Quality Care</h3>
                            <p className="text-gray-600">We partner with top-rated healthcare facilities</p>
                        </div>

                        <div className="text-center p-6 bg-indigo-50 rounded-lg">
                            <div className="w-16 h-16 bg-indigo-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Heart className="text-white" size={32} />
                            </div>
                            <h3 className="mb-2">Patient-Centered</h3>
                            <p className="text-gray-600">Your health and satisfaction are our top priorities</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
export default AboutPage