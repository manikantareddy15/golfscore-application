import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import {
    Trophy,
    Heart,
    LayoutDashboard,
    LogOut,
    Menu,
    X,
    Shield,
    Target,
    CreditCard,
} from 'lucide-react';
import { useState } from 'react';
import toast from 'react-hot-toast';

export default function Navbar() {
    const { user, profile, isAdmin, signOut } = useAuth();
    const { isActive } = useSubscription();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);

    async function handleSignOut() {
        try {
            await signOut();
            navigate('/');
            setMobileOpen(false);
        } catch (err) {
            console.error('Sign out error:', err);
            toast.error(err?.message || 'Failed to sign out');
        }
    }

    return (
        <nav className="bg-white shadow-sm border-b border-gray-100 sticky top-0 z-50">
            <div className="w-full px-6 sm:px-10 lg:px-16">
                <div className="flex justify-between h-16">
                    <div className="flex items-center">
                        <Link to="/" className="flex items-center space-x-2">
                            <Trophy className="h-8 w-8 text-emerald-600" />
                            <span className="text-xl font-bold text-gray-900">
                                Golf<span className="text-emerald-600">Charity</span>
                            </span>
                        </Link>
                    </div>

                    {/* Desktop nav */}
                    <div className="hidden md:flex items-center space-x-4">
                        <Link
                            to="/charities"
                            className="text-gray-600 hover:text-emerald-600 px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1"
                        >
                            <Heart className="h-4 w-4" /> Charities
                        </Link>

                        {user ? (
                            <>
                                <Link
                                    to="/dashboard"
                                    className="text-gray-600 hover:text-emerald-600 px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1"
                                >
                                    <LayoutDashboard className="h-4 w-4" /> Dashboard
                                </Link>

                                {isActive && (
                                    <>
                                        <Link
                                            to="/scores"
                                            className="text-gray-600 hover:text-emerald-600 px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1"
                                        >
                                            <Target className="h-4 w-4" /> Scores
                                        </Link>
                                        <Link
                                            to="/draws"
                                            className="text-gray-600 hover:text-emerald-600 px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1"
                                        >
                                            <Trophy className="h-4 w-4" /> Draws
                                        </Link>
                                    </>
                                )}

                                {!isActive && (
                                    <Link
                                        to="/subscribe"
                                        className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 flex items-center gap-1"
                                    >
                                        <CreditCard className="h-4 w-4" /> Subscribe
                                    </Link>
                                )}

                                {isAdmin && (
                                    <Link
                                        to="/admin"
                                        className="text-gray-600 hover:text-emerald-600 px-3 py-2 rounded-md text-sm font-medium flex items-center gap-1"
                                    >
                                        <Shield className="h-4 w-4" /> Admin
                                    </Link>
                                )}

                                <div className="flex items-center space-x-2 ml-4 pl-4 border-l border-gray-200">
                                    <span className="text-sm text-gray-500">
                                        {profile?.full_name || user.email}
                                    </span>
                                    <button
                                        onClick={handleSignOut}
                                        className="text-gray-400 hover:text-red-500 p-1"
                                        title="Sign out"
                                    >
                                        <LogOut className="h-5 w-5" />
                                    </button>
                                </div>
                            </>
                        ) : (
                            <div className="flex items-center space-x-2">
                                <Link
                                    to="/login"
                                    className="text-gray-600 hover:text-emerald-600 px-4 py-2 rounded-md text-sm font-medium"
                                >
                                    Log In
                                </Link>
                                <Link
                                    to="/signup"
                                    className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700"
                                >
                                    Sign Up
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Mobile menu button */}
                    <div className="md:hidden flex items-center">
                        <button
                            onClick={() => setMobileOpen(!mobileOpen)}
                            className="text-gray-600 p-2"
                        >
                            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                        </button>
                    </div>
                </div>
            </div>

            {/* Mobile menu */}
            {mobileOpen && (
                <div className="md:hidden bg-white border-t border-gray-100 px-4 pb-4 space-y-2">
                    <Link
                        to="/charities"
                        onClick={() => setMobileOpen(false)}
                        className="block text-gray-600 hover:text-emerald-600 px-3 py-2 rounded-md text-sm font-medium"
                    >
                        Charities
                    </Link>
                    {user ? (
                        <>
                            <Link
                                to="/dashboard"
                                onClick={() => setMobileOpen(false)}
                                className="block text-gray-600 hover:text-emerald-600 px-3 py-2 rounded-md text-sm font-medium"
                            >
                                Dashboard
                            </Link>
                            {isActive && (
                                <>
                                    <Link
                                        to="/scores"
                                        onClick={() => setMobileOpen(false)}
                                        className="block text-gray-600 hover:text-emerald-600 px-3 py-2 rounded-md text-sm font-medium"
                                    >
                                        Scores
                                    </Link>
                                    <Link
                                        to="/draws"
                                        onClick={() => setMobileOpen(false)}
                                        className="block text-gray-600 hover:text-emerald-600 px-3 py-2 rounded-md text-sm font-medium"
                                    >
                                        Draws
                                    </Link>
                                </>
                            )}
                            {!isActive && (
                                <Link
                                    to="/subscribe"
                                    onClick={() => setMobileOpen(false)}
                                    className="block bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium"
                                >
                                    Subscribe
                                </Link>
                            )}
                            {isAdmin && (
                                <Link
                                    to="/admin"
                                    onClick={() => setMobileOpen(false)}
                                    className="block text-gray-600 hover:text-emerald-600 px-3 py-2 rounded-md text-sm font-medium"
                                >
                                    Admin Panel
                                </Link>
                            )}
                            <button
                                onClick={() => {
                                    handleSignOut();
                                    setMobileOpen(false);
                                }}
                                className="block w-full text-left text-red-500 px-3 py-2 rounded-md text-sm font-medium"
                            >
                                Sign Out
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                to="/login"
                                onClick={() => setMobileOpen(false)}
                                className="block text-gray-600 hover:text-emerald-600 px-3 py-2 rounded-md text-sm font-medium"
                            >
                                Log In
                            </Link>
                            <Link
                                to="/signup"
                                onClick={() => setMobileOpen(false)}
                                className="block bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium text-center"
                            >
                                Sign Up
                            </Link>
                        </>
                    )}
                </div>
            )}
        </nav>
    );
}
