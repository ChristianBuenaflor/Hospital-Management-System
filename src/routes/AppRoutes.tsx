import { useRoutes } from "react-router-dom";
import RegisterLogin from "@/auth/RegisterLogin";
import Login from "@/auth/LoginAdmin";
import { HomePage } from "@/pages/HomePage";
import ContactPage from "@/pages/ContactPage";
import DoctorProfile from "@/pages/DoctorProfile";
import AboutPage from "@/pages/AboutPage";
import DoctorsPage from "@/pages/components/DoctorsPage";
import Appointments from "@/pages/Appointments";
import Profile from "@/pages/Profile";

// DOCTORS
import { DoctorDashboard } from "@/doctor/DoctorDashboard";

// ADMIN    
import { AdminDashboard } from "@/admin/AdminDashboard";


// PATIENT

const AppRoutes = () => {
    const routes = useRoutes([
        // Public routes

        { path: "/patient", element: <RegisterLogin /> },
        { path: "/login", element: <Login /> },
        { path: "/", element: <HomePage /> },
        { path: "/contact", element: <ContactPage /> },
        { path: "/doctors-profile/:id", element: <DoctorProfile /> },
        { path: "/about", element: <AboutPage /> },
        { path: "/doctors-list/", element: <DoctorsPage /> },
        { path: "/appointments/", element: <Appointments /> },
        { path: "/profile/", element: <Profile /> },

        //doctors
        { path: "/doctors", element: <DoctorDashboard /> },

        //admin
        { path: "/admin", element: <AdminDashboard /> }

    ]);


    return routes

}

export default AppRoutes