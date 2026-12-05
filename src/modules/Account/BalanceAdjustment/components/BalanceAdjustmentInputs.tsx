import { Alert, Card, Col, Descriptions, Form, Row, type FormInstance } from 'antd';
import dayjs from 'dayjs';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormInputDate,
  FormInputNumber,
  FormInputSelect,
  FormInputText,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import PaymentMethodWithAccount from '../../../../common/SelectWithApi/PaymentMethodWithAccount';
import { useGetAccountSelectQuery } from '../../../../common/SelectWithApi/SelectEndpoints';
import type { IBalanceAdjustmentFormValues } from '../types/balanceAdjustmentTypes';

type Props = {
  onFinish: (values: IBalanceAdjustmentFormValues) => void;
  form: FormInstance<IBalanceAdjustmentFormValues>;
  loading: boolean;
};

const ADJUSTMENT_TYPE_OPTIONS = [
  { value: 'INCREASE', label: 'INCREASE (+)' },
  { value: 'DECREASE', label: 'DECREASE (-)' },
];

const BalanceAdjustmentInputs = ({
  onFinish,
  form,
  loading,
}: Props) => {
  const { data: accountsData } = useGetAccountSelectQuery();
  const accountId = Form.useWatch('account_id', form);
  const adjustmentType = Form.useWatch('type', form) || 'INCREASE';
  const amount = Form.useWatch('amount', form);

  const selectedAccount = accountsData?.data?.find(
    (acc) => Number(acc.id) === Number(accountId),
  );
  const availableBalance = Number(selectedAccount?.current_balance ?? 0);
  const adjustmentAmount = Number(amount || 0);
  const projectedBalance =
    adjustmentType === 'INCREASE'
      ? availableBalance + adjustmentAmount
      : availableBalance - adjustmentAmount;
  const isInsufficient =
    Boolean(selectedAccount) &&
    adjustmentType === 'DECREASE' &&
    adjustmentAmount > availableBalance;

  return (
    <Form
      onFinish={onFinish}
      form={form}
      initialValues={{ adjustment_date: dayjs(), type: 'INCREASE' }}
      layout='vertical'
    >
      <Row gutter={[12, 12]}>
        <PaymentMethodWithAccount
          form={form}
          methodName='payment_method'
          methodLabel='Payment Type'
          accountName='account_id'
          accountLabel='Account'
          required
          methodXs={24}
          methodSm={24}
          methodMd={12}
          methodLg={12}
          accountXs={24}
          accountSm={24}
          accountMd={12}
          accountLg={12}
        />
        <FormInputSelect
          lg={12}
          name='type'
          label='Adjustment Type'
          options={ADJUSTMENT_TYPE_OPTIONS}
          required
        />
        <FormInputNumber
          lg={12}
          name='amount'
          label='Adjustment Amount'
          required
          min={0.01}
        />
        <FormInputDate
          lg={12}
          name='adjustment_date'
          label='Adjustment Date'
        />
        <FormInputText
          lg={12}
          name='reason'
          label='Reason'
          required
          placeholder='e.g. Reconciliation discrepancy, Bank fee reversal, Audit adjustment'
          rules={[
            { max: 150, message: 'Reason cannot exceed 150 characters' },
          ]}
        />
        <FormInputTextArea
          lg={24}
          name='notes'
          label='Notes'
          rows={3}
          placeholder='Additional notes or reference details'
        />
        {selectedAccount && (
          <Col span={24}>
            <Card
              size='small'
              style={{
                background: isInsufficient ? '#fff2f0' : '#f6ffed',
                borderColor: isInsufficient ? '#ffccc7' : '#b7eb8f',
              }}
            >
              <Descriptions size='small' column={2} bordered={false}>
                <Descriptions.Item label='Current Balance'>
                  <strong>
                    ৳ {availableBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </strong>
                </Descriptions.Item>
                <Descriptions.Item label='Adjustment'>
                  <strong
                    style={{
                      color: adjustmentType === 'INCREASE' ? '#389e0d' : '#cf1322',
                    }}
                  >
                    {adjustmentType === 'INCREASE' ? '+' : '-'} ৳{' '}
                    {adjustmentAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </strong>
                </Descriptions.Item>
                <Descriptions.Item label='Projected Balance' span={2}>
                  <strong style={{ color: isInsufficient ? '#cf1322' : '#096dd9' }}>
                    ৳ {projectedBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </strong>
                </Descriptions.Item>
              </Descriptions>
              {isInsufficient && (
                <Alert
                  type='error'
                  showIcon
                  style={{ marginTop: 8 }}
                  message='Insufficient funds in the selected account for this decrease.'
                />
              )}
            </Card>
          </Col>
        )}
      </Row>
      <FromSubmit
        text='Create Balance Adjustment'
        loading={loading}
      />
    </Form>
  );
};

export default BalanceAdjustmentInputs;
