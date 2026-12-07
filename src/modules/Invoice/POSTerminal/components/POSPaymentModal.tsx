import { CheckCircleOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Space,
  Select,
  Tooltip,
  Typography,
  message,
} from 'antd';
import { useEffect, useMemo, useState } from 'react';
import {
  PaymentMethodWithAccount,
  useGetCouponSelectQuery,
} from '../../../../common/SelectWithApi';
import {
  useCreatePOSInvoiceMutation,
  useLazyQuotePOSInvoiceQuery,
} from '../api/posTerminalEndpoints';
import type {
  IPOSCartItem,
  IPOSCompletedOrder,
  POSPaymentMethod,
} from '../types/posTerminalTypes';

interface Props {
  open: boolean;
  onClose: () => void;
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  cartItems: IPOSCartItem[];
  customerId?: number;
  branchId?: number;
  onSuccess: (order: IPOSCompletedOrder) => void;
}

const QUICK_AMOUNTS = [100, 200, 500, 1000, 2000];

const ALLOWED_POS_METHODS: POSPaymentMethod[] = [
  'CASH',
  'MOBILE_BANKING',
  'CARD',
  'BANK',
];

interface SplitPaymentRowValue {
  payment_type?: POSPaymentMethod;
  account_id?: number;
  amount?: number;
  reference?: string;
}

interface PaymentFormValues {
  tendered_amount: number;
  payment_method: POSPaymentMethod;
  account_id?: number;
  payments?: SplitPaymentRowValue[];
  customer_notes?: string;
  coupon_code?: string;
}

