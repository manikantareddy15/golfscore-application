import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
    Trophy,
    Heart,
    Target,
    ArrowRight,
    Users,
    DollarSign,
    Sparkles,
} from 'lucide-react';

export default function Landing() {
    const { user } = useAuth();
    const [charities, setCharities] = useState([]);

    useEffect(() => {
        async function loadFeatured() {
            const { data } = await supabase
                .from('charities')
                .select('*')
                .eq('featured', true)
                .limit(3);
            if (data) setCharities(data);
        }
        loadFeatured();
    }, []);

    return (
        <div>
            {/* Hero */}
            <section className="relative overflow-hidden bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white">
                <div className="absolute inset-0 opacity-10">
                    <div className="absolute top-20 left-10 w-72 h-72 bg-emerald-400 rounded-full blur-3xl"></div>
                    <div className="absolute bottom-10 right-20 w-96 h-96 bg-teal-400 rounded-full blur-3xl"></div>
                </div>
                <div className="relative w-full px-6 sm:px-10 lg:px-16 py-24 md:py-36">
                    <div className="max-w-3xl">
                        <div className="flex items-center gap-2 mb-6">
                            <Sparkles className="h-5 w-5 text-yellow-400" />
                            <span className="text-emerald-300 text-sm font-medium uppercase tracking-wide">
                                A new way to play & give
                            </span>
                        </div>
                        <h1 className="text-4xl md:text-6xl font-bold leading-tight mb-6">
                            Track Your Scores.
                            <br />
                            <span className="text-emerald-300">Win Prizes.</span>
                            <br />
                            Support Charity.
                        </h1>
                        <p className="text-lg md:text-xl text-emerald-100 mb-8 max-w-2xl">
                            Subscribe, enter your Stableford scores, and participate in monthly
                            draws. A portion of every subscription supports the charity you choose.
                        </p>
                        <div className="flex flex-wrap gap-4">
                            {user ? (
                                <Link
                                    to="/dashboard"
                                    className="inline-flex items-center gap-2 bg-white text-emerald-800 px-8 py-3 rounded-xl font-semibold hover:bg-emerald-50 transition-all shadow-lg"
                                >
                                    Go to Dashboard <ArrowRight className="h-5 w-5" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        to="/signup"
                                        className="inline-flex items-center gap-2 bg-white text-emerald-800 px-8 py-3 rounded-xl font-semibold hover:bg-emerald-50 transition-all shadow-lg"
                                    >
                                        Get Started <ArrowRight className="h-5 w-5" />
                                    </Link>
                                    <Link
                                        to="/login"
                                        className="inline-flex items-center gap-2 border-2 border-emerald-400 text-white px-8 py-3 rounded-xl font-semibold hover:bg-emerald-800/50 transition-all"
                                    >
                                        Log In
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* How it works */}
            <section className="py-20 bg-white">
                <div className="w-full px-6 sm:px-10 lg:px-16">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                            How It Works
                        </h2>
                        <p className="text-gray-600 text-lg max-w-2xl mx-auto">
                            Simple steps to play, win, and make a difference.
                        </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                        {[
                            {
                                icon: <Users className="h-8 w-8" />,
                                title: 'Subscribe',
                                desc: 'Choose a monthly or yearly plan to join the platform.',
                            },
                            {
                                icon: <Target className="h-8 w-8" />,
                                title: 'Enter Scores',
                                desc: 'Add your latest 5 Stableford scores (1–45) anytime.',
                            },
                            {
                                icon: <Trophy className="h-8 w-8" />,
                                title: 'Monthly Draw',
                                desc: '5 numbers are drawn monthly. Match them with your scores to win.',
                            },
                            {
                                icon: <Heart className="h-8 w-8" />,
                                title: 'Give Back',
                                desc: 'A portion of your subscription goes to the charity you choose.',
                            },
                        ].map((step, i) => (
                            <div
                                key={i}
                                className="text-center p-6 rounded-2xl bg-gray-50 hover:bg-emerald-50 transition-colors group"
                            >
                                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mb-4 group-hover:bg-emerald-200 transition-colors">
                                    {step.icon}
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                    {step.title}
                                </h3>
                                <p className="text-gray-600 text-sm">{step.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Prize breakdown */}
            <section className="py-20 bg-gray-50">
                <div className="w-full px-6 sm:px-10 lg:px-16">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                            Prize Pool Distribution
                        </h2>
                        <p className="text-gray-600 text-lg">
                            The more you match, the bigger the reward.
                        </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        {[
                            { match: '5-Number Match', pct: '40%', label: 'Jackpot', rollover: true },
                            { match: '4-Number Match', pct: '35%', label: 'Second Tier', rollover: false },
                            { match: '3-Number Match', pct: '25%', label: 'Third Tier', rollover: false },
                        ].map((tier, i) => (
                            <div
                                key={i}
                                className="relative bg-white rounded-2xl p-8 shadow-sm border border-gray-100 text-center hover:shadow-md transition-shadow"
                            >
                                <div className="text-4xl font-bold text-emerald-600 mb-2">
                                    {tier.pct}
                                </div>
                                <h3 className="text-lg font-semibold text-gray-900 mb-1">
                                    {tier.match}
                                </h3>
                                <p className="text-sm text-gray-500">{tier.label}</p>
                                {tier.rollover && (
                                    <span className="absolute top-3 right-3 bg-yellow-100 text-yellow-700 text-xs font-medium px-2 py-1 rounded-full">
                                        Rollover
                                    </span>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Featured charities */}
            {charities.length > 0 && (
                <section className="py-20 bg-white">
                    <div className="w-full px-6 sm:px-10 lg:px-16">
                        <div className="text-center mb-16">
                            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
                                Featured Charities
                            </h2>
                            <p className="text-gray-600 text-lg">
                                Choose a cause close to your heart.
                            </p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            {charities.map((charity) => (
                                <div
                                    key={charity.id}
                                    className="bg-gray-50 rounded-2xl overflow-hidden hover:shadow-md transition-shadow border border-gray-100"
                                >
                                    {charity.image_url && (
                                        <img
                                            src={charity.image_url}
                                            alt={charity.name}
                                            className="w-full h-48 object-cover"
                                        />
                                    )}
                                    <div className="p-6">
                                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                                            {charity.name}
                                        </h3>
                                        <p className="text-gray-600 text-sm">{charity.description}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="text-center mt-8">
                            <Link
                                to="/charities"
                                className="inline-flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-medium"
                            >
                                View all charities <ArrowRight className="h-4 w-4" />
                            </Link>
                        </div>
                    </div>
                </section>
            )}

            {/* CTA */}
            <section className="py-20 bg-gradient-to-br from-emerald-600 to-teal-600 text-white">
                <div className="w-full px-6 sm:px-10 lg:px-16 text-center">
                    <DollarSign className="h-12 w-12 mx-auto mb-6 text-emerald-200" />
                    <h2 className="text-3xl md:text-4xl font-bold mb-4">
                        Ready to Make a Difference?
                    </h2>
                    <p className="text-emerald-100 text-lg mb-8">
                        Subscribe today and start playing for prizes while supporting the
                        charities that matter to you.
                    </p>
                    {!user && (
                        <Link
                            to="/signup"
                            className="inline-flex items-center gap-2 bg-white text-emerald-700 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-emerald-50 transition-all shadow-lg"
                        >
                            Subscribe Now <ArrowRight className="h-5 w-5" />
                        </Link>
                    )}
                </div>
            </section>
        </div>
    );
}
