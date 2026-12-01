-- Nourriture moins chère (environ la moitié).
update public.food_items set price = case id
  when 'croquettes' then 1
  when 'pomme' then 2
  when 'carotte' then 2
  when 'fraise' then 2
  when 'bambou' then 2
  when 'ver' then 2
  when 'lait' then 2
  when 'poisson' then 4
  when 'os' then 4
  when 'poulet' then 5
  when 'fromage' then 4
  when 'biscuit' then 3
  when 'glace' then 5
  when 'gateau' then 6
  else price end;
