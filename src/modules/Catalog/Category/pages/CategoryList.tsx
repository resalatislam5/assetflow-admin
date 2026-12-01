import { Col, Segmented, Select, Space, Table, Tag } from 'antd';
import { useState } from 'react';
import { openModal } from '../../../../app/features/modalSlice';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import AntTable from '../../../../common/Table/AntTable';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { getStatusTag } from '../../../../common/utils/status';
import { ImagePreview } from '../../../../common/components/Image';
import DeleteButton from '../../../../common/Button/DeleteButton';
import EditButton from '../../../../common/Button/EditButton';
import ViewButton from '../../../../common/Button/ViewButton';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import {
  TreeSelectCategory,
  useGetCategoryTreeSelectQuery,
} from '../../../../common/SelectWithApi';
import {
  useDeleteCategoryMutation,
  useGetCategoryListQuery,
} from '../api/categoryEndpoints';
import CreateCategory from '../components/CreateCategory';
import UpdateCategory from '../components/UpdateCategory';
import ViewCategory from '../components/ViewCategory';
import type {
  ICategoryList,
  ICategoryQuery,
  ICategoryTreeItem,
} from '../types/categoryTypes';

const cleanTreeNodes = (nodes: ICategoryTreeItem[]): ICategoryTreeItem[] =>
  nodes.map((node) => ({
    ...node,
    children:
      node.children && node.children.length > 0
        ? cleanTreeNodes(node.children)
        : undefined,
  }));

const CategoryList = () => {
  const { can_create, can_delete, can_update } = useCheckPermission('CATEGORY');
  const dispatch = useAppDispatch();
  const [viewMode, setViewMode] = useState<'LIST' | 'TREE'>('LIST');
  const { query, setQuery } = useQueryParams<ICategoryQuery>();
  const { data, isLoading, isFetching } = useGetCategoryListQuery(query);
  const {
    data: treeData,
    isLoading: isTreeLoading,
    isFetching: isTreeFetching,
  } = useGetCategoryTreeSelectQuery(undefined, { skip: viewMode !== 'TREE' });
  const [deleteCategory, { isLoading: isDeleting }] =
    useDeleteCategoryMutation();

  const renderActions = (id: number | string) => (
    <Space>
      <ViewButton
        onClick={() =>
          dispatch(
            openModal({
              title: 'View Category',
              content: <ViewCategory id={id} />,
              open: true,
              width: 800,
            }),
          )
        }
      />
      <EditButton
        can_update={can_update}
        onClick={() =>
          dispatch(
            openModal({
              title: 'Update Category',
              content: <UpdateCategory id={id} />,
              open: true,
              width: 800,
            }),
          )
        }
      />
      <DeleteButton
        can_delete={can_delete}
        onClick={() => deleteCategory(id)}
        loading={isDeleting}
      />
    </Space>
  );

  return (
    <ContainerLayout
      onClick={() =>
        dispatch(
          openModal({
            title: 'Create Category',
            content: <CreateCategory />,
            open: true,
            width: 800,
          }),
        )
      }
      title='Category List'
      options={{ showButton: can_create, showSearch: viewMode === 'LIST' }}
      additionalFilter={
        <>
          {viewMode === 'LIST' && (
            <>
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
              <Col xs={24} sm={12} lg={4}>
                <Select
                  style={{ width: '100%' }}
                  placeholder='Category Level'
                  allowClear
                  value={
                    query.is_root !== undefined
                      ? String(query.is_root)
                      : undefined
                  }
                  onChange={(val) => setQuery({ is_root: val })}
                  options={[
                    { label: 'Root Categories', value: 'true' },
                    { label: 'Subcategories', value: 'false' },
                  ]}
                />
              </Col>
              <Col xs={24} sm={12} lg={4}>
                <TreeSelectCategory
                  standalone
                  placeholder='Filter by Parent'
                  value={query.parent_id ? Number(query.parent_id) : undefined}
                  onChange={(val) =>
                    setQuery({ parent_id: val ? Number(val) : undefined })
                  }
                />
              </Col>
            </>
          )}
          <Col>
            <Segmented
              value={viewMode}
              onChange={(val) => setViewMode(val as 'LIST' | 'TREE')}
              options={[
                { label: 'Table View', value: 'LIST' },
                { label: 'Tree View', value: 'TREE' },
              ]}
            />
          </Col>
        </>
      }
    >
      {viewMode === 'LIST' ? (
        <AntTable<ICategoryList>
          dataSource={data?.data || []}
          rowKey='id'
          loading={isLoading || isFetching}
          bordered
          total={data?.total}
          columns={[
            {
              dataIndex: 'image',
              key: 'image',
              title: 'Image',
              width: 80,
              render: (image: string) => (
                <ImagePreview src={image} width={42} height={42} />
              ),
            },
            {
              dataIndex: 'name',
              key: 'name',
              title: 'Name',
              render: (text: string) => <strong>{text}</strong>,
            },
            {
              dataIndex: 'parent_name',
              key: 'parent_name',
              title: 'Parent Category',
              render: (text: string) =>
                text ? <Tag color='blue'>{text}</Tag> : <Tag>Root</Tag>,
            },
            {
              dataIndex: 'children_count',
              key: 'children_count',
              title: 'Subcategories',
              width: 120,
              render: (count: number) => count ?? 0,
            },
            {
              dataIndex: 'products_count',
              key: 'products_count',
              title: 'Products',
              width: 100,
              render: (count: number) => count ?? 0,
            },
            {
              dataIndex: 'display_order',
              key: 'display_order',
              title: 'Order',
              width: 80,
            },
            {
              dataIndex: 'status',
              key: 'status',
              title: 'Status',
              width: 100,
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
              width: 180,
              render: (_, record) => renderActions(record.id),
            },
          ]}
        />
      ) : (
        <Table<ICategoryTreeItem>
          dataSource={cleanTreeNodes(treeData?.data || [])}
          rowKey='id'
          loading={isTreeLoading || isTreeFetching}
          bordered
          pagination={false}
          expandable={{ defaultExpandAllRows: true }}
          columns={[
            {
              dataIndex: 'image',
              key: 'image',
              title: 'Image',
              width: 80,
              render: (image: string) => (
                <ImagePreview src={image} width={40} height={40} />
              ),
            },
            {
              dataIndex: 'name',
              key: 'name',
              title: 'Category Hierarchy',
              render: (text: string) => <strong>{text}</strong>,
            },
            {
              dataIndex: 'display_order',
              key: 'display_order',
              title: 'Order',
              width: 90,
            },
            {
              dataIndex: 'status',
              key: 'status',
              title: 'Status',
              width: 110,
              render: (status: 'ACTIVE' | 'INACTIVE' | undefined, record: ICategoryTreeItem) =>
                getStatusTag(status || (record.is_active ? 'ACTIVE' : 'INACTIVE')),
            },
            {
              title: 'Action',
              key: 'action',
              width: 180,
              render: (_, record) => renderActions(record.id),
            },
          ]}
        />
      )}
    </ContainerLayout>
  );
};

export default CategoryList;