const POSPaymentModal = ({
  open,
  onClose,
  subtotal,
  discountAmount,
  taxAmount,
  cartItems,
  customerId,
  branchId,
  onSuccess,
}: Props) => {
  const [form] = Form.useForm<PaymentFormValues>();
  const [allowPartialPayment, setAllowPartialPayment] = useState<boolean>(false);
  const [isSplitPayment, setIsSplitPayment] = useState<boolean>(false);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [approvalPin, setApprovalPin] = useState('');
  const [pendingPaymentValues, setPendingPaymentValues] =
    useState<PaymentFormValues>();
  const [createPOSInvoice, { isLoading }] = useCreatePOSInvoiceMutation();
  const [
    quotePOSInvoice,
    {
      currentData: quoteData,
      isFetching: isQuoteLoading,
      error: quoteError,
      isUninitialized: quoteUninitialized,
      originalArgs: quoteArgs,
      reset: resetQuote,
    },
  ] = useLazyQuotePOSInvoiceQuery();
  const { data: couponData } = useGetCouponSelectQuery();
  const watchedCouponCode = Form.useWatch('coupon_code', form);
  const watchedTenderedAmount = Form.useWatch('tendered_amount', form);
  const watchedPayments = Form.useWatch('payments', form);
  const quoteRequest = useMemo(
    () => ({
      customer_id: customerId,
      branch_id: branchId,
      discount_amount: discountAmount,
      tax_amount: taxAmount,
      coupon_code: watchedCouponCode || undefined,
      items: cartItems.map((item) => ({
        product_id: item.product_id,
        variant_id: item.variant_id,
        unit_id: item.unit_id,
        unit_price: item.unit_price,
        quantity: item.quantity,
        discount_amount: item.discount_amount,
      })),
    }),
    [
      branchId,
      cartItems,
      customerId,
      discountAmount,
      taxAmount,
      watchedCouponCode,
    ],
  );
  const quote =
    quoteData?.data &&
    JSON.stringify(quoteArgs) === JSON.stringify(quoteRequest)
      ? quoteData.data
      : undefined;
  const quotedFreeItems =
    quote?.free_items.map((freeItem) => ({
      freeItem,
      sourceItem: cartItems.find(
        (item) =>
          item.product_id === freeItem.product_id &&
          item.variant_id === freeItem.variant_id &&
          item.unit_id === freeItem.unit_id,
      ),
    })) || [];
  const lineDiscountAmount = Number(
    cartItems
      .reduce(
        (total, item) =>
          total +
          Math.min(
            Number(item.discount_amount || 0),
            Number(item.unit_price) * Number(item.quantity),
          ),
        0,
      )
      .toFixed(2),
  );
  const maxGlobalDiscount = Math.max(0, subtotal - lineDiscountAmount);
  const baseGlobalDiscount = Math.min(discountAmount, maxGlobalDiscount);
  const baseCheckoutTotal = Math.max(
    0,
    subtotal + taxAmount - lineDiscountAmount - baseGlobalDiscount,
  );
  const appliedGlobalDiscount = quote
    ? Math.max(0, quote.discount_amount - lineDiscountAmount)
    : Math.min(discountAmount, maxGlobalDiscount);
  const finalDiscount = quote?.discount_amount ??
    appliedGlobalDiscount + lineDiscountAmount;
  const tenderedAmount = Number(watchedTenderedAmount ?? baseCheckoutTotal);
  const checkoutTotal = quote?.grand_total_amount ??
    Math.max(0, subtotal + taxAmount - finalDiscount);
  const splitRows = useMemo(
    () => (Array.isArray(watchedPayments) ? watchedPayments : []),
    [watchedPayments],
  );
  const splitTotalTendered = useMemo(
    () =>
      Number(
        splitRows
          .reduce((sum, row) => sum + Number(row?.amount || 0), 0)
          .toFixed(2),
      ),
    [splitRows],
  );
  const splitNonCashTotal = useMemo(
    () =>
      Number(
        splitRows
          .filter((row) => row?.payment_type && row.payment_type !== 'CASH')
          .reduce((sum, row) => sum + Number(row?.amount || 0), 0)
          .toFixed(2),
      ),
    [splitRows],
  );
  const splitNonCashExceedsTotal =
    isSplitPayment && splitNonCashTotal > Number(checkoutTotal.toFixed(2));
  const effectiveTenderedAmount = isSplitPayment
    ? splitTotalTendered
    : tenderedAmount;

  useEffect(() => {
    if (!open || !cartItems.length) return;
    void quotePOSInvoice(quoteRequest);
  }, [
    open,
    cartItems,
    quoteRequest,
    quotePOSInvoice,
  ]);

  useEffect(() => {
    if (quote && !allowPartialPayment && !isSplitPayment) {
      form.setFieldsValue({ tendered_amount: quote.grand_total_amount });
    }
  }, [allowPartialPayment, form, isSplitPayment, quote]);

  const paidAmount = allowPartialPayment
    ? Math.min(Number(effectiveTenderedAmount || 0), checkoutTotal)
    : Math.min(Number(effectiveTenderedAmount || 0), checkoutTotal);
  const dueAmount = Math.max(0, checkoutTotal - paidAmount);
  const changeAmount = Math.max(
    0,
    Number(effectiveTenderedAmount || 0) - checkoutTotal,
  );

  const handleQuickAmount = (amount: number) => {
    form.setFieldsValue({ tendered_amount: amount });
  };

  const handleToggleSplitPayment = (checked: boolean) => {
    setIsSplitPayment(checked);
    if (checked) {
      const currentMethod = form.getFieldValue('payment_method') || 'CASH';
      const currentAccountId = form.getFieldValue('account_id');
      const currentTendered = Number(form.getFieldValue('tendered_amount') || 0);
      const firstAmount =
        currentTendered > 0 && currentTendered < checkoutTotal
          ? Number(currentTendered.toFixed(2))
          : Number((checkoutTotal / 2).toFixed(2));
      const secondAmount = Number(
        Math.max(0, checkoutTotal - firstAmount).toFixed(2),
      );
      form.setFieldValue('payments', [
        {
          payment_type: currentMethod,
          account_id: currentAccountId,
          amount: firstAmount,
          reference: '',
        },
        {
          payment_type: currentMethod === 'MOBILE_BANKING' ? 'CASH' : 'MOBILE_BANKING',
          account_id: undefined,
          amount: secondAmount,
          reference: '',
        },
      ]);
    } else {
      form.setFieldValue('payments', undefined);
      if (!allowPartialPayment) {
        form.setFieldValue('tendered_amount', checkoutTotal);
      }
    }
  };

  const handleFillRemaining = (rowIndex: number) => {
    const otherTotal = splitRows.reduce((sum, row, idx) => {
      if (idx === rowIndex) return sum;
      return sum + Number(row?.amount || 0);
    }, 0);
    const remaining = Number(Math.max(0, checkoutTotal - otherTotal).toFixed(2));
    form.setFieldValue(['payments', rowIndex, 'amount'], remaining);
  };

  const resetCheckout = () => {
    resetQuote();
    setApprovalOpen(false);
    setApprovalPin('');
    setPendingPaymentValues(undefined);
    setAllowPartialPayment(false);
    setIsSplitPayment(false);
    form.resetFields();
    form.setFieldsValue({
      tendered_amount: baseCheckoutTotal,
      payment_method: 'CASH',
      customer_notes: '',
      account_id: undefined,
      payments: undefined,
      coupon_code: undefined,
    });
  };

  const handleClose = () => {
    resetCheckout();
    onClose();
  };

  const submitSale = async (
    values: PaymentFormValues,
    managerPin?: string,
  ): Promise<boolean> => {
    if (!quote || quoteUninitialized || isQuoteLoading || quoteError) return false;
    if (!cartItems.length) {
      message.error('Cart is empty');
      return false;
    }

    if (isSplitPayment) {
      const rows = (values.payments || []).filter(
        (row) => row.payment_type && row.account_id && Number(row.amount || 0) > 0,
      );
      if (rows.length === 0) {
        message.error('Add at least one valid payment method and amount');
        return false;
      }

      const totalSplit = Number(
        rows.reduce((sum, row) => sum + Number(row.amount || 0), 0).toFixed(2),
      );
      const nonCash = Number(
        rows
          .filter((row) => row.payment_type !== 'CASH')
          .reduce((sum, row) => sum + Number(row.amount || 0), 0)
          .toFixed(2),
      );

      if (nonCash > Number(checkoutTotal.toFixed(2))) {
        message.error('Non-cash payments cannot exceed the total payable amount');
        return false;
      }

      if (!allowPartialPayment && totalSplit < Number(checkoutTotal.toFixed(2))) {
        message.error('Total split payment cannot be less than total payable amount');
        return false;
      }

      const uniqueMethods = Array.from(
        new Set(rows.map((row) => row.payment_type as POSPaymentMethod)),
      );
      const resolvedPaid = allowPartialPayment
        ? Math.min(totalSplit, checkoutTotal)
        : checkoutTotal;

      try {
        const res = await createPOSInvoice({
          customer_id: customerId,
          branch_id: branchId,
          payment_method: uniqueMethods.length > 1 ? 'SPLIT' : uniqueMethods[0],
          payments: rows.map((row) => ({
            payment_type: row.payment_type as POSPaymentMethod,
            account_id: Number(row.account_id),
            amount: Number(Number(row.amount).toFixed(2)),
            reference: row.reference?.trim() || undefined,
          })),
          subtotal_amount: subtotal,
          discount_amount: discountAmount,
          coupon_code: quote?.coupon_code,
          coupon_approval_pin: managerPin,
          tax_amount: taxAmount,
          tendered_amount: totalSplit,
          paid_amount: resolvedPaid,
          customer_notes: values.customer_notes,
          items: cartItems.map((item) => ({
            product_id: item.product_id,
            variant_id: item.variant_id,
            unit_id: item.unit_id,
            product_title: item.product_title,
            variant_name: item.variant_name,
            sku: item.sku,
            unit_price: item.unit_price,
            purchase_price: item.purchase_price,
            quantity: item.quantity,
            discount_amount: item.discount_amount,
            tax_amount: item.tax_amount,
          })),
        }).unwrap();

        if (res.success && res.data) {
          resetCheckout();
          onSuccess(res.data);
          return true;
        }
        return false;
      } catch {
        return false;
      }
    }

    const payloadTendered = Number(values.tendered_amount ?? checkoutTotal);
    if (!allowPartialPayment && payloadTendered < checkoutTotal) {
      message.error('Tendered amount cannot be less than total payable amount');
      return false;
    }

    const resolvedPaid = allowPartialPayment
      ? Math.min(payloadTendered, checkoutTotal)
      : checkoutTotal;

    try {
      const res = await createPOSInvoice({
        customer_id: customerId,
        branch_id: branchId,
        account_id: values.account_id ? Number(values.account_id) : undefined,
        payment_method: values.payment_method,
        payment_type: values.payment_method,
        subtotal_amount: subtotal,
        discount_amount: discountAmount,
        coupon_code: quote?.coupon_code,
        coupon_approval_pin: managerPin,
        tax_amount: taxAmount,
        tendered_amount: payloadTendered,
        paid_amount: resolvedPaid,
        customer_notes: values.customer_notes,
        items: cartItems.map((item) => ({
          product_id: item.product_id,
          variant_id: item.variant_id,
          unit_id: item.unit_id,
          product_title: item.product_title,
          variant_name: item.variant_name,
          sku: item.sku,
          unit_price: item.unit_price,
          purchase_price: item.purchase_price,
          quantity: item.quantity,
          discount_amount: item.discount_amount,
          tax_amount: item.tax_amount,
        })),
      }).unwrap();

      if (res.success && res.data) {
        resetCheckout();
        onSuccess(res.data);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  const handleFinish = async (values: PaymentFormValues) => {
    if (!quote || quoteUninitialized || isQuoteLoading || quoteError) return;
    const appliedCoupon = couponData?.data?.find(
      (coupon) => coupon.code === quote?.coupon_code,
    );
    if (appliedCoupon?.requires_manager_approval) {
      setPendingPaymentValues(values);
      setApprovalPin('');
      setApprovalOpen(true);
      return;
    }
    await submitSale(values);
  };

  const handleManagerApproval = async () => {
    if (!pendingPaymentValues || !/^\d{6}$/.test(approvalPin)) return;
    const succeeded = await submitSale(pendingPaymentValues, approvalPin);
    if (succeeded) {
      setApprovalOpen(false);
      setPendingPaymentValues(undefined);
      setApprovalPin('');
    }
  };

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      footer={null}
      width={isSplitPayment ? 820 : 700}
      centered
      title='Payment & Checkout'
      destroyOnClose
    >
      <Form
        form={form}
        layout='vertical'
        preserve={false}
        onFinish={handleFinish}
        initialValues={{
          tendered_amount: checkoutTotal,
          payment_method: 'CASH',
        }}
      >
        <Card
          size='small'
          style={{
            background: '#f6ffed',
            borderColor: '#b7eb8f',
            marginBottom: 16,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 13, color: '#389e0d', fontWeight: 500 }}>
            Total Payable Amount
          </div>
          <Typography.Title level={2} style={{ margin: '4px 0 0 0', color: '#237804' }}>
            ৳{checkoutTotal.toLocaleString()}
          </Typography.Title>
        </Card>

        <Row gutter={16}>
          <Col span={14}>
            <Form.Item
              name='coupon_code'
              label='Coupon Code'
              rules={[
                {
                  validator: () =>
                    !watchedCouponCode ||
                    (quote &&
                      (quote.coupon_code ||
                        quote.campaign_discount_amount > 0))
                      ? Promise.resolve()
                      : Promise.reject(
                          new Error(
                            'This coupon is not eligible for this sale',
                          ),
                        ),
                },
              ]}
              extra={
                watchedCouponCode &&
                quote &&
                !quote.coupon_code &&
                quote.campaign_discount_amount > 0
                        ? 'A higher-value campaign was applied instead of this coupon.'
                        : undefined
              }
            >
              <Select
                allowClear
                placeholder='Select coupon'
                options={
                  couponData?.data?.map((coupon) => ({
                    value: coupon.code,
                    label: `${coupon.code} (${coupon.discount_type === 'PERCENTAGE' ? `${coupon.discount_value}%` : `BDT ${coupon.discount_value}`})${coupon.requires_manager_approval ? ' - Manager approval' : ''}`,
                  })) || []
                }
              />
            </Form.Item>
            <div
              style={{
                marginBottom: 12,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 16,
                alignItems: 'center',
              }}
            >
              <Tooltip
                title={
                  !customerId
                    ? 'Select a registered customer to enable partial/due payment'
                    : undefined
                }
              >
                <Checkbox
                  checked={allowPartialPayment}
                  disabled={!customerId}
                  onChange={(e) => setAllowPartialPayment(e.target.checked)}
                >
                  Allow Partial / Due Payment
                </Checkbox>
              </Tooltip>
              <Checkbox
                checked={isSplitPayment}
                onChange={(e) => handleToggleSplitPayment(e.target.checked)}
              >
                Split Payment
              </Checkbox>
            </div>

            {!isSplitPayment ? (
              <>
                <PaymentMethodWithAccount
                  form={form}
                  methodName='payment_method'
                  methodLabel='Payment Method'
                  accountName='account_id'
                  accountLabel='Deposit Account'
                  includeExtendedMethods
                  allowedMethods={ALLOWED_POS_METHODS}
                  required
                  xs={24}
                  md={24}
                  lg={24}
                />

                <Form.Item
                  name='tendered_amount'
                  label='Tendered Amount (Amount Received)'
                  rules={[{ required: true, message: 'Please enter received amount' }]}
                >
                  <InputNumber
                    style={{ width: '100%', fontSize: 16 }}
                    size='large'
                    min={0}
                    precision={2}
                    prefix='৳'
                  />
                </Form.Item>

                <div style={{ marginBottom: 16 }}>
                  <div style={{ fontSize: 12, color: '#666', marginBottom: 6 }}>
                    Quick Cash Buttons:
                  </div>
                  <Space wrap size='small'>
                    <Button size='small' onClick={() => handleQuickAmount(checkoutTotal)}>
                      Exact (৳{checkoutTotal})
                    </Button>
                    {QUICK_AMOUNTS.map((amt) => (
                      <Button
                        key={amt}
                        size='small'
                        onClick={() => handleQuickAmount(amt)}
                      >
                        ৳{amt}
                      </Button>
                    ))}
                  </Space>
                </div>
              </>
            ) : (
              <div style={{ marginBottom: 16 }}>
                {splitNonCashExceedsTotal && (
                  <Alert
                    type='error'
                    showIcon
                    message='Non-cash payments cannot exceed the total payable amount.'
                    style={{ marginBottom: 12 }}
                  />
                )}
                <Form.List name='payments'>
                  {(fields, { add, remove }) => (
                    <Space direction='vertical' size={10} style={{ width: '100%' }}>
                      {fields.map((field, index) => {
                        const rowMethod = splitRows[index]?.payment_type;
                        return (
                          <Card
                            key={field.key}
                            size='small'
                            title={`Payment #${index + 1}`}
                            extra={
                              fields.length > 1 ? (
                                <Button
                                  type='text'
                                  danger
                                  size='small'
                                  icon={<DeleteOutlined />}
                                  onClick={() => remove(field.name)}
                                >
                                  Remove
                                </Button>
                              ) : null
                            }
                            style={{ background: '#fafafa' }}
                          >
                            <Row gutter={12}>
                              <PaymentMethodWithAccount
                                form={form}
                                formPathPrefix={['payments']}
                                methodName={[field.name, 'payment_type']}
                                methodLabel='Method'
                                accountName={[field.name, 'account_id']}
                                accountLabel='Deposit Account'
                                includeExtendedMethods
                                allowedMethods={ALLOWED_POS_METHODS}
                                required
                                xs={24}
                                sm={12}
                                md={12}
                                lg={12}
                              />
                            </Row>
                            <Row gutter={12}>
                              <Col xs={24} sm={rowMethod && rowMethod !== 'CASH' ? 12 : 24}>
                                <Form.Item
                                  name={[field.name, 'amount']}
                                  label={
                                    <Space size={8}>
                                      <span>Amount</span>
                                      <Button
                                        type='link'
                                        size='small'
                                        style={{ padding: 0, height: 'auto' }}
                                        onClick={() => handleFillRemaining(index)}
                                      >
                                        Fill Remaining
                                      </Button>
                                    </Space>
                                  }
                                  rules={[
                                    { required: true, message: 'Enter amount' },
                                    {
                                      type: 'number',
                                      min: 0.01,
                                      message: 'Amount must be greater than 0',
                                    },
                                  ]}
                                  style={{ marginBottom: 0 }}
                                >
                                  <InputNumber
                                    style={{ width: '100%' }}
                                    min={0.01}
                                    precision={2}
                                    prefix='৳'
                                  />
                                </Form.Item>
                              </Col>
                              {rowMethod && rowMethod !== 'CASH' && (
                                <Col xs={24} sm={12}>
                                  <Form.Item
                                    name={[field.name, 'reference']}
                                    label='Reference / TrxID'
                                    style={{ marginBottom: 0 }}
                                  >
                                    <Input
                                      maxLength={150}
                                      placeholder='TrxID / Card ref (optional)'
                                    />
                                  </Form.Item>
                                </Col>
                              )}
                            </Row>
                          </Card>
                        );
                      })}
                      <Button
                        type='dashed'
                        block
                        icon={<PlusOutlined />}
                        onClick={() =>
                          add({
                            payment_type: 'CASH',
                            account_id: undefined,
                            amount: Number(
                              Math.max(0, checkoutTotal - splitTotalTendered).toFixed(2),
                            ),
                            reference: '',
                          })
                        }
                      >
                        Add Payment Method
                      </Button>
                    </Space>
                  )}
                </Form.List>
              </div>
            )}

            <Form.Item name='customer_notes' label='Notes / Reference'>
              <Input.TextArea
                rows={2}
                placeholder='Optional notes or transaction ID'
              />
            </Form.Item>
          </Col>

          <Col span={10}>
            <Card
              size='small'
              style={{
                background: '#fafafa',
                borderColor: '#e8e8e8',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <Typography.Title level={5} style={{ marginTop: 0 }}>
                  Billing Breakdown
                </Typography.Title>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ color: '#666' }}>Subtotal:</span>
                  <strong>
                    ৳{Number(quote?.subtotal_amount ?? subtotal).toLocaleString()}
                  </strong>
                </div>
                {quotedFreeItems.map(({ freeItem, sourceItem }, index) => (
                  <div
                    key={`${freeItem.product_id}-${freeItem.variant_id || 0}-${freeItem.unit_id || 0}-${index}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                      color: '#389e0d',
                    }}
                  >
                    <span>
                      {sourceItem?.product_title || 'Free item'}
                      {sourceItem?.unit_name ? ` (${sourceItem.unit_name})` : ''}
                    </span>
                    <strong>
                      {freeItem.quantity} free
                    </strong>
                  </div>
                ))}
                {finalDiscount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: '#cf1322' }}>
                    <span>Discount:</span>
                    <strong>-৳{finalDiscount.toLocaleString()}</strong>
                  </div>
                )}
                {quote?.promotion_name && (
                  <div style={{ marginBottom: 8, color: '#389e0d' }}>
                    Campaign applied: <strong>{quote.promotion_name}</strong>
                  </div>
                )}
                {quote?.coupon_code && (
                  <div style={{ marginBottom: 8, color: '#0958d9' }}>
                    Coupon applied: <strong>{quote.coupon_code}</strong>
                  </div>
                )}
                {taxAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span style={{ color: '#666' }}>VAT / Tax:</span>
                    <strong>+৳{taxAmount.toLocaleString()}</strong>
                  </div>
                )}
                <Divider style={{ margin: '8px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 15 }}>
                  <span>Grand Total:</span>
                  <strong style={{ color: '#0958d9' }}>৳{checkoutTotal.toLocaleString()}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ color: '#666' }}>Tendered:</span>
                  <strong>৳{Number(effectiveTenderedAmount || 0).toLocaleString()}</strong>
                </div>
                {isSplitPayment && splitRows.length > 0 && (
                  <div
                    style={{
                      marginBottom: 8,
                      padding: '6px 8px',
                      background: '#fff',
                      border: '1px solid #f0f0f0',
                      borderRadius: 4,
                      fontSize: 12,
                    }}
                  >
                    {splitRows.map((row, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          color: '#555',
                        }}
                      >
                        <span>{row?.payment_type || 'METHOD'}:</span>
                        <span>৳{Number(row?.amount || 0).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                )}
                {dueAmount > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, color: '#cf1322' }}>
                    <span>Due Amount:</span>
                    <strong>৳{dueAmount.toFixed(2)}</strong>
                  </div>
                )}

                <Card
                  size='small'
                  style={{
                    background: changeAmount > 0 ? '#e6f7ff' : '#f5f5f5',
                    borderColor: changeAmount > 0 ? '#91d5ff' : '#d9d9d9',
                    marginTop: 12,
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: 11, color: '#0958d9', fontWeight: 500 }}>
                    Change Return to Customer
                  </div>
                  <Typography.Title level={3} style={{ margin: '2px 0 0 0', color: '#0958d9' }}>
                    ৳{changeAmount.toFixed(2)}
                  </Typography.Title>
                </Card>
              </div>

              <div style={{ marginTop: 24 }}>
                <Button
                  type='primary'
                  htmlType='submit'
                  size='large'
                  block
                  loading={isLoading}
                  disabled={
                    quoteUninitialized ||
                    isQuoteLoading ||
                    Boolean(quoteError) ||
                    !quote ||
                    splitNonCashExceedsTotal
                  }
                  icon={<CheckCircleOutlined />}
                  style={{
                    background: '#52c41a',
                    borderColor: '#52c41a',
                    height: 48,
                    fontSize: 16,
                    fontWeight: 600,
                  }}
                >
                  Complete Sale
                </Button>
              </div>
            </Card>
          </Col>
        </Row>
      </Form>
      <Modal
        title='Manager Coupon Approval'
        open={approvalOpen}
        okText='Approve and Complete Sale'
        cancelText='Cancel'
        confirmLoading={isLoading}
        okButtonProps={{ disabled: !/^\d{6}$/.test(approvalPin) }}
        onCancel={() => {
          setApprovalOpen(false);
          setPendingPaymentValues(undefined);
          setApprovalPin('');
        }}
        onOk={() => void handleManagerApproval()}
      >
        <div>
          <Typography.Text strong>Manager Approval PIN</Typography.Text>
          <Input.Password
            autoComplete='one-time-code'
            inputMode='numeric'
            maxLength={6}
            value={approvalPin}
            onChange={(event) =>
              setApprovalPin(event.target.value.replace(/\D/g, '').slice(0, 6))
            }
            placeholder='Enter the 6-digit manager PIN'
          />
        </div>
      </Modal>
    </Modal>
  );
};

export default POSPaymentModal;
