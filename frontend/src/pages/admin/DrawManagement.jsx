import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Trophy, Play, Send, ArrowLeft, Eye } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function DrawManagement() {
    const [draws, setDraws] = useState([]);
    const [loading, setLoading] = useState(true);
    const [running, setRunning] = useState(false);
    const [logicMode, setLogicMode] = useState('random');

    useEffect(() => {
        fetchDraws();
    }, []);

    async function fetchDraws() {
        const { data } = await supabase
            .from('draws')
            .select('*')
            .order('draw_date', { ascending: false });
        setDraws(data || []);
        setLoading(false);
    }

    function buildRandomNumbers() {
        const numbers = [];
        while (numbers.length < 5) {
            const value = Math.floor(Math.random() * 45) + 1;
            if (!numbers.includes(value)) numbers.push(value);
        }
        return numbers.sort((a, b) => a - b);
    }

    function buildFrequencyWeightedNumbers(scores, mode) {
        const frequencyMap = new Map();

        scores.forEach((entry) => {
            const current = frequencyMap.get(entry.score) || 0;
            frequencyMap.set(entry.score, current + 1);
        });

        const ranked = Array.from(frequencyMap.entries())
            .sort((left, right) => {
                if (left[1] === right[1]) return left[0] - right[0];
                return mode === 'least-frequent' ? left[1] - right[1] : right[1] - left[1];
            })
            .map(([score]) => score)
            .filter((score) => score >= 1 && score <= 45);

        const selected = ranked.slice(0, 5);

        if (selected.length < 5) {
            const fallback = buildRandomNumbers();
            fallback.forEach((value) => {
                if (selected.length < 5 && !selected.includes(value)) selected.push(value);
            });
        }

        return selected.sort((a, b) => a - b);
    }

    async function runDraw() {
        setRunning(true);
        try {
            let numbers = buildRandomNumbers();

            if (logicMode !== 'random') {
                const { data: allScores, error: scoresError } = await supabase
                    .from('scores')
                    .select('score');

                if (scoresError) throw scoresError;
                numbers = buildFrequencyWeightedNumbers(allScores || [], logicMode);
            }

            // Get total pool from active subscriptions
            const { data: subs } = await supabase
                .from('subscriptions')
                .select('amount')
                .eq('status', 'active');

            const totalPool = (subs || []).reduce(
                (sum, s) => sum + Number(s.amount),
                0
            );

            // Get latest rollover
            const { data: lastDraw } = await supabase
                .from('draws')
                .select('rollover_amount')
                .eq('status', 'published')
                .order('draw_date', { ascending: false })
                .limit(1)
                .maybeSingle();

            const rollover = Number(lastDraw?.rollover_amount || 0);

            // Create draw
            const { data: draw, error: drawError } = await supabase
                .from('draws')
                .insert({
                    draw_numbers: numbers,
                    draw_date: new Date().toISOString().split('T')[0],
                    status: 'simulation',
                    total_pool: totalPool + rollover,
                    rollover_amount: 0,
                })
                .select()
                .single();

            if (drawError) throw drawError;

            // Get all active users with their scores
            const { data: activeSubs } = await supabase
                .from('subscriptions')
                .select('user_id')
                .eq('status', 'active');

            const userIds = [...new Set((activeSubs || []).map((s) => s.user_id))];

            // Process each user
            const results = [];
            const winnersList = [];

            for (const userId of userIds) {
                const { data: userScores } = await supabase
                    .from('scores')
                    .select('score')
                    .eq('user_id', userId);

                const scoreValues = (userScores || []).map((s) => s.score);
                const matched = numbers.filter((n) => scoreValues.includes(n));

                results.push({
                    draw_id: draw.id,
                    user_id: userId,
                    matched_numbers: matched,
                    match_count: matched.length,
                });

                if (matched.length >= 3) {
                    let matchType;
                    if (matched.length === 5) matchType = '5-match';
                    else if (matched.length === 4) matchType = '4-match';
                    else matchType = '3-match';

                    winnersList.push({
                        draw_id: draw.id,
                        user_id: userId,
                        match_type: matchType,
                        prize_amount: 0,
                    });
                }
            }

            // Insert draw results
            if (results.length > 0) {
                await supabase.from('draw_results').insert(results);
            }

            // Calculate prizes
            const pool = totalPool + rollover;
            const tiers = { '5-match': 0.4, '4-match': 0.35, '3-match': 0.25 };
            let newRollover = 0;

            for (const [matchType, pct] of Object.entries(tiers)) {
                const tierWinners = winnersList.filter((w) => w.match_type === matchType);
                if (tierWinners.length > 0) {
                    const tierPool = pool * pct;
                    const prizeEach = tierPool / tierWinners.length;
                    tierWinners.forEach((w) => (w.prize_amount = Math.round(prizeEach * 100) / 100));
                } else if (matchType === '5-match') {
                    newRollover = pool * pct;
                }
            }

            // Insert winners
            if (winnersList.length > 0) {
                await supabase.from('winners').insert(winnersList);
            }

            // Update rollover
            await supabase
                .from('draws')
                .update({ rollover_amount: newRollover })
                .eq('id', draw.id);

            toast.success(`Draw completed! ${winnersList.length} winner(s) found.`);
            fetchDraws();
        } catch (err) {
            toast.error(err.message || 'Draw failed');
        } finally {
            setRunning(false);
        }
    }

    async function publishDraw(drawId) {
        try {
            const { error } = await supabase
                .from('draws')
                .update({ status: 'published', published_at: new Date().toISOString() })
                .eq('id', drawId);

            if (error) throw error;
            toast.success('Draw published!');
            fetchDraws();
        } catch (err) {
            toast.error(err.message);
        }
    }

    return (
        <div className="w-full px-6 sm:px-10 lg:px-16 py-12">
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <Link to="/admin" className="text-gray-400 hover:text-gray-600">
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <Trophy className="h-8 w-8 text-emerald-600" />
                    <h1 className="text-2xl font-bold text-gray-900">Draw Management</h1>
                </div>
                <button
                    onClick={runDraw}
                    disabled={running}
                    className="inline-flex items-center gap-2 bg-emerald-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
                >
                    <Play className="h-4 w-4" /> {running ? 'Running...' : 'Run New Draw'}
                </button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                    Draw Logic
                </label>
                <select
                    value={logicMode}
                    onChange={(e) => setLogicMode(e.target.value)}
                    className="w-full max-w-sm px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                    <option value="random">Random generation</option>
                    <option value="least-frequent">Algorithmic: least frequent user scores</option>
                    <option value="most-frequent">Algorithmic: most frequent user scores</option>
                </select>
                <p className="text-sm text-gray-500 mt-2">
                    Use pure random numbers or derive the draw from score frequency across all stored user scores.
                </p>
            </div>

            {loading ? (
                <div className="flex justify-center py-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                </div>
            ) : draws.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                    No draws yet. Run your first draw!
                </div>
            ) : (
                <div className="space-y-4">
                    {draws.map((draw) => (
                        <div
                            key={draw.id}
                            className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <div>
                                    <h3 className="font-semibold text-gray-900">
                                        {format(new Date(draw.draw_date), 'dd MMMM yyyy')}
                                    </h3>
                                    <p className="text-sm text-gray-500">
                                        Pool: ${Number(draw.total_pool).toFixed(2)}
                                        {Number(draw.rollover_amount) > 0 &&
                                            ` | Rollover: $${Number(draw.rollover_amount).toFixed(2)}`}
                                    </p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <span
                                        className={`text-xs font-medium px-3 py-1 rounded-full ${draw.status === 'published'
                                            ? 'bg-emerald-100 text-emerald-700'
                                            : draw.status === 'simulation'
                                                ? 'bg-yellow-100 text-yellow-700'
                                                : 'bg-gray-100 text-gray-600'
                                            }`}
                                    >
                                        {draw.status}
                                    </span>
                                    {draw.status === 'simulation' && (
                                        <button
                                            onClick={() => publishDraw(draw.id)}
                                            className="inline-flex items-center gap-1 text-sm bg-emerald-600 text-white px-4 py-1.5 rounded-lg hover:bg-emerald-700"
                                        >
                                            <Send className="h-3 w-3" /> Publish
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className="flex gap-2">
                                {draw.draw_numbers.map((num, i) => (
                                    <span
                                        key={i}
                                        className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 font-bold text-lg"
                                    >
                                        {num}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
