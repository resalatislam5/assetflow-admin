import { Card, Col, Descriptions, Row, Spin, Statistic, Tag, Typography } from 'antd';
import { useGetSingleBrandQuery } from '../api/brandEndpoints';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { CustomImage } from '../../../../common/components/Image';

type Props = {
  id: string | number;
};

const ViewBrand = ({ id }: Props) => {
  const { data, isLoading } = useGetSingleBrandQuery(id);
  const brand = data?.data;

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <Spin size='large' />
      </div>
    );
  }

  if (!brand) {
    return null;
  }

  const summary = brand.summary;

  return (
    <Card className='modal-container'>
      <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card size='small'>
            <Statistic
              title='Total Products'
              value={summary?.total_products ?? brand.products_count ?? 0}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size='small'>
            <Statistic
              title='Stock Qty'
              value={summary?.total_stock_qty ?? 0}
              precision={2}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size='small'>
            <Statistic
              title='Stock Value'
              value={summary?.total_stock_value ?? 0}
              prefix='৳'
              precision={2}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size='small'>
            <Statistic
              title='Total Sales'
              value={summary?.total_sales_amount ?? 0}
              prefix='৳'
              precision={2}
            />
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              Sold Qty: {Number(summary?.total_sold_qty ?? 0).toLocaleString()}
            </Typography.Text>
          </Card>
        </Col>
      </Row>

      <Descriptions bordered column={2}>
        <Descriptions.Item label='Brand Name'>
          <strong>{brand.name}</strong>
        </Descriptions.Item>
        <Descriptions.Item label='Status'>
          <Tag color={brand.status === 'ACTIVE' ? 'green' : 'red'}>
            {brand.status}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Official Website' span={2}>
          {brand.website ? (
            <Typography.Link
              href={brand.website}
              target='_blank'
              rel='noopener noreferrer'
            >
              {brand.website}
            </Typography.Link>
          ) : (
            'N/A'
          )}
        </Descriptions.Item>
        <Descriptions.Item label='Created At'>
          {brand.created_at ? dateAndTimeFormat(brand.created_at) : 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Updated At'>
          {brand.updated_at ? dateAndTimeFormat(brand.updated_at) : 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Brand Logo' span={2}>
          <CustomImage
            src={brand.logo}
            alt={brand.name}
            width={100}
            height={100}
            style={{ objectFit: 'contain', borderRadius: 8, border: '1px solid #f0f0f0', padding: 4 }}
          />
        </Descriptions.Item>
        <Descriptions.Item label='Description' span={2}>
          {brand.description || 'No description provided'}
        </Descriptions.Item>
      </Descriptions>
    </Card>
  );
};

export default ViewBrand;
