import {
  Alert,
  Card,
  Col,
  Divider,
  Form,
  Input,
  Row,
  Statistic,
  Typography,
  theme,
} from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormFileUpload,
  FormInputDate,
  FormInputNumber,
  FormInputSelect,
  FormInputText,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import {
  PaymentMethodWithAccount,
  SelectBranch,
  SelectCustomer,
  SelectOrder,
} from '../../../../common/SelectWithApi';
import type { IOrderSelect } from '../../../../common/SelectWithApi';
import { useGetCustomerSelectQuery } from '../../../../common/SelectWithApi/SelectEndpoints';
import { sanitizeFormData } from '../../../../common/utils/sanitizeFormData';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { useCreateCustomerRefundMutation } from '../api/customerRefundEndpoints';
import type {
  CustomerRefundChargeType,
  CustomerRefundReason,
  CustomerRefundStatus,
  ICreateCustomerRefund,
} from '../types/customerRefundTypes';
import dayjs from 'dayjs';

const { Text } = Typography;

const REFUND_REASON_OPTIONS: { label: string; value: CustomerRefundReason }[] =
  [
    { label: 'Order Cancelled', value: 'ORDER_CANCELLED' },
    { label: 'Order Return', value: 'ORDER_RETURN' },
    { label: 'Overpayment', value: 'OVERPAYMENT' },
    { label: 'Product Unavailable', value: 'PRODUCT_UNAVAILABLE' },
    { label: 'Other', value: 'OTHER' },
  ];

const REFUND_STATUS_OPTIONS: { label: string; value: CustomerRefundStatus }[] =
  [
    { label: 'Completed (Post Immediately)', value: 'COMPLETED' },
    { label: 'Pending Approval', value: 'PENDING' },
  ];

const CHARGE_TYPE_OPTIONS = [
  { label: 'Fixed', value: 'FIXED' },
  { label: 'Percentage (%)', value: 'PERCENTAGE' },
];

type Props = {
  defaultCustomerId?: number | string;
  defaultOrderId?: number | string;
  defaultReturnId?: number | string;
  defaultAmount?: number;
};

