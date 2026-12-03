import {
  Button,
  Card,
  Col,
  Divider,
  Form,
  InputNumber,
  Row,
  Segmented,
  Space,
  Statistic,
  Switch,
  Table,
  Typography,
  theme,
} from 'antd';
import type { TableColumnsType } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useAppSelector } from '../../../../app/hooks/hooks';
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
import { useGetOrderSelectQuery } from '../../../../common/SelectWithApi/SelectEndpoints';
import { sanitizeFormData } from '../../../../common/utils/sanitizeFormData';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { useCreateMoneyReceiptMutation } from '../api/moneyReceiptEndpoints';
import type {
  ICreateMoneyReceipt,
  MoneyReceiptChargeType,
  MoneyReceiptMode,
} from '../types/moneyReceiptTypes';
import dayjs from 'dayjs';

const { Text } = Typography;

const CHARGE_TYPE_OPTIONS = [
  { label: 'Fixed', value: 'FIXED' },
  { label: 'Percentage (%)', value: 'PERCENTAGE' },
];

const MODE_OPTIONS = [
  { label: 'Single Invoice', value: 'INVOICE' },
  { label: 'Multi-Invoice', value: 'MULTI_INVOICE' },
  { label: 'Customer Advance', value: 'ADVANCE' },
];

type Props = {
  defaultOrderId?: number | string;
  defaultDueAmount?: number;
};

interface ICreateMoneyReceiptFormValues extends ICreateMoneyReceipt {
  is_pending_clearance?: boolean;
}

