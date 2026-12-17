// src/components/Header.tsx
'use client'

import { useState, useEffect } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Menu, X, LogOut, UserCircle, Stethoscope, Settings } from 'lucide-react'
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import type { UserData } from '@/types/types'


const Header = () => {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [userData, setUserData] = useState<UserData | null>(null)
    const navigate = useNavigate()
    const location = useLocation()

    const navItems = [
        { name: 'HOME', page: '/' },
        { name: 'ALL DOCTORS', page: '/doctors-list' },
        ...(userData?.role === 'Patient' ? [{ name: 'MY APPOINTMENTS', page: '/appointments' }] : []),
        { name: 'ABOUT', page: '/about' },
        { name: 'CONTACT', page: '/contact' },
    ]

    // Get current page path
    const currentPage = location.pathname
    const isCurrentPage = (page: string) => currentPage === page || currentPage.replace(/\/$/, '') === page

    // Check if user is logged in on component mount and route changes
    useEffect(() => {
        console.log('Header: Checking login status...');
        checkLoginStatus()
    }, [location])

    const checkLoginStatus = () => {
        // Check for any type of user
        const token = localStorage.getItem('token')
        const storedUserData = localStorage.getItem('user')

        console.log('Header: Token found:', !!token);
        console.log('Header: User data found:', storedUserData);

        if (token && storedUserData) {
            try {
                const parsedData = JSON.parse(storedUserData);
                console.log('Header: Parsed user data:', parsedData);
                setUserData(parsedData)
            } catch (error) {
                console.error('Error parsing user data:', error)
                logout()
            }
        } else {
            console.log('Header: No user data found, setting to null');
            setUserData(null)
        }
    }

    const logout = () => {
        console.log('Header: Logging out...');
        // Clear all user data
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        localStorage.removeItem('patientToken')
        localStorage.removeItem('patientData')
        localStorage.removeItem('doctorToken')
        localStorage.removeItem('doctorData')
        localStorage.removeItem('adminToken')
        localStorage.removeItem('adminData')
        setUserData(null)
        navigate('/')
        window.location.reload()
    }

    const navigateToProfile = () => {
        if (userData?.role === 'Patient') {
            navigate('/profile')
        } else if (userData?.role === 'Doctor') {
            navigate('/doctor-profile')
        } else if (userData?.role === 'Admin') {
            navigate('/admin-profile')
        }
    }

    const navigateToDashboard = () => {
        if (userData?.role === 'Patient') {
            navigate('/appointments')
        } else if (userData?.role === 'Doctor') {
            navigate('/doctors')
        } else if (userData?.role === 'Admin') {
            navigate('/admin')
        }
    }

    const getDisplayName = () => {
        if (!userData) return ''
        return userData.full_name || userData.doctor_name || userData.username || 'User'
    }

    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map(word => word[0])
            .join('')
            .toUpperCase()
            .slice(0, 2)
    }

    const getRoleIcon = () => {
        switch (userData?.role) {
            case 'Doctor':
                return <Stethoscope className="h-4 w-4" />
            case 'Admin':
                return <Settings className="h-4 w-4" />
            default:
                return <UserCircle className="h-4 w-4" />
        }
    }

    const getRoleDisplayName = () => {
        switch (userData?.role) {
            case 'Patient':
                return 'My Appointments'
            case 'Doctor':
                return 'Doctor Dashboard'
            case 'Admin':
                return 'Admin Dashboard'
            default:
                return 'Dashboard'
        }
    }

    console.log('Header: Rendering with userData:', userData);

    return (
        <header className="bg-white border-b sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <div
                        className="flex items-center gap-2 cursor-pointer"
                        onClick={() => navigate('/')}
                    >
                        <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
                            <span className="text-white">📋</span>
                        </div>
                        <span className="text-gray-800">SNL DOCTOR</span>
                    </div>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center gap-8">
                        {navItems.map((item) => (
                            <button
                                key={item.page}
                                onClick={() => navigate(item.page)}
                                aria-current={isCurrentPage(item.page) ? 'page' : undefined}
                                className={`hover:cursor-pointer transition-colors ${isCurrentPage(item.page)
                                    ? 'text-indigo-600'
                                    : 'text-gray-600 hover:text-gray-900'
                                    }`}
                            >
                                {item.name}
                            </button>
                        ))}
                    </nav>

                    {/* Desktop CTA - Show Avatar if logged in, else Login Button */}
                    <div className="hidden md:flex items-center gap-4">
                        {userData ? (
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        className="relative h-10 w-10 rounded-full hover:bg-gray-100 cursor-pointer"
                                    >
                                        <Avatar className="h-10 w-10">
                                            <AvatarImage
                                                src={userData.profile_img}
                                                alt={getDisplayName()}
                                            />
                                            <AvatarFallback className="bg-indigo-600 text-white">
                                                {getInitials(getDisplayName())}
                                            </AvatarFallback>
                                        </Avatar>
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-56 p-2" align="end">
                                    <div className="px-2 py-1.5 text-sm font-semibold border-b">
                                        {getDisplayName()}
                                        <div className="text-xs text-gray-500 font-normal capitalize">
                                            {userData.role}
                                        </div>
                                    </div>

                                    <button
                                        onClick={navigateToDashboard}
                                        className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-gray-100 cursor-pointer"
                                    >
                                        {getRoleIcon()}
                                        {getRoleDisplayName()}
                                    </button>

                                    <button
                                        onClick={navigateToProfile}
                                        className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-gray-100 cursor-pointer"
                                    >
                                        <UserCircle className="h-4 w-4" />
                                        Profile
                                    </button>

                                    <button
                                        onClick={logout}
                                        className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-sm text-red-600 hover:bg-red-50 cursor-pointer"
                                    >
                                        <LogOut className="h-4 w-4" />
                                        Log Out
                                    </button>
                                </PopoverContent>
                            </Popover>
                        ) : (
                            <Button
                                onClick={() => navigate('/patient')}
                                className="hover:cursor-pointer bg-indigo-600 hover:bg-indigo-700 rounded-full"
                            >
                                Login Account
                            </Button>
                        )}
                    </div>

                    {/* Mobile Menu Button */}
                    <button
                        className="md:hidden p-2"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    >
                        {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                    </button>
                </div>

                {/* Mobile Menu */}
                {mobileMenuOpen && (
                    <div className="md:hidden py-4 border-t">
                        <nav className="flex flex-col gap-4">
                            {navItems.map((item) => (
                                <button
                                    key={item.page}
                                    onClick={() => {
                                        navigate(item.page)
                                        setMobileMenuOpen(false)
                                    }}
                                    aria-current={isCurrentPage(item.page) ? 'page' : undefined}
                                    className={`text-left px-4 py-2 transition-colors ${isCurrentPage(item.page)
                                        ? 'text-indigo-600 bg-indigo-50'
                                        : 'text-gray-600 hover:bg-gray-50'
                                        }`}
                                >
                                    {item.name}
                                </button>
                            ))}

                            {/* Mobile Login/User Section */}
                            {userData ? (
                                <div className="px-4 py-2 border-t">
                                    <div className="flex items-center gap-3 mb-3 p-2 bg-gray-50 rounded-lg">
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage
                                                src={userData.profile_img}
                                                alt={getDisplayName()}
                                            />
                                            <AvatarFallback className="bg-indigo-600 text-white text-xs">
                                                {getInitials(getDisplayName())}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-gray-900 truncate">
                                                {getDisplayName()}
                                            </p>
                                            <p className="text-xs text-gray-500 truncate capitalize">
                                                {userData.role}
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => {
                                            navigateToDashboard()
                                            setMobileMenuOpen(false)
                                        }}
                                        className="flex w-full items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md cursor-pointer"
                                    >
                                        {getRoleIcon()}
                                        {getRoleDisplayName()}
                                    </button>

                                    <button
                                        onClick={() => {
                                            navigateToProfile()
                                            setMobileMenuOpen(false)
                                        }}
                                        className="flex w-full items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-md cursor-pointer"
                                    >
                                        <UserCircle className="h-4 w-4" />
                                        Profile
                                    </button>

                                    <button
                                        onClick={() => {
                                            logout()
                                            setMobileMenuOpen(false)
                                        }}
                                        className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                                    >
                                        <LogOut className="h-4 w-4" />
                                        Log Out
                                    </button>
                                </div>
                            ) : (
                                <div className="px-4 pt-2">
                                    <Button
                                        onClick={() => {
                                            navigate('/patient')
                                            setMobileMenuOpen(false)
                                        }}
                                        className="w-full bg-indigo-600 hover:bg-indigo-700 rounded-full"
                                    >
                                        Login Account
                                    </Button>
                                </div>
                            )}
                        </nav>
                    </div>
                )}
            </div>
        </header>
    )
}

export default Header