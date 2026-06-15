-- Seed de desarrollo — NO ejecutar en producción

INSERT INTO organizations (id, name, type, ruc, verified, rating) VALUES
  ('11111111-1111-1111-1111-111111111111', 'Exportaciones Altiplano SAC',      'pyme',     '20601234567', true,  4.2),
  ('22222222-2222-2222-2222-222222222222', 'Distribuidora Sur Andino EIRL',    'pyme',     '20601234568', true,  3.8),
  ('33333333-3333-3333-3333-333333333333', 'Transportes Puno Express',         'carrier',  '20601234569', true,  4.7),
  ('44444444-4444-4444-4444-444444444444', 'Logística Sierra Norte SRL',       'carrier',  '20601234570', false, 0.0),
  ('55555555-5555-5555-5555-555555555555', 'Operador Central Lima',            'operator', '20601234571', true,  4.5);
