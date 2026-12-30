export interface PasswordRule {
  id: string;
  label: string;
  met: boolean;
}

import { tStatic } from '@/i18n/t';

export function buildPasswordRules(password: string): PasswordRule[] {
  return [
    {
      id: 'length',
      label: tStatic('settings.ruleLength'),
      met: password.length >= 12,
    },
    {
      id: 'size',
      label: tStatic('settings.ruleSize'),
      met:
        password.length > 0 && new TextEncoder().encode(password).length <= 72,
    },
  ];
}
