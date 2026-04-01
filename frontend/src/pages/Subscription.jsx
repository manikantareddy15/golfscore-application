import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useSubscription } from '../context/SubscriptionContext';
import { CreditCard, Check, ArrowRight, LoaderCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Subscription() {
    const { subscribe, confirmStripeSubscription, isActive, subscription } = useSubscription();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [selectedPlan, setSelectedPlan] = useState('monthly');
    const [loading, setLoading] = useState(false);
    const [confirming, setConfirming] = useState(false);

    useEffect(() => {
        const checkoutState = searchParams.get('checkout');
        const sessionId = searchParams.get('session_id');
        const plan = searchParams.get('plan') || selectedPlan;

        if (checkoutState === 'cancelled') {
            toast.error('Stripe checkout was cancelled');
            setSearchParams({});
            return;
        }

        if (checkoutState === 'success' && sessionId && !isActive && !confirming) {
            setConfirming(true);

            confirmStripeSubscription(sessionId, plan)
                .then(() => {
                    toast.success('Subscription activated!');
                    setSearchParams({});
                    navigate('/dashboard', { replace: true });
                })
                .catch((err) => {
                    toast.error(err.message || 'Failed to confirm Stripe payment');
                })
                .finally(() => {
                    setConfirming(false);
                });
        }
    }, [confirmStripeSubscription, confirming, isActive, navigate, searchParams, selectedPlan, setSearchParams]);

    async function handleSubscribe() {
        setLoading(true);
        try {
            await subscribe(selectedPlan);
        } catch (err) {
            toast.error(err.message || 'Subscription failed');
        } finally {
            setLoading(false);
        }
    }

    if (isActive) {
        return (
            <div className="w-full px-6 sm:px-10 lg:px-16 py-16 text-center">
                <div className="bg-emerald-50 rounded-2xl p-8">
                    <Check className="h-12 w-12 text-emerald-600 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">
                        You&apos;re Subscribed!
                    </h2>
                    <p className="text-gray-600 mb-4">
                        Plan: <span className="font-medium capitalize">{subscription.plan}</span> |
                        Expires:{' '}
                        <span className="font-medium">
                            {new Date(subscription.end_date).toLocaleDateString()}
                        </span>
                    </p>
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="inline-flex items-center gap-2 bg-emerald-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-emerald-700 transition-colors"
                    >
                        Go to Dashboard <ArrowRight className="h-4 w-4" />
                    </button>
                </div>
            </div>
        );
    }

    if (confirming) {
        return (
            <div className="w-full px-6 sm:px-10 lg:px-16 py-16 text-center">
                <div className="bg-white rounded-2xl p-10 shadow-sm border border-gray-100 max-w-xl mx-auto">
                    <LoaderCircle className="h-12 w-12 text-emerald-600 mx-auto mb-4 animate-spin" />
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Confirming Payment</h2>
                    <p className="text-gray-600">
                        Your Stripe payment succeeded. We are activating your subscription now.
                    </p>
                </div>
            </div>
        );
    }

    const plans = [
        {
            id: 'monthly',
            name: 'Monthly',
            price: '$9.99',
            period: '/month',
            features: [
                'Enter up to 5 Stableford scores',
                'Monthly draw participation',
                'Choose your charity',
                'Full dashboard access',
            ],
        },
        {
            id: 'yearly',
            name: 'Yearly',
            price: '$99.99',
            period: '/year',
            features: [
                'Everything in Monthly',
                '2 months free (save $20)',
                'Priority support',
                'Full dashboard access',
            ],
            popular: true,
        },
    ];

    return (
        <div className="w-full px-6 sm:px-10 lg:px-16 py-16">
            <div className="text-center mb-12">
                <CreditCard className="h-12 w-12 text-emerald-600 mx-auto mb-4" />
                <h1 className="text-3xl font-bold text-gray-900 mb-2">Choose Your Plan</h1>
                <p className="text-gray-600 text-lg">
                    Subscribe with Stripe to start tracking scores and winning prizes.
                </p>
            </div>

            <div className="max-w-2xl mx-auto mb-8 bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                <div className="flex items-start gap-3 text-sm text-gray-600">
                    <Check className="h-5 w-5 text-emerald-600 mt-0.5" />
                    <div>
                        <p className="font-medium text-gray-900">Secure Stripe Checkout</p>
                        <p>
                            You will be redirected to Stripe to complete payment securely, then returned here automatically.
                        </p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {plans.map((plan) => (
                    <div
                        key={plan.id}
                        onClick={() => setSelectedPlan(plan.id)}
                        className={`relative cursor-pointer rounded-2xl p-8 border-2 transition-all ${selectedPlan === plan.id
                            ? 'border-emerald-500 bg-emerald-50 shadow-md'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                            }`}
                    >
                        {plan.popular && (
                            <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-emerald-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
                                Most Popular
                            </span>
                        )}
                        <h3 className="text-xl font-semibold text-gray-900 mb-1">{plan.name}</h3>
                        <div className="flex items-baseline mb-6">
                            <span className="text-4xl font-bold text-gray-900">{plan.price}</span>
                            <span className="text-gray-500 ml-1">{plan.period}</span>
                        </div>
                        <ul className="space-y-3 mb-6">
                            {plan.features.map((f, i) => (
                                <li key={i} className="flex items-center gap-2 text-sm text-gray-700">
                                    <Check className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                                    {f}
                                </li>
                            ))}
                        </ul>
                        <div
                            className={`w-5 h-5 rounded-full border-2 absolute top-6 right-6 flex items-center justify-center ${selectedPlan === plan.id
                                ? 'border-emerald-500 bg-emerald-500'
                                : 'border-gray-300'
                                }`}
                        >
                            {selectedPlan === plan.id && (
                                <Check className="h-3 w-3 text-white" />
                            )}
                        </div>
                    </div>
                ))}
            </div>

            <div className="text-center mt-10">
                <button
                    onClick={handleSubscribe}
                    disabled={loading || confirming}
                    className="inline-flex items-center gap-2 bg-emerald-600 text-white px-10 py-3 rounded-xl font-semibold text-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 shadow-lg"
                >
                    {loading ? 'Redirecting to Stripe...' : 'Continue to Payment'}{' '}
                    <ArrowRight className="h-5 w-5" />
                </button>
                <p className="text-xs text-gray-500 mt-3">Payments are processed securely by Stripe.</p>
            </div>
        </div>
    );
}
