import {
  AppstoreOutlined,
  BarcodeOutlined,
  CopyOutlined,
  DollarOutlined,
  EditOutlined,
  FileTextOutlined,
  InboxOutlined,
  PictureOutlined,
  PrinterOutlined,
  SafetyCertificateOutlined,
  TagsOutlined,
} from '@ant-design/icons';
import {
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Flex,
  Image,
  Row,
  Space,
  Spin,
  Table,
  Tabs,
  Tag,
  theme,
  Typography,
} from 'antd';
import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { openModal } from '../../../../app/features/modalSlice';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import { useGetAttributeSelectQuery } from '../../../../common/SelectWithApi/SelectEndpoints';
import { useGetSingleProductQuery } from '../api/productEndpoints';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { CustomImage } from '../../../../common/components/Image';
import BarcodeLabelModal from './BarcodeLabelModal';
import type {
  IProductBarcode,
  IProductComboItem,
  IProductLocationStock,
  IProductPriceTier,
  IProductStockLog,
  IProductUnit,
  IProductVariant,
} from '../types/productTypes';

type Props = {
  id: string | number;
};

const sanitizeRichHtml = (html: string): string => {
  if (!html) return '';
  if (typeof window === 'undefined' || typeof DOMParser === 'undefined') {
    return html;
  }
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  doc
    .querySelectorAll('script, style, iframe, object, embed, link, meta')
    .forEach((el) => el.remove());
  doc.querySelectorAll('*').forEach((el) => {
    Array.from(el.attributes).forEach((attr) => {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (
        name.startsWith('on') ||
        name === 'formaction' ||
        ((name === 'href' || name === 'src') &&
          (val.startsWith('javascript:') || val.startsWith('data:')))
      ) {
        el.removeAttribute(attr.name);
      }
    });
  });
  return doc.body.innerHTML;
};

