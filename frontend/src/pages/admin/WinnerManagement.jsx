import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import {
    Award,
    ArrowLeft,
    CheckCircle,
    XCircle,
    DollarSign,
    Eye,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export default function WinnerManagement() {
    const [winners, setWinners] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchWinners();
    }, []);

    async function fetchWinners() {
        const { data } = await supabase
            .from('winners')
            .select('*, users(full_name, email), draws(draw_date, draw_numbers)')
            .order('created_at', { ascending: false });
        setWinners(data || []);
        setLoading(false);
    }

    async function updateVerification(id, status) {
        try {
            const { error } = await supabase
                .from('winners')
                .update({ verification_status: status, updated_at: new Date().toISOString() })
                .eq('id', id);
            if (error) throw error;
            toast.success(`Verification ${status}`);
            fetchWinners();
        } catch (err) {
            toast.error(err.message);
        }
    }

    async function markPaid(id) {
        try {
            const { error } = await supabase
                .from('winners')
                .update({ payment_status: 'paid', updated_at: new Date().toISOString() })
                .eq('id', id);
            if (error) throw error;
            toast.success('Marked as paid');
            fetchWinners();
        } catch (err) {
            toast.error(err.message);
        }
    }

    return (
        <div className="w-full px-6 sm:px-10 lg:px-16 py-12">
            <div className="flex items-center gap-3 mb-8">
                <Link to="/admin" className="text-gray-400 hover:text-gray-600">
                    <ArrowLeft className="h-5 w-5" />
                </Link>
                <Award className="h-8 w-8 text-emerald-600" />
                <h1 className="text-2xl font-bold text-gray-900">Winner Management</h1>
            </div>

            {loading ? (
                <div className="flex justify-center py-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                </div>
            ) : winners.length === 0 ? (
                <div className="text-center py-10 text-gray-500">No winners yet.</div>
            ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-gray-50 border-b border-gray-100">
                                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">
                                        User
                                    </th>
                                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">
                                        Draw Date
                                    </th>
                                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">
                                        Match
                                    </th>
                                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">
                                        Prize
                                    </th>
                                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">
                                        Proof
                                    </th>
                                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">
                                        Verification
                                    </th>
                                    <th className="text-left px-4 py-3 text-sm font-medium text-gray-500">
                                        Payment
                                    </th>
                                    <th className="text-right px-4 py-3 text-sm font-medium text-gray-500">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {winners.map((w) => (
                                    <tr key={w.id} className="border-b border-gray-50 hover:bg-gray-50">
                                        <td className="px-4 py-3">
                                            <div>
                                                <p className="text-sm font-medium text-gray-900">
                                                    {w.users?.full_name || '—'}
                                                </p>
                                                <p className="text-xs text-gray-500">{w.users?.email}</p>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-600">
                                            {w.draws?.draw_date
                                                ? format(new Date(w.draws.draw_date), 'dd MMM yyyy')
                                                : 'N/A'}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className="text-sm font-medium">{w.match_type}</span>
                                        </td>
                                        <td className="px-4 py-3 text-sm font-bold text-emerald-600">
                                            ${Number(w.prize_amount).toFixed(2)}
                                        </td>
                                        <td className="px-4 py-3">
                                            {w.proof_url ? (
                                                <a
                                                    href={w.proof_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-1 text-xs text-emerald-600 hover:underline"
                                                >
                                                    <Eye className="h-3 w-3" /> View
                                                </a>
                                            ) : (
                                                <span className="text-xs text-gray-400">No proof</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`text-xs font-medium px-2 py-0.5 rounded-full ${w.verification_status === 'approved'
                                                    ? 'bg-emerald-100 text-emerald-700'
                                                    : w.verification_status === 'rejected'
                                                        ? 'bg-red-100 text-red-700'
                                                        : 'bg-yellow-100 text-yellow-700'
                                                    }`}
                                            >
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
                                            <div className="flex items-center justify-end gap-2">
                                                {w.verification_status === 'pending' && (
                                                    <>
                                                        <button
                                                            onClick={() => updateVerification(w.id, 'approved')}
                                                            className="text-emerald-600 hover:text-emerald-700"
                                                            title="Approve"
                                                        >
                                                            <CheckCircle className="h-5 w-5" />
                                                        </button>
                                                        <button
                                                            onClick={() => updateVerification(w.id, 'rejected')}
                                                            className="text-red-500 hover:text-red-600"
                                                            title="Reject"
                                                        >
                                                            <XCircle className="h-5 w-5" />
                                                        </button>
                                                    </>
                                                )}
                                                {w.verification_status === 'approved' &&
                                                    w.payment_status === 'pending' && (
                                                        <button
                                                            onClick={() => markPaid(w.id)}
                                                            className="inline-flex items-center gap-1 text-xs bg-emerald-600 text-white px-3 py-1 rounded-lg hover:bg-emerald-700"
                                                        >
                                                            <DollarSign className="h-3 w-3" /> Mark Paid
                                                        </button>
                                                    )}
                                            </div>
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
