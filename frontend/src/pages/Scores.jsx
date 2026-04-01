import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import { supabase } from '../lib/supabase';
import { Target, Plus, Trash2, AlertCircle, Pencil, X } from 'lucide-react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function Scores() {
    const { user } = useAuth();
    const { isActive } = useSubscription();
    const [scores, setScores] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newScore, setNewScore] = useState('');
    const [newDate, setNewDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [submitting, setSubmitting] = useState(false);
    const [editingScoreId, setEditingScoreId] = useState(null);

    useEffect(() => {
        if (user) fetchScores();
    }, [user]);

    async function fetchScores() {
        const { data, error } = await supabase
            .from('scores')
            .select('*')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false });

        if (error) {
            toast.error('Failed to load scores');
        } else {
            setScores(data || []);
        }
        setLoading(false);
    }

    function resetForm() {
        setEditingScoreId(null);
        setNewScore('');
        setNewDate(format(new Date(), 'yyyy-MM-dd'));
    }

    function startEdit(score) {
        setEditingScoreId(score.id);
        setNewScore(String(score.score));
        setNewDate(format(new Date(score.date), 'yyyy-MM-dd'));
    }

    async function addScore(e) {
        e.preventDefault();
        const scoreVal = parseInt(newScore, 10);
        if (isNaN(scoreVal) || scoreVal < 1 || scoreVal > 45) {
            toast.error('Score must be between 1 and 45');
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                user_id: user.id,
                score: scoreVal,
                date: newDate,
            };

            const { error } = editingScoreId
                ? await supabase.from('scores').update(payload).eq('id', editingScoreId)
                : await supabase.from('scores').insert(payload);

            if (error) throw error;
            toast.success(editingScoreId ? 'Score updated!' : 'Score added!');
            resetForm();
            await fetchScores();
        } catch (err) {
            toast.error(err.message || 'Failed to save score');
        } finally {
            setSubmitting(false);
        }
    }

    async function deleteScore(id) {
        try {
            const { error } = await supabase.from('scores').delete().eq('id', id);
            if (error) throw error;
            setScores((prev) => prev.filter((s) => s.id !== id));
            toast.success('Score deleted');
        } catch (err) {
            toast.error(err.message);
        }
    }

    if (!isActive) {
        return (
            <div className="w-full px-6 sm:px-10 lg:px-16 py-16 text-center">
                <AlertCircle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
                <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    Active Subscription Required
                </h2>
                <p className="text-gray-600">
                    You need an active subscription to enter scores.
                </p>
            </div>
        );
    }

    return (
        <div className="w-full px-6 sm:px-10 lg:px-16 py-12">
            <div className="text-center mb-10">
                <Target className="h-12 w-12 text-emerald-600 mx-auto mb-4" />
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Your Golf Scores</h1>
                <p className="text-gray-600">
                    Enter your latest Stableford scores (1–45). Only your last 5 are kept.
                </p>
            </div>

            {/* Add score form */}
            <form
                onSubmit={addScore}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8"
            >
                <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
                    {editingScoreId ? (
                        <Pencil className="h-5 w-5 text-emerald-600" />
                    ) : (
                        <Plus className="h-5 w-5 text-emerald-600" />
                    )}
                    {editingScoreId ? 'Edit Score' : 'Add New Score'}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Score (1–45)
                        </label>
                        <input
                            type="number"
                            min="1"
                            max="45"
                            required
                            value={newScore}
                            onChange={(e) => setNewScore(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                            placeholder="e.g. 32"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                            Date
                        </label>
                        <input
                            type="date"
                            required
                            value={newDate}
                            onChange={(e) => setNewDate(e.target.value)}
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                        />
                    </div>
                    <div className="flex items-end">
                        <div className="w-full flex gap-3">
                            <button
                                type="submit"
                                disabled={submitting}
                                className="flex-1 bg-emerald-600 text-white py-2.5 rounded-lg font-medium hover:bg-emerald-700 transition-colors disabled:opacity-50"
                            >
                                {submitting ? 'Saving...' : editingScoreId ? 'Update Score' : 'Add Score'}
                            </button>
                            {editingScoreId && (
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="px-4 py-2.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
                <p className="text-xs text-gray-500 mt-3">
                    {scores.length}/5 scores stored. Adding a new score when you have 5 will
                    replace the oldest one.
                </p>
            </form>

            {/* Scores list */}
            {loading ? (
                <div className="flex justify-center py-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                </div>
            ) : scores.length === 0 ? (
                <div className="text-center py-10 text-gray-500">
                    No scores yet. Add your first score above!
                </div>
            ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <table className="w-full">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-100">
                                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">
                                    #
                                </th>
                                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">
                                    Score
                                </th>
                                <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">
                                    Date
                                </th>
                                <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">
                                    Action
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {scores.map((s, i) => (
                                <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50">
                                    <td className="px-6 py-4 text-sm text-gray-500">{i + 1}</td>
                                    <td className="px-6 py-4">
                                        <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 font-bold text-lg">
                                            {s.score}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-gray-600">
                                        {format(new Date(s.date), 'dd MMM yyyy')}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-3">
                                            <button
                                                onClick={() => startEdit(s)}
                                                className="text-gray-400 hover:text-emerald-500 transition-colors"
                                                title="Edit score"
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </button>
                                            <button
                                                onClick={() => deleteScore(s.id)}
                                                className="text-gray-400 hover:text-red-500 transition-colors"
                                                title="Delete score"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
}
