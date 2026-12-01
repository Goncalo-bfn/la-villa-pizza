-- ============================================================================
-- La Villa Pizza — 03: catálogo inicial real
-- Execute DEPOIS de 01_catalog.sql e 02_customers_loyalty.sql.
--
-- Não sobrescreve dados já editados: todos os inserts usam "on conflict do
-- nothing". Depois do primeiro acesso, ajuste tudo pelo /admin.
-- ============================================================================

insert into public.categories (id, name, kind, active, sort_order) values
  ('tradicionais', 'Pizzas Tradicionais', 'pizza', true, 0),
  ('especiais', 'Pizzas Especiais', 'pizza', true, 1),
  ('bebidas', 'Bebidas', 'simple', true, 2)
on conflict (id) do nothing;

insert into public.products
  (id, category_id, name, description, image_url, active, base_price, size_prices, sort_order)
values
  ('calabresa', 'tradicionais', 'Calabresa',
   'Molho de tomate, mussarela, calabresa, cebola e orégano.',
   '/images/pizza-calabresa.jpg', true, null, '{"unico":39.99}'::jsonb, 0),
  ('portuguesa', 'tradicionais', 'Portuguesa',
   'Molho de tomate, mussarela, presunto, peito de peru, ovo, cebola e orégano.',
   '/images/pizza-portuguesa.jpg', true, null, '{"unico":39.99}'::jsonb, 1),
  ('marguerita', 'tradicionais', 'Marguerita',
   'Molho de tomate, mussarela, tomate fatiado, manjericão e orégano.',
   '/images/pizza-margherita.jpg', true, null, '{"unico":39.99}'::jsonb, 2),
  ('frango-catupiry', 'especiais', 'Frango com Catupiry',
   'Molho de tomate, mussarela, frango desfiado, Catupiry e orégano.',
   '/images/pizza-frango-catupiry.jpg', true, null, '{"unico":46.99}'::jsonb, 3),
  ('calabresa-especial', 'especiais', 'Calabresa Especial',
   'Molho especial, mussarela, bacon, calabresa, ovo e orégano.',
   '/images/pizza-calabresa-especial.jpg', true, null, '{"unico":47.99}'::jsonb, 4),
  ('carne-de-sol', 'especiais', 'Carne de Sol',
   'Molho de tomate, mussarela, carne de sol desfiada, molho especial da casa, manteiga da terra e orégano.',
   '/images/pizza-carne-de-sol.jpg', true, null, '{"unico":48.99}'::jsonb, 5),
  ('la-villa', 'especiais', 'La Villa',
   'Molho especial, mussarela, presunto, peito de peru, calabresa, bacon, ovo, cebola e orégano.',
   '/images/pizza-la-villa.jpg', true, null, '{"unico":44.99}'::jsonb, 6)
on conflict (id) do nothing;

insert into public.crusts (id, name, price, active, sort_order) values
  ('sem', 'Sem borda recheada', 0, true, 0)
on conflict (id) do nothing;

insert into public.settings (
  id, restaurant_name, whatsapp_number, delivery_fee, platform_fee, admin_pin,
  pix_key, endereco, horarios
)
values (
  'default',
  'La Villa Pizza',
  '5598987020320',
  0,
  0,
  '1234',
  '5598987020320',
  'Rua Sandra Costa, 11, Vila Flamengo, São José de Ribamar - MA, 65119-496, Brasil',
  '{"domingo":"18:00 – 22:00","segunda":"Fechado","terca":"18:30 – 22:00","quarta":"18:30 – 22:00","quinta":"18:30 – 22:00","sexta":"18:00 – 22:00","sabado":"18:00 – 23:00"}'::jsonb
)
on conflict (id) do nothing;

notify pgrst, 'reload schema';
