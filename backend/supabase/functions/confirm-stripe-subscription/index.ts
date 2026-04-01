import Stripe from 'https://esm.sh/stripe@16.12.0?target=deno';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400',
};

function jsonResponse(body, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
}

async function cancelActiveSubscriptions(supabase, userId) {
    const primaryResponse = await supabase
        .from('subscriptions')
        .update({ status: 'cancelled', payment_status: 'cancelled' })
        .eq('user_id', userId)
        .eq('status', 'active');

    if (!primaryResponse.error) {
        return;
    }

    if (!primaryResponse.error.message?.includes('payment_status')) {
        throw primaryResponse.error;
    }

    const fallbackResponse = await supabase
        .from('subscriptions')
        .update({ status: 'cancelled' })
        .eq('user_id', userId)
        .eq('status', 'active');

    if (fallbackResponse.error) throw fallbackResponse.error;
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY');

        if (!supabaseUrl || !supabaseServiceRoleKey || !stripeSecretKey) {
            return jsonResponse({ error: 'Missing required environment variables for subscription confirmation' }, 500);
        }

        const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
        const stripe = new Stripe(stripeSecretKey, { apiVersion: '2024-06-20' });

        const authHeader = req.headers.get('Authorization');
        if (!authHeader) return jsonResponse({ error: 'Unauthorized' }, 401);

        const token = authHeader.replace('Bearer ', '');
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);
        if (authError || !user) return jsonResponse({ error: 'Unauthorized' }, 401);

        const { sessionId, plan } = await req.json();
        if (!sessionId) return jsonResponse({ error: 'Missing sessionId' }, 400);

        const session = await stripe.checkout.sessions.retrieve(sessionId, {
            expand: ['subscription'],
        });

        if (session.metadata?.userId !== user.id) {
            return jsonResponse({ error: 'Checkout session does not belong to this user' }, 403);
        }

        if (!['paid', 'no_payment_required'].includes(session.payment_status)) {
            return jsonResponse({ error: 'Stripe payment is not completed yet' }, 400);
        }

        const existing = await supabase
            .from('subscriptions')
            .select('*')
            .eq('stripe_checkout_session_id', session.id)
            .maybeSingle();

        if (existing.data) {
            return jsonResponse({ subscription: existing.data });
        }

        const stripeSubscription = session.subscription;
        if (!stripeSubscription || typeof stripeSubscription === 'string') {
            return jsonResponse({ error: 'Missing Stripe subscription details' }, 400);
        }

        const selectedPlan = plan || session.metadata?.plan || 'monthly';
        const startDate = new Date(stripeSubscription.current_period_start * 1000).toISOString();
        const endDate = new Date(stripeSubscription.current_period_end * 1000).toISOString();
        const amount = session.amount_total ? session.amount_total / 100 : selectedPlan === 'monthly' ? 9.99 : 99.99;

        await cancelActiveSubscriptions(supabase, user.id);

        const { data, error } = await supabase
            .from('subscriptions')
            .insert({
                user_id: user.id,
                plan: selectedPlan,
                status: 'active',
                start_date: startDate,
                end_date: endDate,
                amount,
                provider: 'stripe',
                payment_status: 'paid',
                stripe_customer_id: typeof session.customer === 'string' ? session.customer : null,
                stripe_subscription_id: stripeSubscription.id,
                stripe_checkout_session_id: session.id,
            })
            .select()
            .single();

        if (error) throw error;

        return jsonResponse({ subscription: data });
    } catch (error) {
        console.error('confirm-stripe-subscription error:', error);
        return jsonResponse({ error: error.message || 'Unexpected error' }, 500);
    }
});
