import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Users, Search, ArrowLeft, Pencil, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

const emptyEditor = {
    id: null,
    full_name: '',
    role: 'user',
    contribution_percentage: 10,
    subscription_id: null,
    subscription_status: 'active',
    subscription_plan: 'monthly',
};

export default function UserManagement() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [editorOpen, setEditorOpen] = useState(false);
    const [saving, setSaving] = useState(false);
    const [editor, setEditor] = useState(emptyEditor);

    useEffect(() => {
        fetchUsers();
    }, []);

    async function fetchUsers() {
        const { data, error } = await supabase
            .from('users')
            .select('*, subscriptions(id, status, plan, end_date)')
            .order('created_at', { ascending: false });

        if (error) {
            toast.error(error.message || 'Failed to load users');
        } else {
            setUsers(data || []);
        }

        setLoading(false);
    }

    function openEditor(user) {
        const activeOrLatestSub = user.subscriptions?.find((sub) => sub.status === 'active') || user.subscriptions?.[0] || null;

        setEditor({
            id: user.id,
            full_name: user.full_name || '',
            role: user.role || 'user',
            contribution_percentage: Number(user.contribution_percentage || 10),
            subscription_id: activeOrLatestSub?.id || null,
            subscription_status: activeOrLatestSub?.status || 'active',
            subscription_plan: activeOrLatestSub?.plan || 'monthly',
        });
        setEditorOpen(true);
    }

    function closeEditor() {
        setEditorOpen(false);
        setEditor(emptyEditor);
    }

    async function saveUserChanges(e) {
        e.preventDefault();
        setSaving(true);

        try {
            const { error: userError } = await supabase
                .from('users')
                .update({
                    full_name: editor.full_name.trim(),
                    role: editor.role,
                    contribution_percentage: Number(editor.contribution_percentage),
                })
                .eq('id', editor.id);

            if (userError) throw userError;

            if (editor.subscription_id) {
                const { error: subscriptionError } = await supabase
                    .from('subscriptions')
                    .update({
                        status: editor.subscription_status,
                        plan: editor.subscription_plan,
                    })
                    .eq('id', editor.subscription_id);

                if (subscriptionError) throw subscriptionError;
            }

            toast.success('User updated');
            closeEditor();
            await fetchUsers();
        } catch (err) {
            toast.error(err.message || 'Failed to update user');
        } finally {
            setSaving(false);
        }
    }

    const filtered = users.filter(
        (u) =>
            u.email?.toLowerCase().includes(search.toLowerCase()) ||
            u.full_name?.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="w-full px-6 sm:px-10 lg:px-16 py-12">
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <Link to="/admin" className="text-gray-400 hover:text-gray-600">
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <Users className="h-8 w-8 text-emerald-600" />
                    <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
                </div>
                <span className="text-sm text-gray-500">{users.length} total users</span>
            </div>

            <div className="max-w-md mb-6">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search by name or email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                    />
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center py-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                </div>
            ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead>
                                <tr className="bg-gray-50 border-b border-gray-100">
                                    <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">
                                        Name
                                    </th>
                                    <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">
                                        Email
                                    </th>
                                    <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">
                                        Role
                                    </th>
                                    <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">
                                        Subscription
                                    </th>
                                    <th className="text-left px-6 py-3 text-sm font-medium text-gray-500">
                                        Joined
                                    </th>
                                    <th className="text-right px-6 py-3 text-sm font-medium text-gray-500">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((u) => {
                                    const activeSub = u.subscriptions?.find((s) => s.status === 'active');
                                    return (
                                        <tr
                                            key={u.id}
                                            className="border-b border-gray-50 hover:bg-gray-50"
                                        >
                                            <td className="px-6 py-4 text-sm font-medium text-gray-900">
                                                {u.full_name || '—'}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-600">{u.email}</td>
                                            <td className="px-6 py-4">
                                                <span
                                                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${u.role === 'admin'
                                                        ? 'bg-purple-100 text-purple-700'
                                                        : 'bg-gray-100 text-gray-600'
                                                        }`}
                                                >
                                                    {u.role}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                {activeSub ? (
                                                    <span className="text-xs font-medium bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full capitalize">
                                                        {activeSub.plan}
                                                    </span>
                                                ) : (
                                                    <span className="text-xs text-gray-400">None</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-500">
                                                {format(new Date(u.created_at), 'dd MMM yyyy')}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <button
                                                    onClick={() => openEditor(u)}
                                                    className="inline-flex items-center gap-1 text-sm text-emerald-600 hover:text-emerald-700"
                                                >
                                                    <Pencil className="h-4 w-4" /> Edit
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {filtered.length === 0 && (
                        <p className="text-center text-gray-500 py-8">No users found.</p>
                    )}
                </div>
            )}

            {editorOpen && (
                <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-xl">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-gray-900">Edit User</h2>
                            <button onClick={closeEditor} className="text-gray-400 hover:text-gray-600">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <form onSubmit={saveUserChanges} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Full Name
                                </label>
                                <input
                                    type="text"
                                    value={editor.full_name}
                                    onChange={(e) => setEditor((current) => ({ ...current, full_name: e.target.value }))}
                                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Role
                                    </label>
                                    <select
                                        value={editor.role}
                                        onChange={(e) => setEditor((current) => ({ ...current, role: e.target.value }))}
                                        className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                                    >
                                        <option value="user">User</option>
                                        <option value="admin">Admin</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Contribution %
                                    </label>
                                    <input
                                        type="number"
                                        min="10"
                                        max="100"
                                        value={editor.contribution_percentage}
                                        onChange={(e) => setEditor((current) => ({
                                            ...current,
                                            contribution_percentage: e.target.value,
                                        }))}
                                        className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Subscription Status
                                    </label>
                                    <select
                                        value={editor.subscription_status}
                                        onChange={(e) => setEditor((current) => ({
                                            ...current,
                                            subscription_status: e.target.value,
                                        }))}
                                        disabled={!editor.subscription_id}
                                        className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 outline-none disabled:bg-gray-100"
                                    >
                                        <option value="active">Active</option>
                                        <option value="cancelled">Cancelled</option>
                                        <option value="lapsed">Lapsed</option>
                                        <option value="expired">Expired</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                        Subscription Plan
                                    </label>
                                    <select
                                        value={editor.subscription_plan}
                                        onChange={(e) => setEditor((current) => ({
                                            ...current,
                                            subscription_plan: e.target.value,
                                        }))}
                                        disabled={!editor.subscription_id}
                                        className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 outline-none disabled:bg-gray-100"
                                    >
                                        <option value="monthly">Monthly</option>
                                        <option value="yearly">Yearly</option>
                                    </select>
                                </div>
                            </div>

                            {!editor.subscription_id && (
                                <p className="text-sm text-gray-500">
                                    This user does not have a subscription to manage yet.
                                </p>
                            )}

                            <div className="flex gap-3 pt-2">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex-1 bg-emerald-600 text-white py-2.5 rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    {saving ? 'Saving...' : 'Save Changes'}
                                </button>
                                <button
                                    type="button"
                                    onClick={closeEditor}
                                    className="px-6 py-2.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}