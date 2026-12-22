-- ============================================================================
-- InvoCo by ACROSS — Realistic Demo Seed (ACROSS / Discord Studio)
-- ============================================================================
-- Safe to run in Supabase SQL Editor after signing up your first user,
-- or in local Supabase CLI where auth.users is populated.
-- ============================================================================

DO $$
DECLARE
  v_owner_id UUID;
  v_ws_id UUID := '11111111-1111-4111-8111-111111111111';
  v_client_1 UUID := '22222222-2222-4222-8222-222222222201';
  v_client_2 UUID := '22222222-2222-4222-8222-222222222202';
  v_proj_1 UUID := '33333333-3333-4333-8333-333333333301';
  v_proj_2 UUID := '33333333-3333-4333-8333-333333333302';
  v_ms_1 UUID := '44444444-4444-4444-8444-444444444401';
  v_ms_2 UUID := '44444444-4444-4444-8444-444444444402';
  v_inv_1 UUID := '55555555-5555-4555-8555-555555555501';
  v_inv_2 UUID := '55555555-5555-4555-8555-555555555502';
  v_inv_3 UUID := '55555555-5555-4555-8555-555555555503';
BEGIN
  SELECT id INTO v_owner_id FROM auth.users ORDER BY created_at ASC LIMIT 1;

  IF v_owner_id IS NULL THEN
    RAISE NOTICE 'No auth.users found. Sign up once in /signup and re-run seed.sql to attach demo workspace.';
    RETURN;
  END IF;

  INSERT INTO public.workspaces (
    id, owner_id, name, brand_name, default_currency, tax_label, default_tax_rate,
    gst_number, invoice_prefix, next_invoice_number, bank_details_json, payment_methods_json
  ) VALUES (
    v_ws_id,
    v_owner_id,
    'ACROSS Digital',
    'ACROSS / Discord Studio',
    'USD',
    'GST',
    18.00,
    '29AABCA1234F1Z5',
    'ACR-',
    1004,
    '{"bank_name":"Mercury Business","account_name":"ACROSS Studio LLC","account_number":"9800412890","routing_number":"021000021","ifsc_code":"HDFC0001204"}'::jsonb,
    '{"upi":"across@okaxis","paypal":"https://paypal.me/acrossstudio","wise":"https://wise.com/pay/across","bank_transfer":"Mercury ACH / HDFC NEFT"}'::jsonb
  ) ON CONFLICT (id) DO NOTHING;

  -- Clients
  -- Note: Demo portal token plaintexts:
  -- Client 1: demo-token-acme-across -> sha256 hashed in app or stored for quick test
  INSERT INTO public.clients (
    id, workspace_id, company_name, contact_name, contact_email, country,
    preferred_currency, tax_number, status, portal_token_hash, portal_token_expires_at
  ) VALUES
  (
    v_client_1, v_ws_id, 'Nebula Labs Inc.', 'Elena Vance', 'elena@nebulalabs.io', 'US',
    'USD', 'EIN-88-4410293', 'active',
    encode(digest('demo-portal-nebula', 'sha256'), 'hex'),
    NOW() + INTERVAL '90 days'
  ),
  (
    v_client_2, v_ws_id, 'Kinetix Commerce Pvt Ltd', 'Rohan Mehta', 'rohan@kinetix.in', 'IN',
    'INR', '27AADCK9921M1Z2', 'active',
    encode(digest('demo-portal-kinetix', 'sha256'), 'hex'),
    NOW() + INTERVAL '90 days'
  ) ON CONFLICT (id) DO NOTHING;

  -- Projects
  INSERT INTO public.projects (
    id, workspace_id, client_id, name, description, service_type, billing_model, budget, currency, status, start_date
  ) VALUES
  (
    v_proj_1, v_ws_id, v_client_1, 'Discord Community Architecture & Custom Bot',
    'Full Discord server buildout, role automation, onboarding flows, and ticket bot.',
    'discord_studio', 'milestone', 4500.00, 'USD', 'active', CURRENT_DATE - 20
  ),
  (
    v_proj_2, v_ws_id, v_client_2, 'ACROSS Brand & Checkout Funnel Overhaul',
    'High-converting SaaS landing page and GST-ready checkout instrumentation.',
    'web_studio', 'fixed', 180000.00, 'INR', 'in_review', CURRENT_DATE - 12
  ) ON CONFLICT (id) DO NOTHING;

  -- Milestones
  INSERT INTO public.milestones (
    id, workspace_id, project_id, title, description, amount, currency, status, due_date, sort_order
  ) VALUES
  (
    v_ms_1, v_ws_id, v_proj_1, 'Phase 1: Server Taxonomy & Permissions Matrix',
    'Channels, role hierarchy, verification gate, and security hardening.',
    2000.00, 'USD', 'billed', CURRENT_DATE - 10, 1
  ),
  (
    v_ms_2, v_ws_id, v_proj_1, 'Phase 2: Custom TypeScript Ticket & Analytics Bot',
    'Slash commands, webhook alerts, and PostgreSQL transcript logging.',
    2500.00, 'USD', 'ready_for_review', CURRENT_DATE + 5, 2
  ) ON CONFLICT (id) DO NOTHING;

  -- Agreements
  INSERT INTO public.agreements (
    workspace_id, project_id, client_id, title, scope_markdown, terms_markdown,
    total_value, currency, status, snapshot_hash, signed_by_name, signed_by_email, signed_at
  ) VALUES (
    v_ws_id, v_proj_1, v_client_1, 'Master Discord Studio Statement of Work',
    '1. Server Architecture & Security\n2. Custom Bot Development\n3. 30-Day Post-Launch Warranty',
    '50% upfront deposit, 50% on milestone sign-off. Net-7 payment terms.',
    4500.00, 'USD', 'signed',
    encode(digest('Master Discord Studio Statement of Work|4500.00|USD', 'sha256'), 'hex'),
    'Elena Vance', 'elena@nebulalabs.io', NOW() - INTERVAL '19 days'
  );

  -- Change Requests
  INSERT INTO public.change_requests (
    workspace_id, project_id, client_id, title, description, impact_amount, impact_days, currency, status, requested_by
  ) VALUES (
    v_ws_id, v_proj_1, v_client_1, 'Add Stripe Subscription Role Sync',
    'Sync active Stripe customer tiers directly to Discord VIP roles via webhook.',
    650.00, 4, 'USD', 'submitted', 'client'
  );

  -- Approvals
  INSERT INTO public.approvals (
    workspace_id, project_id, milestone_id, client_id, title, deliverable_url, notes, status
  ) VALUES (
    v_ws_id, v_proj_1, v_ms_2, v_client_1, 'Staging Bot & Slash Commands Demo',
    'https://discord.com/channels/demo-staging', 'Please verify /ticket and /status commands.', 'pending'
  );

  -- Invoices
  INSERT INTO public.invoices (
    id, workspace_id, client_id, project_id, milestone_id, invoice_number, status,
    currency, base_currency, fx_rate_to_base, issue_date, due_date, tax_label, tax_rate, notes
  ) VALUES
  (
    v_inv_1, v_ws_id, v_client_1, v_proj_1, v_ms_1, 'ACR-1001', 'paid',
    'USD', 'USD', 1.000000, CURRENT_DATE - 18, CURRENT_DATE - 11, 'Export Tax', 0.00,
    'Phase 1 deposit settled via Mercury ACH.'
  ),
  (
    v_inv_2, v_ws_id, v_client_1, v_proj_1, v_ms_2, 'ACR-1002', 'overdue',
    'USD', 'USD', 1.000000, CURRENT_DATE - 12, CURRENT_DATE - 4, 'Export Tax', 0.00,
    'Phase 2 milestone invoice.'
  ),
  (
    v_inv_3, v_ws_id, v_client_2, v_proj_2, NULL, 'ACR-1003', 'sent',
    'INR', 'USD', 0.011900, CURRENT_DATE - 2, CURRENT_DATE + 12, 'GST', 18.00,
    'Payable via UPI (across@okaxis) or HDFC NEFT.'
  ) ON CONFLICT (id) DO NOTHING;

  -- Line Items
  INSERT INTO public.invoice_line_items (workspace_id, invoice_id, title, description, quantity, unit_price, tax_applicable, sort_order)
  VALUES
  (v_ws_id, v_inv_1, 'Server Taxonomy & Permissions Matrix', 'Phase 1 Discord Studio Build', 1, 2000.00, FALSE, 0),
  (v_ws_id, v_inv_2, 'Custom TypeScript Ticket & Analytics Bot', 'Phase 2 Bot Engineering', 1, 2500.00, FALSE, 0),
  (v_ws_id, v_inv_3, 'ACROSS Brand & Checkout Funnel Overhaul', 'Full-stack Next.js implementation', 1, 180000.00, TRUE, 0);

  -- Verified Payment for ACR-1001
  INSERT INTO public.payments (
    workspace_id, invoice_id, client_id, amount, currency, method, reference_number, status, paid_at, verified_by, verified_at
  ) VALUES (
    v_ws_id, v_inv_1, v_client_1, 2000.00, 'USD', 'bank_transfer', 'MERC-ACH-88291', 'verified',
    NOW() - INTERVAL '12 days', v_owner_id, NOW() - INTERVAL '12 days'
  );
END $$;

