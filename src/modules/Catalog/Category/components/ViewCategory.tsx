import { Card, Descriptions, Space, Spin, Tag } from 'antd';
import { useGetSingleCategoryQuery } from '../api/categoryEndpoints';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { CustomImage } from '../../../../common/components/Image';

type Props = {
  id: string | number;
};

const ViewCategory = ({ id }: Props) => {
  const { data, isLoading } = useGetSingleCategoryQuery(id);
  const category = data?.data;

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <Spin size='large' />
      </div>
    );
  }

  if (!category) {
    return null;
  }

  return (
    <Card className='modal-container'>
      <Descriptions bordered column={2}>
        <Descriptions.Item label='Category Name'>
          <strong>{category.name}</strong>
        </Descriptions.Item>
        <Descriptions.Item label='Parent Category'>
          {category.parent_name || 'Root Category'}
        </Descriptions.Item>
        <Descriptions.Item label='Status'>
          <Tag color={category.status === 'ACTIVE' ? 'green' : 'red'}>
            {category.status}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Display Order'>
          {category.display_order ?? 0}
        </Descriptions.Item>
        <Descriptions.Item label='Subcategories Count'>
          {category.children_count ?? 0}
        </Descriptions.Item>
        <Descriptions.Item label='Products Count'>
          {category.products_count ?? 0}
        </Descriptions.Item>
        <Descriptions.Item label='Image' span={2}>
          <CustomImage
            src={category.image}
            alt={category.name}
            width={100}
            height={100}
            style={{ objectFit: 'cover', borderRadius: 8 }}
          />
        </Descriptions.Item>
        <Descriptions.Item label='Created At'>
          {category.created_at ? dateAndTimeFormat(category.created_at) : 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Updated At'>
          {category.updated_at ? dateAndTimeFormat(category.updated_at) : 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Default Variant Attributes' span={2}>
          {category.attributes?.length ? (
            <Space wrap size={4}>
              {category.attributes.map((attr) => (
                <Tag key={attr.id} color='purple'>
                  {attr.name} ({attr.type})
                </Tag>
              ))}
            </Space>
          ) : category.inherited_attributes?.length ? (
            <Space wrap size={4}>
              {category.inherited_attributes.map((attr) => (
                <Tag key={attr.id} color='geekblue'>
                  {attr.name} ({attr.type})
                </Tag>
              ))}
              <Tag color='blue'>Inherited from Parent</Tag>
            </Space>
          ) : (
            'None'
          )}
        </Descriptions.Item>
        <Descriptions.Item label='Description' span={2}>
          {category.description || 'No description provided'}
        </Descriptions.Item>
      </Descriptions>
    </Card>
  );
};

export default ViewCategory;
