// src/auth/Login.tsx
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import API_BASE_URL from "@/utils/api";
import { useNavigate } from "react-router-dom";
interface LoginData {
    username: string;
    password: string;
}

interface ApiResponse {
    isSuccess: boolean;
    message: string;
    role?: string;
    user?: any;
    token?: string;
}

const LoginAdmin: React.FC = () => {
    const navigate = useNavigate()
    const [loginData, setLoginData] = useState<LoginData>({
        username: "",
        password: ""
    });
    const [isLoading, setIsLoading] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const response = await fetch(`${API_BASE_URL}/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify({
                    username: loginData.username,
                    password: loginData.password
                }),
            });

            const result: ApiResponse = await response.json();

            if (result.isSuccess && result.token && result.user) {
                // Store token and user data based on role
                localStorage.setItem("token", result.token);
                localStorage.setItem("user", JSON.stringify(result.user));
                localStorage.setItem("userRole", result.role || "Admin");

                toast.success("Login successful!");

                // Navigate to /admin after successful login
                navigate("/admin")
            } else {
                toast.error(result.message || "Invalid credentials");
            }
        } catch (error) {
            console.error("Login error:", error);
            toast.error("Network error. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-gradient-to-b from-indigo-100 to-white">
            <Card className="w-full max-w-md shadow-2xl border border-indigo-200 backdrop-blur-md bg-white/70 rounded-2xl">
                <CardHeader>
                    <CardTitle className="text-3xl font-bold text-center text-indigo-600">
                        Admin Login
                    </CardTitle>
                    <p className="text-center text-gray-500 text-sm mt-1">
                        Sign in to access your Admin dashboard
                    </p>
                </CardHeader>
                <CardContent>
                    <form onSubmit={handleLogin} className="space-y-5">
                        <div>
                            <Label htmlFor="login-username" className="text-indigo-700 font-medium">
                                Username
                            </Label>
                            <Input
                                id="login-username"
                                type="text"
                                placeholder="Enter your username"
                                value={loginData.username}
                                onChange={(e) => setLoginData({ ...loginData, username: e.target.value })}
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
                                onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                                required
                                disabled={isLoading}
                                className="mt-1 border-indigo-200 focus-visible:ring-indigo-500"
                            />
                        </div>

                        <div className="flex items-center justify-between text-sm">
                            <label className="flex items-center gap-2 text-gray-600">
                                <input
                                    type="checkbox"
                                    className="rounded text-indigo-600"
                                    disabled={isLoading}
                                />
                                Remember me
                            </label>
                            <button type="button" className="text-indigo-600 hover:underline">
                                Forgot password?
                            </button>
                        </div>

                        <Button
                            type="submit"
                            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
                            disabled={isLoading}
                        >
                            {isLoading ? "Signing In..." : "Sign In"}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
};

export default LoginAdmin;