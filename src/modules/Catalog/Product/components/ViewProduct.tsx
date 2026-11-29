import { PrinterOutlined } from '@ant-design/icons';
import { Button, Card, Descriptions, Image, Space, Spin, Table, Tag } from 'antd';
import { useMemo } from 'react';
import { openModal } from '../../../../app/features/modalSlice';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import { useGetSingleProductQuery } from '../api/productEndpoints';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { CustomImage } from '../../../../common/components/Image';
import BarcodeLabelModal from './BarcodeLabelModal';
import type {
  IProductBarcode,
  IProductComboItem,
  IProductPriceTier,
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
        ((name === 'href' || name === 'src') && val.startsWith('javascript:'))
      ) {
        el.removeAttribute(attr.name);
      }
    });
  });
  return doc.body.innerHTML;
};

const ViewProduct = ({ id }: Props) => {
  const dispatch = useAppDispatch();
  const { data, isLoading } = useGetSingleProductQuery(id);
  const product = data?.data;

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
    return null;
  }

  const statusColorMap: Record<string, string> = {
    ACTIVE: 'green',
    DRAFT: 'orange',
    ARCHIVED: 'default',
  };

  return (
    <Card
      className='modal-container'
      extra={
        <Button
          icon={<PrinterOutlined />}
          onClick={() =>
            dispatch(
              openModal({
                title: 'Print Barcode Label',
                content: <BarcodeLabelModal products={[product]} />,
                open: true,
                width: 800,
              }),
            )
          }
        >
          Print Barcode
        </Button>
      }
    >
      <Descriptions bordered column={2}>
        <Descriptions.Item label='Product Title' span={2}>
          <strong>{product.title}</strong>
        </Descriptions.Item>
        <Descriptions.Item label='SKU'>{product.sku}</Descriptions.Item>
        <Descriptions.Item label='Short Code'>
          {product.short_code ? <Tag color='cyan'>{product.short_code}</Tag> : 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Slug'>{product.slug}</Descriptions.Item>
        <Descriptions.Item label='Product Type'>
          <Tag color='geekblue'>{product.product_type || 'STANDARD'}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Tracking Type'>
          <Tag color={product.tracking_type === 'NONE' ? 'default' : 'purple'}>
            {product.tracking_type || 'NONE'}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Category'>
          {product.category_name ? (
            <Tag color='blue'>{product.category_name}</Tag>
          ) : (
            'None'
          )}
        </Descriptions.Item>
        <Descriptions.Item label='Brand'>
          {product.brand_name ? (
            <Tag color='purple'>{product.brand_name}</Tag>
          ) : (
            'None'
          )}
        </Descriptions.Item>
        <Descriptions.Item label='Unit'>
          {product.unit_name
            ? `${product.unit_name} (${product.unit || 'PCS'})`
            : product.unit || 'PCS'}
          {product.allow_fractional_qty && (
            <Tag color='green' style={{ marginLeft: 8 }}>
              Fractional
            </Tag>
          )}
        </Descriptions.Item>
        <Descriptions.Item label='Purchase Price'>
          ৳{Number(product.purchase_price || 0).toFixed(2)}
        </Descriptions.Item>
        <Descriptions.Item label='Base / Selling Price'>
          <strong>৳{Number(product.base_price).toFixed(2)}</strong>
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
        <Descriptions.Item label='Low Stock Alert Qty'>
          {product.alert_quantity ?? 5}
        </Descriptions.Item>
        <Descriptions.Item label='Warranty'>
          {product.has_warranty
            ? `${product.warranty_days || 0} Days`
            : 'No Warranty'}
        </Descriptions.Item>
        <Descriptions.Item label='POS Favorite'>
          {product.is_pos_favorite ? (
            <Tag color='magenta'>YES (Order: {product.pos_display_order || 0})</Tag>
          ) : (
            <Tag>NO</Tag>
          )}
        </Descriptions.Item>
        <Descriptions.Item label='Status'>
          <Tag color={statusColorMap[product.status] || 'default'}>
            {product.status}
          </Tag>
        </Descriptions.Item>
        <Descriptions.Item label='Barcode'>
          {product.barcode || 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Created At'>
          {product.created_at ? dateAndTimeFormat(product.created_at) : 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Updated At'>
          {product.updated_at ? dateAndTimeFormat(product.updated_at) : 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Short Description' span={2}>
          {product.short_description || 'N/A'}
        </Descriptions.Item>
        <Descriptions.Item label='Full Description' span={2}>
          {sanitizedDescription ? (
            <div dangerouslySetInnerHTML={{ __html: sanitizedDescription }} />
          ) : (
            'N/A'
          )}
        </Descriptions.Item>
        <Descriptions.Item label='Thumbnail (Primary Image)' span={2}>
          {product.primary_image ? (
            <CustomImage
              src={product.primary_image}
              alt={product.title}
              width={100}
              height={100}
              style={{ objectFit: 'cover', borderRadius: 8 }}
            />
          ) : (
            'No Thumbnail'
          )}
        </Descriptions.Item>
        <Descriptions.Item label='Gallery Images' span={2}>
          {product.images?.filter(
            (img) => !img.is_primary && img.image_url !== product.primary_image,
          ).length ? (
            <Image.PreviewGroup>
              <Space wrap size='middle'>
                {product.images
                  .filter(
                    (img) =>
                      !img.is_primary && img.image_url !== product.primary_image,
                  )
                  .map((img) => (
                    <div
                      key={img.id || img.image_url}
                      style={{ textAlign: 'center' }}
                    >
                      <CustomImage
                        src={img.image_url}
                        alt={img.alt_text || product.title}
                        width={90}
                        height={90}
                        style={{ objectFit: 'cover', borderRadius: 8 }}
                      />
                    </div>
                  ))}
              </Space>
            </Image.PreviewGroup>
          ) : (
            'No Gallery Images'
          )}
        </Descriptions.Item>
      </Descriptions>

      {product.variants && product.variants.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h4>Product Variants ({product.variants.length})</h4>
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
                      {entries.map(([k, v]) => (
                        <Tag key={k} color='blue' style={{ margin: 0 }}>
                          {k}: {String(v)}
                        </Tag>
                      ))}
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
        </div>
      )}

      {product.product_units && product.product_units.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h4>Alternate Units & Pack Pricing ({product.product_units.length})</h4>
          <Table<IProductUnit>
            dataSource={product.product_units}
            rowKey={(r) => String(r.id || r.unit_id)}
            pagination={false}
            size='small'
            bordered
            scroll={{ x: true }}
            columns={[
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
        </div>
      )}

      {product.price_tiers && product.price_tiers.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h4>Quantity Tier Auto-Pricing ({product.price_tiers.length})</h4>
          <Table<IProductPriceTier>
            dataSource={product.price_tiers}
            rowKey={(r) => String(r.id || `${r.unit_id}-${r.min_qty}`)}
            pagination={false}
            size='small'
            bordered
            columns={[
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
        </div>
      )}

      {product.barcodes && product.barcodes.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h4>Additional / Pack Barcodes ({product.barcodes.length})</h4>
          <Table<IProductBarcode>
            dataSource={product.barcodes}
            rowKey='id'
            pagination={false}
            size='small'
            bordered
            columns={[
              { title: 'Barcode', dataIndex: 'barcode', key: 'barcode' },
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
        </div>
      )}

      {product.combo_items && product.combo_items.length > 0 && (
        <div style={{ marginTop: 24 }}>
          <h4>Combo / Bundle Components ({product.combo_items.length})</h4>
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
        </div>
      )}
    </Card>
  );
};

export default ViewProduct;
