import { Card, Descriptions, Spin, Tag } from 'antd';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { getStatusTag, type StatusType } from '../../../../common/utils/status';
import { useGetSingleAccountHeadQuery } from '../api/accountHeadEndpoints';
import type { AccountHeadCategory } from '../types/accountHeadTypes';

type Props = {
  id: number;
};

const CATEGORY_COLOR_MAP: Record<AccountHeadCategory, string> = {
  ASSET: 'blue',
  LIABILITY: 'orange',
  EQUITY: 'purple',
  REVENUE: 'green',
  EXPENSE: 'red',
};

const ViewAccountHead = ({ id }: Props) => {
  const { data, isLoading } = useGetSingleAccountHeadQuery(id);
  const head = data?.data;

  return (
    <Card className='modal-container' size='small'>
      <Spin spinning={isLoading}>
        {head && (
          <Descriptions
            column={1}
            bordered
            size='small'
            items={[
              {
                key: 'code',
                label: 'Head Code',
                children: head.code || '—',
              },
              {
                key: 'name',
                label: 'Head Name',
                children: <strong>{head.name}</strong>,
              },
              {
                key: 'account_category',
                label: 'Account Category',
                children: (
                  <Tag color={CATEGORY_COLOR_MAP[head.account_category]}>
                    {head.account_category}
                  </Tag>
                ),
              },
              {
                key: 'parent_name',
                label: 'Parent Head',
                children: head.parent_name || 'Root Head',
              },
              {
                key: 'status',
                label: 'Status',
                children: getStatusTag(head.status as StatusType),
              },
              {
                key: 'created_by_name',
                label: 'Created By',
                children: head.created_by_name || '—',
              },
              {
                key: 'created_at',
                label: 'Created At',
                children: dateAndTimeFormat(head.created_at),
              },
              {
                key: 'updated_at',
                label: 'Last Updated',
                children: dateAndTimeFormat(head.updated_at),
              },
            ]}
          />
        )}
      </Spin>
    </Card>
  );
};

export default ViewAccountHead;
