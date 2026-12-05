import { Alert, Card, Col, Descriptions, Form, Row, type FormInstance } from 'antd';
import dayjs from 'dayjs';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormInputDate,
  FormInputNumber,
  FormInputText,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import PaymentMethodWithAccount from '../../../../common/SelectWithApi/PaymentMethodWithAccount';
import { useGetAccountSelectQuery } from '../../../../common/SelectWithApi/SelectEndpoints';
import type { IBalanceTransferFormValues } from '../types/balanceTransferTypes';

type Props = {
  onFinish: (values: IBalanceTransferFormValues) => void;
  form: FormInstance<IBalanceTransferFormValues>;
  loading: boolean;
};

const BalanceTransferInputs = ({
  onFinish,
  form,
  loading,
}: Props) => {
  const { data: accountsData } = useGetAccountSelectQuery();
  const fromAccountId = Form.useWatch('from_account_id', form);
  const amount = Form.useWatch('amount', form);
  const chargeAmount = Form.useWatch('charge_amount', form);

  const selectedSourceAccount = accountsData?.data?.find(
    (acc) => Number(acc.id) === Number(fromAccountId),
  );
  const availableBalance = Number(selectedSourceAccount?.current_balance ?? 0);
  const transferAmount = Number(amount || 0);
  const charge = Number(chargeAmount || 0);
  const totalDeduction = transferAmount + charge;
  const remainingBalance = availableBalance - totalDeduction;
  const isInsufficient = Boolean(selectedSourceAccount) && totalDeduction > availableBalance;

  return (
    <Form
      onFinish={onFinish}
      form={form}
      initialValues={{ transfer_date: dayjs(), charge_amount: 0 }}
      layout='vertical'
    >
      <Row gutter={[12, 12]}>
        <PaymentMethodWithAccount
          form={form}
          methodName='from_payment_method'
          methodLabel='From Payment Type'
          accountName='from_account_id'
          accountLabel='From Account'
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
        <PaymentMethodWithAccount
          form={form}
          methodName='to_payment_method'
          methodLabel='To Payment Type'
          accountName='to_account_id'
          accountLabel='To Account'
          required
          methodXs={24}
          methodSm={24}
          methodMd={12}
          methodLg={12}
          accountXs={24}
          accountSm={24}
          accountMd={12}
          accountLg={12}
          accountRules={[
            {
              validator: (_, value) => {
                if (
                  value !== undefined &&
                  value !== null &&
                  Number(value) === Number(form.getFieldValue('from_account_id'))
                ) {
                  return Promise.reject(
                    new Error('Source and destination accounts must be different'),
                  );
                }
                return Promise.resolve();
              },
            },
          ]}
        />
        <FormInputNumber
          lg={12}
          name='amount'
          label='Transfer Amount'
          required
          min={0.01}
        />
        <FormInputNumber
          lg={12}
          name='charge_amount'
          label='Transfer Charge'
          min={0}
        />
        <FormInputDate
          lg={12}
          name='transfer_date'
          label='Transfer Date'
        />
        <FormInputText
          lg={12}
          name='reference'
          label='Reference'
          placeholder='Receipt or bank ref number'
          rules={[
            { max: 150, message: 'Reference cannot exceed 150 characters' },
          ]}
        />
        <FormInputTextArea
          lg={24}
          name='notes'
          label='Notes'
          rows={3}
          placeholder='Transfer notes or remarks'
        />
        {selectedSourceAccount && (
          <Col span={24}>
            <Card
              size='small'
              style={{
                background: isInsufficient ? '#fff2f0' : '#f6ffed',
                borderColor: isInsufficient ? '#ffccc7' : '#b7eb8f',
              }}
            >
              <Descriptions size='small' column={2} bordered={false}>
                <Descriptions.Item label='Available Balance'>
                  <strong>
                    ৳ {availableBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </strong>
                </Descriptions.Item>
                <Descriptions.Item label='Transfer Amount'>
                  ৳ {transferAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </Descriptions.Item>
                <Descriptions.Item label='Transfer Charge'>
                  ৳ {charge.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </Descriptions.Item>
                <Descriptions.Item label='Total Deduction'>
                  <strong style={{ color: isInsufficient ? '#cf1322' : '#096dd9' }}>
                    ৳ {totalDeduction.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </strong>
                </Descriptions.Item>
                <Descriptions.Item label='Remaining Balance' span={2}>
                  <strong style={{ color: isInsufficient ? '#cf1322' : '#389e0d' }}>
                    ৳ {remainingBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </strong>
                </Descriptions.Item>
              </Descriptions>
              {isInsufficient && (
                <Alert
                  type='error'
                  showIcon
                  style={{ marginTop: 8 }}
                  message='Insufficient funds in the selected source account for this transfer and charge.'
                />
              )}
            </Card>
          </Col>
        )}
      </Row>
      <FromSubmit
        text='Create Balance Transfer'
        loading={loading}
      />
    </Form>
  );
};

export default BalanceTransferInputs;
