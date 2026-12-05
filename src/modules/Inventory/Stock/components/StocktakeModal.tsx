import { SearchOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Col, Input, InputNumber, Row, Table, Tag } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { SelectWarehouse } from '../../../../common/SelectWithApi';
import {
  useBulkStocktakeMutation,
  useGetStockListQuery,
} from '../api/stockEndpoints';
import type { IStock } from '../types/stockTypes';

interface CountEntry {
  counted_quantity: number;
  notes?: string;
}

const StocktakeModal = () => {
  const { isWarehouse, selectedWarehouseId, selectedBranchId } = useActiveLocation();
  const [warehouseId, setWarehouseId] = useState<number | string | undefined>(
    selectedWarehouseId ?? undefined,
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [batchNotes, setBatchNotes] = useState('');
  const [counts, setCounts] = useState<Record<string, CountEntry>>({});

  useEffect(() => {
    if (selectedWarehouseId) {
      setWarehouseId(selectedWarehouseId);
    }
  }, [selectedWarehouseId]);

  const { data: stockData, isFetching } = useGetStockListQuery(
    { warehouse_id: warehouseId, limit: 100 },
    { skip: !warehouseId },
  );

  const [bulkStocktake, { isLoading }] = useBulkStocktakeMutation();

  const filteredStocks = useMemo(() => {
    const list = stockData?.data || [];
    const term = searchTerm.trim().toLowerCase();
    if (!term) return list;
    return list.filter(
      (item) =>
        item.product_title?.toLowerCase().includes(term) ||
        item.product_sku?.toLowerCase().includes(term) ||
        item.product_barcode?.toLowerCase().includes(term) ||
        item.bin_location?.toLowerCase().includes(term),
    );
  }, [stockData?.data, searchTerm]);

  const modifiedItems = useMemo(() => {
    const list = stockData?.data || [];
    return list
      .filter((item) => {
        const entry = counts[String(item.id)];
        if (!entry) return false;
        return Number(entry.counted_quantity) !== Number(item.quantity_on_hand || 0);
      })
      .map((item) => {
        const entry = counts[String(item.id)];
        return {
          stock_id: item.id,
          product_id: item.product_id,
          variant_id: item.variant_id ?? undefined,
          counted_quantity: Number(entry.counted_quantity),
          notes: entry.notes,
        };
      });
  }, [stockData?.data, counts]);

  const handleCountChange = (stockId: number | string, value: number | null) => {
    const key = String(stockId);
    if (value === null || value === undefined) {
      setCounts((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }
    setCounts((prev) => ({
      ...prev,
      [key]: { ...prev[key], counted_quantity: Number(value) },
    }));
  };

  const handleNoteChange = (stockId: number | string, notes: string) => {
    const key = String(stockId);
    setCounts((prev) => ({
      ...prev,
      [key]: {
        counted_quantity: prev[key]?.counted_quantity ?? 0,
        notes,
      },
    }));
  };

  const handleSubmit = async () => {
    if (!warehouseId || modifiedItems.length === 0) return;
    const res = await bulkStocktake({
      warehouse_id: warehouseId,
      branch_id: selectedBranchId ?? undefined,
      notes: batchNotes || undefined,
      items: modifiedItems,
    });
    if ('data' in res && res.data?.success) {
      setCounts({});
      setBatchNotes('');
    }
  };

  return (
    <Card size='small' className='modal-container'>
      <Alert
        type='info'
        showIcon
        style={{ marginBottom: 12 }}
        message='Enter physical counted quantities for items that differ from system stock. Only modified items will be reconciled.'
      />

      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {!isWarehouse && (
          <Col xs={24} md={8}>
            <SelectWarehouse
              standalone
              placeholder='Select Warehouse'
              value={warehouseId ? Number(warehouseId) : undefined}
              onChange={(val) => {
                setWarehouseId(val);
                setCounts({});
              }}
            />
          </Col>
        )}
        <Col xs={24} md={8}>
          <Input
            prefix={<SearchOutlined />}
            placeholder='Filter by Product, SKU, Barcode, Bin'
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            allowClear
          />
        </Col>
        <Col xs={24} md={8}>
          <Input
            placeholder='Stocktake Audit Notes (optional)'
            value={batchNotes}
            maxLength={500}
            onChange={(e) => setBatchNotes(e.target.value)}
          />
        </Col>
      </Row>

      <Table<IStock>
        dataSource={filteredStocks}
        loading={isFetching}
        rowKey='id'
        size='small'
        bordered
        pagination={{ pageSize: 8 }}
        columns={[
          {
            title: 'Product',
            key: 'product',
            render: (_, record) => (
              <div>
                <strong>{record.product_title}</strong>
                {record.variant_name && (
                  <Tag color='geekblue' style={{ marginLeft: 6 }}>
                    {record.variant_name}
                  </Tag>
                )}
                <div style={{ fontSize: 11, color: '#888' }}>
                  SKU: {record.product_sku}
                  {record.bin_location ? ` | Bin: ${record.bin_location}` : ''}
                </div>
              </div>
            ),
          },
          {
            title: 'System On Hand',
            dataIndex: 'quantity_on_hand',
            key: 'quantity_on_hand',
            width: 120,
            align: 'center',
            render: (val: number) => <strong>{Number(val || 0)}</strong>,
          },
          {
            title: 'Reserved',
            dataIndex: 'quantity_reserved',
            key: 'quantity_reserved',
            width: 90,
            align: 'center',
            render: (val: number) => (
              <span style={{ color: '#fa8c16' }}>{Number(val || 0)}</span>
            ),
          },
          {
            title: 'Counted Qty',
            key: 'counted_quantity',
            width: 140,
            align: 'center',
            render: (_, record) => {
              const entry = counts[String(record.id)];
              return (
                <InputNumber
                  min={Number(record.quantity_reserved || 0)}
                  value={entry?.counted_quantity}
                  placeholder={String(record.quantity_on_hand)}
                  style={{ width: '100%' }}
                  onChange={(val) => handleCountChange(record.id, val)}
                />
              );
            },
          },
          {
            title: 'Variance',
            key: 'variance',
            width: 100,
            align: 'center',
            render: (_, record) => {
              const entry = counts[String(record.id)];
              if (!entry) return <Tag color='default'>-</Tag>;
              const variance = Number(
                (
                  Number(entry.counted_quantity) -
                  Number(record.quantity_on_hand || 0)
                ).toFixed(3),
              );
              if (variance === 0) return <Tag color='default'>0</Tag>;
              return (
                <Tag color={variance > 0 ? 'green' : 'red'}>
                  {variance > 0 ? `+${variance}` : variance}
                </Tag>
              );
            },
          },
          {
            title: 'Row Notes',
            key: 'notes',
            width: 180,
            render: (_, record) => (
              <Input
                size='small'
                placeholder='Reason'
                maxLength={500}
                value={counts[String(record.id)]?.notes || ''}
                onChange={(e) => handleNoteChange(record.id, e.target.value)}
              />
            ),
          },
        ]}
      />

      <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: '#64748b', fontSize: 13 }}>
          Modified items ready to reconcile: <strong>{modifiedItems.length}</strong>
        </span>
        <Button
          type='primary'
          loading={isLoading}
          disabled={!warehouseId || modifiedItems.length === 0}
          onClick={handleSubmit}
        >
          Reconcile Stocktake ({modifiedItems.length})
        </Button>
      </div>
    </Card>
  );
};

export default StocktakeModal;
