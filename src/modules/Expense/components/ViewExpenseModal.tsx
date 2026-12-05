import { Button, Card, Descriptions, Divider, Flex, Image, Skeleton, Table, Tag, Typography } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router';
import { closeModal } from '../../../app/features/modalSlice';
import { useAppDispatch } from '../../../app/hooks/hooks';
import PrintHeader from '../../../common/print/PrintHeader';
import { dateAndTimeFormat, formatLabel } from '../../../common/utils/helper.function';
import { numberWithComma } from '../../../common/utils/numberFormate';
import { imageUrl } from '../../../common/utils/quarry';
import A4PageContainer from '../../../layout/components/A4PageContainer';
import ContainerLayout from '../../../layout/components/ContainerLayout';
import { useGetSingleExpenseQuery } from '../api/expenseEndpoints';
import type { IExpenseVoucherItem } from '../types/expense.types';

interface Props {
  id?: number | string;
}

const ViewExpenseModal = ({ id: propId }: Props) => {
  const { id: paramId } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const expenseId = propId ?? paramId;

  const { data, isLoading } = useGetSingleExpenseQuery(
    expenseId as string | number,
    { skip: !expenseId },
  );
  const expense = data?.data;

  if (isLoading || !expense) {
    return <Skeleton active />;
  }

  const columns = [
    {
      title: 'Expense Head',
      dataIndex: 'head_name',
      key: 'head_name',
      render: (text: string, record: IExpenseVoucherItem) => {
        const displayName = record.expense_head_name || text || '-';
        const code = record.expense_head_code || record.head_code;
        return <strong>{code ? `${code} - ${displayName}` : displayName}</strong>;
      },
    },
    {
      title: 'Item Note',
      dataIndex: 'description',
      key: 'description',
      render: (text: string) => text || '-',
    },
    {
      title: 'Amount (৳)',
      dataIndex: 'amount',
      key: 'amount',
      align: 'right' as const,
      render: (amount: number | string) => numberWithComma(Number(amount || 0)),
    },
  ];

  const receiptSrc = expense.receipt_image
    ? expense.receipt_image.startsWith('http')
      ? expense.receipt_image
      : `${imageUrl}${expense.receipt_image}`
    : undefined;

  const content = (
    <Card size='small' className='modal-container' style={{ border: paramId && !propId ? 'none' : undefined }}>
      <Descriptions bordered size='small' column={{ xs: 1, sm: 2 }}>
        <Descriptions.Item label='Voucher No'>
          <Tag color='blue'>{expense.expense_number || expense.voucher_no}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Expense Date'>
          {dateAndTimeFormat(expense.expense_date)}
        </Descriptions.Item>
        <Descriptions.Item label='Payment Account'>
          <strong>{expense.account_name}</strong>
          {expense.account_type ? ` (${formatLabel(expense.account_type)})` : ''}
        </Descriptions.Item>
        {expense.reference_no && (
          <Descriptions.Item label='Reference No'>
            {expense.reference_no}
          </Descriptions.Item>
        )}
        {expense.branch_name && (
          <Descriptions.Item label='Branch'>
            {expense.branch_name}
          </Descriptions.Item>
        )}
        {expense.warehouse_name && (
          <Descriptions.Item label='Warehouse'>
            {expense.warehouse_name}
          </Descriptions.Item>
        )}
        <Descriptions.Item label='Recorded By'>
          {expense.created_by_name || 'Admin'}
        </Descriptions.Item>
        <Descriptions.Item label='Created At'>
          {dateAndTimeFormat(expense.created_at)}
        </Descriptions.Item>
        <Descriptions.Item label='Notes' span={2}>
          {expense.notes || '-'}
        </Descriptions.Item>
      </Descriptions>

      <Divider style={{ margin: '16px 0 8px 0' }}>Voucher Items</Divider>

      <Table<IExpenseVoucherItem>
        dataSource={expense.items}
        rowKey='id'
        columns={columns}
        pagination={false}
        size='small'
        bordered
        summary={() => (
          <Table.Summary.Row>
            <Table.Summary.Cell index={0} colSpan={2}>
              <strong>Grand Total</strong>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={1} align='right'>
              <strong>৳ {numberWithComma(Number(expense.total_amount || 0))}</strong>
            </Table.Summary.Cell>
          </Table.Summary.Row>
        )}
      />

      {receiptSrc && (
        <>
          <Divider style={{ margin: '16px 0 8px 0' }}>Receipt Attachment</Divider>
          <Image
            src={receiptSrc}
            alt='Expense Receipt'
            style={{ maxHeight: 220, borderRadius: 6, objectFit: 'contain' }}
          />
        </>
      )}

      {Boolean(propId) && (
        <Flex justify='end' style={{ marginTop: 16 }}>
          <Button
            type='primary'
            icon={<PrinterOutlined />}
            onClick={() => {
              dispatch(closeModal());
              navigate(`/expenses/${expense.id}`);
            }}
          >
            Print Voucher
          </Button>
        </Flex>
      )}
    </Card>
  );

  if (paramId && !propId) {
    return (
      <ContainerLayout
        title='Expense Voucher View'
        options={{ showButton: false, showSearch: false }}
      >
        <A4PageContainer
          document_title={`${expense.expense_number || expense.voucher_no}_expense_voucher`}
          content={
            <>
              <PrintHeader />
              <Divider />
              <Flex justify='center' style={{ marginBottom: 16 }}>
                <Typography.Text
                  style={{
                    border: '1px solid #d0d0d0',
                    padding: '4px 20px',
                    fontWeight: 600,
                    fontSize: 16,
                  }}
                >
                  EXPENSE PAYMENT VOUCHER
                </Typography.Text>
              </Flex>
              {content}
              <Flex justify='space-between' style={{ marginTop: 48, padding: '0 16px' }}>
                <div style={{ textAlign: 'center', minWidth: 140 }}>
                  <Divider style={{ margin: '0 0 6px 0', borderColor: '#595959' }} />
                  <Typography.Text style={{ fontSize: 12 }}>Prepared By</Typography.Text>
                </div>
                <div style={{ textAlign: 'center', minWidth: 140 }}>
                  <Divider style={{ margin: '0 0 6px 0', borderColor: '#595959' }} />
                  <Typography.Text style={{ fontSize: 12 }}>Approved By</Typography.Text>
                </div>
                <div style={{ textAlign: 'center', minWidth: 140 }}>
                  <Divider style={{ margin: '0 0 6px 0', borderColor: '#595959' }} />
                  <Typography.Text style={{ fontSize: 12 }}>Received By</Typography.Text>
                </div>
              </Flex>
            </>
          }
        />
      </ContainerLayout>
    );
  }

  return content;
};

export default ViewExpenseModal;
