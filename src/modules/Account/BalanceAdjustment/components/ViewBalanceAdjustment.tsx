import { Button, Card, Descriptions, Divider, Flex, Tag, Typography } from 'antd';
import { PrinterOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router';
import { closeModal } from '../../../../app/features/modalSlice';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import PrintHeader from '../../../../common/print/PrintHeader';
import { dateAndTimeFormat, formatLabel } from '../../../../common/utils/helper.function';
import A4PageContainer from '../../../../layout/components/A4PageContainer';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import { useGetSingleBalanceAdjustmentQuery } from '../api/balanceAdjustmentEndpoints';

type Props = {
  id?: number | string;
};

const TwoItem = ({
  title,
  text,
}: {
  title: string;
  text: string | number | undefined;
}) => {
  return (
    <Flex gap={5}>
      <Typography.Text style={{ fontWeight: 600 }}>{title}:</Typography.Text>
      <Typography.Text>{text || '-'}</Typography.Text>
    </Flex>
  );
};

const ViewBalanceAdjustment = ({ id: propId }: Props) => {
  const { id: paramId } = useParams();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const adjustmentId = propId ?? paramId;

  const { data, isLoading } = useGetSingleBalanceAdjustmentQuery(
    adjustmentId as string | number,
    { skip: !adjustmentId },
  );

  const adjustment = data?.data;

  if (!adjustment) {
    return (
      <Card loading={isLoading} className='modal-container'>
        <Typography.Text>Loading balance adjustment details...</Typography.Text>
      </Card>
    );
  }

  const content = (
    <Card className='modal-container' style={{ border: 'none', padding: 0 }}>
      <Descriptions
        column={1}
        bordered
        size='small'
        items={[
          {
            key: 'adjustment_number',
            label: 'Adjustment No',
            children: <Tag color='blue'>{adjustment.adjustment_number}</Tag>,
          },
          {
            key: 'adjustment_date',
            label: 'Adjustment Date',
            children: dateAndTimeFormat(adjustment.adjustment_date),
          },
          {
            key: 'account',
            label: 'Account',
            children: `${adjustment.account_name || 'N/A'} (${formatLabel(adjustment.account_type || '')})`,
          },
          ...(adjustment.branch_name
            ? [
                {
                  key: 'branch_name',
                  label: 'Branch',
                  children: adjustment.branch_name,
                },
              ]
            : []),
          {
            key: 'type',
            label: 'Adjustment Type',
            children: (
              <Tag color={adjustment.type === 'INCREASE' ? 'green' : 'red'}>
                {adjustment.type}
              </Tag>
            ),
          },
          {
            key: 'amount',
            label: 'Amount',
            children: (
              <strong style={{ color: adjustment.type === 'INCREASE' ? '#52c41a' : '#ff4d4f' }}>
                {adjustment.type === 'INCREASE' ? '+' : '-'} ৳{' '}
                {Number(adjustment.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </strong>
            ),
          },
          {
            key: 'reason',
            label: 'Reason',
            children: adjustment.reason,
          },
          ...(adjustment.notes
            ? [
                {
                  key: 'notes',
                  label: 'Notes',
                  children: adjustment.notes,
                },
              ]
            : []),
          ...(adjustment.created_by_name
            ? [
                {
                  key: 'created_by',
                  label: 'Adjusted By',
                  children: adjustment.created_by_name,
                },
              ]
            : []),
          {
            key: 'created_at',
            label: 'Created At',
            children: dateAndTimeFormat(adjustment.created_at),
          },
        ]}
      />
      {Boolean(propId) && (
        <Flex justify='end' style={{ marginTop: 16 }}>
          <Button
            type='primary'
            icon={<PrinterOutlined />}
            onClick={() => {
              dispatch(closeModal());
              navigate(`/account/balance-adjustment/${adjustment.id}`);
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
        title='Balance Adjustment View'
        options={{ showButton: false, showSearch: false }}
      >
        <A4PageContainer
          document_title={`${adjustment.adjustment_number}_balance_adjustment`}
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
                  BALANCE ADJUSTMENT VOUCHER
                </Typography.Text>
              </Flex>
              <div style={{ marginBottom: 16 }}>
                <TwoItem title='Voucher No' text={adjustment.adjustment_number} />
                <TwoItem title='Date' text={dateAndTimeFormat(adjustment.adjustment_date)} />
                <TwoItem title='Account' text={adjustment.account_name} />
                <TwoItem title='Type' text={adjustment.type} />
                <TwoItem
                  title='Amount'
                  text={`${adjustment.type === 'INCREASE' ? '+' : '-'} ৳ ${Number(adjustment.amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                />
                <TwoItem title='Reason' text={adjustment.reason} />
              </div>
              {content}
            </>
          }
        />
      </ContainerLayout>
    );
  }

  return content;
};

export default ViewBalanceAdjustment;
