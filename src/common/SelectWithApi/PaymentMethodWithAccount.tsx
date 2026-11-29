import { Form, type FormInstance } from 'antd';
import { FormInputSelect } from '../Form/FormIInput';
import { SelectAccount } from './Select';

export type PaymentMethodType = 'CASH' | 'BANK' | 'MOBILE_BANKING';

export interface PaymentMethodWithAccountProps {
  form?: FormInstance;
  methodName?: string | (string | number)[];
  methodLabel?: string;
  accountName?: string | (string | number)[];
  accountLabel?: string;
  required?: boolean;
  disabled?: boolean;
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
  allowedMethods?: PaymentMethodType[];
  accountCategory?: string;
}

const DEFAULT_PAYMENT_METHODS: { label: string; value: PaymentMethodType }[] = [
  { label: 'Cash', value: 'CASH' },
  { label: 'Bank', value: 'BANK' },
  { label: 'Mobile Banking', value: 'MOBILE_BANKING' },
];

export const PaymentMethodWithAccount = ({
  form,
  methodName = 'payment_method',
  methodLabel = 'Payment Type',
  accountName = 'payment_account_id',
  accountLabel = 'Disbursement Account',
  required = false,
  disabled = false,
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
}: PaymentMethodWithAccountProps) => {
  const watchedMethod = Form.useWatch(methodName, form);

  const filteredMethodOptions = allowedMethods
    ? DEFAULT_PAYMENT_METHODS.filter((m) => allowedMethods.includes(m.value))
    : DEFAULT_PAYMENT_METHODS;

  const isMethodSelected = Boolean(watchedMethod);
  const isAccountDisabled = disabled || !isMethodSelected;

  const resolvedAccountType =
    watchedMethod === 'CASH' || watchedMethod === 'BANK' || watchedMethod === 'MOBILE_BANKING'
      ? watchedMethod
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
        disabled={disabled}
        options={filteredMethodOptions}
        onChange={() => {
          if (form) {
            form.setFieldValue(accountName, undefined);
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
        accountType={isMethodSelected ? resolvedAccountType : '__NONE__'}
        accountCategory={accountCategory}
        required={required}
        rules={
          required
            ? [
                {
                  required: true,
                  message: `Please select ${accountLabel.toLowerCase()}`,
                },
              ]
            : undefined
        }
        xs={finalAccountXs}
        sm={finalAccountSm}
        md={finalAccountMd}
        lg={finalAccountLg}
      />
    </>
  );
};

export default PaymentMethodWithAccount;
