import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Heart, Plus, Pencil, Trash2, ArrowLeft, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';

const emptyCharity = {
    name: '',
    description: '',
    image_url: '',
    website: '',
    featured: false,
};

export default function CharityManagement() {
    const [charities, setCharities] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ ...emptyCharity });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        fetchCharities();
    }, []);

    async function fetchCharities() {
        const { data } = await supabase
            .from('charities')
            .select('*')
            .order('created_at', { ascending: false });
        setCharities(data || []);
        setLoading(false);
    }

    function startEdit(charity) {
        setEditing(charity.id);
        setForm({
            name: charity.name,
            description: charity.description || '',
            image_url: charity.image_url || '',
            website: charity.website || '',
            featured: charity.featured || false,
        });
        setShowForm(true);
    }

    function resetForm() {
        setShowForm(false);
        setEditing(null);
        setForm({ ...emptyCharity });
    }

    function withTimeout(promise, message, timeoutMs = 10000) {
        return Promise.race([
            promise,
            new Promise((_, reject) => {
                setTimeout(() => reject(new Error(message)), timeoutMs);
            }),
        ]);
    }

    async function handleSubmit(e) {
        e.preventDefault();
        if (saving) return;

        console.log('handleSubmit called. editing:', editing, 'form:', form);
        const payload = {
            name: form.name.trim(),
            description: form.description.trim(),
            image_url: form.image_url.trim(),
            website: form.website.trim(),
            featured: form.featured,
        };

        if (!payload.name) {
            toast.error('Name is required');
            return;
        }

        setSaving(true);

        try {
            if (editing) {
                console.log('Updating charity with id:', editing);
                const { data, error } = await withTimeout(
                    supabase
                        .from('charities')
                        .update(payload)
                        .eq('id', editing)
                        .select()
                        .single(),
                    'Updating charity timed out. Check Supabase policies or network.'
                );
                if (error) {
                    console.error('Update error:', error);
                    throw error;
                }
                console.log('Update result:', data);
                toast.success('Charity updated!');
            } else {
                console.log('Inserting new charity:', payload);
                const { data, error } = await withTimeout(
                    supabase
                        .from('charities')
                        .insert([payload])
                        .select()
                        .single(),
                    'Adding charity timed out. Check Supabase policies or network.'
                );
                if (error) {
                    console.error('Insert error:', error);
                    throw error;
                }
                console.log('Insert result:', data);
                toast.success('Charity added!');
            }
            resetForm();
            await fetchCharities();
        } catch (err) {
            console.error('Save error:', err);
            let msg = (err && err.message) ? err.message : (typeof err === 'string' ? err : JSON.stringify(err));
            toast.error(msg || 'Failed to save charity');
        } finally {
            setSaving(false);
        }
    }

    async function deleteCharity(id) {
        if (!window.confirm('Delete this charity?')) return;
        try {
            const { error } = await supabase.from('charities').delete().eq('id', id);
            if (error) throw error;
            toast.success('Charity deleted');
            fetchCharities();
        } catch (err) {
            toast.error(err.message);
        }
    }

    function handleAddCharityClick() {
        setEditing(null);
        setForm({ ...emptyCharity });
        setShowForm(true);
    }

    return (
        <div className="w-full px-6 sm:px-10 lg:px-16 py-12">
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <Link to="/admin" className="text-gray-400 hover:text-gray-600">
                        <ArrowLeft className="h-5 w-5" />
                    </Link>
                    <Heart className="h-8 w-8 text-emerald-600" />
                    <h1 className="text-2xl font-bold text-gray-900">Charity Management</h1>
                </div>
                <button
                    onClick={handleAddCharityClick}
                    className="inline-flex items-center gap-2 bg-emerald-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-emerald-700"
                >
                    <Plus className="h-4 w-4" /> Add Charity
                </button>
            </div>

            {/* Form modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-lg">
                        <div className="flex items-center justify-between mb-6">
                            <h2 className="text-xl font-bold text-gray-900">
                                {editing ? 'Edit Charity' : 'Add New Charity'}
                            </h2>
                            <button onClick={resetForm} className="text-gray-400 hover:text-gray-600">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Name *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Description
                                </label>
                                <textarea
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                    rows={3}
                                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Image URL
                                </label>
                                <input
                                    type="url"
                                    value={form.image_url}
                                    onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">
                                    Website
                                </label>
                                <input
                                    type="url"
                                    value={form.website}
                                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                                    className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-emerald-500 outline-none"
                                />
                            </div>
                            <label className="flex items-center gap-2">
                                <input
                                    type="checkbox"
                                    checked={form.featured}
                                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                                    className="rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                                />
                                <span className="text-sm text-gray-700">Featured charity</span>
                            </label>
                            <div className="flex gap-3 pt-2">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="flex-1 bg-emerald-600 text-white py-2.5 rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50"
                                >
                                    {saving ? 'Saving...' : editing ? 'Update' : 'Add Charity'}
                                </button>
                                <button
                                    type="button"
                                    onClick={resetForm}
                                    className="px-6 py-2.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {loading ? (
                <div className="flex justify-center py-10">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {charities.map((charity) => (
                        <div
                            key={charity.id}
                            className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
                        >
                            {charity.image_url && (
                                <img
                                    src={charity.image_url}
                                    alt={charity.name}
                                    className="w-full h-40 object-cover"
                                />
                            )}
                            <div className="p-6">
                                <div className="flex items-start justify-between mb-2">
                                    <h3 className="font-semibold text-gray-900">{charity.name}</h3>
                                    {charity.featured && (
                                        <span className="bg-yellow-100 text-yellow-700 text-xs font-medium px-2 py-0.5 rounded-full">
                                            Featured
                                        </span>
                                    )}
                                </div>
                                <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                                    {charity.description}
                                </p>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => startEdit(charity)}
                                        className="flex-1 inline-flex items-center justify-center gap-1 text-sm bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200"
                                    >
                                        <Pencil className="h-3 w-3" /> Edit
                                    </button>
                                    <button
                                        onClick={() => deleteCharity(charity.id)}
                                        className="inline-flex items-center justify-center gap-1 text-sm bg-red-50 text-red-600 py-2 px-4 rounded-lg hover:bg-red-100"
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
