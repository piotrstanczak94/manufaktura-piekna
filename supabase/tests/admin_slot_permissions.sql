do $$
begin
  assert has_function_privilege('authenticated', 'public.has_role(uuid,public.app_role)', 'execute'),
    'Panel musi mieć możliwość sprawdzenia roli użytkownika';
  assert not has_function_privilege('anon', 'public.has_role(uuid,public.app_role)', 'execute'),
    'Sprawdzanie ról wymaga zalogowania';
end $$;
