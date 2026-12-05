import { Col, Select, Space, Tag } from 'antd';
import { openModal } from '../../../../app/features/modalSlice';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import DeleteButton from '../../../../common/Button/DeleteButton';
import EditButton from '../../../../common/Button/EditButton';
import ViewButton from '../../../../common/Button/ViewButton';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import AntTable from '../../../../common/Table/AntTable';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { getStatusTag, type StatusType } from '../../../../common/utils/status';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import {
  useDeleteAccountHeadMutation,
  useGetAccountHeadListQuery,
} from '../api/accountHeadEndpoints';
import CreateAccountHead from '../components/CreateAccountHead';
import UpdateAccountHead from '../components/UpdateAccountHead';
import ViewAccountHead from '../components/ViewAccountHead';
import {
  ACCOUNT_HEAD_CATEGORY_OPTIONS,
  ACCOUNT_HEAD_STATUS_OPTIONS,
  type AccountHeadCategory,
  type IAccountHeadList,
} from '../types/accountHeadTypes';

const CATEGORY_COLOR_MAP: Record<AccountHeadCategory, string> = {
  ASSET: 'blue',
  LIABILITY: 'orange',
  EQUITY: 'purple',
  REVENUE: 'green',
  EXPENSE: 'red',
};

const AccountHeadList = () => {
  const { can_create, can_update, can_delete } =
    useCheckPermission('ACCOUNT_HEAD');
  const dispatch = useAppDispatch();
  const { query, setQuery } = useQueryParams();
  const { data, isLoading, isFetching } = useGetAccountHeadListQuery(query);
  const [deleteAccountHead, { isLoading: isDeleting }] =
    useDeleteAccountHeadMutation();

  const heads = data?.data || [];

  const handleDelete = (id: number) => {
    deleteAccountHead(id);
  };

  return (
    <ContainerLayout
      title='Account Heads'
      options={{ showButton: can_create }}
      onClick={() =>
        dispatch(
          openModal({
            title: 'Create Account Head',
            content: <CreateAccountHead />,
            open: true,
            width: 600,
          }),
        )
      }
      additionalFilter={
        <>
          <Col xs={24} sm={8} lg={4}>
            <Select
              allowClear
              style={{ width: '100%' }}
              placeholder='Account Category'
              value={query.account_category || undefined}
              options={ACCOUNT_HEAD_CATEGORY_OPTIONS}
              onChange={(val) => setQuery({ account_category: val || '' })}
            />
          </Col>
          <Col xs={24} sm={8} lg={3}>
            <Select
              allowClear
              style={{ width: '100%' }}
              placeholder='Status'
              value={query.status || undefined}
              options={ACCOUNT_HEAD_STATUS_OPTIONS}
              onChange={(val) => setQuery({ status: val || '' })}
            />
          </Col>
        </>
      }
    >
      <AntTable<IAccountHeadList>
        dataSource={heads}
        rowKey='id'
        loading={isLoading || isFetching || isDeleting}
        total={data?.total || 0}
        columns={[
          {
            title: 'Code',
            dataIndex: 'code',
            key: 'code',
            width: 120,
            render: (code: string | null | undefined) => code || '—',
          },
          {
            title: 'Head Name',
            dataIndex: 'name',
            key: 'name',
            render: (name: string) => <strong>{name}</strong>,
          },
          {
            title: 'Category',
            dataIndex: 'account_category',
            key: 'account_category',
            width: 140,
            render: (cat: AccountHeadCategory) => (
              <Tag color={CATEGORY_COLOR_MAP[cat]}>{cat}</Tag>
            ),
          },
          {
            title: 'Parent Head',
            dataIndex: 'parent_name',
            key: 'parent_name',
            render: (parentName: string | null | undefined) =>
              parentName || 'Root Head',
          },
          {
            title: 'Status',
            dataIndex: 'status',
            key: 'status',
            width: 120,
            render: (status: StatusType) => getStatusTag(status),
          },
          {
            title: 'Created At',
            dataIndex: 'created_at',
            key: 'created_at',
            width: 180,
            render: (val: string) => dateAndTimeFormat(val),
          },
          {
            title: 'Action',
            key: 'action',
            width: 140,
            fixed: 'right',
            render: (_val, record) => (
              <Space size='small'>
                <ViewButton
                  onClick={() =>
                    dispatch(
                      openModal({
                        title: 'Account Head Details',
                        content: <ViewAccountHead id={record.id} />,
                        open: true,
                        width: 600,
                      }),
                    )
                  }
                />
                <EditButton
                  can_update={can_update}
                  onClick={() =>
                    dispatch(
                      openModal({
                        title: 'Update Account Head',
                        content: <UpdateAccountHead record={record} />,
                        open: true,
                        width: 600,
                      }),
                    )
                  }
                />
                <DeleteButton
                  can_delete={can_delete}
                  onClick={() => handleDelete(record.id)}
                />
              </Space>
            ),
          },
        ]}
      />
    </ContainerLayout>
  );
};

export default AccountHeadList;
