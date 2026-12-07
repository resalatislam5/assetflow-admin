import { Form, type FormInstance } from 'antd';
import type { Rule } from 'antd/es/form';
import { FormInputSelect } from '../Form/FormIInput';
import { SelectAccount } from './Select';

export type PaymentMethodType = 'CASH' | 'BANK' | 'MOBILE_BANKING';
export type ExtendedPaymentMethodType =
  | PaymentMethodType
  | 'CARD'
  | 'CHEQUE'
  | 'OTHER';

export interface PaymentMethodWithAccountProps {
  form?: FormInstance;
  formPathPrefix?: (string | number)[];
  methodName?: string | (string | number)[];
  methodLabel?: string;
  accountName?: string | (string | number)[];
  accountLabel?: string;
  required?: boolean;
  disabled?: boolean;
  includeExtendedMethods?: boolean;
  xs?: number;
  sm?: number;
  md?: number;
  lg?: number;
  methodXs?: number;
  methodSm?: number;
  methodMd?: number;
  methodLg?: number;
  accountXs?: number;
  accountSm?: number;
  accountMd?: number;
  accountLg?: number;
  allowedMethods?: ExtendedPaymentMethodType[];
  accountCategory?: string;
  accountRules?: Rule[];
}

const DEFAULT_PAYMENT_METHODS: { label: string; value: PaymentMethodType }[] = [
  { label: 'Cash', value: 'CASH' },
  { label: 'Bank', value: 'BANK' },
  { label: 'Mobile Banking', value: 'MOBILE_BANKING' },
];

const EXTENDED_PAYMENT_METHODS: {
  label: string;
  value: ExtendedPaymentMethodType;
}[] = [
  { label: 'Cash', value: 'CASH' },
  { label: 'Bank Transfer', value: 'BANK' },
  { label: 'Mobile Banking', value: 'MOBILE_BANKING' },
  { label: 'Card Payment', value: 'CARD' },
  { label: 'Cheque', value: 'CHEQUE' },
  { label: 'Other', value: 'OTHER' },
];

export const PaymentMethodWithAccount = ({
  form,
  formPathPrefix,
  methodName = 'payment_method',
  methodLabel = 'Payment Type',
  accountName = 'payment_account_id',
  accountLabel = 'Disbursement Account',
  required = false,
  disabled = false,
  includeExtendedMethods = false,
  xs = 24,
  sm = 24,
  md,
  lg,
  methodXs,
  methodSm,
  methodMd,
  methodLg,
  accountXs,
  accountSm,
  accountMd,
  accountLg,
  allowedMethods,
  accountCategory,
  accountRules,
}: PaymentMethodWithAccountProps) => {
  const toFullPath = (
    name: string | (string | number)[],
  ): string | (string | number)[] => {
    if (!formPathPrefix || formPathPrefix.length === 0) return name;
    return [...formPathPrefix, ...(Array.isArray(name) ? name : [name])];
  };
  const watchedMethodPath = toFullPath(methodName);
  const fullAccountPath = toFullPath(accountName);
  const watchedMethod = Form.useWatch(watchedMethodPath, form);

  const baseMethods = includeExtendedMethods
    ? EXTENDED_PAYMENT_METHODS
    : DEFAULT_PAYMENT_METHODS;

  const filteredMethodOptions = allowedMethods
    ? baseMethods.filter((m) => allowedMethods.includes(m.value))
    : baseMethods;

  const isMethodSelected = Boolean(watchedMethod);
  const isAccountDisabled = disabled || !isMethodSelected;

  const resolvedAccountType = !isMethodSelected
    ? '__NONE__'
    : watchedMethod === 'CASH'
      ? 'CASH'
      : watchedMethod === 'BANK' ||
          watchedMethod === 'CARD' ||
          watchedMethod === 'CHEQUE'
        ? 'BANK'
        : watchedMethod === 'MOBILE_BANKING'
          ? 'MOBILE_BANKING'
          : watchedMethod === 'OTHER' && includeExtendedMethods
            ? undefined
            : '__NONE__';

  const finalMethodXs = methodXs ?? xs;
  const finalMethodSm = methodSm ?? sm;
  const finalMethodMd = methodMd ?? md ?? 12;
  const finalMethodLg = methodLg ?? lg ?? 6;

  const finalAccountXs = accountXs ?? xs;
  const finalAccountSm = accountSm ?? sm;
  const finalAccountMd = accountMd ?? md ?? 12;
  const finalAccountLg = accountLg ?? lg ?? 6;

  return (
    <>
      <FormInputSelect
        name={methodName}
        label={methodLabel}
        placeholder={`Select ${methodLabel.toLowerCase()}`}
        required={required}
        disabled={disabled}
        options={filteredMethodOptions}
        onChange={() => {
          if (form) {
            form.setFieldValue(fullAccountPath, undefined);
          }
        }}
        xs={finalMethodXs}
        sm={finalMethodSm}
        md={finalMethodMd}
        lg={finalMethodLg}
      />
      <SelectAccount
        name={accountName}
        label={accountLabel}
        placeholder={!isMethodSelected ? 'Select payment type first' : `Select ${accountLabel.toLowerCase()}`}
        disabled={isAccountDisabled}
        accountType={resolvedAccountType}
        accountCategory={accountCategory}
        required={required}
        rules={[
          ...(required
            ? [
                {
                  required: true,
                  message: `Please select ${accountLabel.toLowerCase()}`,
                },
              ]
            : []),
          ...(accountRules ?? []),
        ]}
        xs={finalAccountXs}
        sm={finalAccountSm}
        md={finalAccountMd}
        lg={finalAccountLg}
      />
    </>
  );
};

export default PaymentMethodWithAccount;
