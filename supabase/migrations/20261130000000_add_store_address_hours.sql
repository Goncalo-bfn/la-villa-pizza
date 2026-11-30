-- ============================================================================
-- Endereço e horários de funcionamento em public.settings
--
-- Adiciona as colunas com valores padrão vazios e preenche a linha "default"
-- com os dados reais da La Villa Pizza, sem sobrescrever valores já editados.
-- ============================================================================

alter table public.settings
  add column if not exists endereco text not null default '';

alter table public.settings
  add column if not exists horarios jsonb not null default '{}'::jsonb;

update public.settings
set
  endereco = case
    when coalesce(endereco, '') = ''
      then 'Rua Sandra Costa, 11, Vila Flamengo, São José de Ribamar - MA, 65119-496, Brasil'
    else endereco
  end,
  horarios = case
    when horarios is null or horarios = '{}'::jsonb
      then '{"domingo":"18:00 – 22:00","segunda":"Fechado","terca":"18:30 – 22:00","quarta":"18:30 – 22:00","quinta":"18:30 – 22:00","sexta":"18:00 – 22:00","sabado":"18:00 – 23:00"}'::jsonb
    else horarios
  end,
  updated_at = now()
where id = 'default'
  and (
    coalesce(endereco, '') = ''
    or horarios is null
    or horarios = '{}'::jsonb
  );

notify pgrst, 'reload schema';
