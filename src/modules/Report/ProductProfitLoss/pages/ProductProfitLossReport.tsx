import { Card, Col, Row, Select, Space, Statistic, Table, Tag, Typography } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useQueryParams } from '../../../../common/hooks/useQueryParams';
import ReportContainer from '../../../../layout/components/ReportContainer';
import AntTable from '../../../../common/Table/AntTable';
import {
  SelectBrand,
  SelectCategory,
  SelectProduct,
  SelectWarehouse,
} from '../../../../common/SelectWithApi/Select';
import { numberWithComma } from '../../../../common/utils/numberFormate';
import { useGetProductProfitLossQuery } from '../api/productProfitLossEndpoints';
import type {
  IProductProfitLossItem,
  IProductProfitLossQuery,
  ProductProfitLossSortBy,
  ProductProfitLossSortOrder,
  ProductProfitStatus,
} from '../types/productProfitLossTypes';

const ProductProfitLossReport = () => {
  const { query, setQuery } = useQueryParams<IProductProfitLossQuery>();
  const { data, isLoading, isFetching } = useGetProductProfitLossQuery(query, {
    skip: !query?.from_date || !query?.to_date,
  });

  const summary = data?.summary || {
    total_products: 0,
    profitable_products: 0,
    loss_products: 0,
    break_even_products: 0,
    total_sold_qty: 0,
    total_returned_qty: 0,
    total_net_qty: 0,
    total_gross_sales: 0,
    total_discount: 0,
    total_return_amount: 0,
    total_net_sales: 0,
    total_cogs: 0,
    total_gross_profit: 0,
    overall_profit_margin: 0,
    status: 'BREAK_EVEN' as ProductProfitStatus,
  };

  const getProfitStatusTag = (status: ProductProfitStatus) => {
    switch (status) {
      case 'PROFIT':
        return <Tag color='green'>PROFIT</Tag>;
      case 'LOSS':
        return <Tag color='red'>LOSS</Tag>;
      default:
        return <Tag color='default'>BREAK_EVEN</Tag>;
    }
  };

  const columns: ColumnsType<IProductProfitLossItem> = [
    {
      dataIndex: 'product_title',
      key: 'product_title',
      title: 'Product',
      width: 240,
      fixed: 'left',
      render: (text: string, record: IProductProfitLossItem) => (
        <Space direction='vertical' size={2}>
          <span style={{ fontWeight: 600 }}>{text}</span>
          <Space size={4} wrap>
            <Tag color='blue' style={{ margin: 0 }}>
              {record.sku}
            </Tag>
            {record.unit_name ? (
              <Tag color='cyan' style={{ margin: 0 }}>
                {record.unit_name}
              </Tag>
            ) : null}
          </Space>
        </Space>
      ),
    },
    {
      dataIndex: 'category_name',
      key: 'category_name',
      title: 'Category / Brand',
      width: 170,
      render: (text?: string, record?: IProductProfitLossItem) => (
        <Space direction='vertical' size={0}>
          <span>{text || '-'}</span>
          {record?.brand_name ? (
            <span style={{ fontSize: 11, color: '#8c8c8c' }}>
              {record.brand_name}
            </span>
          ) : null}
        </Space>
      ),
    },
    {
      dataIndex: 'invoices_count',
      key: 'invoices_count',
      title: 'Invoices',
      width: 85,
      align: 'center',
      render: (val: number) => <span>{val || 0}</span>,
    },
    {
      dataIndex: 'sold_qty',
      key: 'sold_qty',
      title: 'Sold Qty',
      width: 95,
      align: 'right',
      render: (val: number) => <span>{numberWithComma(val || 0)}</span>,
    },
    {
      dataIndex: 'returned_qty',
      key: 'returned_qty',
      title: 'Return Qty',
      width: 95,
      align: 'right',
      render: (val: number) => (
        <span style={{ color: val > 0 ? '#fa8c16' : '#8c8c8c' }}>
          {numberWithComma(val || 0)}
        </span>
      ),
    },
    {
      dataIndex: 'net_qty',
      key: 'net_qty',
      title: 'Net Qty',
      width: 95,
      align: 'right',
      render: (val: number) => <strong>{numberWithComma(val || 0)}</strong>,
    },
    {
      dataIndex: 'avg_cost_price',
      key: 'avg_cost_price',
      title: 'Avg Cost (৳)',
      width: 115,
      align: 'right',
      render: (val: number) => <span>৳ {numberWithComma(val || 0)}</span>,
    },
    {
      dataIndex: 'avg_selling_price',
      key: 'avg_selling_price',
      title: 'Avg Sell (৳)',
      width: 115,
      align: 'right',
      render: (val: number) => <span>৳ {numberWithComma(val || 0)}</span>,
    },
    {
      dataIndex: 'net_sales',
      key: 'net_sales',
      title: 'Net Sales (৳)',
      width: 130,
      align: 'right',
      render: (val: number) => (
        <span style={{ fontWeight: 600, color: '#1677ff' }}>
          ৳ {numberWithComma(val || 0)}
        </span>
      ),
    },
    {
      dataIndex: 'total_cogs',
      key: 'total_cogs',
      title: 'COGS (৳)',
      width: 125,
      align: 'right',
      render: (val: number) => (
        <span style={{ color: '#595959' }}>৳ {numberWithComma(val || 0)}</span>
      ),
    },
    {
      dataIndex: 'gross_profit',
      key: 'gross_profit',
      title: 'Profit / Loss (৳)',
      width: 145,
      align: 'right',
      render: (val: number) => (
        <span
          style={{
            fontWeight: 700,
            color: val > 0 ? '#389e0d' : val < 0 ? '#cf1322' : '#595959',
          }}
        >
          {val < 0 ? '-' : ''}৳ {numberWithComma(Math.abs(val || 0))}
        </span>
      ),
    },
    {
      dataIndex: 'profit_margin',
      key: 'profit_margin',
      title: 'Margin (%)',
      width: 105,
      align: 'right',
      render: (val: number) => (
        <span
          style={{
            fontWeight: 600,
            color: val > 0 ? '#389e0d' : val < 0 ? '#cf1322' : '#595959',
          }}
        >
          {Number(val || 0).toFixed(2)}%
        </span>
      ),
    },
    {
      dataIndex: 'profit_status',
      key: 'profit_status',
      title: 'Status',
      width: 115,
      align: 'center',
      render: (status: ProductProfitStatus) => getProfitStatusTag(status),
    },
  ];

  const rows = data?.data || [];

  return (
    <ReportContainer
      title='Product Profit & Loss Report'
      options={{ showSearch: true, defaultMonth: true }}
      exportExcel={
        rows.length > 0
          ? {
              data: rows,
              fileName: 'Product_Profit_Loss_Report',
              columns,
              summary: {
                product_title: 'Grand Total:',
                sold_qty: summary.total_sold_qty,
                returned_qty: summary.total_returned_qty,
                net_qty: summary.total_net_qty,
                net_sales: summary.total_net_sales,
                total_cogs: summary.total_cogs,
                gross_profit: summary.total_gross_profit,
                profit_margin: summary.overall_profit_margin,
                profit_status: summary.status,
              },
            }
          : undefined
      }
      additionalFilter={
        <Space wrap>
          <SelectProduct
            standalone
            placeholder='All Products'
            value={query.product_id ? Number(query.product_id) : undefined}
            onChange={(val) => setQuery({ product_id: val, page: 1, skip: 0 })}
            style={{ width: 220 }}
          />
          <SelectCategory
            standalone
            placeholder='All Categories'
            value={query.category_id ? Number(query.category_id) : undefined}
            onChange={(val) => setQuery({ category_id: val, page: 1, skip: 0 })}
            style={{ width: 170 }}
          />
          <SelectBrand
            standalone
            placeholder='All Brands'
            value={query.brand_id ? Number(query.brand_id) : undefined}
            onChange={(val) => setQuery({ brand_id: val, page: 1, skip: 0 })}
            style={{ width: 160 }}
          />
          <SelectWarehouse
            standalone
            placeholder='All Warehouses'
            value={query.warehouse_id ? Number(query.warehouse_id) : undefined}
            onChange={(val) => setQuery({ warehouse_id: val, page: 1, skip: 0 })}
            style={{ width: 170 }}
          />
          <Select<ProductProfitStatus>
            placeholder='Profit Status'
            allowClear
            value={query.profit_status || undefined}
            onChange={(val) =>
              setQuery({ profit_status: val || '', page: 1, skip: 0 })
            }
            style={{ width: 145 }}
            options={[
              { label: 'Profit', value: 'PROFIT' },
              { label: 'Loss', value: 'LOSS' },
              { label: 'Break Even', value: 'BREAK_EVEN' },
            ]}
          />
          <Select<ProductProfitLossSortBy>
            placeholder='Sort By'
            value={(query.sort_by as ProductProfitLossSortBy) || 'GROSS_PROFIT'}
            onChange={(val) => setQuery({ sort_by: val, page: 1, skip: 0 })}
            style={{ width: 155 }}
            options={[
              { label: 'Profit / Loss', value: 'GROSS_PROFIT' },
              { label: 'Net Sales', value: 'NET_SALES' },
              { label: 'Profit Margin %', value: 'PROFIT_MARGIN' },
              { label: 'Net Quantity', value: 'NET_QTY' },
              { label: 'Total COGS', value: 'TOTAL_COGS' },
              { label: 'Product Name', value: 'PRODUCT_TITLE' },
            ]}
          />
          <Select<ProductProfitLossSortOrder>
            placeholder='Order'
            value={(query.sort_order as ProductProfitLossSortOrder) || 'DESC'}
            onChange={(val) => setQuery({ sort_order: val, page: 1, skip: 0 })}
            style={{ width: 120 }}
            options={[
              { label: 'Highest First', value: 'DESC' },
              { label: 'Lowest First', value: 'ASC' },
            ]}
          />
        </Space>
      }
    >
      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={12} md={6}>
          <Card size='small'>
            <Statistic
              title='Net Sales'
              value={summary.total_net_sales}
              precision={2}
              prefix='৳'
              valueStyle={{ color: '#1677ff', fontWeight: 700 }}
            />
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              Gross: ৳ {numberWithComma(summary.total_gross_sales)} | Returns: ৳{' '}
              {numberWithComma(summary.total_return_amount)}
            </Typography.Text>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card size='small'>
            <Statistic
              title='Total COGS'
              value={summary.total_cogs}
              precision={2}
              prefix='৳'
              valueStyle={{ color: '#595959', fontWeight: 700 }}
            />
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              Net Qty: {numberWithComma(summary.total_net_qty)} | Sold:{' '}
              {numberWithComma(summary.total_sold_qty)}
            </Typography.Text>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card size='small'>
            <Statistic
              title='Net Profit / Loss'
              value={summary.total_gross_profit}
              precision={2}
              prefix='৳'
              valueStyle={{
                color:
                  summary.total_gross_profit > 0
                    ? '#389e0d'
                    : summary.total_gross_profit < 0
                      ? '#cf1322'
                      : '#595959',
                fontWeight: 700,
              }}
            />
            <div style={{ marginTop: 4 }}>
              {getProfitStatusTag(summary.status)}
            </div>
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card size='small'>
            <Statistic
              title='Overall Margin'
              value={summary.overall_profit_margin}
              precision={2}
              suffix='%'
              valueStyle={{
                color:
                  summary.overall_profit_margin > 0
                    ? '#389e0d'
                    : summary.overall_profit_margin < 0
                      ? '#cf1322'
                      : '#595959',
                fontWeight: 700,
              }}
            />
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              Profitable: {summary.profitable_products} | Loss:{' '}
              {summary.loss_products} | Products: {summary.total_products}
            </Typography.Text>
          </Card>
        </Col>
      </Row>

      <AntTable<IProductProfitLossItem>
        rowKey='id'
        columns={columns}
        dataSource={rows}
        loading={isLoading || isFetching}
        total={data?.total || 0}
        scroll={{ x: 1550, y: 600 }}
        summary={() =>
          rows.length > 0 ? (
            <Table.Summary fixed>
              <Table.Summary.Row>
                <Table.Summary.Cell index={0} />
                <Table.Summary.Cell index={1}>
                  <strong>Grand Total</strong>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={2} />
                <Table.Summary.Cell index={3} />
                <Table.Summary.Cell index={4} align='right'>
                  <strong>{numberWithComma(summary.total_sold_qty)}</strong>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={5} align='right'>
                  <strong>{numberWithComma(summary.total_returned_qty)}</strong>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={6} align='right'>
                  <strong>{numberWithComma(summary.total_net_qty)}</strong>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={7} />
                <Table.Summary.Cell index={8} />
                <Table.Summary.Cell index={9} align='right'>
                  <strong style={{ color: '#1677ff' }}>
                    ৳ {numberWithComma(summary.total_net_sales)}
                  </strong>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={10} align='right'>
                  <strong>৳ {numberWithComma(summary.total_cogs)}</strong>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={11} align='right'>
                  <strong
                    style={{
                      color:
                        summary.total_gross_profit > 0
                          ? '#389e0d'
                          : summary.total_gross_profit < 0
                            ? '#cf1322'
                            : '#595959',
                    }}
                  >
                    {summary.total_gross_profit < 0 ? '-' : ''}৳{' '}
                    {numberWithComma(Math.abs(summary.total_gross_profit))}
                  </strong>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={12} align='right'>
                  <strong>
                    {Number(summary.overall_profit_margin || 0).toFixed(2)}%
                  </strong>
                </Table.Summary.Cell>
                <Table.Summary.Cell index={13} align='center'>
                  {getProfitStatusTag(summary.status)}
                </Table.Summary.Cell>
              </Table.Summary.Row>
            </Table.Summary>
          ) : undefined
        }
      />
    </ReportContainer>
  );
};

export default ProductProfitLossReport;