const ViewProduct = ({ id }: Props) => {
  const { token } = theme.useToken();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { can_create, can_update } = useCheckPermission('PRODUCT');
  const { data, isLoading } = useGetSingleProductQuery(id);
  const { data: attributeData } = useGetAttributeSelectQuery(undefined, {
    skip: !data?.data?.variants?.length,
  });
  const product = data?.data;

  const colorCodeMap = useMemo(() => {
    const map = new Map<string, string>();
    (attributeData?.data || []).forEach((attr) => {
      if (attr.type === 'COLOR') {
        (attr.values || []).forEach((val) => {
          if (val.color_code) {
            map.set(
              `${attr.name.trim().toLowerCase()}::${val.value.trim().toLowerCase()}`,
              val.color_code,
            );
          }
        });
      }
    });
    return map;
  }, [attributeData?.data]);

  const sanitizedDescription = useMemo(
    () => (product?.description ? sanitizeRichHtml(product.description) : ''),
    [product],
  );

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0' }}>
        <Spin size='large' />
      </div>
    );
  }

  if (!product) {
    return (
      <Empty description='Product not found'>
        <Button type='primary' onClick={() => navigate('/catalog/products')}>
          Back to Products
        </Button>
      </Empty>
    );
  }

  const statusColorMap: Record<string, string> = {
    ACTIVE: 'green',
    DRAFT: 'orange',
    ARCHIVED: 'default',
  };

  const variantNameById = new Map<number, string>();
  (product.variants || []).forEach((v) => {
    if (v.id) {
      variantNameById.set(Number(v.id), `${v.variant_name} (${v.sku})`);
    }
  });

  const renderVariantLabel = (variantId?: number | string | null) => {
    if (!variantId) return 'All Variants';
    return variantNameById.get(Number(variantId)) || `Variant #${variantId}`;
  };

  const cardStyle = {
    borderRadius: 10,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
    height: '100%',
  };

  const headStyle = {
    background: token.colorFillAlter,
    borderBottom: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: '10px 10px 0 0',
    padding: '10px 16px',
    minHeight: 'auto',
  };

  const stockVal = Number(product.stock_quantity || 0);
  const alertQty = Number(product.alert_quantity ?? 5);
  const stockColor =
    product.product_type === 'SERVICE'
      ? 'blue'
      : stockVal <= 0
        ? 'red'
        : stockVal <= alertQty
          ? 'orange'
          : 'green';

  const basePrice = Number(product.base_price || 0);
  const purchasePrice = Number(product.purchase_price || 0);
  const profit = basePrice - purchasePrice;
  const marginPct = basePrice > 0 ? (profit / basePrice) * 100 : 0;

  const galleryImages = (product.images || []).filter(
    (img) => !img.is_primary && img.image_url !== product.primary_image,
  );

  return (
    <Space direction='vertical' size={20} style={{ width: '100%' }}>
      <div
        style={{
          padding: 20,
          borderRadius: 12,
          background: token.colorFillAlter,
          border: `1px solid ${token.colorBorderSecondary}`,
        }}
      >
        <Flex justify='space-between' align='center' wrap='wrap' gap={16}>
          <Flex align='center' gap={16} wrap='wrap'>
            {product.primary_image ? (
              <CustomImage
                src={product.primary_image}
                alt={product.title}
                width={84}
                height={84}
                style={{
                  objectFit: 'cover',
                  borderRadius: 10,
                  border: `1px solid ${token.colorBorderSecondary}`,
                  background: token.colorBgContainer,
                }}
              />
            ) : (
              <div
                style={{
                  width: 84,
                  height: 84,
                  borderRadius: 10,
                  border: `1px dashed ${token.colorBorder}`,
                  background: token.colorBgContainer,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <PictureOutlined
                  style={{ fontSize: 28, color: token.colorTextQuaternary }}
                />
              </div>
            )}

            <div>
              <Flex align='center' gap={8} wrap='wrap'>
                <Typography.Title level={4} style={{ margin: 0 }}>
                  {product.title}
                </Typography.Title>
                <Tag color={statusColorMap[product.status] || 'default'}>
                  {product.status}
                </Tag>
                {product.is_pos_favorite && (
                  <Tag color='magenta'>POS FAVORITE</Tag>
                )}
              </Flex>

              <Space wrap size={8} style={{ marginTop: 8 }}>
                <Typography.Text type='secondary' style={{ fontSize: 13 }}>
                  SKU: <Typography.Text strong>{product.sku}</Typography.Text>
                </Typography.Text>
                {product.short_code && (
                  <Tag color='cyan' style={{ margin: 0 }}>
                    {product.short_code}
                  </Tag>
                )}
                <Tag color='geekblue' style={{ margin: 0 }}>
                  {product.product_type || 'STANDARD'}
                </Tag>
                {product.tracking_type && product.tracking_type !== 'NONE' && (
                  <Tag color='purple' style={{ margin: 0 }}>
                    {product.tracking_type}
                  </Tag>
                )}
                {product.category_name && (
                  <Tag color='blue' style={{ margin: 0 }}>
                    {product.category_name}
                  </Tag>
                )}
                {product.brand_name && (
                  <Tag color='purple' style={{ margin: 0 }}>
                    {product.brand_name}
                  </Tag>
                )}
              </Space>
            </div>
          </Flex>

          <Space wrap>
            <Button
              icon={<PrinterOutlined />}
              onClick={() =>
                dispatch(
                  openModal({
                    title: 'Print Barcode Label',
                    content: <BarcodeLabelModal products={[product]} />,
                    open: true,
                    width: 1000,
                  }),
                )
              }
            >
              Print Barcode
            </Button>
            {can_create && (
              <Button
                icon={<CopyOutlined />}
                onClick={() =>
                  navigate(`/catalog/products/create?duplicateFrom=${product.id}`)
                }
              >
                Duplicate
              </Button>
            )}
            {can_update && (
              <Button
                type='primary'
                icon={<EditOutlined />}
                onClick={() => navigate(`/catalog/products/edit/${product.id}`)}
              >
                Edit Product
              </Button>
            )}
          </Space>
        </Flex>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card size='small' style={cardStyle}>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              Stock On Hand
            </Typography.Text>
            <Flex align='center' justify='space-between' style={{ marginTop: 6 }}>
              <Typography.Title level={4} style={{ margin: 0 }}>
                {product.product_type === 'SERVICE'
                  ? 'Service'
                  : `${stockVal} ${product.unit || 'PCS'}`}
              </Typography.Title>
              <Tag color={stockColor} style={{ margin: 0 }}>
                {product.product_type === 'SERVICE'
                  ? 'NON-STOCK'
                  : stockVal <= 0
                    ? 'OUT OF STOCK'
                    : stockVal <= alertQty
                      ? 'LOW STOCK'
                      : 'IN STOCK'}
              </Tag>
            </Flex>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              Low Stock Alert: {alertQty} {product.unit || 'PCS'}
            </Typography.Text>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card size='small' style={cardStyle}>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              Base / Selling Price
            </Typography.Text>
            <Flex align='center' justify='space-between' style={{ marginTop: 6 }}>
              <Typography.Title level={4} style={{ margin: 0, color: token.colorPrimary }}>
                ৳{basePrice.toFixed(2)}
              </Typography.Title>
              {product.special_price ? (
                <Tag color='green' style={{ margin: 0 }}>
                  Sale: ৳{Number(product.special_price).toFixed(2)}
                </Tag>
              ) : null}
            </Flex>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              MRP: ৳{Number(product.mrp || 0).toFixed(2)} | Wholesale: ৳
              {Number(product.wholesale_price || 0).toFixed(2)}
            </Typography.Text>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card size='small' style={cardStyle}>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              Purchase Cost & Margin
            </Typography.Text>
            <Flex align='center' justify='space-between' style={{ marginTop: 6 }}>
              <Typography.Title level={4} style={{ margin: 0 }}>
                ৳{purchasePrice.toFixed(2)}
              </Typography.Title>
              <Tag color={profit >= 0 ? 'green' : 'red'} style={{ margin: 0 }}>
                {marginPct.toFixed(1)}% Margin
              </Tag>
            </Flex>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              Est. Profit: ৳{profit.toFixed(2)} / {product.unit || 'PCS'}
            </Typography.Text>
          </Card>
        </Col>

        <Col xs={24} sm={12} lg={6}>
          <Card size='small' style={cardStyle}>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              Unit, Tax & Warranty
            </Typography.Text>
            <Flex align='center' justify='space-between' style={{ marginTop: 6 }}>
              <Typography.Title level={4} style={{ margin: 0 }}>
                {product.unit_name
                  ? `${product.unit_name} (${product.unit || 'PCS'})`
                  : product.unit || 'PCS'}
              </Typography.Title>
              {product.allow_fractional_qty && (
                <Tag color='green' style={{ margin: 0 }}>
                  Fractional
                </Tag>
              )}
            </Flex>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              VAT: {Number(product.vat_rate || 0).toFixed(2)}% ({product.tax_type || 'INCLUSIVE'})
              {' • '}
              {product.has_warranty ? `${product.warranty_days || 0}d Warranty` : 'No Warranty'}
            </Typography.Text>
          </Card>
        </Col>
      </Row>

      <Tabs
        defaultActiveKey='overview'
        items={[
          {
            key: 'overview',
            label: 'Overview & Pricing',
            children: (
              <Space direction='vertical' size={16} style={{ width: '100%' }}>
                <Row gutter={[16, 16]}>
                  <Col xs={24} lg={12}>
                    <Card
                      size='small'
                      style={cardStyle}
                      styles={{ header: headStyle }}
                      title={
                        <Flex align='center' gap={8}>
                          <AppstoreOutlined style={{ color: token.colorPrimary }} />
                          <span>Catalog & Identification</span>
                        </Flex>
                      }
                    >
                      <Descriptions column={1} size='small'>
                        <Descriptions.Item label='SKU'>{product.sku}</Descriptions.Item>
                        <Descriptions.Item label='Barcode'>
                          {product.barcode || 'N/A'}
                        </Descriptions.Item>
                        <Descriptions.Item label='Short Code'>
                          {product.short_code || 'N/A'}
                        </Descriptions.Item>
                        <Descriptions.Item label='Category'>
                          {product.category_name || 'None'}
                        </Descriptions.Item>
                        <Descriptions.Item label='Brand'>
                          {product.brand_name || 'None'}
                        </Descriptions.Item>
                        <Descriptions.Item label='Created At'>
                          {product.created_at ? dateAndTimeFormat(product.created_at) : 'N/A'}
                        </Descriptions.Item>
                        <Descriptions.Item label='Updated At'>
                          {product.updated_at ? dateAndTimeFormat(product.updated_at) : 'N/A'}
                        </Descriptions.Item>
                      </Descriptions>
                    </Card>
                  </Col>

                  <Col xs={24} lg={12}>
                    <Card
                      size='small'
                      style={cardStyle}
                      styles={{ header: headStyle }}
                      title={
                        <Flex align='center' gap={8}>
                          <DollarOutlined style={{ color: token.colorPrimary }} />
                          <span>Pricing, Tax & POS Options</span>
                        </Flex>
                      }
                    >
                      <Descriptions column={1} size='small'>
                        <Descriptions.Item label='Purchase Price'>
                          ৳{purchasePrice.toFixed(2)}
                        </Descriptions.Item>
                        <Descriptions.Item label='Base / Selling Price'>
                          <strong>৳{basePrice.toFixed(2)}</strong>
                        </Descriptions.Item>
                        <Descriptions.Item label='MRP'>
                          ৳{Number(product.mrp || 0).toFixed(2)}
                        </Descriptions.Item>
                        <Descriptions.Item label='Wholesale Price'>
                          ৳{Number(product.wholesale_price || 0).toFixed(2)}
                        </Descriptions.Item>
                        <Descriptions.Item label='Min Selling Price'>
                          ৳{Number(product.min_selling_price || 0).toFixed(2)}
                        </Descriptions.Item>
                        <Descriptions.Item label='Special Price'>
                          {product.special_price
                            ? `৳${Number(product.special_price).toFixed(2)}${
                                product.special_price_start || product.special_price_end
                                  ? ` (${product.special_price_start ? dateAndTimeFormat(product.special_price_start) : 'Open'} – ${product.special_price_end ? dateAndTimeFormat(product.special_price_end) : 'Open'})`
                                  : ''
                              }`
                            : 'None'}
                        </Descriptions.Item>
                        <Descriptions.Item label='Tax & VAT'>
                          {Number(product.vat_rate || 0).toFixed(2)}% ({product.tax_type || 'INCLUSIVE'})
                        </Descriptions.Item>
                        <Descriptions.Item label='POS Display Order'>
                          {product.is_pos_favorite
                            ? `Pinned (Order: ${product.pos_display_order || 0})`
                            : 'Not Pinned'}
                        </Descriptions.Item>
                      </Descriptions>
                    </Card>
                  </Col>
                </Row>

                {(product.short_description ||
                  sanitizedDescription ||
                  galleryImages.length > 0) && (
                  <Row gutter={[16, 16]}>
                    {(product.short_description || sanitizedDescription) && (
                      <Col xs={24} lg={galleryImages.length > 0 ? 14 : 24}>
                        <Card
                          size='small'
                          style={cardStyle}
                          styles={{ header: headStyle }}
                          title={
                            <Flex align='center' gap={8}>
                              <FileTextOutlined style={{ color: token.colorPrimary }} />
                              <span>Descriptions</span>
                            </Flex>
                          }
                        >
                          {product.short_description && (
                            <div style={{ marginBottom: sanitizedDescription ? 12 : 0 }}>
                              <Typography.Text type='secondary' style={{ fontSize: 12 }}>
                                Short Description
                              </Typography.Text>
                              <div>{product.short_description}</div>
                            </div>
                          )}
                          {sanitizedDescription && (
                            <div>
                              <Typography.Text type='secondary' style={{ fontSize: 12 }}>
                                Full Description
                              </Typography.Text>
                              <div
                                dangerouslySetInnerHTML={{
                                  __html: sanitizedDescription,
                                }}
                              />
                            </div>
                          )}
                        </Card>
                      </Col>
                    )}

                    {galleryImages.length > 0 && (
                      <Col
                        xs={24}
                        lg={
                          product.short_description || sanitizedDescription
                            ? 10
                            : 24
                        }
                      >
                        <Card
                          size='small'
                          style={cardStyle}
                          styles={{ header: headStyle }}
                          title={
                            <Flex align='center' gap={8}>
                              <PictureOutlined style={{ color: token.colorPrimary }} />
                              <span>Gallery Images ({galleryImages.length})</span>
                            </Flex>
                          }
                        >
                          <Image.PreviewGroup>
                            <Space wrap size='middle'>
                              {galleryImages.map((img) => (
                                <CustomImage
                                  key={img.id || img.image_url}
                                  src={img.image_url}
                                  alt={img.alt_text || product.title}
                                  width={90}
                                  height={90}
                                  style={{ objectFit: 'cover', borderRadius: 8 }}
                                />
                              ))}
                            </Space>
                          </Image.PreviewGroup>
                        </Card>
                      </Col>
                    )}
                  </Row>
                )}

      {product.variants && product.variants.length > 0 && (
        <Card
          size='small'
          style={cardStyle}
          styles={{ header: headStyle }}
          title={
            <Flex align='center' gap={8}>
              <TagsOutlined style={{ color: token.colorPrimary }} />
              <span>Product Variants ({product.variants.length})</span>
            </Flex>
          }
        >
          <Table<IProductVariant>
            dataSource={product.variants}
            rowKey='id'
            pagination={false}
            size='small'
            bordered
            scroll={{ x: true }}
            columns={[
              {
                title: 'Image',
                dataIndex: 'image_url',
                key: 'image_url',
                width: 60,
                render: (val) =>
                  val ? <CustomImage src={val} width={36} height={36} /> : '—',
              },
              {
                title: 'Variant Name',
                dataIndex: 'variant_name',
                key: 'variant_name',
              },
              {
                title: 'Attributes',
                dataIndex: 'attributes_json',
                key: 'attributes_json',
                render: (attrs: Record<string, unknown> | undefined) => {
                  const entries = Object.entries(attrs || {}).filter(
                    ([, val]) =>
                      val !== undefined &&
                      val !== null &&
                      String(val).trim() !== '',
                  );
                  return entries.length > 0 ? (
                    <Space wrap size={4}>
                      {entries.map(([k, v]) => {
                        const colorCode = colorCodeMap.get(
                          `${k.trim().toLowerCase()}::${String(v).trim().toLowerCase()}`,
                        );
                        return (
                          <Tag key={k} color='blue' style={{ margin: 0 }}>
                            {colorCode && (
                              <span
                                style={{
                                  display: 'inline-block',
                                  width: 10,
                                  height: 10,
                                  borderRadius: '50%',
                                  backgroundColor: colorCode,
                                  border: '1px solid rgba(0,0,0,0.2)',
                                  marginRight: 6,
                                  verticalAlign: 'middle',
                                }}
                              />
                            )}
                            {k}: {String(v)}
                          </Tag>
                        );
                      })}
                    </Space>
                  ) : (
                    '—'
                  );
                },
              },
              { title: 'SKU', dataIndex: 'sku', key: 'sku' },
              {
                title: 'Short Code',
                dataIndex: 'short_code',
                key: 'short_code',
                render: (val) => val || '—',
              },
              {
                title: 'Barcode',
                dataIndex: 'barcode',
                key: 'barcode',
                render: (val) => val || '—',
              },
              {
                title: 'Purchase Price',
                dataIndex: 'purchase_price',
                key: 'purchase_price',
                render: (val) =>
                  val !== undefined && val !== null
                    ? `৳${Number(val).toFixed(2)}`
                    : '—',
              },
              {
                title: 'Price',
                dataIndex: 'price',
                key: 'price',
                render: (val) => `৳${Number(val).toFixed(2)}`,
              },
              {
                title: 'MRP',
                dataIndex: 'mrp',
                key: 'mrp',
                render: (val) => (val ? `৳${Number(val).toFixed(2)}` : '—'),
              },
              {
                title: 'Wholesale Price',
                dataIndex: 'wholesale_price',
                key: 'wholesale_price',
                render: (val) => (val ? `৳${Number(val).toFixed(2)}` : '—'),
              },
              {
                title: 'Min Selling Price',
                dataIndex: 'min_selling_price',
                key: 'min_selling_price',
                render: (val) => (val ? `৳${Number(val).toFixed(2)}` : '—'),
              },
              {
                title: 'Special Price',
                dataIndex: 'special_price',
                key: 'special_price',
                render: (val) => (val ? `৳${Number(val).toFixed(2)}` : '—'),
              },
              {
                title: 'Stock',
                dataIndex: 'stock_quantity',
                key: 'stock_quantity',
                render: (val) => (
                  <Tag color={Number(val || 0) <= 0 ? 'red' : 'green'}>
                    {Number(val || 0)} {product.unit || 'PCS'}
                  </Tag>
                ),
              },
              {
                title: 'Status',
                dataIndex: 'is_active',
                key: 'is_active',
                render: (active) => (
                  <Tag color={active ? 'green' : 'red'}>
                    {active ? 'ACTIVE' : 'INACTIVE'}
                  </Tag>
                ),
              },
            ]}
          />
        </Card>
      )}

      {product.product_units && product.product_units.length > 0 && (
        <Card
          size='small'
          style={cardStyle}
          styles={{ header: headStyle }}
          title={
            <Flex align='center' gap={8}>
              <InboxOutlined style={{ color: token.colorPrimary }} />
              <span>Alternate Units & Pack Pricing ({product.product_units.length})</span>
            </Flex>
          }
        >
          <Table<IProductUnit>
            dataSource={product.product_units}
            rowKey={(r) => String(r.id || r.unit_id)}
            pagination={false}
            size='small'
            bordered
            scroll={{ x: true }}
            columns={[
              {
                title: 'Variant',
                dataIndex: 'variant_id',
                key: 'variant_id',
                render: (val) => renderVariantLabel(val),
              },
              {
                title: 'Unit',
                key: 'unit',
                render: (_, r) => (
                  <span>
                    <strong>{r.unit_name || r.unit_code}</strong> ({r.unit_code})
                  </span>
                ),
              },
              {
                title: 'Conversion',
                key: 'conversion',
                render: (_, r) => (
                  <span>
                    1 {r.unit_code} = <strong>{Number(r.conversion_factor)}</strong> {product.unit || 'BASE'}
                    {r.parent_unit_code && r.parent_conversion_qty
                      ? ` (${Number(r.parent_conversion_qty)} ${r.parent_unit_code})`
                      : ''}
                  </span>
                ),
              },
              {
                title: 'Purchase Price',
                dataIndex: 'purchase_price',
                key: 'purchase_price',
                render: (val) => `৳${Number(val || 0).toFixed(2)}`,
              },
              {
                title: 'Selling Price',
                dataIndex: 'selling_price',
                key: 'selling_price',
                render: (val) => <strong>৳{Number(val || 0).toFixed(2)}</strong>,
              },
              {
                title: 'Wholesale',
                dataIndex: 'wholesale_price',
                key: 'wholesale_price',
                render: (val) => (val ? `৳${Number(val).toFixed(2)}` : '—'),
              },
              {
                title: 'Min Price',
                dataIndex: 'min_selling_price',
                key: 'min_selling_price',
                render: (val) => (val ? `৳${Number(val).toFixed(2)}` : '—'),
              },
              {
                title: 'Barcode',
                dataIndex: 'barcode',
                key: 'barcode',
                render: (val) => val || '—',
              },
              {
                title: 'Defaults',
                key: 'defaults',
                render: (_, r) => (
                  <Space size={4}>
                    {r.is_default_purchase && <Tag color='cyan'>Purchase</Tag>}
                    {r.is_default_sale && <Tag color='blue'>Sale</Tag>}
                    {!r.is_default_purchase && !r.is_default_sale && '—'}
                  </Space>
                ),
              },
              {
                title: 'Status',
                dataIndex: 'is_active',
                key: 'is_active',
                render: (active) => (
                  <Tag color={active !== false ? 'green' : 'red'}>
                    {active !== false ? 'ACTIVE' : 'INACTIVE'}
                  </Tag>
                ),
              },
            ]}
          />
        </Card>
      )}

      {product.price_tiers && product.price_tiers.length > 0 && (
        <Card
          size='small'
          style={cardStyle}
          styles={{ header: headStyle }}
          title={
            <Flex align='center' gap={8}>
              <DollarOutlined style={{ color: token.colorPrimary }} />
              <span>Quantity Tier Auto-Pricing ({product.price_tiers.length})</span>
            </Flex>
          }
        >
          <Table<IProductPriceTier>
            dataSource={product.price_tiers}
            rowKey={(r) => String(r.id || `${r.unit_id}-${r.min_qty}`)}
            pagination={false}
            size='small'
            bordered
            columns={[
              {
                title: 'Variant',
                dataIndex: 'variant_id',
                key: 'variant_id',
                render: (val) => renderVariantLabel(val),
              },
              {
                title: 'Unit',
                key: 'unit',
                render: (_, r) => `${r.unit_name || ''} (${r.unit_code || r.unit_id})`,
              },
              {
                title: 'Min Quantity',
                dataIndex: 'min_qty',
                key: 'min_qty',
                render: (val, r) => `${Number(val)}+ ${r.unit_code || ''}`,
              },
              {
                title: 'Tier Unit Price',
                dataIndex: 'unit_price',
                key: 'unit_price',
                render: (val) => <strong>৳{Number(val).toFixed(2)}</strong>,
              },
              {
                title: 'Status',
                dataIndex: 'is_active',
                key: 'is_active',
                render: (active) => (
                  <Tag color={active !== false ? 'green' : 'red'}>
                    {active !== false ? 'ACTIVE' : 'INACTIVE'}
                  </Tag>
                ),
              },
            ]}
          />
        </Card>
      )}

      {product.barcodes && product.barcodes.length > 0 && (
        <Card
          size='small'
          style={cardStyle}
          styles={{ header: headStyle }}
          title={
            <Flex align='center' gap={8}>
              <BarcodeOutlined style={{ color: token.colorPrimary }} />
              <span>Additional / Pack Barcodes ({product.barcodes.length})</span>
            </Flex>
          }
        >
          <Table<IProductBarcode>
            dataSource={product.barcodes}
            rowKey='id'
            pagination={false}
            size='small'
            bordered
            columns={[
              { title: 'Barcode', dataIndex: 'barcode', key: 'barcode' },
              {
                title: 'Variant',
                dataIndex: 'variant_id',
                key: 'variant_id',
                render: (val) => renderVariantLabel(val),
              },
              {
                title: 'Unit',
                key: 'unit',
                render: (_, r) =>
                  r.unit_name || r.unit_code
                    ? `${r.unit_name || ''} (${r.unit_code || ''})`
                    : 'Base Unit',
              },
              {
                title: 'Type',
                dataIndex: 'barcode_type',
                key: 'barcode_type',
                render: (val) => <Tag color='blue'>{val}</Tag>,
              },
              {
                title: 'Conversion Qty',
                dataIndex: 'conversion_qty',
                key: 'conversion_qty',
              },
            ]}
          />
        </Card>
      )}

      {product.combo_items && product.combo_items.length > 0 && (
        <Card
          size='small'
          style={cardStyle}
          styles={{ header: headStyle }}
          title={
            <Flex align='center' gap={8}>
              <SafetyCertificateOutlined style={{ color: token.colorPrimary }} />
              <span>Combo / Bundle Components ({product.combo_items.length})</span>
            </Flex>
          }
        >
          <Table<IProductComboItem>
            dataSource={product.combo_items}
            rowKey='id'
            pagination={false}
            size='small'
            bordered
            columns={[
              {
                title: 'Component Product',
                dataIndex: 'component_title',
                key: 'component_title',
                render: (val, rec) => (
                  <span>
                    {val} ({rec.component_sku})
                    {rec.component_variant_name ? ` — ${rec.component_variant_name}` : ''}
                  </span>
                ),
              },
              {
                title: 'Quantity',
                dataIndex: 'quantity',
                key: 'quantity',
              },
              {
                title: 'Component Price',
                dataIndex: 'component_price',
                key: 'component_price',
                render: (val) =>
                  val !== undefined ? `৳${Number(val).toFixed(2)}` : '—',
              },
            ]}
          />
        </Card>
      )}
              </Space>
            ),
          },
          {
            key: 'location_stocks',
            label: `Location Stock (${product.location_stocks?.length || 0})`,
            children: (
              <Card size='small' style={cardStyle}>
                <Table<IProductLocationStock>
                dataSource={product.location_stocks || []}
                rowKey='id'
                pagination={false}
                size='small'
                bordered
                scroll={{ x: true }}
                columns={[
                  {
                    title: 'Warehouse',
                    key: 'warehouse',
                    render: (_, r) => `${r.warehouse_name} (${r.warehouse_code})`,
                  },
                  {
                    title: 'Branch',
                    dataIndex: 'branch_name',
                    key: 'branch_name',
                    render: (val) => val || 'Central / Global',
                  },
                  {
                    title: 'Variant',
                    key: 'variant',
                    render: (_, r) =>
                      r.variant_name ? `${r.variant_name} (${r.variant_sku})` : 'Standard',
                  },
                  {
                    title: 'On Hand',
                    dataIndex: 'quantity_on_hand',
                    key: 'quantity_on_hand',
                    render: (val) => (
                      <Tag color={Number(val) <= 0 ? 'red' : 'green'}>
                        {Number(val)} {product.unit || 'PCS'}
                      </Tag>
                    ),
                  },
                  {
                    title: 'Reserved',
                    dataIndex: 'quantity_reserved',
                    key: 'quantity_reserved',
                    render: (val) => Number(val || 0),
                  },
                  {
                    title: 'Available',
                    key: 'available',
                    render: (_, r) =>
                      Math.max(
                        0,
                        Number(r.quantity_on_hand || 0) - Number(r.quantity_reserved || 0),
                      ),
                  },
                  {
                    title: 'Safety Stock',
                    dataIndex: 'safety_stock',
                    key: 'safety_stock',
                    render: (val) => Number(val || 0),
                  },
                  {
                    title: 'Bin',
                    dataIndex: 'bin_location',
                    key: 'bin_location',
                    render: (val) => val || '—',
                  },
                  {
                    title: 'Updated',
                    dataIndex: 'updated_at',
                    key: 'updated_at',
                    render: (val) => (val ? dateAndTimeFormat(val) : '—'),
                  },
                ]}
              />
              </Card>
            ),
          },
          {
            key: 'stock_logs',
            label: `Stock Movements (${product.recent_stock_logs?.length || 0})`,
            children: (
              <Card size='small' style={cardStyle}>
                <Table<IProductStockLog>
                dataSource={product.recent_stock_logs || []}
                rowKey='id'
                pagination={false}
                size='small'
                bordered
                scroll={{ x: true }}
                columns={[
                  {
                    title: 'Date',
                    dataIndex: 'created_at',
                    key: 'created_at',
                    render: (val) => (val ? dateAndTimeFormat(val) : '—'),
                  },
                  {
                    title: 'Type',
                    dataIndex: 'transaction_type',
                    key: 'transaction_type',
                    render: (val) => <Tag color='blue'>{val}</Tag>,
                  },
                  {
                    title: 'Location',
                    key: 'location',
                    render: (_, r) => r.warehouse_name || r.branch_name || '—',
                  },
                  {
                    title: 'Change',
                    dataIndex: 'quantity_change',
                    key: 'quantity_change',
                    render: (val) => {
                      const num = Number(val || 0);
                      return (
                        <Tag color={num >= 0 ? 'green' : 'red'}>
                          {num > 0 ? `+${num}` : num}
                        </Tag>
                      );
                    },
                  },
                  {
                    title: 'Stock Transition',
                    key: 'transition',
                    render: (_, r) =>
                      `${Number(r.previous_quantity)} -> ${Number(r.new_quantity)}`,
                  },
                  {
                    title: 'Reference',
                    key: 'reference',
                    render: (_, r) =>
                      r.reference_type
                        ? `${r.reference_type}${r.reference_id ? ` #${r.reference_id}` : ''}`
                        : '—',
                  },
                  {
                    title: 'By',
                    dataIndex: 'created_by_name',
                    key: 'created_by_name',
                    render: (val) => val || 'System',
                  },
                  {
                    title: 'Notes',
                    dataIndex: 'notes',
                    key: 'notes',
                    render: (val) => val || '—',
                  },
                ]}
              />
              </Card>
            ),
          },
        ]}
      />
    </Space>
  );
};

export default ViewProduct;
