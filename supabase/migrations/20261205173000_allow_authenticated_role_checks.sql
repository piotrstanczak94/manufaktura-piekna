-- Reguły RLS wywołują tę funkcję także przy zapisie terminów przez panel.
grant execute on function public.has_role(uuid, public.app_role) to authenticated;
