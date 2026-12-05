alter table public.booking_requests add column confirmation_email_status text
  check (confirmation_email_status in ('sending', 'sent', 'failed'));
