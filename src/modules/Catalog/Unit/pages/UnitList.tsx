import { useState } from 'react';
import { Col, Select, Space, Tag } from 'antd';
import { openModal } from '../../../../app/features/modalSlice';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import AntTable from '../../../../common/Table/AntTable';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { getStatusTag } from '../../../../common/utils/status';
import DeleteButton from '../../../../common/Button/DeleteButton';
import EditButton from '../../../../common/Button/EditButton';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import {
  useDeleteUnitMutation,
  useGetUnitListQuery,
} from '../api/unitEndpoints';
import CreateUnit from '../components/CreateUnit';
import UpdateUnit from '../components/UpdateUnit';
import type { IUnitList, IUnitQuery } from '../types/unitTypes';

const UnitList = () => {
  const { can_create, can_delete, can_update } = useCheckPermission('UNIT');
  const dispatch = useAppDispatch();
  const { query, setQuery } = useQueryParams<IUnitQuery>();
  const { data, isLoading, isFetching } = useGetUnitListQuery(query);
  const [deleteUnit, { isLoading: isDeleting }] = useDeleteUnitMutation();
  const [deletingId, setDeletingId] = useState<string | number | null>(null);

  return (
    <ContainerLayout
      onClick={() =>
        dispatch(
          openModal({
            title: 'Create Unit',
            content: <CreateUnit />,
            open: true,
            width: 700,
          }),
        )
      }
      title='Unit List'
      options={{ showButton: can_create }}
      additionalFilter={
        <Col xs={24} sm={12} lg={4}>
          <Select
            style={{ width: '100%' }}
            placeholder='Filter by Status'
            allowClear
            value={query.status}
            onChange={(val) => setQuery({ status: val })}
            options={[
              { label: 'ACTIVE', value: 'ACTIVE' },
              { label: 'INACTIVE', value: 'INACTIVE' },
            ]}
          />
        </Col>
      }
    >
      <AntTable<IUnitList>
        dataSource={data?.data || []}
        rowKey='id'
        loading={isLoading || isFetching}
        bordered
        total={data?.total}
        columns={[
          {
            dataIndex: 'name',
            key: 'name',
            title: 'Unit Name',
            render: (text: string) => <strong>{text}</strong>,
          },
          {
            dataIndex: 'code',
            key: 'code',
            title: 'Code',
            width: 120,
            render: (code: string) => <Tag color='blue'>{code}</Tag>,
          },
          {
            dataIndex: 'allow_decimal',
            key: 'allow_decimal',
            title: 'Allow Decimal',
            width: 130,
            render: (allow: boolean) =>
              allow ? <Tag color='green'>YES</Tag> : <Tag>NO</Tag>,
          },
          {
            dataIndex: 'products_count',
            key: 'products_count',
            title: 'Products',
            width: 100,
            render: (count: number) => count ?? 0,
          },
          {
            dataIndex: 'status',
            key: 'status',
            title: 'Status',
            width: 110,
            render: (text) => getStatusTag(text),
          },
          {
            dataIndex: 'created_at',
            key: 'created_at',
            title: 'Created At',
            width: 160,
            render: (text: string) => (text ? dateAndTimeFormat(text) : 'N/A'),
          },
          {
            title: 'Action',
            key: 'action',
            width: 140,
            render: (_, record) => (
              <Space>
                <EditButton
                  can_update={can_update}
                  onClick={() =>
                    dispatch(
                      openModal({
                        title: 'Update Unit',
                        content: <UpdateUnit id={record.id} />,
                        open: true,
                        width: 700,
                      }),
                    )
                  }
                />
                <DeleteButton
                  can_delete={can_delete}
                  onClick={() => {
                    setDeletingId(record.id);
                    deleteUnit(record.id).finally(() => setDeletingId(null));
                  }}
                  loading={isDeleting && deletingId === record.id}
                />
              </Space>
            ),
          },
        ]}
      />
    </ContainerLayout>
  );
};

export default UnitList;
