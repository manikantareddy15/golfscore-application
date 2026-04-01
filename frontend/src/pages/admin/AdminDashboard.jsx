import { Link } from 'react-router-dom';
import {
    Shield,
    Users,
    Trophy,
    Heart,
    Award,
    BarChart3,
} from 'lucide-react';

const adminLinks = [
    {
        to: '/admin/users',
        icon: <Users className="h-8 w-8" />,
        title: 'User Management',
        desc: 'View and manage all users',
    },
    {
        to: '/admin/draws',
        icon: <Trophy className="h-8 w-8" />,
        title: 'Draw Management',
        desc: 'Run draws and publish results',
    },
    {
        to: '/admin/charities',
        icon: <Heart className="h-8 w-8" />,
        title: 'Charity Management',
        desc: 'Add, edit, or delete charities',
    },
    {
        to: '/admin/winners',
        icon: <Award className="h-8 w-8" />,
        title: 'Winner Management',
        desc: 'Verify proofs and process payouts',
    },
    {
        to: '/admin/analytics',
        icon: <BarChart3 className="h-8 w-8" />,
        title: 'Analytics',
        desc: 'Platform reports and statistics',
    },
];

export default function AdminDashboard() {
    return (
        <div className="w-full px-6 sm:px-10 lg:px-16 py-12">
            <div className="flex items-center gap-3 mb-8">
                <Shield className="h-8 w-8 text-emerald-600" />
                <h1 className="text-3xl font-bold text-gray-900">Admin Panel</h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {adminLinks.map((link) => (
                    <Link
                        key={link.to}
                        to={link.to}
                        className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 hover:shadow-md hover:border-emerald-200 transition-all group"
                    >
                        <div className="text-emerald-600 group-hover:text-emerald-700 mb-4">
                            {link.icon}
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">
                            {link.title}
                        </h3>
                        <p className="text-sm text-gray-500">{link.desc}</p>
                    </Link>
                ))}
            </div>
        </div>
    );
}
