import {
  Alert,
  Card,
  Checkbox,
  Col,
  Divider,
  Empty,
  Form,
  Input,
  InputNumber,
  Row,
  Select,
  Spin,
  Statistic,
  Table,
  Tag,
  Typography,
  theme,
} from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormInputDate,
  FormInputSelect,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import { SelectInvoice } from '../../../../common/SelectWithApi';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { notify } from '../../../../common/utils/notify';
import {
  useCreateInvoiceReturnMutation,
  useGetReturnableInvoiceQuery,
} from '../api/invoiceReturnEndpoints';
import type {
  ICreateInvoiceReturn,
  IReturnableInvoiceItem,
  ReturnItemCondition,
  ReturnReason,
} from '../types/invoiceReturnTypes';

const { Text } = Typography;

type Props = {
  defaultInvoiceId?: number | string;
};

type LineDraft = {
  selected: boolean;
  quantity: number;
  refund_amount: number;
  item_condition: ReturnItemCondition;
  batch_id?: number | null;
  serial_numbers: string[];
  reason: string;
};

type ReturnHeaderFormValues = {
  invoice_id: number | string;
  return_date?: dayjs.Dayjs;
  return_reason: ReturnReason;
  notes?: string;
};

const RETURN_REASON_OPTIONS: { label: string; value: ReturnReason }[] = [
  { label: 'Defective / Faulty Item', value: 'DEFECTIVE' },
  { label: 'Wrong Item Delivered', value: 'WRONG_ITEM' },
  { label: 'Exchange Request', value: 'EXCHANGE' },
  { label: 'Customer Return', value: 'CUSTOMER_RETURN' },
  { label: 'Other', value: 'OTHER' },
];

const CONDITION_OPTIONS: { label: string; value: ReturnItemCondition }[] = [
  { label: 'Good (Restock)', value: 'GOOD' },
  { label: 'Damaged (Quarantine)', value: 'DAMAGED' },
];

