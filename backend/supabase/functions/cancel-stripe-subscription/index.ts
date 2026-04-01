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

async function markCancelled(supabase, subscriptionId) {
    const primaryResponse = await supabase
        .from('subscriptions')
        .update({ status: 'cancelled', payment_status: 'cancelled' })
        .eq('id', subscriptionId);

    if (!primaryResponse.error) {
        const { data, error } = await supabase
            .from('subscriptions')
            .select('*')
            .eq('id', subscriptionId)
            .maybeSingle();

        if (error) throw error;
        return data;
    }

    if (!primaryResponse.error.message?.includes('payment_status')) {
        throw primaryResponse.error;
    }

    const fallbackResponse = await supabase
        .from('subscriptions')
        .update({ status: 'cancelled' })
        .eq('id', subscriptionId);

    if (fallbackResponse.error) throw fallbackResponse.error;

    const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('id', subscriptionId)
        .maybeSingle();

    if (error) throw error;
    return data;
}

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY');

        if (!supabaseUrl || !supabaseServiceRoleKey || !stripeSecretKey) {
            return jsonResponse({ error: 'Missing required environment variables for Stripe cancellation' }, 500);
        }

        const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
        const stripe = new Stripe(stripeSecretKey, { apiVersion: '2024-06-20' });

        const authHeader = req.headers.get('Authorization');
        if (!authHeader) return jsonResponse({ error: 'Unauthorized' }, 401);

        const token = authHeader.replace('Bearer ', '');
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);
        if (authError || !user) return jsonResponse({ error: 'Unauthorized' }, 401);

        const { subscriptionId } = await req.json();
        if (!subscriptionId) return jsonResponse({ error: 'Missing subscriptionId' }, 400);

        const { data: subscription, error: subscriptionError } = await supabase
            .from('subscriptions')
            .select('*')
            .eq('id', subscriptionId)
            .eq('user_id', user.id)
            .single();

        if (subscriptionError || !subscription) {
            return jsonResponse({ error: 'Subscription not found' }, 404);
        }

        if (subscription.stripe_subscription_id) {
            await stripe.subscriptions.cancel(subscription.stripe_subscription_id);
        }

        const data = await markCancelled(supabase, subscription.id);

        return jsonResponse({ subscription: data });
    } catch (error) {
        console.error('cancel-stripe-subscription error:', error);
        return jsonResponse({ error: error.message || 'Unexpected error' }, 500);
    }
});
