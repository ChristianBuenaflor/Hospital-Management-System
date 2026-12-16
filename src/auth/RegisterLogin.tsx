import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import API_BASE_URL from "@/utils/api";
import Header from "@/pages/components/Header";
import { useNavigate } from "react-router-dom";
import LoginAdmin from "./LoginAdmin";

interface SignupData {
    profile_img: string;
    full_name: string;
    email: string;
    password: string;
    password_confirmation: string;
    age?: number;
    gender?: string;
    phone_number?: string;
    address?: string;
}

interface LoginData {
    email: string;
    password: string;
}

interface ApiResponse {
    isSuccess: boolean;
    message: string;
    data?: any;
    user?: any;
    token?: string;
    role?: string;
    error?: string;
}

const RegisterLogin: React.FC = () => {

    const [showLoginAdmin, setShowLoginAdmin] = useState(false)

    useEffect(() => {
        const handleKeyDown = (event: any) => {
            // Check if Ctrl + F12 is pressed
            if (event.ctrlKey && event.key === 'F12') {
                event.preventDefault() // Prevent default browser behavior
                setShowLoginAdmin(prev => !prev) // Toggle the login admin visibility
            }
        }
        // Add event listener
        window.addEventListener('keydown', handleKeyDown)

        // Cleanup function to remove event listener
        return () => {
            window.removeEventListener('keydown', handleKeyDown)
        }
    }, [])

    const navigate = useNavigate()
    const [mode, setMode] = useState<"register" | "login">("login");
    const [isLoading, setIsLoading] = useState(false);

    const [signupData, setSignupData] = useState<SignupData>({
        full_name: "",
        age: 0,
        phone_number: "",
        address: "",
        profile_img: "",
        email: "",
        password: "",
        password_confirmation: "",
    });

    const [loginData, setLoginData] = useState<LoginData>({
        email: "",
        password: "",
    });

    const handleSignup = async (e: React.FormEvent) => {
        e.preventDefault();

        if (signupData.password !== signupData.password_confirmation) {
            toast.error("Passwords do not match");
            return;
        }

        if (signupData.password.length < 6) {
            toast.error("Password must be at least 6 characters long");
            return;
        }

        setIsLoading(true);
        try {
            console.log("Sending signup data:", signupData);
            const response = await fetch(`${API_BASE_URL}/createpatient`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify(signupData),
            });

            const result: ApiResponse = await response.json();
            console.log("Signup response:", result);

            if (result.isSuccess) {
                toast.success("Account created successfully!");
                setMode("login");
                // Clear form
                setSignupData({
                    full_name: "",
                    age: 0,
                    phone_number: "",
                    address: "",
                    profile_img: "",
                    email: "",
                    password: "",
                    password_confirmation: "",
                });
            } else {
                toast.error(result.message || "Account creation failed");
            }
        } catch (error: any) {
            toast.error("Network error. Please try again.");
            console.error('Signup error:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            console.log("Sending login data:", loginData);

            const response = await fetch(`${API_BASE_URL}/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                },
                body: JSON.stringify({
                    email: loginData.email,
                    password: loginData.password
                }),
            });

            console.log("Response status:", response.status);
            const result: ApiResponse = await response.json();
            console.log("Full login response:", result);

            if (result.isSuccess && result.token && result.user) {
                // Store common data
                localStorage.setItem("token", result.token);
                localStorage.setItem("user", JSON.stringify(result.user));

                // Handle different roles
                switch (result.role) {
                    case 'Patient':
                        localStorage.setItem("token", result.token);
                        localStorage.setItem("user", JSON.stringify(result.user));
                        toast.success("Patient login successful!");

                        setTimeout(() => {
                            navigate("/");
                        }, 1000);
                        break;

                    case 'Doctor':
                        localStorage.setItem("token", result.token);
                        localStorage.setItem("user", JSON.stringify(result.user));
                        toast.success("Doctor login successful!");

                        // Redirect to doctor dashboard
                        setTimeout(() => {
                            navigate("/doctors");
                        }, 1000);
                        break;


                    default:
                        toast.error("Unknown user role");
                        break;
                }
            } else {
                toast.error(result.message || "Invalid credentials");
            }
        } catch (error: any) {
            toast.error("Network error. Please try again.");
            console.error('Login error:', error);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div>
            {showLoginAdmin ? (<LoginAdmin />) : (
                <>

                    <Header />
                    <div className="min-h-screen flex">
                        {/* Left side info */}
                        <div className="hidden md:flex flex-1 bg-indigo-600 text-white items-center justify-center p-10">
                            <div className="max-w-md text-center space-y-4">
                                <h1 className="text-4xl font-bold">
                                    {mode === "register"
                                        ? "Welcome to the Patient Portal"
                                        : "Welcome Back"}
                                </h1>
                                <p className="text-indigo-100">
                                    {mode === "register"
                                        ? "Manage your health and appointments easily. Create an account to start your journey with us."
                                        : "Access your patient dashboard, view appointments, and manage your records easily."}
                                </p>
                            </div>
                        </div>

                        {/* Right form section */}
                        <div className="flex flex-1 items-center justify-center bg-gray-50">
                            <Card className="w-full max-w-md shadow-2xl border-0 hover:shadow-indigo-200 transition-all duration-300">
                                <CardHeader>
                                    <CardTitle className="text-2xl font-bold text-center text-indigo-600">
                                        {mode === "register"
                                            ? "Create Patient Account"
                                            : "Login to Your Account"}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {mode === "register" ? (
                                        <form onSubmit={handleSignup} className="space-y-5">
                                            <div>
                                                <Label htmlFor="full_name" className="text-indigo-700 font-medium">
                                                    Full Name
                                                </Label>
                                                <Input
                                                    id="full_name"
                                                    type="text"
                                                    placeholder="Enter your full name"
                                                    value={signupData.full_name}
                                                    onChange={(e) =>
                                                        setSignupData({ ...signupData, full_name: e.target.value })
                                                    }
                                                    required
                                                    disabled={isLoading}
                                                    className="mt-1 border-indigo-200 focus-visible:ring-indigo-500"
                                                />
                                            </div>

                                            <div>
                                                <Label htmlFor="email" className="text-indigo-700 font-medium">
                                                    Email
                                                </Label>
                                                <Input
                                                    id="email"
                                                    type="email"
                                                    placeholder="your.email@example.com"
                                                    value={signupData.email}
                                                    onChange={(e) =>
                                                        setSignupData({ ...signupData, email: e.target.value })
                                                    }
                                                    required
                                                    disabled={isLoading}
                                                    className="mt-1 border-indigo-200 focus-visible:ring-indigo-500"
                                                />
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <Label htmlFor="phone_number" className="text-indigo-700 font-medium">
                                                        Phone Number
                                                    </Label>
                                                    <Input
                                                        id="phone_number"
                                                        type="tel"
                                                        placeholder="Phone number"
                                                        value={signupData.phone_number}
                                                        onChange={(e) =>
                                                            setSignupData({ ...signupData, phone_number: e.target.value })
                                                        }
                                                        disabled={isLoading}
                                                        className="mt-1 border-indigo-200 focus-visible:ring-indigo-500"
                                                    />
                                                </div>

                                                <div>
                                                    <Label htmlFor="age" className="text-indigo-700 font-medium">
                                                        Age
                                                    </Label>
                                                    <Input
                                                        id="age"
                                                        type="number"
                                                        placeholder="Age"
                                                        value={signupData.age || ""}
                                                        onChange={(e) =>
                                                            setSignupData({ ...signupData, age: parseInt(e.target.value) || 0 })
                                                        }
                                                        disabled={isLoading}
                                                        className="mt-1 border-indigo-200 focus-visible:ring-indigo-500"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <Label htmlFor="address" className="text-indigo-700 font-medium">
                                                    Address
                                                </Label>
                                                <Input
                                                    id="address"
                                                    type="text"
                                                    placeholder="Your address"
                                                    value={signupData.address}
                                                    onChange={(e) =>
                                                        setSignupData({ ...signupData, address: e.target.value })
                                                    }
                                                    disabled={isLoading}
                                                    className="mt-1 border-indigo-200 focus-visible:ring-indigo-500"
                                                />
                                            </div>

                                            <div>
                                                <Label htmlFor="password" className="text-indigo-700 font-medium">
                                                    Password
                                                </Label>
                                                <Input
                                                    id="password"
                                                    type="password"
                                                    placeholder="Create a password (min. 6 characters)"
                                                    value={signupData.password}
                                                    onChange={(e) =>
                                                        setSignupData({ ...signupData, password: e.target.value })
                                                    }
                                                    required
                                                    disabled={isLoading}
                                                    className="mt-1 border-indigo-200 focus-visible:ring-indigo-500"
                                                />
                                            </div>

                                            <div>
                                                <Label htmlFor="confirm" className="text-indigo-700 font-medium">
                                                    Confirm Password
                                                </Label>
                                                <Input
                                                    id="confirm"
                                                    type="password"
                                                    placeholder="Confirm your password"
                                                    value={signupData.password_confirmation}
                                                    onChange={(e) =>
                                                        setSignupData({
                                                            ...signupData,
                                                            password_confirmation: e.target.value,
                                                        })
                                                    }
                                                    required
                                                    disabled={isLoading}
                                                    className="mt-1 border-indigo-200 focus-visible:ring-indigo-500"
                                                />
                                            </div>

                                            <Button
                                                type="submit"
                                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                                                disabled={isLoading}
                                            >
                                                {isLoading ? "Creating Account..." : "Create Account"}
                                            </Button>

                                            <p className="text-center text-sm text-gray-600">
                                                Already have an account?{" "}
                                                <span
                                                    onClick={() => !isLoading && setMode("login")}
                                                    className="text-indigo-600 hover:underline cursor-pointer"
                                                >
                                                    Login here
                                                </span>
                                            </p>
                                        </form>
                                    ) : (
                                        <form onSubmit={handleLogin} className="space-y-5">
                                            <div>
                                                <Label htmlFor="login-email" className="text-indigo-700 font-medium">
                                                    Email
                                                </Label>
                                                <Input
                                                    id="login-email"
                                                    type="email"
                                                    placeholder="your.email@example.com"
                                                    value={loginData.email}
                                                    onChange={(e) =>
                                                        setLoginData({ ...loginData, email: e.target.value })
                                                    }
                                                    required
                                                    disabled={isLoading}
                                                    className="mt-1 border-indigo-200 focus-visible:ring-indigo-500"
                                                />
                                            </div>

                                            <div>
                                                <Label htmlFor="login-password" className="text-indigo-700 font-medium">
                                                    Password
                                                </Label>
                                                <Input
                                                    id="login-password"
                                                    type="password"
                                                    placeholder="Enter your password"
                                                    value={loginData.password}
                                                    onChange={(e) =>
                                                        setLoginData({ ...loginData, password: e.target.value })
                                                    }
                                                    required
                                                    disabled={isLoading}
                                                    className="mt-1 border-indigo-200 focus-visible:ring-indigo-500"
                                                />
                                            </div>

                                            <Button
                                                type="submit"
                                                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                                                disabled={isLoading}
                                            >
                                                {isLoading ? "Logging in..." : "Login"}
                                            </Button>

                                            <p className="text-center text-sm text-gray-600">
                                                Don't have an account?{" "}
                                                <span
                                                    onClick={() => !isLoading && setMode("register")}
                                                    className="text-indigo-600 hover:underline cursor-pointer"
                                                >
                                                    Register here
                                                </span>
                                            </p>
                                        </form>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </>

            )}

        </div>
    );
};

export default RegisterLogin;