const CreateInvoiceReturnModal = ({ defaultInvoiceId }: Props) => {
  const { token } = theme.useToken();
  const [form] = Form.useForm<ReturnHeaderFormValues>();
  const { isBranch, selectedBranchId, isWarehouse, selectedWarehouseId } =
    useActiveLocation();
  const [createInvoiceReturn, { isLoading: isSubmitting }] =
    useCreateInvoiceReturnMutation();

  const watchedInvoiceId = Form.useWatch('invoice_id', form);
  const activeInvoiceId = defaultInvoiceId || watchedInvoiceId;

  const { data: returnableRes, isFetching: isLoadingInvoice } =
    useGetReturnableInvoiceQuery(activeInvoiceId || '', {
      skip: !activeInvoiceId,
    });

  const returnable = returnableRes?.data;
  const [drafts, setDrafts] = useState<Record<number, LineDraft>>({});

  useEffect(() => {
    if (!returnable?.items) {
      setDrafts({});
      return;
    }
    const next: Record<number, LineDraft> = {};
    for (const item of returnable.items) {
      const maxQty = Number(item.remaining_returnable_quantity || 0);
      const unitRefund =
        item.sold_quantity > 0
          ? Number(item.total_amount || 0) / Number(item.sold_quantity)
          : Number(item.unit_price || 0);
      const defaultQty = maxQty > 0 ? Math.min(1, maxQty) : 0;
      next[item.invoice_item_id] = {
        selected: false,
        quantity: defaultQty,
        refund_amount: Number((unitRefund * defaultQty).toFixed(2)),
        item_condition: 'GOOD',
        batch_id:
          item.batches.length === 1 ? item.batches[0].batch_id : undefined,
        serial_numbers: [],
        reason: '',
      };
    }
    setDrafts(next);
  }, [returnable]);

  const updateDraft = (
    invoiceItemId: number,
    patch: Partial<LineDraft>,
    item?: IReturnableInvoiceItem,
  ) => {
    setDrafts((prev) => {
      const current = prev[invoiceItemId];
      if (!current) return prev;
      const merged: LineDraft = { ...current, ...patch };
      if (patch.quantity !== undefined && item) {
        const unitRefund =
          item.sold_quantity > 0
            ? Number(item.total_amount || 0) / Number(item.sold_quantity)
            : Number(item.unit_price || 0);
        merged.refund_amount = Number(
          (unitRefund * Number(patch.quantity || 0)).toFixed(2),
        );
      }
      return { ...prev, [invoiceItemId]: merged };
    });
  };

  const selectedItems = useMemo(() => {
    if (!returnable?.items) return [];
    return returnable.items
      .filter((it) => {
        const d = drafts[it.invoice_item_id];
        return d?.selected && Number(it.remaining_returnable_quantity || 0) > 0;
      })
      .map((it) => ({
        item: it,
        draft: drafts[it.invoice_item_id],
      }));
  }, [returnable, drafts]);

  const summary = useMemo(() => {
    let totalRefund = 0;
    let goodQty = 0;
    let damagedQty = 0;
    for (const { draft } of selectedItems) {
      totalRefund += Number(draft.refund_amount || 0);
      if (draft.item_condition === 'DAMAGED') {
        damagedQty += Number(draft.quantity || 0);
      } else {
        goodQty += Number(draft.quantity || 0);
      }
    }
    return {
      count: selectedItems.length,
      totalRefund: Number(totalRefund.toFixed(2)),
      goodQty: Number(goodQty.toFixed(3)),
      damagedQty: Number(damagedQty.toFixed(3)),
    };
  }, [selectedItems]);

  const onFinish = async (values: ReturnHeaderFormValues) => {
    if (!returnable) {
      notify('error', 'Please select a valid invoice first');
      return;
    }

    if (
      returnable.status !== 'COMPLETED' &&
      returnable.status !== 'DELIVERED'
    ) {
      notify(
        'error',
        `Cannot create return for invoice in ${returnable.status} status`,
      );
      return;
    }

    if (selectedItems.length === 0) {
      notify('error', 'Please select at least one item to return');
      return;
    }

    for (const { item, draft } of selectedItems) {
      if (Number(draft.quantity || 0) <= 0) {
        notify('error', `Quantity must be greater than 0 for ${item.product_title}`);
        return;
      }
      if (Number(draft.quantity) > Number(item.remaining_returnable_quantity) + 0.0001) {
        notify(
          'error',
          `Return quantity exceeds remaining returnable quantity for ${item.product_title}`,
        );
        return;
      }
      const maxSerials = Math.ceil(
        Number(draft.quantity) * Number(item.conversion_factor || 1),
      );
      if (draft.serial_numbers.length > maxSerials) {
        notify(
          'error',
          `Selected serials exceed returned quantity for ${item.product_title}`,
        );
        return;
      }
    }

    const payload: ICreateInvoiceReturn = {
      invoice_id: Number(returnable.id),
      branch_id:
        isBranch && selectedBranchId
          ? selectedBranchId
          : returnable.branch_id ?? undefined,
      warehouse_id:
        isWarehouse && selectedWarehouseId
          ? selectedWarehouseId
          : returnable.warehouse_id ?? undefined,
      customer_id: returnable.customer_id ?? undefined,
      return_date: values.return_date
        ? dayjs(values.return_date).format('YYYY-MM-DD')
        : dayjs().format('YYYY-MM-DD'),
      return_reason: values.return_reason,
      refund_amount: summary.totalRefund,
      notes: values.notes ? values.notes.trim() : undefined,
      items: selectedItems.map(({ item, draft }) => ({
        invoice_item_id: item.invoice_item_id,
        unit_id: item.unit_id ?? undefined,
        quantity: Number(draft.quantity),
        refund_amount: Number(draft.refund_amount || 0),
        item_condition: draft.item_condition,
        batch_id: draft.batch_id ?? undefined,
        serial_numbers: draft.serial_numbers,
        reason: draft.reason ? draft.reason.trim() : undefined,
      })),
    };

    await createInvoiceReturn(payload);
  };

  return (
    <Card size='small' className='modal-container'>
      <Form
        form={form}
        layout='vertical'
        onFinish={onFinish}
        initialValues={{
          invoice_id: defaultInvoiceId ? Number(defaultInvoiceId) : undefined,
          return_date: dayjs(),
          return_reason: 'CUSTOMER_RETURN',
        }}
      >
        <Row gutter={[12, 0]}>
          <SelectInvoice
            name='invoice_id'
            label='Target Invoice'
            placeholder='Search and select invoice'
            required
            disabled={Boolean(defaultInvoiceId)}
            lg={12}
          />

          <FormInputSelect
            name='return_reason'
            label='Return Reason'
            placeholder='Select return reason'
            required
            options={RETURN_REASON_OPTIONS}
            lg={6}
          />

          <FormInputDate
            name='return_date'
            label='Return Date'
            format='DD MMM YYYY'
            lg={6}
          />

          <FormInputTextArea
            name='notes'
            label='Notes / Remarks'
            placeholder='Optional return remarks or instructions'
            rows={2}
            lg={24}
            rules={[
              {
                max: 1000,
                message: 'Notes cannot exceed 1000 characters',
              },
            ]}
          />
        </Row>

        {isLoadingInvoice && (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <Spin />
          </div>
        )}

        {returnable && !isLoadingInvoice && (
          <>
            <Alert
              type={
                returnable.status === 'COMPLETED' ||
                returnable.status === 'DELIVERED'
                  ? 'info'
                  : 'warning'
              }
              showIcon
              style={{ marginBottom: 12 }}
              message={`Invoice #${returnable.invoice_number} — ${returnable.status} (${returnable.payment_status})`}
              description={
                <Row gutter={[16, 4]}>
                  <Col xs={12} sm={6}>
                    <Text type='secondary'>Customer:</Text>{' '}
                    <Text strong>{returnable.customer_name || 'Guest'}</Text>
                  </Col>
                  <Col xs={12} sm={6}>
                    <Text type='secondary'>Branch:</Text>{' '}
                    <Text strong>{returnable.branch_name || 'Central'}</Text>
                  </Col>
                  <Col xs={12} sm={6}>
                    <Text type='secondary'>Grand Total:</Text>{' '}
                    <Text strong>
                      ৳{Number(returnable.grand_total_amount || 0).toLocaleString()}
                    </Text>
                  </Col>
                  <Col xs={12} sm={6}>
                    <Text type='secondary'>Paid:</Text>{' '}
                    <Text strong>
                      ৳{Number(returnable.paid_amount || 0).toLocaleString()}
                    </Text>
                  </Col>
                </Row>
              }
            />

            <Table<IReturnableInvoiceItem>
              dataSource={returnable.items}
              rowKey='invoice_item_id'
              size='small'
              bordered
              pagination={false}
              scroll={{ x: 900 }}
              locale={{
                emptyText: <Empty description='No items found on this invoice' />,
              }}
              columns={[
                {
                  title: (
                    <Checkbox
                      checked={
                        returnable.items.some(
                          (it) =>
                            Number(it.remaining_returnable_quantity || 0) > 0,
                        ) &&
                        returnable.items
                          .filter(
                            (it) =>
                              Number(it.remaining_returnable_quantity || 0) > 0,
                          )
                          .every((it) => drafts[it.invoice_item_id]?.selected)
                      }
                      indeterminate={
                        returnable.items.some(
                          (it) => drafts[it.invoice_item_id]?.selected,
                        ) &&
                        !returnable.items
                          .filter(
                            (it) =>
                              Number(it.remaining_returnable_quantity || 0) > 0,
                          )
                          .every((it) => drafts[it.invoice_item_id]?.selected)
                      }
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setDrafts((prev) => {
                          const next = { ...prev };
                          for (const it of returnable.items) {
                            if (
                              Number(it.remaining_returnable_quantity || 0) > 0 &&
                              next[it.invoice_item_id]
                            ) {
                              next[it.invoice_item_id] = {
                                ...next[it.invoice_item_id],
                                selected: checked,
                              };
                            }
                          }
                          return next;
                        });
                      }}
                    />
                  ),
                  key: 'select',
                  width: 55,
                  align: 'center',
                  render: (_, item) => {
                    const draft = drafts[item.invoice_item_id];
                    const disabled =
                      Number(item.remaining_returnable_quantity || 0) <= 0;
                    return (
                      <Checkbox
                        checked={Boolean(draft?.selected)}
                        disabled={disabled}
                        onChange={(e) =>
                          updateDraft(item.invoice_item_id, {
                            selected: e.target.checked,
                          })
                        }
                      />
                    );
                  },
                },
                {
                  title: 'Product',
                  key: 'product',
                  width: 210,
                  render: (_, item) => (
                    <div>
                      <strong>{item.product_title}</strong>
                      {item.variant_name && (
                        <Tag color='blue' style={{ marginLeft: 6 }}>
                          {item.variant_name}
                        </Tag>
                      )}
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        SKU: {item.sku} | Sold: {item.sold_quantity}{' '}
                        {item.unit_name || 'pcs'} | Returnable:{' '}
                        <strong style={{ color: '#0958d9' }}>
                          {item.remaining_returnable_quantity}
                        </strong>
                      </div>
                    </div>
                  ),
                },
                {
                  title: 'Return Qty',
                  key: 'quantity',
                  width: 120,
                  render: (_, item) => {
                    const draft = drafts[item.invoice_item_id];
                    const maxQty = Number(
                      item.remaining_returnable_quantity || 0,
                    );
                    if (maxQty <= 0) {
                      return <Tag color='default'>Fully Returned</Tag>;
                    }
                    return (
                      <InputNumber
                        size='small'
                        style={{ width: '100%' }}
                        min={0.001}
                        max={maxQty}
                        precision={3}
                        disabled={!draft?.selected}
                        value={draft?.quantity}
                        onChange={(val) =>
                          updateDraft(
                            item.invoice_item_id,
                            { quantity: Number(val || 0) },
                            item,
                          )
                        }
                      />
                    );
                  },
                },
                {
                  title: 'Condition',
                  key: 'condition',
                  width: 155,
                  render: (_, item) => {
                    const draft = drafts[item.invoice_item_id];
                    return (
                      <Select
                        size='small'
                        style={{ width: '100%' }}
                        disabled={!draft?.selected}
                        value={draft?.item_condition || 'GOOD'}
                        options={CONDITION_OPTIONS}
                        onChange={(val: ReturnItemCondition) =>
                          updateDraft(item.invoice_item_id, {
                            item_condition: val,
                          })
                        }
                      />
                    );
                  },
                },
                {
                  title: 'Batch / Serials',
                  key: 'tracking',
                  width: 200,
                  render: (_, item) => {
                    const draft = drafts[item.invoice_item_id];
                    if (item.batches.length === 0 && item.serials.length === 0) {
                      return <span style={{ color: '#999' }}>—</span>;
                    }
                    return (
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                        }}
                      >
                        {item.batches.length > 0 && (
                          <Select
                            size='small'
                            allowClear
                            placeholder='Batch (auto)'
                            disabled={!draft?.selected}
                            value={draft?.batch_id ?? undefined}
                            options={item.batches.map((b) => ({
                              label: `${b.batch_number} (${b.quantity})`,
                              value: b.batch_id,
                            }))}
                            onChange={(val) =>
                              updateDraft(item.invoice_item_id, {
                                batch_id: val ? Number(val) : null,
                              })
                            }
                          />
                        )}
                        {item.serials.length > 0 && (
                          <Select
                            size='small'
                            mode='multiple'
                            allowClear
                            placeholder='Select serials'
                            disabled={!draft?.selected}
                            value={draft?.serial_numbers || []}
                            options={item.serials.map((s) => ({
                              label: s,
                              value: s,
                            }))}
                            onChange={(vals: string[]) =>
                              updateDraft(item.invoice_item_id, {
                                serial_numbers: vals,
                              })
                            }
                          />
                        )}
                      </div>
                    );
                  },
                },
                {
                  title: 'Refund (৳)',
                  key: 'refund_amount',
                  width: 120,
                  render: (_, item) => {
                    const draft = drafts[item.invoice_item_id];
                    return (
                      <InputNumber
                        size='small'
                        style={{ width: '100%' }}
                        min={0}
                        precision={2}
                        disabled={!draft?.selected}
                        value={draft?.refund_amount}
                        onChange={(val) =>
                          updateDraft(item.invoice_item_id, {
                            refund_amount: Number(val || 0),
                          })
                        }
                      />
                    );
                  },
                },
                {
                  title: 'Item Reason',
                  key: 'reason',
                  width: 150,
                  render: (_, item) => {
                    const draft = drafts[item.invoice_item_id];
                    return (
                      <Input
                        size='small'
                        maxLength={255}
                        placeholder='Optional reason'
                        disabled={!draft?.selected}
                        value={draft?.reason}
                        onChange={(e) =>
                          updateDraft(item.invoice_item_id, {
                            reason: e.target.value,
                          })
                        }
                      />
                    );
                  },
                },
              ]}
            />

            <Card
              size='small'
              style={{
                marginTop: 12,
                background: token.colorFillAlter,
                borderRadius: token.borderRadiusLG,
              }}
            >
              <Row gutter={[16, 8]}>
                <Col xs={12} sm={6}>
                  <Statistic
                    title='Selected Items'
                    value={summary.count}
                    valueStyle={{ fontSize: 16 }}
                  />
                </Col>
                <Col xs={12} sm={6}>
                  <Statistic
                    title='Good (Restock Qty)'
                    value={summary.goodQty}
                    valueStyle={{ fontSize: 16, color: '#16a34a' }}
                  />
                </Col>
                <Col xs={12} sm={6}>
                  <Statistic
                    title='Damaged Qty'
                    value={summary.damagedQty}
                    valueStyle={{ fontSize: 16, color: '#dc2626' }}
                  />
                </Col>
                <Col xs={12} sm={6}>
                  <Statistic
                    title='Total Refund'
                    value={summary.totalRefund}
                    precision={2}
                    prefix='৳'
                    valueStyle={{
                      fontSize: 18,
                      color: '#0958d9',
                      fontWeight: 700,
                    }}
                  />
                </Col>
              </Row>
            </Card>
          </>
        )}

        <Divider style={{ margin: '12px 0' }} />

        <FromSubmit
          text='Submit Invoice Return'
          loading={isSubmitting}
          disabled={!returnable || selectedItems.length === 0}
        />
      </Form>
    </Card>
  );
};

export default CreateInvoiceReturnModal;
