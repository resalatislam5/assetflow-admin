import {
  DownloadOutlined,
  PrinterOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { Button, Col, Select, Space, Tag } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import * as XLSX from 'xlsx-js-style';
import { openModal } from '../../../../app/features/modalSlice';
import { useAppDispatch } from '../../../../app/hooks/hooks';
import AntTable from '../../../../common/Table/AntTable';
import { dateAndTimeFormat } from '../../../../common/utils/helper.function';
import { ImagePreview } from '../../../../common/components/Image';
import DeleteButton from '../../../../common/Button/DeleteButton';
import EditButton from '../../../../common/Button/EditButton';
import ViewButton from '../../../../common/Button/ViewButton';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import ContainerLayout from '../../../../layout/components/ContainerLayout';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import {
  SelectBrand,
  TreeSelectCategory,
} from '../../../../common/SelectWithApi/Select';
import {
  useDeleteProductMutation,
  useGetProductListQuery,
} from '../api/productEndpoints';
import BarcodeLabelModal from '../components/BarcodeLabelModal';
import BulkImportProductsModal from '../components/BulkImportProductsModal';
import ViewProduct from '../components/ViewProduct';
import type { IProductList, IProductQuery } from '../types/productTypes';

const ProductList = () => {
  const { can_create, can_delete, can_update } = useCheckPermission('PRODUCT');
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [selectedProducts, setSelectedProducts] = useState<IProductList[]>([]);
  const { query, setQuery } = useQueryParams<IProductQuery>();
  const { data, isLoading, isFetching } = useGetProductListQuery(query);
  const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation();

  const statusColorMap: Record<string, string> = {
    ACTIVE: 'green',
    DRAFT: 'orange',
    ARCHIVED: 'default',
  };

  const handleExportExcel = () => {
    const rows = (data?.data || []).map((p) => ({
      Title: p.title,
      SKU: p.sku,
      Barcode: p.barcode || '',
      ShortCode: p.short_code || '',
      Type: p.product_type || 'STANDARD',
      Tracking: p.tracking_type || 'NONE',
      Category: p.category_name || '',
      Brand: p.brand_name || '',
      Unit: p.unit || 'PCS',
      PurchasePrice: Number(p.purchase_price || 0),
      BasePrice: Number(p.base_price || 0),
      MRP: Number(p.mrp || 0),
      StockQty: Number(p.stock_quantity || 0),
      VariantsCount: Number(p.variants_count || 0),
      Status: p.status,
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Products');
    XLSX.writeFile(workbook, 'products_export.xlsx');
  };

  return (
    <ContainerLayout
      onClick={() => navigate('/catalog/products/create')}
      title='Product List'
      options={{ showButton: can_create }}
      additionalFilter={
        <>
          <Col xs={24} sm={12} lg={4}>
            <TreeSelectCategory
              standalone
              placeholder='Filter by Category'
              value={query.category_id ? Number(query.category_id) : undefined}
              onChange={(val) =>
                setQuery({ category_id: val ? Number(val) : undefined })
              }
            />
          </Col>
          <Col xs={24} sm={12} lg={4}>
            <SelectBrand
              standalone
              placeholder='Filter by Brand'
              value={query.brand_id ? Number(query.brand_id) : undefined}
              onChange={(val) => setQuery({ brand_id: val })}
            />
          </Col>
          <Col xs={24} sm={12} lg={3}>
            <Select
              style={{ width: '100%' }}
              placeholder='Status'
              allowClear
              value={query.status}
              onChange={(val) => setQuery({ status: val })}
              options={[
                { label: 'Active', value: 'ACTIVE' },
                { label: 'Draft', value: 'DRAFT' },
                { label: 'Archived', value: 'ARCHIVED' },
              ]}
            />
          </Col>
          <Col xs={24} sm={12} lg={3}>
            <Select
              style={{ width: '100%' }}
              placeholder='Product Type'
              allowClear
              value={query.product_type}
              onChange={(val) => setQuery({ product_type: val })}
              options={[
                { label: 'Standard', value: 'STANDARD' },
                { label: 'Service', value: 'SERVICE' },
                { label: 'Combo', value: 'COMBO' },
              ]}
            />
          </Col>
          <Col xs={24} sm={12} lg={3}>
            <Select
              style={{ width: '100%' }}
              placeholder='Tracking'
              allowClear
              value={query.tracking_type}
              onChange={(val) => setQuery({ tracking_type: val })}
              options={[
                { label: 'None', value: 'NONE' },
                { label: 'Serial / IMEI', value: 'SERIAL' },
                { label: 'Batch / Lot', value: 'BATCH' },
              ]}
            />
          </Col>
          <Col xs={24} sm={12} lg={3}>
            <Select
              style={{ width: '100%' }}
              placeholder='POS Favorite'
              allowClear
              value={
                query.is_pos_favorite !== undefined
                  ? String(query.is_pos_favorite)
                  : undefined
              }
              onChange={(val) => setQuery({ is_pos_favorite: val })}
              options={[
                { label: 'POS Favorites', value: 'true' },
                { label: 'Non-Favorites', value: 'false' },
              ]}
            />
          </Col>
          <Col>
            <Space wrap>
              {can_create && (
                <Button
                  icon={<UploadOutlined />}
                  onClick={() =>
                    dispatch(
                      openModal({
                        title: 'Bulk Import Products',
                        content: <BulkImportProductsModal />,
                        open: true,
                        width: 1000,
                      }),
                    )
                  }
                >
                  Import
                </Button>
              )}
              <Button icon={<DownloadOutlined />} onClick={handleExportExcel}>
                Export
              </Button>
              {selectedProducts.length > 0 && (
                <Button
                  type='primary'
                  ghost
                  icon={<PrinterOutlined />}
                  onClick={() =>
                    dispatch(
                      openModal({
                        title: `Print Barcode Labels (${selectedProducts.length})`,
                        content: (
                          <BarcodeLabelModal products={selectedProducts} />
                        ),
                        open: true,
                        width: 1000,
                      }),
                    )
                  }
                >
                  Print Labels ({selectedProducts.length})
                </Button>
              )}
            </Space>
          </Col>
        </>
      }
    >
      <AntTable<IProductList>
        dataSource={data?.data || []}
        rowKey='id'
        loading={isLoading || isFetching}
        bordered
        total={data?.total}
        rowSelection={{
          selectedRowKeys: selectedProducts.map((p) => p.id),
          onChange: (_, rows) => setSelectedProducts(rows),
        }}
        columns={[
          {
            dataIndex: 'primary_image',
            key: 'primary_image',
            title: 'Image',
            width: 70,
            render: (image: string) => (
              <ImagePreview src={image} width={44} height={44} />
            ),
          },
          {
            dataIndex: 'title',
            key: 'title',
            title: 'Product Title',
            render: (title: string, record: IProductList) => (
              <div>
                <strong style={{ fontSize: 13 }}>{title}</strong>
                <div style={{ fontSize: 11, color: '#8c8c8c' }}>
                  SKU: {record.sku}
                  {record.short_code && (
                    <span style={{ marginLeft: 8, color: '#1890ff' }}>
                      [{record.short_code}]
                    </span>
                  )}
                </div>
              </div>
            ),
          },
          {
            dataIndex: 'product_type',
            key: 'product_type',
            title: 'Type',
            width: 110,
            render: (type: string, record: IProductList) => (
              <Space orientation='vertical' size={2}>
                <Tag color='geekblue'>{type || 'STANDARD'}</Tag>
                {record.tracking_type && record.tracking_type !== 'NONE' && (
                  <Tag color='purple'>{record.tracking_type}</Tag>
                )}
              </Space>
            ),
          },
          {
            dataIndex: 'category_name',
            key: 'category_name',
            title: 'Category',
            width: 120,
            render: (cat: string) => (cat ? <Tag color='blue'>{cat}</Tag> : '—'),
          },
          {
            dataIndex: 'brand_name',
            key: 'brand_name',
            title: 'Brand',
            width: 110,
            render: (brand: string) =>
              brand ? <Tag color='purple'>{brand}</Tag> : '—',
          },
          {
            dataIndex: 'stock_quantity',
            key: 'stock_quantity',
            title: 'Stock',
            width: 95,
            render: (qty: number, record: IProductList) => {
              if (record.product_type === 'SERVICE') {
                return <Tag>Service</Tag>;
              }
              const stockVal = Number(qty || 0);
              const alertQty = Number(record.alert_quantity ?? 5);
              const color =
                stockVal <= 0
                  ? 'red'
                  : stockVal <= alertQty
                    ? 'orange'
                    : 'green';
              return (
                <Tag color={color}>
                  {stockVal} {record.unit || 'PCS'}
                </Tag>
              );
            },
          },
          {
            dataIndex: 'variants_count',
            key: 'variants_count',
            title: 'Variants',
            width: 90,
            render: (count: number) =>
              Number(count || 0) > 0 ? <Tag color='cyan'>{count}</Tag> : '—',
          },
          {
            dataIndex: 'base_price',
            key: 'base_price',
            title: 'Price (৳)',
            width: 130,
            render: (price: number, record: IProductList) => {
              const now = new Date();
              const hasStart = Boolean(record.special_price_start);
              const hasEnd = Boolean(record.special_price_end);
              const isStarted =
                !hasStart ||
                new Date(record.special_price_start as string) <= now;
              const isNotEnded =
                !hasEnd || new Date(record.special_price_end as string) >= now;
              const isActive =
                Boolean(record.special_price) && isStarted && isNotEnded;

              return (
                <div>
                  <strong>৳{Number(price).toFixed(2)}</strong>
                  {record.mrp && Number(record.mrp) > 0 ? (
                    <div style={{ fontSize: 11, color: '#8c8c8c' }}>
                      MRP: ৳{Number(record.mrp).toFixed(2)}
                    </div>
                  ) : null}
                  {record.special_price && (
                    <div
                      style={{
                        fontSize: 11,
                        color: isActive ? '#16a34a' : '#8c8c8c',
                        fontWeight: 500,
                      }}
                    >
                      Sale: ৳{Number(record.special_price).toFixed(2)}
                      {!isActive && (
                        <span
                          style={{
                            fontSize: 10,
                            display: 'block',
                            color: '#999',
                          }}
                        >
                          {!isStarted ? 'Scheduled' : 'Expired'}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            },
          },
          {
            dataIndex: 'status',
            key: 'status',
            title: 'Status',
            width: 90,
            render: (status: string) => (
              <Tag color={statusColorMap[status] || 'default'}>{status}</Tag>
            ),
          },
          {
            dataIndex: 'is_pos_favorite',
            key: 'is_pos_favorite',
            title: 'POS Pin',
            width: 90,
            render: (_, record: IProductList) =>
              record.is_pos_favorite ? <Tag color='magenta'>POS</Tag> : null,
          },
          {
            dataIndex: 'created_at',
            key: 'created_at',
            title: 'Created At',
            width: 140,
            render: (text: string) => (text ? dateAndTimeFormat(text) : 'N/A'),
          },
          {
            title: 'Action',
            key: 'action',
            width: 185,
            render: (_, record) => (
              <Space>
                <ViewButton
                  onClick={() =>
                    dispatch(
                      openModal({
                        title: 'View Product',
                        content: <ViewProduct id={record.id} />,
                        open: true,
                        width: 1000,
                      }),
                    )
                  }
                />
                <Button
                  size='small'
                  icon={<PrinterOutlined />}
                  onClick={() =>
                    dispatch(
                      openModal({
                        title: 'Print Barcode Label',
                        content: <BarcodeLabelModal products={[record]} />,
                        open: true,
                        width: 800,
                      }),
                    )
                  }
                />
                <EditButton
                  can_update={can_update}
                  onClick={() => navigate(`/catalog/products/edit/${record.id}`)}
                />
                <DeleteButton
                  can_delete={can_delete}
                  onClick={() => deleteProduct(record.id)}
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

export default ProductList;
