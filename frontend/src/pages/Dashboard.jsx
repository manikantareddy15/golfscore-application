import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import { supabase } from '../lib/supabase';
import {
    LayoutDashboard,
    CreditCard,
    Target,
    Heart,
    Trophy,
    Upload,
    AlertCircle,
    CheckCircle,
    Clock,
    ArrowRight,
} from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function Dashboard() {
    const { user, profile } = useAuth();
    const { subscription, isActive, cancelSubscription } = useSubscription();
    const [scores, setScores] = useState([]);
    const [charity, setCharity] = useState(null);
    const [winners, setWinners] = useState([]);
    const [recentDraws, setRecentDraws] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) loadDashboard();
    }, [user]);

    async function loadDashboard() {
        try {
            const [scoresRes, charitiesRes, winnersRes, drawsRes] = await Promise.all([
                supabase
                    .from('scores')
                    .select('*')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false }),
                profile?.selected_charity_id
                    ? supabase
                        .from('charities')
                        .select('*')
                        .eq('id', profile.selected_charity_id)
                        .single()
                    : Promise.resolve({ data: null }),
                supabase
                    .from('winners')
                    .select('*, draws(draw_date, draw_numbers)')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false }),
                supabase
                    .from('draw_results')
                    .select('*, draws(draw_date, draw_numbers, status)')
                    .eq('user_id', user.id)
                    .order('created_at', { ascending: false })
                    .limit(5),
            ]);

            setScores(scoresRes.data || []);
            setCharity(charitiesRes.data);
            setWinners(winnersRes.data || []);
            setRecentDraws(drawsRes.data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    async function uploadProof(winnerId) {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            const filePath = `${user.id}/${winnerId}-${Date.now()}.${file.name.split('.').pop()}`;
            const { error: uploadError } = await supabase.storage
                .from('proofs')
                .upload(filePath, file);

            if (uploadError) {
                toast.error('Upload failed: ' + uploadError.message);
                return;
            }

            const { data: urlData } = supabase.storage
                .from('proofs')
                .getPublicUrl(filePath);

            const { error: updateError } = await supabase
                .from('winners')
                .update({ proof_url: urlData.publicUrl })
                .eq('id', winnerId);

            if (updateError) {
                toast.error('Failed to save proof');
            } else {
                toast.success('Proof uploaded!');
                loadDashboard();
            }
        };
        input.click();
    }

    async function handleCancelSubscription() {
        if (!window.confirm('Are you sure you want to cancel your subscription?')) return;
        try {
            await cancelSubscription();
            toast.success('Subscription cancelled');
        } catch (err) {
            toast.error(err.message);
        }
    }

    if (loading) {
        return (
            <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
            </div>
        );
    }

    const totalWinnings = winners.reduce((sum, w) => sum + Number(w.prize_amount || 0), 0);

    return (
        <div className="w-full px-6 sm:px-10 lg:px-16 py-12">
            <div className="flex items-center gap-3 mb-8">
                <LayoutDashboard className="h-8 w-8 text-emerald-600" />
                <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
            </div>

            {/* Status cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
                {/* Subscription */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-3">
                        <CreditCard className="h-6 w-6 text-emerald-600" />
                        {isActive ? (
                            <span className="bg-emerald-100 text-emerald-700 text-xs font-medium px-2 py-0.5 rounded-full">
                                Active
                            </span>
                        ) : (
                            <span className="bg-red-100 text-red-700 text-xs font-medium px-2 py-0.5 rounded-full">
                                Inactive
                            </span>
                        )}
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-1">Subscription</h3>
                    {isActive ? (
                        <>
                            <p className="text-sm text-gray-600 capitalize">
                                {subscription.plan} plan
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                                Renews: {format(new Date(subscription.end_date), 'dd MMM yyyy')}
                            </p>
                            <button
                                onClick={handleCancelSubscription}
                                className="mt-3 text-xs text-red-500 hover:underline"
                            >
                                Cancel subscription
                            </button>
                        </>
                    ) : (
                        <Link
                            to="/subscribe"
                            className="inline-flex items-center gap-1 mt-2 text-sm text-emerald-600 hover:underline font-medium"
                        >
                            Subscribe now <ArrowRight className="h-3 w-3" />
                        </Link>
                    )}
                </div>

                {/* Scores */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <Target className="h-6 w-6 text-emerald-600 mb-3" />
                    <h3 className="font-semibold text-gray-900 mb-1">Scores</h3>
                    <p className="text-2xl font-bold text-gray-900">{scores.length}/5</p>
                    <Link
                        to="/scores"
                        className="inline-flex items-center gap-1 mt-2 text-sm text-emerald-600 hover:underline font-medium"
                    >
                        Manage scores <ArrowRight className="h-3 w-3" />
                    </Link>
                </div>

                {/* Charity */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <Heart className="h-6 w-6 text-emerald-600 mb-3" />
                    <h3 className="font-semibold text-gray-900 mb-1">Charity</h3>
                    {charity ? (
                        <>
                            <p className="text-sm text-gray-600">{charity.name}</p>
                            <p className="text-xs text-gray-500 mt-1">
                                Contributing {profile?.contribution_percentage}%
                            </p>
                        </>
                    ) : (
                        <Link
                            to="/charities"
                            className="inline-flex items-center gap-1 mt-2 text-sm text-emerald-600 hover:underline font-medium"
                        >
                            Select charity <ArrowRight className="h-3 w-3" />
                        </Link>
                    )}
                </div>

                {/* Winnings */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <Trophy className="h-6 w-6 text-emerald-600 mb-3" />
                    <h3 className="font-semibold text-gray-900 mb-1">Total Winnings</h3>
                    <p className="text-2xl font-bold text-emerald-600">
                        ${totalWinnings.toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">{winners.length} win(s)</p>
                </div>
            </div>

            {/* Current scores */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Target className="h-5 w-5 text-emerald-600" /> Latest Scores
                    </h2>
                    {scores.length === 0 ? (
                        <p className="text-sm text-gray-500">No scores yet.</p>
                    ) : (
                        <div className="flex gap-3 flex-wrap">
                            {scores.map((s) => (
                                <div
                                    key={s.id}
                                    className="flex flex-col items-center bg-emerald-50 rounded-xl p-3 min-w-[60px]"
                                >
                                    <span className="text-xl font-bold text-emerald-700">
                                        {s.score}
                                    </span>
                                    <span className="text-xs text-gray-500 mt-1">
                                        {format(new Date(s.date), 'dd/MM')}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Recent draws */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Trophy className="h-5 w-5 text-emerald-600" /> Draw History
                    </h2>
                    {recentDraws.length === 0 ? (
                        <p className="text-sm text-gray-500">No draw results yet.</p>
                    ) : (
                        <div className="space-y-3">
                            {recentDraws.map((dr) => (
                                <div
                                    key={dr.id}
                                    className="flex items-center justify-between bg-gray-50 rounded-xl p-3"
                                >
                                    <div>
                                        <p className="text-sm font-medium text-gray-900">
                                            {dr.draws?.draw_date
                                                ? format(new Date(dr.draws.draw_date), 'MMM yyyy')
                                                : 'N/A'}
                                        </p>
                                        <p className="text-xs text-gray-500">
                                            Matches: {dr.match_count}
                                        </p>
                                    </div>
                                    <div className="flex gap-1">
                                        {dr.draws?.draw_numbers?.map((n, i) => (
                                            <span
                                                key={i}
                                                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium ${dr.matched_numbers?.includes(n)
                                                    ? 'bg-emerald-500 text-white'
                                                    : 'bg-gray-200 text-gray-600'
                                                    }`}
                                            >
                                                {n}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                    <Link
                        to="/draws"
                        className="inline-flex items-center gap-1 mt-4 text-sm text-emerald-600 hover:underline font-medium"
                    >
                        View all draws <ArrowRight className="h-3 w-3" />
                    </Link>
                </div>
            </div>

            {/* Winnings detail */}
            {winners.length > 0 && (
                <div className="mt-8 bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <Trophy className="h-5 w-5 text-yellow-500" /> Your Winnings
                    </h2>
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-gray-100">
                                    <th className="text-left px-4 py-2 text-sm font-medium text-gray-500">
                                        Date
                                    </th>
                                    <th className="text-left px-4 py-2 text-sm font-medium text-gray-500">
                                        Match
                                    </th>
                                    <th className="text-left px-4 py-2 text-sm font-medium text-gray-500">
                                        Prize
                                    </th>
                                    <th className="text-left px-4 py-2 text-sm font-medium text-gray-500">
                                        Verification
                                    </th>
                                    <th className="text-left px-4 py-2 text-sm font-medium text-gray-500">
                                        Payment
                                    </th>
                                    <th className="text-right px-4 py-2 text-sm font-medium text-gray-500">
                                        Proof
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {winners.map((w) => (
                                    <tr key={w.id} className="border-b border-gray-50">
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                            {w.draws?.draw_date
                                                ? format(new Date(w.draws.draw_date), 'dd MMM yyyy')
                                                : 'N/A'}
                                        </td>
                                        <td className="px-4 py-3 text-sm font-medium">{w.match_type}</td>
                                        <td className="px-4 py-3 text-sm font-bold text-emerald-600">
                                            ${Number(w.prize_amount).toFixed(2)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${w.verification_status === 'approved'
                                                    ? 'bg-emerald-100 text-emerald-700'
                                                    : w.verification_status === 'rejected'
                                                        ? 'bg-red-100 text-red-700'
                                                        : 'bg-yellow-100 text-yellow-700'
                                                    }`}
                                            >
                                                {w.verification_status === 'approved' && (
                                                    <CheckCircle className="h-3 w-3" />
                                                )}
                                                {w.verification_status === 'pending' && (
                                                    <Clock className="h-3 w-3" />
                                                )}
                                                {w.verification_status === 'rejected' && (
                                                    <AlertCircle className="h-3 w-3" />
                                                )}
                                                {w.verification_status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`text-xs font-medium px-2 py-0.5 rounded-full ${w.payment_status === 'paid'
                                                    ? 'bg-emerald-100 text-emerald-700'
                                                    : 'bg-gray-100 text-gray-600'
                                                    }`}
                                            >
                                                {w.payment_status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            {w.proof_url ? (
                                                <a
                                                    href={w.proof_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-emerald-600 text-xs hover:underline"
                                                >
                                                    View proof
                                                </a>
                                            ) : (
                                                <button
                                                    onClick={() => uploadProof(w.id)}
                                                    className="inline-flex items-center gap-1 text-xs text-emerald-600 hover:underline"
                                                >
                                                    <Upload className="h-3 w-3" /> Upload
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
