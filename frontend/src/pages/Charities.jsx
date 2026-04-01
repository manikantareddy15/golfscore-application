import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Heart, Search, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Charities() {
    const { user, profile, updateProfile } = useAuth();
    const [charities, setCharities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [percentage, setPercentage] = useState(profile?.contribution_percentage || 10);

    useEffect(() => {
        fetchCharities();
    }, []);

    useEffect(() => {
        if (profile) setPercentage(profile.contribution_percentage || 10);
    }, [profile]);

    async function fetchCharities() {
        const { data, error } = await supabase
            .from('charities')
            .select('*')
            .order('featured', { ascending: false });
        if (error) {
            toast.error('Failed to load charities');
        } else {
            setCharities(data || []);
        }
        setLoading(false);
    }

    async function selectCharity(charityId) {
        if (!user) {
            toast.error('Please log in to select a charity');
            return;
        }
        try {
            await updateProfile({
                selected_charity_id: charityId,
                contribution_percentage: percentage,
            });
            toast.success('Charity selected!');
        } catch (err) {
            toast.error(err.message || 'Failed to select charity');
        }
    }

    async function updateContribution() {
        if (percentage < 10) {
            toast.error('Minimum contribution is 10%');
            return;
        }
        try {
            await updateProfile({ contribution_percentage: percentage });
            toast.success('Contribution updated!');
        } catch (err) {
            toast.error(err.message);
        }
    }

    const filtered = charities.filter((c) =>
        c.name.toLowerCase().includes(search.toLowerCase())
    );

    if (loading) {
        return (
            <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
            </div>
        );
    }

    return (
        <div className="w-full px-6 sm:px-10 lg:px-16 py-12">
            <div className="text-center mb-12">
                <Heart className="h-12 w-12 text-emerald-600 mx-auto mb-4" />
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Our Charities</h1>
                <p className="text-gray-600 text-lg">
                    Choose a charity to support with your subscription.
                </p>
            </div>

            {/* Contribution slider (logged in users) */}
            {user && profile?.selected_charity_id && (
                <div className="max-w-lg mx-auto mb-10 bg-emerald-50 rounded-2xl p-6">
                    <h3 className="font-semibold text-gray-900 mb-3">
                        Your Contribution: {percentage}%
                    </h3>
                    <input
                        type="range"
                        min="10"
                        max="100"
                        value={percentage}
                        onChange={(e) => setPercentage(Number(e.target.value))}
                        className="w-full accent-emerald-600 mb-3"
                    />
                    <div className="flex justify-between text-sm text-gray-500">
                        <span>10% (min)</span>
                        <span>100%</span>
                    </div>
                    <button
                        onClick={updateContribution}
                        className="mt-3 w-full bg-emerald-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors"
                    >
                        Update Contribution
                    </button>
                </div>
            )}

            {/* Search */}
            <div className="max-w-lg mx-auto mb-8">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search charities..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                    />
                </div>
            </div>

            {/* Charity grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filtered.map((charity) => (
                    <div
                        key={charity.id}
                        className={`bg-white rounded-2xl overflow-hidden border-2 transition-all hover:shadow-md ${profile?.selected_charity_id === charity.id
                            ? 'border-emerald-500 shadow-md'
                            : 'border-gray-100'
                            }`}
                    >
                        {charity.image_url && (
                            <img
                                src={charity.image_url}
                                alt={charity.name}
                                className="w-full h-48 object-cover"
                            />
                        )}
                        <div className="p-6">
                            <div className="flex items-start justify-between mb-2">
                                <h3 className="text-lg font-semibold text-gray-900">
                                    {charity.name}
                                </h3>
                                {charity.featured && (
                                    <span className="bg-yellow-100 text-yellow-700 text-xs font-medium px-2 py-0.5 rounded-full">
                                        Featured
                                    </span>
                                )}
                            </div>
                            <p className="text-gray-600 text-sm mb-4">{charity.description}</p>
                            {charity.website && (
                                <a
                                    href={charity.website}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-emerald-600 text-sm hover:underline mb-4"
                                >
                                    Visit website <ExternalLink className="h-3 w-3" />
                                </a>
                            )}
                            {user && (
                                <button
                                    onClick={() => selectCharity(charity.id)}
                                    className={`w-full mt-2 py-2 rounded-lg text-sm font-medium transition-colors ${profile?.selected_charity_id === charity.id
                                        ? 'bg-emerald-100 text-emerald-700 border border-emerald-300'
                                        : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                        }`}
                                >
                                    {profile?.selected_charity_id === charity.id
                                        ? '✓ Selected'
                                        : 'Select This Charity'}
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {filtered.length === 0 && (
                <p className="text-center text-gray-500 py-10">No charities found.</p>
            )}
        </div>
    );
}
