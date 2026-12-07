import { DownloadOutlined, InboxOutlined } from '@ant-design/icons';
import { Alert, Button, Space, Table, Tag, Tooltip, Typography, Upload, message } from 'antd';
import { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { useBulkImportProductsMutation } from '../api/productEndpoints';
import type { IBulkImportProductRow } from '../types/productTypes';

interface IBulkImportPreviewRow extends IBulkImportProductRow {
  rowErrors: string[];
}

const VALID_PRODUCT_TYPES = new Set(['STANDARD', 'SERVICE', 'COMBO']);
const VALID_TRACKING_TYPES = new Set(['NONE', 'SERIAL', 'BATCH']);
const VALID_TAX_TYPES = new Set(['INCLUSIVE', 'EXCLUSIVE']);
const VALID_STATUSES = new Set(['DRAFT', 'ACTIVE', 'ARCHIVED']);

const BulkImportProductsModal = () => {
  const [rows, setRows] = useState<IBulkImportPreviewRow[]>([]);
  const [bulkImportProducts, { isLoading }] = useBulkImportProductsMutation();

  const invalidRowsCount = useMemo(
    () => rows.filter((r) => r.rowErrors.length > 0).length,
    [rows],
  );
  const exceedsRowLimit = rows.length > 500;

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

      const parsed: IBulkImportPreviewRow[] = rawRows
        .filter((r) => String(r.title || '').trim().length > 0)
        .map((r) => {
          const rowErrors: string[] = [];
          const title = String(r.title || '').trim();
          if (title.length > 255) {
            rowErrors.push('Title exceeds 255 chars');
          }

          const sku = r.sku ? String(r.sku).trim() : undefined;
          if (sku && sku.length > 100) {
            rowErrors.push('SKU exceeds 100 chars');
          }

          const barcode = r.barcode ? String(r.barcode).trim() : undefined;
          if (barcode && barcode.length > 100) {
            rowErrors.push('Barcode exceeds 100 chars');
          }

          const shortCode = r.short_code ? String(r.short_code).trim() : undefined;
          if (shortCode && shortCode.length > 50) {
            rowErrors.push('Short code exceeds 50 chars');
          }

          const categoryName = r.category_name
            ? String(r.category_name).trim()
            : undefined;
          if (categoryName && categoryName.length > 150) {
            rowErrors.push('Category name exceeds 150 chars');
          }

          const brandName = r.brand_name ? String(r.brand_name).trim() : undefined;
          if (brandName && brandName.length > 150) {
            rowErrors.push('Brand name exceeds 150 chars');
          }

          const unitCode = r.unit_code ? String(r.unit_code).trim() : undefined;
          if (unitCode && unitCode.length > 50) {
            rowErrors.push('Unit code exceeds 50 chars');
          }

          const rawType = r.product_type
            ? String(r.product_type).trim().toUpperCase()
            : 'STANDARD';
          if (!VALID_PRODUCT_TYPES.has(rawType)) {
            rowErrors.push(`Invalid product_type "${rawType}"`);
          }

          const rawTracking = r.tracking_type
            ? String(r.tracking_type).trim().toUpperCase()
            : 'NONE';
          if (!VALID_TRACKING_TYPES.has(rawTracking)) {
            rowErrors.push(`Invalid tracking_type "${rawTracking}"`);
          }

          const rawTaxType = r.tax_type
            ? String(r.tax_type).trim().toUpperCase()
            : 'INCLUSIVE';
          if (!VALID_TAX_TYPES.has(rawTaxType)) {
            rowErrors.push(`Invalid tax_type "${rawTaxType}"`);
          }

          const rawStatus = r.status
            ? String(r.status).trim().toUpperCase()
            : 'ACTIVE';
          if (!VALID_STATUSES.has(rawStatus)) {
            rowErrors.push(`Invalid status "${rawStatus}"`);
          }

          const basePriceRaw = r.base_price;
          const basePrice = Number(basePriceRaw);
          if (
            basePriceRaw === undefined ||
            basePriceRaw === null ||
            String(basePriceRaw).trim() === '' ||
            Number.isNaN(basePrice) ||
            basePrice < 0
          ) {
            rowErrors.push('base_price must be >= 0');
          }

          const purchasePrice = Number(r.purchase_price || 0);
          if (Number.isNaN(purchasePrice) || purchasePrice < 0) {
            rowErrors.push('purchase_price must be >= 0');
          }

          const mrp = Number(r.mrp || 0);
          const wholesalePrice = Number(r.wholesale_price || 0);
          const minSellingPrice = Number(r.min_selling_price || 0);
          if (mrp < 0 || wholesalePrice < 0 || minSellingPrice < 0) {
            rowErrors.push('Prices cannot be negative');
          }

          const vatRate = Number(r.vat_rate || 0);
          if (Number.isNaN(vatRate) || vatRate < 0 || vatRate > 100) {
            rowErrors.push('vat_rate must be 0–100');
          }

          const alertQty = Number(r.alert_quantity ?? 5);
          if (
            Number.isNaN(alertQty) ||
            alertQty < 0 ||
            !Number.isInteger(alertQty)
          ) {
            rowErrors.push('alert_quantity must be an integer >= 0');
          }

          return {
            title,
            sku: r.sku ? String(r.sku).trim() : undefined,
            barcode: r.barcode ? String(r.barcode).trim() : undefined,
            short_code: r.short_code ? String(r.short_code).trim() : undefined,
            category_name: r.category_name
              ? String(r.category_name).trim()
              : undefined,
            brand_name: r.brand_name ? String(r.brand_name).trim() : undefined,
            unit_code: r.unit_code ? String(r.unit_code).trim() : undefined,
            product_type: (VALID_PRODUCT_TYPES.has(rawType)
              ? rawType
              : 'STANDARD') as IBulkImportProductRow['product_type'],
            tracking_type: (VALID_TRACKING_TYPES.has(rawTracking)
              ? rawTracking
              : 'NONE') as IBulkImportProductRow['tracking_type'],
            purchase_price: Number.isNaN(purchasePrice) ? 0 : purchasePrice,
            base_price: Number.isNaN(basePrice) ? 0 : basePrice,
            mrp: Number.isNaN(mrp) ? 0 : mrp,
            wholesale_price: Number.isNaN(wholesalePrice) ? 0 : wholesalePrice,
            min_selling_price: Number.isNaN(minSellingPrice) ? 0 : minSellingPrice,
            vat_rate: Number.isNaN(vatRate) ? 0 : vatRate,
            tax_type: (VALID_TAX_TYPES.has(rawTaxType)
              ? rawTaxType
              : 'INCLUSIVE') as IBulkImportProductRow['tax_type'],
            alert_quantity: Number.isNaN(alertQty) ? 5 : alertQty,
            status: (VALID_STATUSES.has(rawStatus)
              ? rawStatus
              : 'ACTIVE') as IBulkImportProductRow['status'],
            rowErrors,
          };
        });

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
    if (rows.length === 0 || invalidRowsCount > 0 || exceedsRowLimit) return;
    const items: IBulkImportProductRow[] = rows.map(
      ({ rowErrors: _errs, ...cleanRow }) => cleanRow,
    );
    bulkImportProducts({ items })
      .unwrap()
      .then(() => {
        setRows([]);
      });
  };

  return (
    <Space direction='vertical' size={16} style={{ width: '100%' }}>
      <Space style={{ justifyContent: 'space-between', width: '100%' }} wrap>
        <Typography.Text type='secondary'>
          Upload an Excel (.xlsx, .xls) or CSV file with up to 500 product rows. Missing categories/brands are created automatically; unit codes must match existing units.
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
          {exceedsRowLimit && (
            <Alert
              type='error'
              showIcon
              message={`File contains ${rows.length} rows. Maximum 500 rows are allowed per import.`}
            />
          )}
          {invalidRowsCount > 0 && (
            <Alert
              type='error'
              showIcon
              message={`${invalidRowsCount} row(s) have validation errors. Fix the spreadsheet and re-upload before importing.`}
            />
          )}
          <Typography.Text strong>
            Preview ({rows.length} rows loaded)
          </Typography.Text>
          <Table<IBulkImportPreviewRow>
            dataSource={rows}
            rowKey={(_, idx) => String(idx)}
            size='small'
            bordered
            pagination={{ pageSize: 5 }}
            scroll={{ x: true }}
            columns={[
              {
                title: 'Validation',
                key: 'rowErrors',
                width: 110,
                render: (_, r) =>
                  r.rowErrors.length > 0 ? (
                    <Tooltip title={r.rowErrors.join('; ')}>
                      <Tag color='red'>Invalid ({r.rowErrors.length})</Tag>
                    </Tooltip>
                  ) : (
                    <Tag color='green'>Valid</Tag>
                  ),
              },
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
            disabled={invalidRowsCount > 0 || exceedsRowLimit}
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
