import { PrinterOutlined } from '@ant-design/icons';
import {
  Button,
  Checkbox,
  Divider,
  Flex,
  Input,
  InputNumber,
  Segmented,
  Space,
  Table,
  Typography,
} from 'antd';
import JsBarcode from 'jsbarcode';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useReactToPrint } from 'react-to-print';
import type { IProductList } from '../types/productTypes';

export interface IBarcodeLabelItem {
  id: string | number;
  title: string;
  sku: string;
  barcode: string;
  price: number;
  mrp?: number;
  quantity: number;
}

type Props = {
  products: IProductList[];
};

const BarcodeSvg = ({
  value,
  height,
  width,
}: {
  value: string;
  height: number;
  width: number;
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (!svgRef.current || !value) return;
    try {
      JsBarcode(svgRef.current, value, {
        format: 'CODE128',
        width,
        height,
        displayValue: true,
        fontSize: 10,
        margin: 2,
      });
    } catch {
      if (svgRef.current) {
        svgRef.current.innerHTML = '';
      }
    }
  }, [value, height, width]);

  return <svg ref={svgRef} style={{ maxWidth: '100%' }} />;
};

const BarcodeLabelModal = ({ products }: Props) => {
  const printRef = useRef<HTMLDivElement | null>(null);
  const [layoutMode, setLayoutMode] = useState<'THERMAL' | 'A4'>('THERMAL');
  const [storeHeader, setStoreHeader] = useState<string>('AssetFlow');
  const [showStoreName, setShowStoreName] = useState<boolean>(true);
  const [showTitle, setShowTitle] = useState<boolean>(true);
  const [showPrice, setShowPrice] = useState<boolean>(true);
  const [showMrp, setShowMrp] = useState<boolean>(false);

  const [items, setItems] = useState<IBarcodeLabelItem[]>(() =>
    products.map((p) => ({
      id: p.id,
      title: p.title,
      sku: p.sku,
      barcode: p.barcode || p.sku,
      price: Number(p.special_price || p.base_price || 0),
      mrp: p.mrp ? Number(p.mrp) : undefined,
      quantity: 1,
    })),
  );

  const expandedLabels = useMemo(() => {
    const list: IBarcodeLabelItem[] = [];
    items.forEach((item) => {
      const count = Math.max(0, Math.min(200, Number(item.quantity || 0)));
      for (let i = 0; i < count; i++) {
        list.push(item);
      }
    });
    return list;
  }, [items]);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: 'Product-Barcode-Labels',
  });

  const updateItemQty = (id: string | number, qty: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity: Math.max(0, qty) } : item,
      ),
    );
  };

  return (
    <Space direction='vertical' size={16} style={{ width: '100%' }}>
      <Flex justify='space-between' align='center' wrap='wrap' gap={12}>
        <Segmented
          value={layoutMode}
          onChange={(val) => setLayoutMode(val as 'THERMAL' | 'A4')}
          options={[
            { label: 'Thermal (38×25mm)', value: 'THERMAL' },
            { label: 'A4 Sheet Grid', value: 'A4' },
          ]}
        />
        <Space wrap>
          <Input
            size='small'
            value={storeHeader}
            onChange={(e) => setStoreHeader(e.target.value)}
            placeholder='Store Name'
            style={{ width: 150 }}
          />
          <Checkbox
            checked={showStoreName}
            onChange={(e) => setShowStoreName(e.target.checked)}
          >
            Store
          </Checkbox>
          <Checkbox
            checked={showTitle}
            onChange={(e) => setShowTitle(e.target.checked)}
          >
            Title
          </Checkbox>
          <Checkbox
            checked={showPrice}
            onChange={(e) => setShowPrice(e.target.checked)}
          >
            Price
          </Checkbox>
          <Checkbox
            checked={showMrp}
            onChange={(e) => setShowMrp(e.target.checked)}
          >
            MRP
          </Checkbox>
        </Space>
      </Flex>

      <Table<IBarcodeLabelItem>
        dataSource={items}
        rowKey='id'
        size='small'
        bordered
        pagination={false}
        columns={[
          { title: 'Product', dataIndex: 'title', key: 'title' },
          { title: 'SKU', dataIndex: 'sku', key: 'sku', width: 140 },
          { title: 'Barcode Value', dataIndex: 'barcode', key: 'barcode', width: 160 },
          {
            title: 'Price',
            dataIndex: 'price',
            key: 'price',
            width: 100,
            render: (val: number) => `৳${val.toFixed(2)}`,
          },
          {
            title: 'Label Qty',
            dataIndex: 'quantity',
            key: 'quantity',
            width: 110,
            render: (qty: number, record) => (
              <InputNumber
                min={0}
                max={200}
                value={qty}
                onChange={(val) => updateItemQty(record.id, Number(val || 0))}
                size='small'
                style={{ width: '100%' }}
              />
            ),
          },
        ]}
      />

      <Divider style={{ margin: '8px 0' }} />

      <Flex justify='space-between' align='center'>
        <Typography.Text strong>
          Print Preview ({expandedLabels.length} labels)
        </Typography.Text>
        <Button
          type='primary'
          icon={<PrinterOutlined />}
          disabled={expandedLabels.length === 0}
          onClick={() => handlePrint()}
        >
          Print Labels
        </Button>
      </Flex>

      <div
        style={{
          maxHeight: 360,
          overflowY: 'auto',
          border: '1px solid #f0f0f0',
          borderRadius: 8,
          padding: 12,
          background: '#fafafa',
        }}
      >
        <div
          ref={printRef}
          style={{
            display: 'grid',
            gridTemplateColumns:
              layoutMode === 'THERMAL'
                ? 'repeat(auto-fill, minmax(150px, 1fr))'
                : 'repeat(4, 1fr)',
            gap: layoutMode === 'THERMAL' ? 8 : 12,
            padding: 4,
          }}
        >
          {expandedLabels.map((label, idx) => (
            <div
              key={`${label.id}-${idx}`}
              style={{
                border: '1px dashed #d9d9d9',
                borderRadius: 4,
                padding: layoutMode === 'THERMAL' ? '6px 8px' : '10px 8px',
                background: '#fff',
                textAlign: 'center',
                pageBreakInside: 'avoid',
              }}
            >
              {showStoreName && storeHeader && (
                <div style={{ fontSize: 10, fontWeight: 700, lineHeight: 1.2 }}>
                  {storeHeader}
                </div>
              )}
              {showTitle && (
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 500,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    marginTop: 2,
                  }}
                >
                  {label.title}
                </div>
              )}
              <div style={{ margin: '2px 0' }}>
                <BarcodeSvg
                  value={label.barcode}
                  height={layoutMode === 'THERMAL' ? 28 : 36}
                  width={layoutMode === 'THERMAL' ? 1.2 : 1.4}
                />
              </div>
              <Flex justify='center' gap={8} style={{ fontSize: 11, fontWeight: 700 }}>
                {showPrice && <span>৳{label.price.toFixed(2)}</span>}
                {showMrp && label.mrp ? (
                  <span style={{ color: '#666', textDecoration: 'line-through' }}>
                    MRP ৳{label.mrp.toFixed(2)}
                  </span>
                ) : null}
              </Flex>
            </div>
          ))}
        </div>
      </div>
    </Space>
  );
};

export default BarcodeLabelModal;
