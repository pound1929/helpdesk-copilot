INSERT INTO tenants (id, name) VALUES
  ('tenant-northstar', 'Northstar Systems'),
  ('tenant-harbor', 'Harbor Works')
ON CONFLICT DO NOTHING;

INSERT INTO departments (id, tenant_id, name) VALUES
  ('dept-engineering', 'tenant-northstar', 'Engineering'),
  ('dept-finance', 'tenant-northstar', 'Finance'),
  ('dept-people', 'tenant-northstar', 'People'),
  ('dept-operations', 'tenant-harbor', 'Operations')
ON CONFLICT DO NOTHING;

INSERT INTO identities (id, display_name, email) VALUES
  ('id-mei', 'Mei Lin', 'mei.lin@example.invalid'),
  ('id-alex', 'Alex Morgan', 'alex.morgan@example.invalid'),
  ('id-lina', 'Lina Chen', 'lina.chen@example.invalid'),
  ('id-sofia', 'Sofia Reyes', 'sofia.reyes@example.invalid'),
  ('id-noah', 'Noah Williams', 'noah.williams@example.invalid'),
  ('id-maya', 'Maya Patel', 'maya.patel@example.invalid')
ON CONFLICT DO NOTHING;

INSERT INTO memberships (tenant_id, identity_id, roles) VALUES
  ('tenant-northstar', 'id-mei', ARRAY['employee']),
  ('tenant-northstar', 'id-alex', ARRAY['employee']),
  ('tenant-northstar', 'id-lina', ARRAY['employee', 'agent']),
  ('tenant-northstar', 'id-sofia', ARRAY['employee', 'editor']),
  ('tenant-northstar', 'id-noah', ARRAY['employee', 'agent', 'editor', 'admin']),
  ('tenant-harbor', 'id-maya', ARRAY['employee'])
ON CONFLICT DO NOTHING;

INSERT INTO department_memberships (
  tenant_id,
  department_id,
  identity_id
) VALUES
  ('tenant-northstar', 'dept-engineering', 'id-mei'),
  ('tenant-northstar', 'dept-finance', 'id-alex'),
  ('tenant-northstar', 'dept-engineering', 'id-lina'),
  ('tenant-northstar', 'dept-engineering', 'id-sofia'),
  ('tenant-northstar', 'dept-finance', 'id-sofia'),
  ('tenant-northstar', 'dept-people', 'id-sofia'),
  ('tenant-northstar', 'dept-engineering', 'id-noah'),
  ('tenant-northstar', 'dept-finance', 'id-noah'),
  ('tenant-northstar', 'dept-people', 'id-noah'),
  ('tenant-harbor', 'dept-operations', 'id-maya')
ON CONFLICT DO NOTHING;
