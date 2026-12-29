import { it, expect } from 'vitest';
import { login, register } from './way-schema';
const input = {
  username: 'Example',
  email: 'User@example.org',
  password: 'long-example-password',
};
it('normalizes the unique identity and rejects privilege fields and reserved routes', () => {
  expect(register.parse(input)).toMatchObject({
    username: 'example',
    email: 'user@example.org',
  });
  expect(register.safeParse({ ...input, role: 'ADMIN' }).success).toBe(false);
  expect(register.safeParse({ ...input, username: 'Manage' }).success).toBe(
    false
  );
});
it('enforces the bcrypt byte limit for registration and login', () => {
  const password = 'я'.repeat(37);
  expect(register.safeParse({ ...input, password }).success).toBe(false);
  expect(login.safeParse({ identifier: 'example', password }).success).toBe(
    false
  );
});
