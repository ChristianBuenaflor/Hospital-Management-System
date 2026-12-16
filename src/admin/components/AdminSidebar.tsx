import { LayoutDashboard, Calendar, UserPlus, Users, ClipboardMinus, ClipboardList } from 'lucide-react';

interface AdminSidebarProps {
    activeTab: string;
    onTabChange: (tab: string) => void;
}

export function AdminSidebar({ activeTab, onTabChange }: AdminSidebarProps) {
    const menuItems = [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'appointments', label: 'Appointments', icon: Calendar },
        { id: 'medical-records', label: 'Medical Records', icon: ClipboardList },
        { id: 'add-doctor', label: 'Add Doctor', icon: UserPlus },
        { id: 'doctors-list', label: 'Doctors List', icon: Users },
        { id: 'patient-list', label: 'Patient List', icon: ClipboardMinus },
    ];

    return (
        <aside className="w-64 bg-white border-r min-h-screen flex flex-col">
            {/* Logo */}
            <div className="p-6 border-b">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
                        <span className="text-white text-xl">📋</span>
                    </div>
                    <div>
                        <h2 className="text-gray-900">SNL Doctor</h2>
                        <span className="text-xs text-gray-500 bg-indigo-50 px-2 py-0.5 rounded">Admin</span>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 p-4">
                <div className="space-y-1">
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = activeTab === item.id;

                        return (
                            <button
                                key={item.id}
                                onClick={() => onTabChange(item.id)}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${isActive
                                    ? 'bg-indigo-50 text-indigo-600 '
                                    : 'text-gray-700 hover:bg-gray-50'
                                    }`}
                            >
                                <Icon size={20} />
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </div>
            </nav>
        </aside>
    );
}
