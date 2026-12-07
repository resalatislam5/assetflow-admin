import {
  Alert,
  Button,
  Card,
  Checkbox,
  Col,
  Collapse,
  Descriptions,
  Divider,
  Flex,
  Form,
  Input,
  InputNumber,
  Modal,
  Row,
  Space,
  Spin,
  Tag,
  Typography,
} from 'antd';
import { useEffect, useState } from 'react';
import { useGetAppConfigListQuery } from '../../../AppConfig/api/appConfigEndpoints';
import {
  useCloseCashDrawerMutation,
  useGetSingleCashDrawerQuery,
} from '../api/cashDrawerEndpoints';
import type { ICloseCashDrawerPayload, IDenominationItem } from '../types/cashDrawerTypes';
import DenominationCalculator from './DenominationCalculator';

const { Text } = Typography;

interface CloseCashDrawerModalProps {
  open: boolean;
  sessionId: number | null;
  onClose: () => void;
  onSuccess?: () => void;
}

const formatCurrency = (val: number) =>
  `৳${Number(val || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const CloseCashDrawerModal = ({
  open,
  sessionId,
  onClose,
  onSuccess,
}: CloseCashDrawerModalProps) => {
  const [form] = Form.useForm<ICloseCashDrawerPayload>();
  const [denominations, setDenominations] = useState<IDenominationItem[]>([]);
  const watchedClosingCash = Form.useWatch('closing_cash', form);

  const { data: appConfigRes } = useGetAppConfigListQuery(undefined, {
    skip: !open,
  });
  const isBlindClose = Boolean(appConfigRes?.data?.blind_cash_drawer_close);

  const { data: sessionRes, isFetching } = useGetSingleCashDrawerQuery(sessionId ?? 0, {
    skip: !open || !sessionId,
  });

  const [closeCashDrawer, { isLoading }] = useCloseCashDrawerMutation();
  const session = sessionRes?.data;

  useEffect(() => {
    if (open && session) {
      form.setFieldsValue({
        closing_cash: isBlindClose ? undefined : Number(session.expected_cash || 0),
        post_variance_to_ledger: true,
        closing_notes: '',
      });
      setDenominations([]);
    }
  }, [open, session, isBlindClose, form]);

  const handleDenominationChange = (items: IDenominationItem[], total: number) => {
    setDenominations(items);
    form.setFieldValue('closing_cash', total);
  };

  const expectedCash = Number(session?.expected_cash || 0);
  const enteredCash = Number(watchedClosingCash ?? (isBlindClose ? 0 : expectedCash));
  const variance = Number((enteredCash - expectedCash).toFixed(2));

  const handleFinish = async (values: ICloseCashDrawerPayload) => {
    if (!sessionId) return;

    try {
      await closeCashDrawer({
        id: sessionId,
        body: {
          closing_cash: Number(values.closing_cash || 0),
          closing_denominations: denominations.length > 0 ? denominations : null,
          closing_notes: values.closing_notes?.trim() || null,
          post_variance_to_ledger: values.post_variance_to_ledger ?? true,
        },
      }).unwrap();
      form.resetFields();
      setDenominations([]);
      onClose();
      onSuccess?.();
    } catch {
      return;
    }
  };

  const mobileNet =
    Number(session?.total_mobile_banking_in || 0) -
    Number(session?.total_mobile_banking_out || 0);
  const bankNet =
    Number(session?.total_bank_in || 0) - Number(session?.total_bank_out || 0);

  return (
    <Modal
      open={open}
      onCancel={() => {
        form.resetFields();
        setDenominations([]);
        onClose();
      }}
      title={`Close Cash Drawer${session ? ` — ${session.session_number}` : ''}`}
      footer={null}
      width={780}
      destroyOnClose
    >
      {isFetching || !session ? (
        <Flex justify='center' style={{ padding: '48px 0' }}>
          <Spin />
        </Flex>
      ) : (
        <Space direction='vertical' size={16} style={{ width: '100%', marginTop: 12 }}>
          {isBlindClose ? (
            <Alert
              type='warning'
              showIcon
              message='Blind Close Mode Enabled'
              description={`Count the physical cash in "${session.account_name}" and enter the exact amount below. Expected cash and variance will be calculated automatically upon closing.`}
            />
          ) : (
            <Row gutter={[16, 16]}>
              <Col xs={24} md={12}>
                <Card size='small' title='Cash Drawer Reconciliation'>
                  <Descriptions column={1} size='small'>
                    <Descriptions.Item label='Account'>
                      <Text strong>{session.account_name}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label='Opening Cash'>
                      {formatCurrency(session.opening_cash)}
                    </Descriptions.Item>
                    <Descriptions.Item label='Cash Sales'>
                      <Text type='success'>+{formatCurrency(session.total_cash_sales)}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label='Cash Receipts'>
                      <Text type='success'>+{formatCurrency(session.total_cash_receipts)}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label='Cash In (Pay In / Transfer)'>
                      <Text type='success'>+{formatCurrency(session.total_cash_in)}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label='Cash Refunds'>
                      <Text type='danger'>-{formatCurrency(session.total_cash_refunds)}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label='Cash Expenses / Purchases'>
                      <Text type='danger'>-{formatCurrency(session.total_cash_expenses)}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label='Cash Out (Safe Drop / Transfer)'>
                      <Text type='danger'>-{formatCurrency(session.total_cash_out)}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label='Expected Drawer Cash'>
                      <Text strong style={{ fontSize: 15, color: '#2563eb' }}>
                        {formatCurrency(expectedCash)}
                      </Text>
                    </Descriptions.Item>
                  </Descriptions>
                </Card>
              </Col>

              <Col xs={24} md={12}>
                <Card size='small' title='Digital & Bank Summary (Shift Reference)'>
                  <Alert
                    type='info'
                    showIcon
                    style={{ marginBottom: 12 }}
                    message='Digital and bank collections are excluded from physical cash drawer balance.'
                  />
                  <Descriptions column={1} size='small'>
                    <Descriptions.Item label='Mobile Banking In'>
                      {formatCurrency(session.total_mobile_banking_in)}
                    </Descriptions.Item>
                    <Descriptions.Item label='Mobile Banking Out'>
                      {formatCurrency(session.total_mobile_banking_out)}
                    </Descriptions.Item>
                    <Descriptions.Item label='Net Mobile Banking'>
                      <Text strong>{formatCurrency(mobileNet)}</Text>
                    </Descriptions.Item>
                    <Descriptions.Item label='Bank / Card In'>
                      {formatCurrency(session.total_bank_in)}
                    </Descriptions.Item>
                    <Descriptions.Item label='Bank / Card Out'>
                      {formatCurrency(session.total_bank_out)}
                    </Descriptions.Item>
                    <Descriptions.Item label='Net Bank / Card'>
                      <Text strong>{formatCurrency(bankNet)}</Text>
                    </Descriptions.Item>
                  </Descriptions>

                  {session.non_cash_accounts.length > 0 && (
                    <>
                      <Divider style={{ margin: '8px 0' }} />
                      <Space direction='vertical' size={6} style={{ width: '100%' }}>
                        {session.non_cash_accounts.map((acc) => (
                          <Flex
                            key={acc.account_id}
                            align='center'
                            justify='space-between'
                            style={{ fontSize: 12 }}
                          >
                            <span>
                              {acc.account_name}{' '}
                              <Tag color={acc.account_type === 'MOBILE_BANKING' ? 'purple' : 'blue'}>
                                {acc.account_type === 'MOBILE_BANKING' ? 'MOBILE' : 'BANK'}
                              </Tag>
                            </span>
                            <Text strong>{formatCurrency(acc.net_amount)}</Text>
                          </Flex>
                        ))}
                      </Space>
                    </>
                  )}
                </Card>
              </Col>
            </Row>
          )}

          <Form form={form} layout='vertical' onFinish={handleFinish}>
            <Row gutter={16} align='middle'>
              <Col xs={24} md={isBlindClose ? 24 : 14}>
                <Form.Item
                  name='closing_cash'
                  label='Counted Physical Cash'
                  rules={[
                    { required: true, message: 'Counted closing cash is required' },
                    {
                      type: 'number',
                      min: 0,
                      message: 'Closing cash cannot be negative',
                    },
                  ]}
                >
                  <InputNumber
                    style={{ width: '100%' }}
                    min={0}
                    precision={2}
                    prefix='৳'
                    size='large'
                    placeholder='Enter physical cash counted in drawer'
                  />
                </Form.Item>
              </Col>
              {!isBlindClose && (
                <Col xs={24} md={10}>
                  <div
                    style={{
                      borderRadius: 8,
                      border: '1px solid #e2e8f0',
                      background: '#f8fafc',
                      padding: 12,
                      marginBottom: 8,
                    }}
                  >
                    <Text type='secondary' style={{ fontSize: 12 }}>
                      Drawer Variance
                    </Text>
                    <Flex align='center' justify='space-between' style={{ marginTop: 4 }}>
                      <Text
                        strong
                        style={{
                          color:
                            variance === 0
                              ? '#16a34a'
                              : variance > 0
                                ? '#2563eb'
                                : '#dc2626',
                        }}
                      >
                        {variance > 0 ? `+${formatCurrency(variance)}` : formatCurrency(variance)}
                      </Text>
                      <Tag
                        color={variance === 0 ? 'green' : variance > 0 ? 'blue' : 'red'}
                        style={{ marginRight: 0 }}
                      >
                        {variance === 0
                          ? 'BALANCED'
                          : variance > 0
                            ? 'OVERAGE'
                            : 'SHORTAGE'}
                      </Tag>
                    </Flex>
                  </div>
                </Col>
              )}
            </Row>

            <Collapse
              ghost
              size='small'
              style={{ marginBottom: 12 }}
              items={[
                {
                  key: 'denomination',
                  label: 'Count Closing Notes & Coins (Optional)',
                  children: (
                    <DenominationCalculator
                      value={denominations}
                      onChange={handleDenominationChange}
                    />
                  ),
                },
              ]}
            />

            {(isBlindClose || variance !== 0) && (
              <Form.Item name='post_variance_to_ledger' valuePropName='checked'>
                <Checkbox>
                  Post variance adjustment to accounting ledger if counted cash differs from expected cash
                </Checkbox>
              </Form.Item>
            )}

            <Form.Item
              name='closing_notes'
              label='Closing Notes'
              rules={[{ max: 500, message: 'Closing notes cannot exceed 500 characters' }]}
            >
              <Input.TextArea rows={2} placeholder='Optional shift closing remarks' maxLength={500} />
            </Form.Item>

            <Flex justify='end' gap={10} style={{ marginTop: 16 }}>
              <Button onClick={onClose}>Cancel</Button>
              <Button type='primary' danger htmlType='submit' loading={isLoading}>
                Close Drawer & Finalize Shift
              </Button>
            </Flex>
          </Form>
        </Space>
      )}
    </Modal>
  );
};

export default CloseCashDrawerModal;
