import { Col, Select, Space, Tag } from 'antd';
import { openModal } from '../../../../app/features/modalSlice';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import AntTable from '../../../../common/Table/AntTable';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import DeleteButton from '../../../../common/Button/DeleteButton';
import EditButton from '../../../../common/Button/EditButton';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import {
  useDeleteAttributeMutation,
  useGetAttributeListQuery,
} from '../api/attributeEndpoints';
import CreateAttribute from '../components/CreateAttribute';
import UpdateAttribute from '../components/UpdateAttribute';
import type { IAttributeList, IAttributeQuery } from '../types/attributeTypes';

const AttributeList = () => {
  const { can_create, can_delete, can_update } =
    useCheckPermission('ATTRIBUTE');
  const dispatch = useAppDispatch();
  const { query, setQuery } = useQueryParams<IAttributeQuery>();
  const { data, isLoading, isFetching } = useGetAttributeListQuery(query);
  const [deleteAttribute, { isLoading: isDeleting }] =
    useDeleteAttributeMutation();

  return (
    <ContainerLayout
      onClick={() =>
        dispatch(
          openModal({
            title: 'Create Attribute',
            content: <CreateAttribute />,
            open: true,
            width: 800,
          }),
        )
      }
      title='Variant Attributes'
      options={{ showButton: can_create }}
      additionalFilter={
        <Col xs={24} sm={12} lg={4}>
          <Select
            style={{ width: '100%' }}
            placeholder='Filter by Type'
            allowClear
            value={query.type}
            onChange={(val) => setQuery({ type: val })}
            options={[
              { label: 'SELECT', value: 'SELECT' },
              { label: 'COLOR', value: 'COLOR' },
              { label: 'RADIO', value: 'RADIO' },
              { label: 'TEXT', value: 'TEXT' },
            ]}
          />
        </Col>
      }
    >
      <AntTable<IAttributeList>
        dataSource={data?.data || []}
        rowKey='id'
        loading={isLoading || isFetching}
        bordered
        total={data?.total}
        columns={[
          {
            dataIndex: 'name',
            key: 'name',
            title: 'Attribute Name',
            render: (text: string, record: IAttributeList) => (
              <div>
                <strong>{text}</strong>
                <div style={{ fontSize: 12, color: '#8c8c8c' }}>{record.slug}</div>
              </div>
            ),
          },
          {
            dataIndex: 'type',
            key: 'type',
            title: 'Type',
            width: 110,
            render: (type: string) => <Tag color='purple'>{type}</Tag>,
          },
          {
            dataIndex: 'values',
            key: 'values',
            title: 'Values',
            render: (values: IAttributeList['values'], record: IAttributeList) =>
              values?.length ? (
                <Space wrap size={4}>
                  {values.map((v, idx) => (
                    <Tag key={v.id || idx}>
                      {record.type === 'COLOR' && v.color_code && (
                        <span
                          style={{
                            display: 'inline-block',
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            backgroundColor: v.color_code,
                            border: '1px solid rgba(0,0,0,0.2)',
                            marginRight: 6,
                            verticalAlign: 'middle',
                          }}
                        />
                      )}
                      {v.value}
                    </Tag>
                  ))}
                </Space>
              ) : (
                '—'
              ),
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
                        title: 'Update Attribute',
                        content: <UpdateAttribute id={record.id} />,
                        open: true,
                        width: 800,
                      }),
                    )
                  }
                />
                <DeleteButton
                  can_delete={can_delete}
                  onClick={() => deleteAttribute(record.id)}
                  loading={isDeleting}
                />
              </Space>
            ),
          },
        ]}
      />
    </ContainerLayout>
  );
};

export default AttributeList;
