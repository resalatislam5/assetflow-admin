import { DownloadOutlined, InboxOutlined } from '@ant-design/icons';
import { Button, Space, Table, Tag, Typography, Upload, message } from 'antd';
import { useState } from 'react';
import * as XLSX from 'xlsx';
import { useBulkImportProductsMutation } from '../api/productEndpoints';
import type { IBulkImportProductRow } from '../types/productTypes';

const BulkImportProductsModal = () => {
  const [rows, setRows] = useState<IBulkImportProductRow[]>([]);
  const [bulkImportProducts, { isLoading }] = useBulkImportProductsMutation();

  const handleDownloadSample = () => {
    const sampleRows = [
      {
        title: 'Sample Product A',
        sku: 'SKU-SAMPLE-001',
        barcode: '8901234567890',
        short_code: 'SMPL-A',
        category_name: 'Electronics',
        brand_name: 'Samsung',
        unit_code: 'PCS',
        product_type: 'STANDARD',
        tracking_type: 'NONE',
        purchase_price: 500,
        base_price: 750,
        mrp: 800,
        wholesale_price: 680,
        min_selling_price: 650,
        vat_rate: 0,
        tax_type: 'INCLUSIVE',
        alert_quantity: 5,
        status: 'ACTIVE',
      },
    ];
    const worksheet = XLSX.utils.json_to_sheet(sampleRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Products');
    XLSX.writeFile(workbook, 'product_import_template.xlsx');
  };

  const handleFileParse = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet);

      const parsed: IBulkImportProductRow[] = rawRows
        .filter((r) => String(r.title || '').trim().length > 0)
        .map((r) => ({
          title: String(r.title || '').trim(),
          sku: r.sku ? String(r.sku).trim() : undefined,
          barcode: r.barcode ? String(r.barcode).trim() : undefined,
          short_code: r.short_code ? String(r.short_code).trim() : undefined,
          category_name: r.category_name
            ? String(r.category_name).trim()
            : undefined,
          brand_name: r.brand_name ? String(r.brand_name).trim() : undefined,
          unit_code: r.unit_code ? String(r.unit_code).trim() : undefined,
          product_type:
            r.product_type === 'SERVICE' || r.product_type === 'COMBO'
              ? r.product_type
              : 'STANDARD',
          tracking_type:
            r.tracking_type === 'SERIAL' || r.tracking_type === 'BATCH'
              ? r.tracking_type
              : 'NONE',
          purchase_price: Number(r.purchase_price || 0),
          base_price: Number(r.base_price || 0),
          mrp: Number(r.mrp || 0),
          wholesale_price: Number(r.wholesale_price || 0),
          min_selling_price: Number(r.min_selling_price || 0),
          vat_rate: Number(r.vat_rate || 0),
          tax_type: r.tax_type === 'EXCLUSIVE' ? 'EXCLUSIVE' : 'INCLUSIVE',
          alert_quantity: Number(r.alert_quantity ?? 5),
          status:
            r.status === 'DRAFT' || r.status === 'ARCHIVED'
              ? r.status
              : 'ACTIVE',
        }));

      if (parsed.length === 0) {
        message.warning('No valid product rows found in the uploaded file.');
        return false;
      }

      setRows(parsed);
    } catch {
      message.error('Failed to read Excel/CSV file.');
    }
    return false;
  };

  const handleImport = () => {
    if (rows.length === 0) return;
    bulkImportProducts({ items: rows });
  };

  return (
    <Space direction='vertical' size={16} style={{ width: '100%' }}>
      <Space style={{ justifyContent: 'space-between', width: '100%' }} wrap>
        <Typography.Text type='secondary'>
          Upload an Excel (.xlsx, .xls) or CSV file with up to 500 product rows.
        </Typography.Text>
        <Button icon={<DownloadOutlined />} onClick={handleDownloadSample}>
          Download Sample Template
        </Button>
      </Space>

      <Upload.Dragger
        accept='.xlsx,.xls,.csv'
        maxCount={1}
        beforeUpload={handleFileParse}
        onRemove={() => setRows([])}
      >
        <p className='ant-upload-drag-icon'>
          <InboxOutlined />
        </p>
        <p className='ant-upload-text'>
          Click or drag Excel / CSV file here to preview
        </p>
      </Upload.Dragger>

      {rows.length > 0 && (
        <>
          <Typography.Text strong>
            Preview ({rows.length} rows ready to import)
          </Typography.Text>
          <Table<IBulkImportProductRow>
            dataSource={rows}
            rowKey={(_, idx) => String(idx)}
            size='small'
            bordered
            pagination={{ pageSize: 5 }}
            scroll={{ x: true }}
            columns={[
              { title: 'Title', dataIndex: 'title', key: 'title' },
              { title: 'SKU', dataIndex: 'sku', key: 'sku', render: (v) => v || 'AUTO' },
              { title: 'Barcode', dataIndex: 'barcode', key: 'barcode', render: (v) => v || '—' },
              { title: 'Category', dataIndex: 'category_name', key: 'category_name', render: (v) => v || '—' },
              { title: 'Brand', dataIndex: 'brand_name', key: 'brand_name', render: (v) => v || '—' },
              { title: 'Unit', dataIndex: 'unit_code', key: 'unit_code', render: (v) => v || 'PCS' },
              {
                title: 'Base Price',
                dataIndex: 'base_price',
                key: 'base_price',
                render: (v) => `৳${Number(v || 0).toFixed(2)}`,
              },
              {
                title: 'Status',
                dataIndex: 'status',
                key: 'status',
                render: (v) => <Tag color={v === 'ACTIVE' ? 'green' : 'default'}>{v}</Tag>,
              },
            ]}
          />
          <Button
            type='primary'
            loading={isLoading}
            onClick={handleImport}
            block
          >
            Import {rows.length} Products
          </Button>
        </>
      )}
    </Space>
  );
};

export default BulkImportProductsModal;
