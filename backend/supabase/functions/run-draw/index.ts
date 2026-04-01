// Supabase Edge Function: run-draw
// This function generates a draw, matches scores, calculates prizes, and stores results.
// Deploy with: supabase functions deploy run-draw

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
    // Handle CORS preflight
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    try {
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !supabaseServiceKey) {
            throw new Error('Missing Supabase environment variables');
        }

        const supabase = createClient(supabaseUrl, supabaseServiceKey);

        // Verify the caller is an admin
        const authHeader = req.headers.get('Authorization');
        if (!authHeader) {
            return new Response(JSON.stringify({ error: 'Unauthorized' }), {
                status: 401,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        const token = authHeader.replace('Bearer ', '');
        const { data: { user }, error: authError } = await supabase.auth.getUser(token);

        if (authError || !user) {
            return new Response(JSON.stringify({ error: 'Unauthorized' }), {
                status: 401,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        // Check admin role
        const { data: profile } = await supabase
            .from('users')
            .select('role')
            .eq('id', user.id)
            .single();

        if (profile?.role !== 'admin') {
            return new Response(JSON.stringify({ error: 'Admin access required' }), {
                status: 403,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        // ----- STEP 1: Generate 5 unique random numbers (1-45) -----
        const drawNumbers = [];
        while (drawNumbers.length < 5) {
            const n = Math.floor(Math.random() * 45) + 1;
            if (!drawNumbers.includes(n)) drawNumbers.push(n);
        }
        drawNumbers.sort((a, b) => a - b);

        // ----- STEP 2: Calculate total prize pool -----
        const { data: activeSubs } = await supabase
            .from('subscriptions')
            .select('amount, user_id')
            .eq('status', 'active');

        const totalFromSubs = (activeSubs || []).reduce(
            (sum, s) => sum + Number(s.amount || 0),
            0
        );

        // Get rollover from last published draw
        const { data: lastDraw } = await supabase
            .from('draws')
            .select('rollover_amount')
            .eq('status', 'published')
            .order('draw_date', { ascending: false })
            .limit(1)
            .maybeSingle();

        const rollover = Number(lastDraw?.rollover_amount || 0);
        const totalPool = totalFromSubs + rollover;

        // ----- STEP 3: Create the draw record -----
        const { data: draw, error: drawInsertError } = await supabase
            .from('draws')
            .insert({
                draw_numbers: drawNumbers,
                draw_date: new Date().toISOString().split('T')[0],
                status: 'simulation',
                total_pool: totalPool,
                rollover_amount: 0,
            })
            .select()
            .single();

        if (drawInsertError) throw drawInsertError;

        // ----- STEP 4: Get unique active user IDs -----
        const userIds = [...new Set((activeSubs || []).map((s) => s.user_id))];

        // ----- STEP 5: Match scores for each user -----
        const drawResults = [];
        const winnersList = [];

        for (const userId of userIds) {
            const { data: userScores } = await supabase
                .from('scores')
                .select('score')
                .eq('user_id', userId);

            const scoreValues = (userScores || []).map((s) => s.score);
            const matchedNumbers = drawNumbers.filter((n) => scoreValues.includes(n));
            const matchCount = matchedNumbers.length;

            drawResults.push({
                draw_id: draw.id,
                user_id: userId,
                matched_numbers: matchedNumbers,
                match_count: matchCount,
            });

            // Determine winner tier
            if (matchCount >= 3) {
                let matchType;
                if (matchCount === 5) matchType = '5-match';
                else if (matchCount === 4) matchType = '4-match';
                else matchType = '3-match';

                winnersList.push({
                    draw_id: draw.id,
                    user_id: userId,
                    match_type: matchType,
                    prize_amount: 0,
                });
            }
        }

        // Insert draw results
        if (drawResults.length > 0) {
            const { error: resultsError } = await supabase
                .from('draw_results')
                .insert(drawResults);
            if (resultsError) throw resultsError;
        }

        // ----- STEP 6: Calculate prize distribution -----
        const tiers = {
            '5-match': 0.40,
            '4-match': 0.35,
            '3-match': 0.25,
        };

        let newRollover = 0;

        for (const [matchType, percentage] of Object.entries(tiers)) {
            const tierWinners = winnersList.filter((w) => w.match_type === matchType);
            const tierPool = totalPool * percentage;

            if (tierWinners.length > 0) {
                const prizeEach = Math.round((tierPool / tierWinners.length) * 100) / 100;
                tierWinners.forEach((w) => {
                    w.prize_amount = prizeEach;
                });
            } else if (matchType === '5-match') {
                // 5-match jackpot rolls over if no winners
                newRollover = tierPool;
            }
        }

        // Insert winners
        if (winnersList.length > 0) {
            const { error: winnersError } = await supabase
                .from('winners')
                .insert(winnersList);
            if (winnersError) throw winnersError;
        }

        // Update draw with rollover
        await supabase
            .from('draws')
            .update({ rollover_amount: newRollover })
            .eq('id', draw.id);

        // ----- RESPONSE -----
        return new Response(
            JSON.stringify({
                success: true,
                draw: {
                    id: draw.id,
                    numbers: drawNumbers,
                    totalPool,
                    rollover: newRollover,
                },
                participants: userIds.length,
                winners: winnersList.length,
                results: winnersList.map((w) => ({
                    userId: w.user_id,
                    matchType: w.match_type,
                    prize: w.prize_amount,
                })),
            }),
            {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
        );
    } catch (error) {
        return new Response(
            JSON.stringify({ error: error.message }),
            {
                status: 500,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            }
        );
    }
});