const CreateMoneyReceipt = ({ defaultOrderId, defaultDueAmount }: Props) => {
  const { token } = theme.useToken();
  const [form] = Form.useForm<ICreateMoneyReceiptFormValues>();
  const { isBranch, selectedBranchId } = useActiveLocation();
  const [createReceipt, { isLoading }] = useCreateMoneyReceiptMutation();
  const isModalOpen = useAppSelector((state) => state.modal.open);

  const [receiptMode, setReceiptMode] = useState<MoneyReceiptMode>('INVOICE');
  const [selectedOrderInfo, setSelectedOrderInfo] = useState<
    IOrderSelect | undefined
  >();
  const [allocationMap, setAllocationMap] = useState<Record<number, number>>(
    {},
  );

  const selectedCustomerId = Form.useWatch('customer_id', form);
  const selectedPaymentType = Form.useWatch('payment_type', form);
  const selectedChequeDate = Form.useWatch('cheque_date', form);
  const isPendingClearance = Form.useWatch('is_pending_clearance', form);
  const enteredAmount = Number(Form.useWatch('amount', form) || 0);
  const chargeType = (Form.useWatch('charge_type', form) ||
    'FIXED') as MoneyReceiptChargeType;
  const chargeRate = Number(Form.useWatch('charge_rate', form) || 0);

  const { data: customerInvoicesRes, isFetching: loadingCustomerInvoices } =
    useGetOrderSelectQuery(
      {
        unpaid_only: true,
        customer_id: selectedCustomerId,
      },
      {
        skip: receiptMode !== 'MULTI_INVOICE' || !selectedCustomerId,
      },
    );

  const customerUnpaidInvoices = useMemo(
    () => customerInvoicesRes?.data || [],
    [customerInvoicesRes],
  );

  useEffect(() => {
    if (!isModalOpen) {
      form.resetFields();
      setSelectedOrderInfo(undefined);
      setAllocationMap({});
      setReceiptMode('INVOICE');
    }
  }, [isModalOpen, form]);

  useEffect(() => {
    if (
      selectedPaymentType === 'CHEQUE' &&
      selectedChequeDate &&
      dayjs(selectedChequeDate).isAfter(dayjs(), 'day')
    ) {
      form.setFieldValue('is_pending_clearance', true);
    }
  }, [selectedPaymentType, selectedChequeDate, form]);

  const chargeAmount = useMemo(() => {
    if (chargeRate <= 0 || enteredAmount <= 0) return 0;
    if (chargeType === 'PERCENTAGE') {
      return Math.round(((enteredAmount * chargeRate) / 100) * 100) / 100;
    }
    return Math.round(chargeRate * 100) / 100;
  }, [enteredAmount, chargeType, chargeRate]);

  const netAmount = useMemo(() => {
    return Math.max(0, Math.round((enteredAmount - chargeAmount) * 100) / 100);
  }, [enteredAmount, chargeAmount]);

  const dueAmount = useMemo(() => {
    if (receiptMode !== 'INVOICE') return undefined;
    if (defaultDueAmount !== undefined) return defaultDueAmount;
    if (selectedOrderInfo?.due_amount !== undefined) {
      return Number(selectedOrderInfo.due_amount);
    }
    return undefined;
  }, [receiptMode, defaultDueAmount, selectedOrderInfo]);

  const totalAllocated = useMemo(() => {
    return (
      Math.round(
        Object.values(allocationMap).reduce((sum, val) => sum + (val || 0), 0) *
          100,
      ) / 100
    );
  }, [allocationMap]);

  const totalCustomerDue = useMemo(() => {
    return (
      Math.round(
        customerUnpaidInvoices.reduce(
          (sum, inv) => sum + Number(inv.due_amount || 0),
          0,
        ) * 100,
      ) / 100
    );
  }, [customerUnpaidInvoices]);

  const handleModeChange = (nextMode: MoneyReceiptMode) => {
    setReceiptMode(nextMode);
    setSelectedOrderInfo(undefined);
    setAllocationMap({});
    form.setFieldsValue({
      order_id: undefined,
      customer_id: undefined,
      amount: undefined,
    });
  };

  const handleOrderSelect = (order: IOrderSelect) => {
    setSelectedOrderInfo(order);
    if (Number(order.due_amount) > 0) {
      form.setFieldValue('amount', Number(order.due_amount));
    }
  };

  const handleAllocationChange = (invoiceId: number, value: number | null) => {
    const nextVal = Math.max(0, Math.round(Number(value || 0) * 100) / 100);
    setAllocationMap((prev) => {
      const updated = { ...prev };
      if (nextVal <= 0) {
        delete updated[invoiceId];
      } else {
        updated[invoiceId] = nextVal;
      }
      const nextSum =
        Math.round(
          Object.values(updated).reduce((s, v) => s + v, 0) * 100,
        ) / 100;
      form.setFieldValue('amount', nextSum > 0 ? nextSum : undefined);
      return updated;
    });
  };

  const handleAutoAllocateFifo = () => {
    let remaining = Number(form.getFieldValue('amount') || 0);
    if (remaining <= 0) {
      remaining = totalCustomerDue;
    }
    const sorted = [...customerUnpaidInvoices].sort(
      (a, b) => Number(a.id) - Number(b.id),
    );
    const nextMap: Record<number, number> = {};
    let allocatedTotal = 0;

    for (const inv of sorted) {
      if (remaining <= 0) break;
      const invDue = Number(inv.due_amount || 0);
      if (invDue <= 0) continue;
      const alloc = Math.min(remaining, invDue);
      const rounded = Math.round(alloc * 100) / 100;
      nextMap[Number(inv.id)] = rounded;
      allocatedTotal = Math.round((allocatedTotal + rounded) * 100) / 100;
      remaining = Math.round((remaining - rounded) * 100) / 100;
    }

    setAllocationMap(nextMap);
    form.setFieldValue('amount', allocatedTotal > 0 ? allocatedTotal : undefined);
  };

  const allocationColumns: TableColumnsType<IOrderSelect> = [
    {
      title: 'Invoice #',
      dataIndex: 'invoice_number',
      key: 'invoice_number',
      render: (val: string, rec) => (
        <Text strong>{val || rec.order_number}</Text>
      ),
    },
    {
      title: 'Total',
      dataIndex: 'grand_total_amount',
      key: 'grand_total_amount',
      align: 'right',
      render: (val: number) => `৳${Number(val || 0).toLocaleString()}`,
    },
    {
      title: 'Due Balance',
      dataIndex: 'due_amount',
      key: 'due_amount',
      align: 'right',
      render: (val: number) => (
        <Text type='danger'>৳{Number(val || 0).toLocaleString()}</Text>
      ),
    },
    {
      title: 'Allocate Amount',
      key: 'allocate',
      width: 160,
      render: (_, rec) => (
        <InputNumber
          size='small'
          min={0}
          max={Number(rec.due_amount || 0)}
          precision={2}
          style={{ width: '100%' }}
          value={allocationMap[Number(rec.id)] ?? 0}
          onChange={(val) => handleAllocationChange(Number(rec.id), val)}
        />
      ),
    },
  ];

  const onFinish = async (values: ICreateMoneyReceiptFormValues) => {
    const allocationsList = Object.entries(allocationMap)
      .filter(([, amt]) => amt > 0)
      .map(([invoiceId, amt]) => ({
        invoice_id: Number(invoiceId),
        amount: amt,
      }));

    const rawPayload: Record<string, unknown> = {
      ...values,
      receipt_mode: receiptMode,
      order_id:
        receiptMode === 'INVOICE' && values.order_id
          ? Number(values.order_id)
          : undefined,
      invoice_id:
        receiptMode === 'INVOICE' && values.order_id
          ? Number(values.order_id)
          : undefined,
      customer_id:
        receiptMode !== 'INVOICE' && values.customer_id
          ? Number(values.customer_id)
          : undefined,
      branch_id:
        isBranch && selectedBranchId
          ? selectedBranchId
          : values.branch_id
            ? Number(values.branch_id)
            : undefined,
      account_id: Number(values.account_id),
      amount: Number(values.amount),
      charge_type: values.charge_type || 'FIXED',
      charge_rate: Number(values.charge_rate || 0),
      payment_date: values.payment_date
        ? dayjs(values.payment_date).format('YYYY-MM-DD')
        : dayjs().format('YYYY-MM-DD'),
      status:
        values.payment_type === 'CHEQUE' && values.is_pending_clearance
          ? 'PENDING_CLEARANCE'
          : 'CLEARED',
      cheque_date:
        values.payment_type === 'CHEQUE' && values.cheque_date
          ? dayjs(values.cheque_date).format('YYYY-MM-DD')
          : undefined,
      allocations:
        receiptMode === 'MULTI_INVOICE' && allocationsList.length > 0
          ? JSON.stringify(allocationsList)
          : undefined,
    };

    delete rawPayload.is_pending_clearance;

    const formData = sanitizeFormData(rawPayload, { fileKeys: ['image'] });
    await createReceipt(formData);
  };

  return (
    <Card size='small' className='modal-container'>
      <Form
        form={form}
        layout='vertical'
        onFinish={onFinish}
        initialValues={{
          order_id: defaultOrderId,
          amount: defaultDueAmount,
          payment_type: 'CASH',
          charge_type: 'FIXED',
          charge_rate: 0,
          payment_date: dayjs(),
          is_pending_clearance: false,
        }}
      >
        {!defaultOrderId && (
          <div style={{ marginBottom: 16 }}>
            <Segmented
              block
              options={MODE_OPTIONS}
              value={receiptMode}
              onChange={(val) => handleModeChange(val as MoneyReceiptMode)}
            />
          </div>
        )}

        <Row gutter={[16, 0]}>
          {receiptMode === 'INVOICE' ? (
            <SelectOrder
              name='order_id'
              label='Invoice'
              required
              unpaid_only
              disabled={!!defaultOrderId}
              onSelectOrder={handleOrderSelect}
              lg={8}
            />
          ) : (
            <SelectCustomer
              name='customer_id'
              label='Customer'
              required
              onChange={() => {
                setAllocationMap({});
                form.setFieldValue('amount', undefined);
              }}
              lg={8}
            />
          )}

          {!isBranch && (
            <SelectBranch
              name='branch_id'
              label='Branch'
              placeholder='Select branch'
              lg={8}
            />
          )}

          <PaymentMethodWithAccount
            form={form}
            methodName='payment_type'
            methodLabel='Payment Method'
            accountName='account_id'
            accountLabel='Deposit Account'
            includeExtendedMethods
            required
            methodLg={8}
            accountLg={8}
          />

          <FormInputNumber
            name='amount'
            label={
              dueAmount !== undefined
                ? `Received Amount (Due: ৳${dueAmount.toLocaleString()})`
                : receiptMode === 'MULTI_INVOICE' && selectedCustomerId
                  ? `Received Amount (Total Due: ৳${totalCustomerDue.toLocaleString()})`
                  : 'Received Amount'
            }
            required
            min={0.01}
            max={dueAmount !== undefined ? dueAmount : undefined}
            precision={2}
            placeholder='0.00'
            rules={[
              {
                validator: async (_, value) => {
                  const num = Number(value);
                  if (!Number.isFinite(num) || num <= 0) {
                    return Promise.reject(
                      new Error('Amount must be greater than zero'),
                    );
                  }
                  if (dueAmount !== undefined && num > dueAmount) {
                    return Promise.reject(
                      new Error(`Amount cannot exceed due (৳${dueAmount})`),
                    );
                  }
                  if (
                    receiptMode === 'MULTI_INVOICE' &&
                    totalAllocated > 0 &&
                    Math.abs(num - totalAllocated) > 0.009
                  ) {
                    return Promise.reject(
                      new Error(
                        `Amount must match allocated total (৳${totalAllocated})`,
                      ),
                    );
                  }
                  return Promise.resolve();
                },
              },
            ]}
            lg={8}
          />

          <FormInputDate
            name='payment_date'
            label='Receipt Date'
            required
            placeholder='Select receipt date'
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
              chargeType === 'PERCENTAGE'
                ? 'Gateway / Charge Rate (%)'
                : 'Gateway / Charge Amount'
            }
            min={0}
            max={chargeType === 'PERCENTAGE' ? 100 : undefined}
            precision={2}
            placeholder='0.00'
            rules={[
              {
                validator: async (_, value) => {
                  const rate = Number(value || 0);
                  if (rate < 0) {
                    return Promise.reject(
                      new Error('Charge rate cannot be negative'),
                    );
                  }
                  if (chargeType === 'PERCENTAGE' && rate > 100) {
                    return Promise.reject(
                      new Error('Percentage fee cannot exceed 100%'),
                    );
                  }
                  if (enteredAmount > 0 && chargeAmount >= enteredAmount) {
                    return Promise.reject(
                      new Error(
                        'Net deposited amount must be greater than zero after fee',
                      ),
                    );
                  }
                  return Promise.resolve();
                },
              },
            ]}
            lg={8}
          />

          <FormInputText
            name='reference'
            label='Transaction ID / Reference'
            placeholder='TrxID / Bank Slip Reference'
            rules={[
              {
                max: 150,
                message: 'Reference cannot exceed 150 characters',
              },
            ]}
            lg={8}
          />

          <FormFileUpload
            name='image'
            label='Receipt / Slip Attachment'
            accept='image/*'
            maxCount={1}
            span={24}
            lg={8}
          />

          {selectedPaymentType === 'CHEQUE' && (
            <>
              <FormInputText
                name='cheque_number'
                label='Cheque Number'
                placeholder='Enter cheque number'
                required={Boolean(isPendingClearance)}
                rules={[
                  {
                    max: 100,
                    message: 'Cheque number cannot exceed 100 characters',
                  },
                ]}
                lg={6}
              />
              <FormInputText
                name='cheque_bank_name'
                label='Cheque Bank Name'
                placeholder='Issuing bank name'
                rules={[
                  {
                    max: 150,
                    message: 'Bank name cannot exceed 150 characters',
                  },
                ]}
                lg={6}
              />
              <FormInputDate
                name='cheque_date'
                label='Cheque / PDC Date'
                placeholder='Select cheque date'
                lg={6}
              />
              <Col xs={24} lg={6}>
                <Form.Item
                  name='is_pending_clearance'
                  label='Pending Clearance (PDC)'
                  valuePropName='checked'
                >
                  <Switch
                    checkedChildren='PENDING'
                    unCheckedChildren='CLEARED'
                  />
                </Form.Item>
              </Col>
            </>
          )}

          {receiptMode === 'MULTI_INVOICE' && selectedCustomerId && (
            <Col span={24} style={{ marginBottom: 12 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 8,
                }}
              >
                <Text strong>
                  Unpaid Invoices Allocation (Allocated: ৳
                  {totalAllocated.toLocaleString()})
                </Text>
                <Space>
                  <Button
                    size='small'
                    type='dashed'
                    onClick={handleAutoAllocateFifo}
                    disabled={!customerUnpaidInvoices.length}
                  >
                    Auto-Allocate (FIFO)
                  </Button>
                </Space>
              </div>
              <Table<IOrderSelect>
                size='small'
                bordered
                loading={loadingCustomerInvoices}
                rowKey='id'
                pagination={false}
                scroll={{ y: 200 }}
                dataSource={customerUnpaidInvoices}
                columns={allocationColumns}
              />
            </Col>
          )}

          <FormInputTextArea
            name='notes'
            label='Notes / Remarks'
            placeholder='Optional receipt note'
            rows={2}
            xs={24}
            lg={24}
          />

          <Col span={24}>
            <div
              style={{
                background: token.colorFillAlter,
                border: `1px solid ${token.colorBorderSecondary}`,
                borderRadius: token.borderRadiusLG,
                padding: '12px 16px',
                marginBottom: 8,
              }}
            >
              <Row gutter={[16, 8]} align='middle'>
                <Col span={8}>
                  <Statistic
                    title='Received Amount'
                    value={enteredAmount}
                    prefix='৳'
                    valueStyle={{ fontSize: 16, color: token.colorPrimary }}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title='Gateway / Service Fee'
                    value={chargeAmount}
                    prefix='-৳'
                    valueStyle={{
                      fontSize: 16,
                      color:
                        chargeAmount > 0
                          ? token.colorError
                          : token.colorTextSecondary,
                    }}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title='Net Deposited'
                    value={netAmount}
                    prefix='৳'
                    valueStyle={{
                      fontSize: 16,
                      fontWeight: 700,
                      color: token.colorSuccess,
                    }}
                  />
                </Col>
              </Row>
            </div>
          </Col>
        </Row>

        <Divider style={{ margin: '12px 0 16px' }} />

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <FromSubmit text='Save Money Receipt' loading={isLoading} />
        </div>
      </Form>
    </Card>
  );
};

export default CreateMoneyReceipt;
