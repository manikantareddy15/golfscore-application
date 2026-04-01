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

Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseServiceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY');
        const monthlyPriceId = Deno.env.get('STRIPE_MONTHLY_PRICE_ID');
        const yearlyPriceId = Deno.env.get('STRIPE_YEARLY_PRICE_ID');

        if (!supabaseUrl || !supabaseServiceRoleKey || !stripeSecretKey) {
            return jsonResponse({ error: 'Missing required environment variables for Stripe checkout' }, 500);
        }

        const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);
        const stripe = new Stripe(stripeSecretKey, { apiVersion: '2024-06-20' });

        const authHeader = req.headers.get('Authorization');
        if (!authHeader) return jsonResponse({ error: 'Unauthorized' }, 401);

        const token = authHeader.replace('Bearer ', '');
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);
        if (authError || !user) return jsonResponse({ error: 'Unauthorized' }, 401);

        const { plan, origin } = await req.json();
        if (!plan || !['monthly', 'yearly'].includes(plan)) {
            return jsonResponse({ error: 'Invalid subscription plan' }, 400);
        }

        const priceId = plan === 'monthly' ? monthlyPriceId : yearlyPriceId;
        if (!priceId) {
            return jsonResponse({ error: `Missing Stripe price configuration for ${plan}` }, 500);
        }

        const safeOrigin = typeof origin === 'string' && origin.startsWith('http')
            ? origin
            : Deno.env.get('SITE_URL') || 'http://localhost:5173';

        const session = await stripe.checkout.sessions.create({
            mode: 'subscription',
            success_url: `${safeOrigin}/subscribe?checkout=success&session_id={CHECKOUT_SESSION_ID}&plan=${plan}`,
            cancel_url: `${safeOrigin}/subscribe?checkout=cancelled`,
            customer_email: user.email,
            line_items: [{ price: priceId, quantity: 1 }],
            allow_promotion_codes: true,
            metadata: {
                userId: user.id,
                plan,
            },
        });

        return jsonResponse({ url: session.url, sessionId: session.id });
    } catch (error) {
        console.error('create-checkout-session error:', error);
        return jsonResponse({ error: error.message || 'Unexpected error' }, 500);
    }
});