const CreateCustomerRefund = ({
  defaultCustomerId,
  defaultOrderId,
  defaultReturnId,
  defaultAmount,
}: Props) => {
  const { token } = theme.useToken();
  const [form] = Form.useForm<ICreateCustomerRefund>();
  const { isBranch, selectedBranchId } = useActiveLocation();
  const [createRefund, { isLoading }] = useCreateCustomerRefundMutation();
  const { data: customerSelectRes } = useGetCustomerSelectQuery();

  const [selectedOrderInfo, setSelectedOrderInfo] = useState<IOrderSelect | undefined>();

  const selectedCustomerId = Form.useWatch('customer_id', form);
  const selectedRefundReason = Form.useWatch('refund_reason', form);
  const amount = Number(Form.useWatch('amount', form) || 0);
  const chargeType = (Form.useWatch('charge_type', form) ||
    'FIXED') as CustomerRefundChargeType;
  const chargeRate = Number(Form.useWatch('charge_rate', form) || 0);

  const selectedCustomerInfo = useMemo(() => {
    if (!selectedCustomerId || !customerSelectRes?.data) return undefined;
    return customerSelectRes.data.find(
      (c) => String(c.id) === String(selectedCustomerId),
    );
  }, [selectedCustomerId, customerSelectRes]);

  const prevCustomerIdRef = useRef<number | string | undefined>(
    defaultCustomerId,
  );

  useEffect(() => {
    if (
      prevCustomerIdRef.current !== undefined &&
      prevCustomerIdRef.current !== selectedCustomerId
    ) {
      setSelectedOrderInfo(undefined);
      form.setFieldsValue({
        order_id: undefined,
        return_id: undefined,
      });
    }
    prevCustomerIdRef.current = selectedCustomerId;
  }, [selectedCustomerId, form]);

  const chargeAmount = useMemo(() => {
    if (chargeRate <= 0) return 0;
    if (chargeType === 'PERCENTAGE') {
      return Math.round(((amount * chargeRate) / 100) * 100) / 100;
    }
    return chargeRate;
  }, [amount, chargeType, chargeRate]);

  const netAmount = useMemo(() => {
    return Math.round((amount + chargeAmount) * 100) / 100;
  }, [amount, chargeAmount]);

  const handleOrderSelect = (order: IOrderSelect) => {
    setSelectedOrderInfo(order);
    if (order.return_id) {
      form.setFieldValue('return_id', Number(order.return_id));
      form.setFieldValue('refund_reason', 'ORDER_RETURN');
    }
    if (Number(order.return_refund_amount || 0) > 0) {
      form.setFieldValue('amount', Number(order.return_refund_amount));
    } else if (Number(order.paid_amount || 0) > 0) {
      form.setFieldValue('amount', Number(order.paid_amount));
    }
  };

  const onFinish = async (values: ICreateCustomerRefund) => {
    const rawPayload: Record<string, unknown> = {
      ...values,
      customer_id: Number(values.customer_id),
      branch_id: isBranch && selectedBranchId ? selectedBranchId : values.branch_id ? Number(values.branch_id) : undefined,
      order_id: values.order_id ? Number(values.order_id) : undefined,
      invoice_id: values.order_id ? Number(values.order_id) : undefined,
      return_id: values.return_id ? Number(values.return_id) : undefined,
      account_id: Number(values.account_id),
      amount: Number(values.amount),
      charge_type: values.charge_type || 'FIXED',
      charge_rate: Number(values.charge_rate || 0),
      refund_date: values.refund_date
        ? dayjs(values.refund_date).format('YYYY-MM-DD')
        : dayjs().format('YYYY-MM-DD'),
      refund_reason: values.refund_reason || 'ORDER_CANCELLED',
      status: values.status || 'COMPLETED',
    };

    const formData = sanitizeFormData(rawPayload, { fileKeys: ['image'] });
    await createRefund(formData);
  };

  const maxReturnRefund = selectedOrderInfo?.return_id
    ? Number(selectedOrderInfo.return_refund_amount || 0)
    : 0;

  return (
    <Card size='small' className='modal-container'>
      <Form
        form={form}
        layout='vertical'
        onFinish={onFinish}
        initialValues={{
          customer_id: defaultCustomerId,
          order_id: defaultOrderId,
          return_id: defaultReturnId,
          amount: defaultAmount,
          payment_type: 'MOBILE_BANKING',
          charge_type: 'FIXED',
          charge_rate: 0,
          refund_date: dayjs(),
          refund_reason: defaultReturnId ? 'ORDER_RETURN' : 'ORDER_CANCELLED',
          status: 'COMPLETED',
        }}
      >
        <Form.Item name='return_id' hidden>
          <Input />
        </Form.Item>

        <Row gutter={[16, 0]}>
          <SelectCustomer name='customer_id' label='Customer' required lg={8} />

          {!isBranch && (
            <SelectBranch name='branch_id' label='Branch' placeholder='Select branch' lg={8} />
          )}

          <SelectOrder
            name='order_id'
            label='Invoice (Optional)'
            customer_id={selectedCustomerId}
            refundable_returns_only={selectedRefundReason === 'ORDER_RETURN'}
            onSelectOrder={handleOrderSelect}
            onChange={(val) => {
              if (!val) {
                setSelectedOrderInfo(undefined);
                form.setFieldValue('return_id', undefined);
              }
            }}
            lg={8}
          />

          {selectedCustomerInfo && (
            <Col span={24} style={{ marginBottom: 12 }}>
              <Alert
                type={
                  Number(selectedCustomerInfo.current_balance || 0) < 0
                    ? 'success'
                    : Number(selectedCustomerInfo.current_balance || 0) > 0
                      ? 'warning'
                      : 'info'
                }
                showIcon
                message={`Customer Balance: ${
                  Number(selectedCustomerInfo.current_balance || 0) < 0
                    ? `৳${Math.abs(Number(selectedCustomerInfo.current_balance)).toLocaleString('en-IN', { minimumFractionDigits: 2 })} Credit (Refundable)`
                    : Number(selectedCustomerInfo.current_balance || 0) > 0
                      ? `৳${Number(selectedCustomerInfo.current_balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })} Receivable Due`
                      : '৳0.00 Settled'
                }`}
              />
            </Col>
          )}

          {selectedOrderInfo && (
            <Col span={24} style={{ marginBottom: 12 }}>
              <Alert
                type='info'
                showIcon
                message={`Selected Invoice #${selectedOrderInfo.invoice_number || selectedOrderInfo.order_number} (${selectedOrderInfo.status})`}
                description={
                  <Row gutter={[16, 4]} style={{ marginTop: 4 }}>
                    <Col xs={12} sm={6}>
                      <Text type='secondary'>Total:</Text>{' '}
                      <Text strong>
                        ৳{Number(selectedOrderInfo.grand_total_amount || 0).toFixed(2)}
                      </Text>
                    </Col>
                    <Col xs={12} sm={6}>
                      <Text type='secondary'>Paid:</Text>{' '}
                      <Text strong>
                        ৳{Number(selectedOrderInfo.paid_amount || 0).toFixed(2)}
                      </Text>
                    </Col>
                    <Col xs={12} sm={6}>
                      <Text type='secondary'>Due:</Text>{' '}
                      <Text strong>
                        ৳{Number(selectedOrderInfo.due_amount || 0).toFixed(2)}
                      </Text>
                    </Col>
                    {maxReturnRefund > 0 && (
                      <Col xs={12} sm={6}>
                        <Text type='secondary'>Max Return Refund:</Text>{' '}
                        <Text strong style={{ color: token.colorSuccess }}>
                          ৳{maxReturnRefund.toFixed(2)}
                        </Text>
                      </Col>
                    )}
                  </Row>
                }
              />
            </Col>
          )}

          <PaymentMethodWithAccount
            form={form}
            methodName='payment_type'
            methodLabel='Payment Method'
            accountName='account_id'
            accountLabel='Refund From (Account)'
            includeExtendedMethods
            required
            methodLg={8}
            accountLg={8}
          />

          <FormInputSelect
            name='refund_reason'
            label='Refund Reason'
            required
            options={REFUND_REASON_OPTIONS}
            placeholder='Select reason'
            lg={8}
          />

          <FormInputSelect
            name='status'
            label='Refund Status'
            required
            options={REFUND_STATUS_OPTIONS}
            placeholder='Select status'
            lg={8}
          />

          <FormInputDate
            name='refund_date'
            label='Refund Date'
            required
            format='DD MMM YYYY'
            lg={8}
          />

          <FormInputNumber
            name='amount'
            label='Refund Amount'
            required
            min={0.01}
            precision={2}
            placeholder='0.00'
            rules={[
              {
                validator: async (_, val) => {
                  const num = Number(val || 0);
                  if (num <= 0) {
                    throw new Error('Refund amount must be greater than 0');
                  }
                  if (maxReturnRefund > 0 && num > maxReturnRefund) {
                    throw new Error(
                      `Cannot exceed return refundable amount (৳${maxReturnRefund.toFixed(2)})`,
                    );
                  }
                },
              },
            ]}
            lg={8}
          />

          <FormInputSelect
            name='charge_type'
            label='Fee / Charge Type'
            options={CHARGE_TYPE_OPTIONS}
            placeholder='Select charge type'
            lg={8}
          />

          <FormInputNumber
            name='charge_rate'
            label={
              chargeType === 'PERCENTAGE' ? 'Charge Rate (%)' : 'Charge Amount'
            }
            min={0}
            max={chargeType === 'PERCENTAGE' ? 100 : undefined}
            precision={2}
            placeholder='0.00'
            lg={8}
          />

          <FormInputText
            name='customer_account_details'
            label='Customer Account / Number'
            rules={[{ max: 255, message: 'Maximum 255 characters allowed' }]}
            placeholder='e.g. 017XXXXXXXX (bKash) or Bank Info'
            lg={8}
          />

          <FormInputText
            name='reference'
            label='Transaction ID / Reference'
            rules={[{ max: 150, message: 'Maximum 150 characters allowed' }]}
            placeholder='TrxID / Bank Slip Reference'
            lg={8}
          />

          <FormFileUpload
            name='image'
            label='Payment Receipt / Slip Image'
            accept='image/*'
            maxCount={1}
            span={24}
            lg={8}
          />

          <FormInputTextArea
            name='notes'
            label='Notes / Remarks'
            placeholder='Optional refund note'
            rows={2}
            xs={24}
            lg={24}
          />

          <Col span={24}>
            <Card
              size='small'
              style={{
                marginBottom: 16,
                background: token.colorFillAlter,
                borderRadius: token.borderRadiusLG,
              }}
            >
              <Row gutter={[16, 8]} align='middle'>
                <Col xs={12} sm={8}>
                  <Statistic
                    title={<Text type='secondary'>Refund Amount</Text>}
                    value={amount}
                    precision={2}
                    prefix='৳'
                    valueStyle={{ fontSize: 18 }}
                  />
                </Col>
                <Col xs={12} sm={8}>
                  <Statistic
                    title={<Text type='secondary'>Transfer Charge</Text>}
                    value={chargeAmount}
                    precision={2}
                    prefix='৳'
                    valueStyle={{ fontSize: 18, color: token.colorWarning }}
                  />
                </Col>
                <Col xs={24} sm={8}>
                  <Statistic
                    title={<Text strong>Total Company Outflow</Text>}
                    value={netAmount}
                    precision={2}
                    prefix='৳'
                    valueStyle={{
                      fontSize: 20,
                      color: token.colorError,
                      fontWeight: 700,
                    }}
                  />
                </Col>
              </Row>
            </Card>
          </Col>
        </Row>

        <Divider style={{ margin: '8px 0 16px' }} />

        <FromSubmit text='Issue Refund' loading={isLoading} />
      </Form>
    </Card>
  );
};

export default CreateCustomerRefund;
