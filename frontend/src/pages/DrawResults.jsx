import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Trophy, Calendar, Hash } from 'lucide-react';
import { format } from 'date-fns';

export default function DrawResults() {
    const { user } = useAuth();
    const [draws, setDraws] = useState([]);
    const [myResults, setMyResults] = useState({});
    const [myWinnings, setMyWinnings] = useState({});
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDraws();
    }, [user]);

    async function fetchDraws() {
        try {
            const { data: drawsData } = await supabase
                .from('draws')
                .select('*')
                .eq('status', 'published')
                .order('draw_date', { ascending: false });

            setDraws(drawsData || []);

            if (user && drawsData?.length) {
                const drawIds = drawsData.map((d) => d.id);

                const { data: results } = await supabase
                    .from('draw_results')
                    .select('*')
                    .eq('user_id', user.id)
                    .in('draw_id', drawIds);

                const resultMap = {};
                (results || []).forEach((r) => (resultMap[r.draw_id] = r));
                setMyResults(resultMap);

                const { data: wins } = await supabase
                    .from('winners')
                    .select('*')
                    .eq('user_id', user.id)
                    .in('draw_id', drawIds);

                const winMap = {};
                (wins || []).forEach((w) => (winMap[w.draw_id] = w));
                setMyWinnings(winMap);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    if (loading) {
        return (
            <div className="flex justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
            </div>
        );
    }

    return (
        <div className="w-full px-6 sm:px-10 lg:px-16 py-12">
            <div className="text-center mb-10">
                <Trophy className="h-12 w-12 text-emerald-600 mx-auto mb-4" />
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Draw Results</h1>
                <p className="text-gray-600">View published draw results and your matches.</p>
            </div>

            {draws.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                    No published draws yet. Check back after the monthly draw!
                </div>
            ) : (
                <div className="space-y-6">
                    {draws.map((draw) => {
                        const result = myResults[draw.id];
                        const winning = myWinnings[draw.id];

                        return (
                            <div
                                key={draw.id}
                                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
                            >
                                <div className="flex items-center justify-between mb-4">
                                    <div className="flex items-center gap-3">
                                        <Calendar className="h-5 w-5 text-gray-400" />
                                        <span className="font-semibold text-gray-900">
                                            {format(new Date(draw.draw_date), 'MMMM yyyy')}
                                        </span>
                                    </div>
                                    {winning && (
                                        <span className="bg-yellow-100 text-yellow-700 text-sm font-medium px-3 py-1 rounded-full">
                                            🏆 Winner — {winning.match_type}
                                        </span>
                                    )}
                                </div>

                                {/* Draw numbers */}
                                <div className="mb-4">
                                    <p className="text-sm text-gray-500 mb-2">Winning Numbers:</p>
                                    <div className="flex gap-2">
                                        {draw.draw_numbers.map((num, i) => (
                                            <span
                                                key={i}
                                                className={`inline-flex items-center justify-center w-12 h-12 rounded-full font-bold text-lg ${result?.matched_numbers?.includes(num)
                                                    ? 'bg-emerald-500 text-white'
                                                    : 'bg-gray-100 text-gray-700'
                                                    }`}
                                            >
                                                {num}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* User's result */}
                                {user && result && (
                                    <div className="bg-gray-50 rounded-xl p-4">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Hash className="h-4 w-4 text-emerald-600" />
                                            <span className="text-sm font-medium text-gray-700">
                                                Your Matches: {result.match_count}
                                            </span>
                                        </div>
                                        {result.matched_numbers?.length > 0 && (
                                            <div className="flex gap-2">
                                                {result.matched_numbers.map((num, i) => (
                                                    <span
                                                        key={i}
                                                        className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 font-semibold text-sm"
                                                    >
                                                        {num}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Winnings */}
                                {winning && (
                                    <div className="mt-4 bg-yellow-50 rounded-xl p-4">
                                        <p className="text-sm text-gray-700">
                                            Prize: <span className="font-bold text-emerald-700">${winning.prize_amount}</span>
                                            {' | '}
                                            Verification: <span className="capitalize font-medium">{winning.verification_status}</span>
                                            {' | '}
                                            Payment: <span className="capitalize font-medium">{winning.payment_status}</span>
                                        </p>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
