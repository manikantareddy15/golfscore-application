import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { BarChart3, Users, DollarSign, Heart, Trophy, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Analytics() {
    const [stats, setStats] = useState({
        totalUsers: 0,
        activeSubscribers: 0,
        totalPrizePool: 0,
        totalCharityContributions: 0,
        totalDraws: 0,
        totalWinners: 0,
        totalPaidOut: 0,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchAnalytics();
    }, []);

    async function fetchAnalytics() {
        try {
            const [usersRes, subsRes, drawsRes, winnersRes, charitiesRes] =
                await Promise.all([
                    supabase.from('users').select('id', { count: 'exact', head: true }),
                    supabase.from('subscriptions').select('amount, status'),
                    supabase
                        .from('draws')
                        .select('id, total_pool', { count: 'exact' })
                        .eq('status', 'published'),
                    supabase.from('winners').select('prize_amount, payment_status'),
                    supabase.from('users').select('contribution_percentage, subscriptions(amount, status)'),
                ]);

            const activeSubs = (subsRes.data || []).filter((s) => s.status === 'active');
            const totalPool = activeSubs.reduce(
                (sum, s) => sum + Number(s.amount || 0),
                0
            );

            const totalPaidOut = (winnersRes.data || [])
                .filter((w) => w.payment_status === 'paid')
                .reduce((sum, w) => sum + Number(w.prize_amount || 0), 0);

            // Calculate charity contributions (10%+ of each active subscription)
            let charityTotal = 0;
            (charitiesRes.data || []).forEach((u) => {
                const pct = Number(u.contribution_percentage || 10) / 100;
                (u.subscriptions || []).forEach((s) => {
                    if (s.status === 'active') {
                        charityTotal += Number(s.amount || 0) * pct;
                    }
                });
            });

            setStats({
                totalUsers: usersRes.count || 0,
                activeSubscribers: activeSubs.length,
                totalPrizePool: totalPool,
                totalCharityContributions: charityTotal,
                totalDraws: drawsRes.count || 0,
                totalWinners: (winnersRes.data || []).length,
                totalPaidOut,
            });
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    const cards = [
        {
            icon: <Users className="h-6 w-6" />,
            label: 'Total Users',
            value: stats.totalUsers,
            color: 'text-blue-600',
            bg: 'bg-blue-50',
        },
        {
            icon: <Users className="h-6 w-6" />,
            label: 'Active Subscribers',
            value: stats.activeSubscribers,
            color: 'text-emerald-600',
            bg: 'bg-emerald-50',
        },
        {
            icon: <DollarSign className="h-6 w-6" />,
            label: 'Total Prize Pool',
            value: `$${stats.totalPrizePool.toFixed(2)}`,
            color: 'text-yellow-600',
            bg: 'bg-yellow-50',
        },
        {
            icon: <Heart className="h-6 w-6" />,
            label: 'Charity Contributions',
            value: `$${stats.totalCharityContributions.toFixed(2)}`,
            color: 'text-rose-600',
            bg: 'bg-rose-50',
        },
        {
            icon: <Trophy className="h-6 w-6" />,
            label: 'Published Draws',
            value: stats.totalDraws,
            color: 'text-purple-600',
            bg: 'bg-purple-50',
        },
        {
            icon: <Trophy className="h-6 w-6" />,
            label: 'Total Winners',
            value: stats.totalWinners,
            color: 'text-amber-600',
            bg: 'bg-amber-50',
        },
        {
            icon: <DollarSign className="h-6 w-6" />,
            label: 'Total Paid Out',
            value: `$${stats.totalPaidOut.toFixed(2)}`,
            color: 'text-green-600',
            bg: 'bg-green-50',
        },
    ];

    return (
        <div className="w-full px-6 sm:px-10 lg:px-16 py-12">
            <div className="flex items-center gap-3 mb-8">
                <Link to="/admin" className="text-gray-400 hover:text-gray-600">
                    <ArrowLeft className="h-5 w-5" />
                </Link>
                <BarChart3 className="h-8 w-8 text-emerald-600" />
                <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
            </div>

            {loading ? (
                <div className="flex justify-center py-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {cards.map((card) => (
                        <div
                            key={card.label}
                            className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
                        >
                            <div
                                className={`inline-flex items-center justify-center w-12 h-12 rounded-xl ${card.bg} ${card.color} mb-4`}
                            >
                                {card.icon}
                            </div>
                            <p className="text-sm text-gray-500 mb-1">{card.label}</p>
                            <p className="text-2xl font-bold text-gray-900">{card.value}</p>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
