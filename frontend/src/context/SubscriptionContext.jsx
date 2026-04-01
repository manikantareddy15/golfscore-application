import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

const SubscriptionContext = createContext({});

export const useSubscription = () => useContext(SubscriptionContext);

export function SubscriptionProvider({ children }) {
    const { user } = useAuth();
    const [subscription, setSubscription] = useState(null);
    const [loading, setLoading] = useState(true);

    async function invokeAuthedFunction(name, body) {
        const {
            data: { session },
            error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;
        if (!session?.access_token) {
            throw new Error('Your session has expired. Please log in again.');
        }

        const { data, error } = await supabase.functions.invoke(name, {
            body,
            headers: {
                Authorization: `Bearer ${session.access_token}`,
            },
        });

        if (error) {
            // Extract meaningful message from FunctionsHttpError
            let message = error.message || 'Edge function error';
            if (error.context && typeof error.context.json === 'function') {
                try {
                    const body = await error.context.json();
                    if (body?.error) message = body.error;
                } catch (_) { /* ignore parse errors */ }
            }
            throw new Error(message);
        }

        return { data, error: null };
    }

    useEffect(() => {
        if (user) {
            fetchSubscription();
        } else {
            setSubscription(null);
            setLoading(false);
        }
    }, [user]);

    async function fetchSubscription() {
        try {
            const { data, error } = await supabase
                .from('subscriptions')
                .select('*')
                .eq('user_id', user.id)
                .eq('status', 'active')
                .order('created_at', { ascending: false })
                .limit(1)
                .maybeSingle();

            if (error) throw error;

            // Check if subscription has expired
            if (data && new Date(data.end_date) < new Date()) {
                await supabase
                    .from('subscriptions')
                    .update({ status: 'expired' })
                    .eq('id', data.id);
                setSubscription(null);
            } else {
                setSubscription(data);
            }
        } catch (err) {
            console.error('Error fetching subscription:', err);
        } finally {
            setLoading(false);
        }
    }

    async function subscribe(plan) {
        const { data, error } = await invokeAuthedFunction('create-checkout-session', {
            plan,
            origin: window.location.origin,
        });

        if (error) throw error;
        if (!data?.url) throw new Error('Stripe checkout URL was not returned');

        window.location.assign(data.url);
        return data;
    }

    async function confirmStripeSubscription(sessionId, plan) {
        const { data, error } = await invokeAuthedFunction('confirm-stripe-subscription', {
            sessionId,
            plan,
        });

        if (error) throw error;
        if (!data?.subscription) throw new Error('Subscription confirmation failed');

        setSubscription(data.subscription);
        return data.subscription;
    }

    async function updateCancelledSubscription(subscriptionId) {
        const primaryResponse = await supabase
            .from('subscriptions')
            .update({ status: 'cancelled', payment_status: 'cancelled' })
            .eq('id', subscriptionId);

        if (!primaryResponse.error) {
            return null;
        }

        if (!primaryResponse.error.message?.includes('payment_status')) {
            throw primaryResponse.error;
        }

        const fallbackResponse = await supabase
            .from('subscriptions')
            .update({ status: 'cancelled' })
            .eq('id', subscriptionId);

        if (fallbackResponse.error) throw fallbackResponse.error;
        return null;
    }

    async function cancelSubscription() {
        if (!subscription) return;

        if (subscription.provider === 'stripe') {
            const { data, error } = await invokeAuthedFunction('cancel-stripe-subscription', {
                subscriptionId: subscription.id,
            });

            if (error) throw error;
            setSubscription(data?.subscription ?? null);
            return data?.subscription;
        }

        await updateCancelledSubscription(subscription.id);
        setSubscription(null);
    }

    const isActive = !!subscription && subscription.status === 'active';

    const value = {
        subscription,
        loading,
        isActive,
        subscribe,
        confirmStripeSubscription,
        cancelSubscription,
        fetchSubscription,
    };

    return (
        <SubscriptionContext.Provider value={value}>
            {children}
        </SubscriptionContext.Provider>
    );
}
