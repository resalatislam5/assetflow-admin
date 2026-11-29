import {
  Badge,
  Button,
  Card,
  Col,
  Empty,
  Flex,
  Form,
  Input,
  InputNumber,
  message,
  Popover,
  Row,
  Select,
  Space,
  Switch,
  Tag,
  theme,
  Tooltip,
  Typography,
  type FormInstance,
} from 'antd';
import {
  AppstoreOutlined,
  BarcodeOutlined,
  DeleteOutlined,
  DollarOutlined,
  EditOutlined,
  FileTextOutlined,
  InboxOutlined,
  PictureOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  TagsOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import {
  FormFileUpload,
  FormInputDate,
  FormInputNumber,
  FormInputSelect,
  FormInputText,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import FormRichText from '../../../../common/Form/FormRichText';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  SelectBrand,
  SelectUnit,
  TreeSelectCategory,
} from '../../../../common/SelectWithApi/Select';
import {
  useGetAttributeSelectQuery,
  useGetCategoryTreeSelectQuery,
  useGetProductSelectQuery,
  useGetUnitSelectQuery,
} from '../../../../common/SelectWithApi/SelectEndpoints';
import type { ICategoryTreeNode } from '../../../../common/SelectWithApi/selectTypes';
import type {
  ICreateProduct,
  IProductComboItem,
  IProductUnit,
  IProductVariant,
} from '../types/productTypes';

type Props = {
  onFinish: (values: ICreateProduct) => void;
  loading: boolean;
  form: FormInstance<ICreateProduct>;
  editMode?: boolean;
};

const ProductInputs = ({ onFinish, loading, form, editMode }: Props) => {
  const { token } = theme.useToken();
  const hasVariants = Form.useWatch('has_variants', form);
  const productType = Form.useWatch('product_type', form);
  const selectedCategoryId = Form.useWatch('category_id', form);
  const baseUnitId = Form.useWatch('unit_id', form);
  const watchedPurchasePrice = Number(Form.useWatch('purchase_price', form) || 0);
  const watchedBasePrice = Number(Form.useWatch('base_price', form) || 0);
  const watchedProductUnits = Form.useWatch('product_units', form) || [];
  const watchedVariants = Form.useWatch('variants', form) || [];

  const { data: attributeData } = useGetAttributeSelectQuery();
  const { data: categoryTreeData } = useGetCategoryTreeSelectQuery();
  const { data: productSelectData } = useGetProductSelectQuery();
  const { data: unitSelectData } = useGetUnitSelectQuery();

  const allUnits = useMemo(() => unitSelectData?.data || [], [unitSelectData?.data]);
  const baseUnitMeta = useMemo(
    () => allUnits.find((u) => Number(u.id) === Number(baseUnitId)),
    [allUnits, baseUnitId],
  );

  const [selectedAttributeValues, setSelectedAttributeValues] = useState<
    Record<string, string[]>
  >({});
  const [showAllAttributes, setShowAllAttributes] = useState<boolean>(false);

  const attributes = useMemo(() => attributeData?.data || [], [attributeData?.data]);

  const categoryAttributeIds = useMemo(() => {
    if (!selectedCategoryId || !categoryTreeData?.data?.length) return [];
    const targetId = Number(selectedCategoryId);
    const findNode = (nodes: ICategoryTreeNode[]): ICategoryTreeNode | undefined => {
      for (const node of nodes) {
        if (Number(node.id) === targetId) return node;
        if (node.children?.length) {
          const found = findNode(node.children);
          if (found) return found;
        }
      }
      return undefined;
    };
    const matched = findNode(categoryTreeData.data);
    return (matched?.attribute_ids || []).map(Number);
  }, [selectedCategoryId, categoryTreeData?.data]);

  const displayedAttributes = useMemo(() => {
    if (showAllAttributes || categoryAttributeIds.length === 0) {
      return attributes;
    }
    const allowedSet = new Set(categoryAttributeIds);
    const filtered = attributes.filter((attr) => allowedSet.has(Number(attr.id)));
    return filtered.length > 0 ? filtered : attributes;
  }, [attributes, categoryAttributeIds, showAllAttributes]);
  const componentProducts = useMemo(
    () =>
      (productSelectData?.data || []).filter(
        (p) => p.product_type !== 'COMBO',
      ),
    [productSelectData?.data],
  );

  const productVariantMap = useMemo(() => {
    const map = new Map<
      number,
      Array<{ id: number | string; variant_name: string; sku: string }>
    >();
    componentProducts.forEach((p) => {
      if (p.variants?.length) {
        map.set(Number(p.id), p.variants);
      }
    });
    return map;
  }, [componentProducts]);

  const unitByIdMap = useMemo(() => {
    const map = new Map<number, { id: number; name: string; code: string; allow_decimal: boolean }>();
    allUnits.forEach((u) => {
      map.set(Number(u.id), {
        id: Number(u.id),
        name: u.name,
        code: u.code,
        allow_decimal: Boolean(u.allow_decimal),
      });
    });
    return map;
  }, [allUnits]);

  const recomputePackConversion = (rowIndex: number, nextParentUnitId?: number | string | null, nextParentQty?: number | null) => {
    const currentRows: IProductUnit[] = form.getFieldValue('product_units') || [];
    const targetRow = currentRows[rowIndex];
    if (!targetRow) return;
    const pUid = nextParentUnitId !== undefined ? nextParentUnitId : targetRow.parent_unit_id;
    const pQty = Number(nextParentQty !== undefined ? nextParentQty : targetRow.parent_conversion_qty || 0);
    if (!pUid || pQty <= 0) return;

    let parentFactor = 1;
    if (baseUnitId && Number(pUid) !== Number(baseUnitId)) {
      const parentRow = currentRows.find((r, idx) => idx !== rowIndex && Number(r?.unit_id) === Number(pUid));
      parentFactor = Number(parentRow?.conversion_factor || 1);
    }
    const updatedRows = [...currentRows];
    updatedRows[rowIndex] = {
      ...targetRow,
      parent_unit_id: pUid,
      parent_conversion_qty: pQty,
      conversion_factor: Number((pQty * parentFactor).toFixed(4)),
    };
    form.setFieldsValue({ product_units: updatedRows });
  };

  const productTierUnitOptions = useMemo(() => {
    const opts: Array<{ label: string; value: number }> = [];
    if (baseUnitMeta) {
      opts.push({
        label: `${baseUnitMeta.name} (${baseUnitMeta.code}) — Base Unit`,
        value: Number(baseUnitMeta.id),
      });
    }
    (watchedProductUnits as IProductUnit[]).forEach((pu) => {
      if (!pu?.unit_id) return;
      const meta = unitByIdMap.get(Number(pu.unit_id));
      if (meta && !opts.some((o) => o.value === meta.id)) {
        opts.push({
          label: `${meta.name} (${meta.code})`,
          value: meta.id,
        });
      }
    });
    return opts;
  }, [baseUnitMeta, watchedProductUnits, unitByIdMap]);

  const cardStyle = {
    marginBottom: 20,
    borderRadius: 10,
    background: token.colorBgContainer,
    border: `1px solid ${token.colorBorderSecondary}`,
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)',
  };

  const headStyle = {
    background: token.colorFillAlter,
    borderBottom: `1px solid ${token.colorBorderSecondary}`,
    borderRadius: '10px 10px 0 0',
    padding: '10px 16px',
    minHeight: 'auto',
  };

  const handleGenerateMatrix = () => {
    const activeEntries = Object.entries(selectedAttributeValues)
      .filter(([, vals]) => vals.length > 0)
      .map(([attrName, vals]) => vals.map((v) => ({ attrName, value: v })));

    if (activeEntries.length === 0) {
      message.warning('Select at least one attribute value to generate variants');
      return;
    }

    const combinations = activeEntries.reduce<
      Array<Array<{ attrName: string; value: string }>>
    >(
      (acc, curr) => {
        const next: Array<Array<{ attrName: string; value: string }>> = [];
        acc.forEach((prefix) => {
          curr.forEach((item) => {
            next.push([...prefix, item]);
          });
        });
        return next;
      },
      [[]],
    );

    const serializeAttrs = (attrs?: Record<string, unknown>) =>
      JSON.stringify(
        Object.entries(attrs || {})
          .filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '')
          .sort(([a], [b]) => a.localeCompare(b)),
      );

    const basePrice = Number(form.getFieldValue('base_price') || 0);
    const mrpVal = Number(form.getFieldValue('mrp') || 0);
    const productSku = String(form.getFieldValue('sku') || 'SKU').trim();
    const existingVariants: IProductVariant[] =
      form.getFieldValue('variants') || [];
    const existingNames = new Set(
      existingVariants.map((v) => v.variant_name?.trim().toLowerCase()),
    );
    const existingSkus = new Set(
      existingVariants.map((v) => v.sku?.trim().toUpperCase()),
    );
    const existingAttrKeys = new Set(
      existingVariants
        .filter((v) => v.attributes_json && Object.keys(v.attributes_json).length > 0)
        .map((v) => serializeAttrs(v.attributes_json)),
    );

    const newVariants: IProductVariant[] = [];
    combinations.forEach((combo, idx) => {
      const variantName = combo.map((c) => c.value).join(' - ');
      const attributesJson: Record<string, unknown> = {};
      combo.forEach((c) => {
        attributesJson[c.attrName] = c.value;
      });
      const attrKey = serializeAttrs(attributesJson);
      if (
        existingNames.has(variantName.toLowerCase()) ||
        existingAttrKeys.has(attrKey)
      ) {
        return;
      }
      const skuSuffix = combo
        .map((c) => c.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4))
        .join('-');
      let candidateSku = `${productSku}-${skuSuffix || `V${existingVariants.length + idx + 1}`}`;
      let counter = 2;
      while (existingSkus.has(candidateSku.toUpperCase())) {
        candidateSku = `${productSku}-${skuSuffix || 'V'}-${counter}`;
        counter += 1;
      }
      existingSkus.add(candidateSku.toUpperCase());
      existingAttrKeys.add(attrKey);
      newVariants.push({
        variant_name: variantName,
        sku: candidateSku,
        price: basePrice,
        mrp: mrpVal,
        wholesale_price: 0,
        min_selling_price: 0,
        is_active: true,
        attributes_json: attributesJson,
      });
    });

    if (newVariants.length > 0) {
      form.setFieldsValue({
        variants: [...existingVariants, ...newVariants],
      });
      message.success(`Generated ${newVariants.length} variant(s)`);
    } else {
      message.info('All selected combinations already exist in the variant list');
    }
  };

  const handleUpdateVariantAttribute = (
    variantIndex: number,
    attrName: string,
    attrValue: string | undefined,
  ) => {
    const currentVariants: IProductVariant[] =
      form.getFieldValue('variants') || [];
    const target = currentVariants[variantIndex];
    if (!target) return;

    const nextAttrs: Record<string, unknown> = {
      ...(target.attributes_json || {}),
    };
    if (attrValue && attrValue.trim()) {
      nextAttrs[attrName] = attrValue.trim();
    } else {
      delete nextAttrs[attrName];
    }

    const updated = [...currentVariants];
    updated[variantIndex] = {
      ...target,
      attributes_json: nextAttrs,
    };
    form.setFieldsValue({ variants: updated });
  };

  return (
    <Form<ICreateProduct>
      form={form}
      onFinish={onFinish}
      layout='vertical'
      initialValues={{
        status: 'ACTIVE',
        product_type: 'STANDARD',
        tracking_type: 'NONE',
        tax_type: 'INCLUSIVE',
        allow_fractional_qty: false,
        base_price: 0,
        mrp: 0,
        wholesale_price: 0,
        min_selling_price: 0,
        vat_rate: 0,
        alert_quantity: 5,
        has_warranty: false,
        warranty_days: 0,
        is_pos_favorite: false,
        pos_display_order: 0,
        has_variants: false,
      }}
    >
      <Card
        size='small'
        styles={{ header: headStyle }}
        style={cardStyle}
        title={
          <Flex align='center' gap={8}>
            <AppstoreOutlined style={{ color: token.colorPrimary, fontSize: 16 }} />
            <Typography.Text strong style={{ fontSize: 14 }}>
              General Information
            </Typography.Text>
          </Flex>
        }
      >
        <Row gutter={[16, 0]}>
          <FormInputText
            name='title'
            label='Product Title'
            placeholder='Enter product title'
            required
            rules={[{ max: 255, message: 'Title must be 255 characters or less' }]}
            xs={24}
            sm={12}
            md={12}
            lg={8}
          />
          <FormInputText
            name='short_code'
            label='Short Code'
            placeholder='e.g. PRD-001'
            rules={[{ max: 50, message: 'Short code must be 50 characters or less' }]}
            xs={24}
            sm={12}
            md={12}
            lg={4}
          />
          <FormInputSelect
            name='product_type'
            label='Product Type'
            xs={24}
            sm={12}
            md={12}
            lg={4}
            options={[
              { label: 'Standard', value: 'STANDARD' },
              { label: 'Service', value: 'SERVICE' },
              { label: 'Combo', value: 'COMBO' },
            ]}
          />
          <TreeSelectCategory
            name='category_id'
            label='Category'
            placeholder='Select category'
            required={false}
            xs={24}
            sm={12}
            md={12}
            lg={4}
          />
          <SelectBrand
            name='brand_id'
            label='Brand'
            placeholder='Select brand'
            required={false}
            xs={24}
            sm={12}
            md={12}
            lg={4}
          />
          <FormInputSelect
            name='status'
            label='Status'
            xs={24}
            sm={12}
            md={12}
            lg={4}
            options={[
              { label: 'Active', value: 'ACTIVE' },
              { label: 'Draft', value: 'DRAFT' },
              { label: 'Archived', value: 'ARCHIVED' },
            ]}
          />
        </Row>
      </Card>

      <Card
        size='small'
        styles={{ header: headStyle }}
        style={cardStyle}
        title={
          <Flex align='center' gap={8}>
            <DollarOutlined style={{ color: token.colorPrimary, fontSize: 16 }} />
            <Typography.Text strong style={{ fontSize: 14 }}>
              Pricing & Taxation
            </Typography.Text>
          </Flex>
        }
      >
        <Row gutter={[16, 0]}>
          <FormInputNumber
            name='purchase_price'
            label='Purchase Price (৳)'
            placeholder='0.00'
            min={0}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputNumber
            name='base_price'
            label='Base / Selling Price (৳)'
            placeholder='0.00'
            required
            min={0}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputNumber
            name='mrp'
            label='MRP (৳)'
            placeholder='0.00'
            min={0}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputNumber
            name='wholesale_price'
            label='Wholesale Price (৳)'
            placeholder='0.00'
            min={0}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputNumber
            name='min_selling_price'
            label='Min Selling Price (৳)'
            placeholder='0.00'
            min={0}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputNumber
            name='special_price'
            label='Special / Sale Price (৳)'
            placeholder='0.00'
            min={0}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputDate
            name='special_price_start'
            label='Special Price Start'
            placeholder='Select start date & time'
            showTime
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputDate
            name='special_price_end'
            label='Special Price End'
            placeholder='Select end date & time'
            showTime
            rules={[
              ({ getFieldValue }) => ({
                validator(_, value) {
                  const start = getFieldValue('special_price_start');
                  if (!value || !start) return Promise.resolve();
                  if (dayjs(value).isBefore(dayjs(start))) {
                    return Promise.reject(
                      new Error('End date must be after start date'),
                    );
                  }
                  return Promise.resolve();
                },
              }),
            ]}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputNumber
            name='vat_rate'
            label='VAT Rate (%)'
            placeholder='0.00'
            min={0}
            max={100}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputSelect
            name='tax_type'
            label='Tax Type'
            xs={24}
            sm={12}
            md={12}
            lg={6}
            options={[
              { label: 'Inclusive', value: 'INCLUSIVE' },
              { label: 'Exclusive', value: 'EXCLUSIVE' },
            ]}
          />
        </Row>
      </Card>

      <Card
        size='small'
        styles={{ header: headStyle }}
        style={cardStyle}
        title={
          <Flex align='center' gap={8}>
            <InboxOutlined style={{ color: token.colorPrimary, fontSize: 16 }} />
            <Typography.Text strong style={{ fontSize: 14 }}>
              Inventory, Units & Tracking
            </Typography.Text>
          </Flex>
        }
      >
        <Row gutter={[16, 0]}>
          <SelectUnit
            name='unit_id'
            label='Measurement Unit'
            placeholder='Select unit'
            required={false}
            onSelectUnit={(unitObj) => {
              form.setFieldsValue({
                allow_fractional_qty: unitObj
                  ? Boolean(unitObj.allow_decimal)
                  : false,
              });
            }}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputSelect
            name='allow_fractional_qty'
            label='Allow Fractional Qty'
            xs={24}
            sm={12}
            md={12}
            lg={6}
            options={[
              { label: 'No', value: false },
              { label: 'Yes', value: true },
            ]}
          />
          <FormInputSelect
            name='tracking_type'
            label='Tracking Type'
            xs={24}
            sm={12}
            md={12}
            lg={6}
            options={[
              { label: 'None (Standard)', value: 'NONE' },
              { label: 'Serial / IMEI Tracking', value: 'SERIAL' },
              { label: 'Batch / Lot Tracking', value: 'BATCH' },
            ]}
          />
          <FormInputNumber
            name='alert_quantity'
            label='Low Stock Alert Qty'
            placeholder='5'
            min={0}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputText
            name='sku'
            label='SKU'
            placeholder='e.g. SKU-PROD-001 (auto if empty)'
            required={false}
            rules={[{ max: 100, message: 'SKU must be 100 characters or less' }]}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputText
            name='barcode'
            label='Primary Barcode / UPC'
            placeholder='Enter barcode'
            rules={[{ max: 100, message: 'Barcode must be 100 characters or less' }]}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
        </Row>
      </Card>

      <Card
        size='small'
        styles={{ header: headStyle }}
        style={cardStyle}
        title={
          <Flex align='center' gap={8}>
            <BarcodeOutlined style={{ color: token.colorPrimary, fontSize: 16 }} />
            <Typography.Text strong style={{ fontSize: 14 }}>
              Additional / Pack Barcodes
            </Typography.Text>
          </Flex>
        }
      >
        <Form.List name='barcodes'>
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name, ...restField }) => (
                <Row gutter={[12, 8]} key={key} align='middle' style={{ marginBottom: 8 }}>
                  <Col xs={24} sm={8}>
                    <Form.Item
                      {...restField}
                      name={[name, 'barcode']}
                      rules={[
                        { required: true, message: 'Barcode is required' },
                        { max: 100, message: 'Max 100 characters' },
                      ]}
                      style={{ marginBottom: 0 }}
                    >
                      <Input placeholder='Scan or enter pack barcode' />
                    </Form.Item>
                  </Col>
                  <Col xs={12} sm={5}>
                    <Form.Item
                      {...restField}
                      name={[name, 'barcode_type']}
                      initialValue='BOX'
                      style={{ marginBottom: 0 }}
                    >
                      <Select
                        options={[
                          { label: 'PIECE', value: 'PIECE' },
                          { label: 'BOX', value: 'BOX' },
                          { label: 'INNER_PACK', value: 'INNER_PACK' },
                          { label: 'SUPPLIER', value: 'SUPPLIER' },
                        ]}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={12} sm={4}>
                    <Form.Item
                      {...restField}
                      name={[name, 'conversion_qty']}
                      initialValue={1}
                      rules={[{ required: true, message: 'Qty required' }]}
                      style={{ marginBottom: 0 }}
                    >
                      <InputNumber
                        min={0.01}
                        placeholder='Qty'
                        style={{ width: '100%' }}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={12} sm={3}>
                    <Form.Item
                      {...restField}
                      name={[name, 'unit_id']}
                      style={{ marginBottom: 0 }}
                    >
                      <Select
                        allowClear
                        placeholder='Unit'
                        options={productTierUnitOptions}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={20} sm={4}>
                    <Form.Item
                      {...restField}
                      name={[name, 'variant_id']}
                      style={{ marginBottom: 0 }}
                    >
                      <Select
                        allowClear
                        placeholder='Variant (Optional)'
                        options={watchedVariants
                          .filter((v) => v?.id)
                          .map((v) => ({
                            label: v.variant_name,
                            value: Number(v.id),
                          }))}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={4} sm={1}>
                    <Button
                      type='text'
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => remove(name)}
                    />
                  </Col>
                </Row>
              ))}
              <Button
                type='dashed'
                icon={<PlusOutlined />}
                onClick={() =>
                  add({
                    barcode: '',
                    barcode_type: 'BOX',
                    conversion_qty: 1,
                  })
                }
              >
                Add Pack / Supplier Barcode
              </Button>
            </>
          )}
        </Form.List>
      </Card>

      <Card
        size='small'
        styles={{ header: headStyle }}
        style={cardStyle}
        title={
          <Flex align='center' justify='space-between' wrap='wrap' gap={8}>
            <Flex align='center' gap={8}>
              <InboxOutlined style={{ color: token.colorPrimary, fontSize: 16 }} />
              <Typography.Text strong style={{ fontSize: 14 }}>
                Alternate Units & Multi-Level Pack Pricing
              </Typography.Text>
            </Flex>
            {baseUnitMeta && (
              <Tag color='blue' style={{ margin: 0 }}>
                Base Unit: {baseUnitMeta.name} ({baseUnitMeta.code})
              </Tag>
            )}
          </Flex>
        }
      >
        {!baseUnitId ? (
          <Typography.Text type='secondary'>
            Select a Measurement Unit above to configure alternate pack units (e.g. Sack / Bosta = 25 KG, Strip = 10 PCS, Box = 20 Strip).
          </Typography.Text>
        ) : (
          <Form.List name='product_units'>
            {(fields, { add, remove }) => (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {fields.map(({ key, name, ...restField }, index) => {
                  const rowUnit = (watchedProductUnits as IProductUnit[])[index];
                  const selectedUnitMeta = rowUnit?.unit_id
                    ? unitByIdMap.get(Number(rowUnit.unit_id))
                    : undefined;
                  const factor = Number(rowUnit?.conversion_factor || 0);
                  const packPurchase = Number(rowUnit?.purchase_price || 0);
                  const packSell = Number(rowUnit?.selling_price || 0);
                  const costPerBase = factor > 0 && packPurchase > 0 ? packPurchase / factor : watchedPurchasePrice;
                  const sellPerBase = factor > 0 && packSell > 0 ? packSell / factor : watchedBasePrice;

                  const parentOptions = [
                    ...(baseUnitMeta
                      ? [{ label: `${baseUnitMeta.name} (${baseUnitMeta.code}) — Base`, value: Number(baseUnitMeta.id) }]
                      : []),
                    ...(watchedProductUnits as IProductUnit[])
                      .filter((pu, puIdx) => puIdx !== index && pu?.unit_id && Number(pu.unit_id) !== Number(rowUnit?.unit_id))
                      .map((pu) => {
                        const meta = unitByIdMap.get(Number(pu.unit_id));
                        return {
                          label: meta ? `${meta.name} (${meta.code})` : `Unit #${pu.unit_id}`,
                          value: Number(pu.unit_id),
                        };
                      }),
                  ];

                  return (
                    <Card
                      key={key}
                      size='small'
                      style={{
                        background: token.colorFillAlter,
                        border: `1px solid ${token.colorBorderSecondary}`,
                        borderRadius: 8,
                      }}
                    >
                      <Row gutter={[12, 8]} align='middle'>
                        <Col xs={24} sm={12} md={5}>
                          <Form.Item
                            {...restField}
                            name={[name, 'unit_id']}
                            label='Alternate Unit'
                            rules={[{ required: true, message: 'Select unit' }]}
                            style={{ marginBottom: 4 }}
                          >
                            <Select
                              showSearch
                              optionFilterProp='label'
                              placeholder='e.g. Bosta, Strip, Box'
                              options={allUnits
                                .filter((u) => Number(u.id) !== Number(baseUnitId))
                                .map((u) => ({
                                  label: `${u.name} (${u.code})`,
                                  value: Number(u.id),
                                }))}
                            />
                          </Form.Item>
                        </Col>
                        <Col xs={12} sm={6} md={4}>
                          <Form.Item
                            {...restField}
                            name={[name, 'parent_unit_id']}
                            label='Based On Unit'
                            style={{ marginBottom: 4 }}
                          >
                            <Select
                              allowClear
                              placeholder='Base Unit'
                              options={parentOptions}
                              onChange={(val) => recomputePackConversion(index, val, undefined)}
                            />
                          </Form.Item>
                        </Col>
                        <Col xs={12} sm={6} md={3}>
                          <Form.Item
                            {...restField}
                            name={[name, 'parent_conversion_qty']}
                            label='Qty Per Parent'
                            style={{ marginBottom: 4 }}
                          >
                            <InputNumber
                              min={0.0001}
                              precision={4}
                              placeholder='e.g. 20'
                              style={{ width: '100%' }}
                              onChange={(val) =>
                                recomputePackConversion(index, undefined, val ? Number(val) : null)
                              }
                            />
                          </Form.Item>
                        </Col>
                        <Col xs={12} sm={6} md={4}>
                          <Form.Item
                            {...restField}
                            name={[name, 'conversion_factor']}
                            label={`Total ${baseUnitMeta?.code || 'Base'} Qty`}
                            rules={[{ required: true, message: 'Required' }]}
                            style={{ marginBottom: 4 }}
                          >
                            <InputNumber
                              min={0.0001}
                              precision={4}
                              placeholder='e.g. 25'
                              style={{ width: '100%' }}
                            />
                          </Form.Item>
                        </Col>
                        <Col xs={12} sm={6} md={4}>
                          <Form.Item
                            {...restField}
                            name={[name, 'purchase_price']}
                            label='Pack Purchase (৳)'
                            style={{ marginBottom: 4 }}
                          >
                            <InputNumber
                              min={0}
                              precision={2}
                              placeholder='0.00'
                              style={{ width: '100%' }}
                            />
                          </Form.Item>
                        </Col>
                        <Col xs={12} sm={6} md={4}>
                          <Form.Item
                            {...restField}
                            name={[name, 'selling_price']}
                            label='Pack Selling (৳)'
                            rules={[{ required: true, message: 'Required' }]}
                            style={{ marginBottom: 4 }}
                          >
                            <InputNumber
                              min={0}
                              precision={2}
                              placeholder='0.00'
                              style={{ width: '100%' }}
                            />
                          </Form.Item>
                        </Col>
                        <Col xs={12} sm={6} md={4}>
                          <Form.Item
                            {...restField}
                            name={[name, 'wholesale_price']}
                            label='Wholesale (৳)'
                            style={{ marginBottom: 4 }}
                          >
                            <InputNumber
                              min={0}
                              precision={2}
                              placeholder='0.00'
                              style={{ width: '100%' }}
                            />
                          </Form.Item>
                        </Col>
                        <Col xs={12} sm={6} md={4}>
                          <Form.Item
                            {...restField}
                            name={[name, 'min_selling_price']}
                            label='Min Selling (৳)'
                            style={{ marginBottom: 4 }}
                          >
                            <InputNumber
                              min={0}
                              precision={2}
                              placeholder='0.00'
                              style={{ width: '100%' }}
                            />
                          </Form.Item>
                        </Col>
                        <Col xs={24} sm={12} md={5}>
                          <Form.Item
                            {...restField}
                            name={[name, 'barcode']}
                            label='Pack Barcode'
                            style={{ marginBottom: 4 }}
                          >
                            <Input placeholder='Optional pack barcode' />
                          </Form.Item>
                        </Col>
                        <Col xs={8} sm={4} md={3}>
                          <Form.Item
                            {...restField}
                            name={[name, 'is_default_purchase']}
                            label='Def. Purchase'
                            valuePropName='checked'
                            style={{ marginBottom: 4 }}
                          >
                            <Switch size='small' />
                          </Form.Item>
                        </Col>
                        <Col xs={8} sm={4} md={3}>
                          <Form.Item
                            {...restField}
                            name={[name, 'is_default_sale']}
                            label='Def. Sale'
                            valuePropName='checked'
                            style={{ marginBottom: 4 }}
                          >
                            <Switch size='small' />
                          </Form.Item>
                        </Col>
                        <Col xs={6} sm={3} md={3}>
                          <Form.Item
                            {...restField}
                            name={[name, 'is_active']}
                            label='Active'
                            valuePropName='checked'
                            initialValue={true}
                            style={{ marginBottom: 4 }}
                          >
                            <Switch size='small' />
                          </Form.Item>
                        </Col>
                        <Col xs={2} sm={1} md={2} style={{ textAlign: 'right' }}>
                          <Button
                            type='text'
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => remove(name)}
                          />
                        </Col>
                      </Row>
                      {factor > 0 && selectedUnitMeta && (
                        <div style={{ marginTop: 6, fontSize: 12, color: token.colorTextSecondary }}>
                          1 {selectedUnitMeta.code} = <strong>{factor}</strong> {baseUnitMeta?.code || 'Base'}
                          {' | '}Base Cost: <strong>৳{costPerBase.toFixed(2)}/{baseUnitMeta?.code || 'Base'}</strong>
                          {' | '}Effective Rate: <strong>৳{sellPerBase.toFixed(2)}/{baseUnitMeta?.code || 'Base'}</strong>
                        </div>
                      )}
                    </Card>
                  );
                })}
                <Button
                  type='dashed'
                  icon={<PlusOutlined />}
                  onClick={() =>
                    add({
                      conversion_factor: 1,
                      purchase_price: 0,
                      selling_price: 0,
                      wholesale_price: 0,
                      min_selling_price: 0,
                      is_default_purchase: false,
                      is_default_sale: false,
                      is_active: true,
                    })
                  }
                >
                  Add Alternate Pack Unit
                </Button>
              </div>
            )}
          </Form.List>
        )}
      </Card>

      <Card
        size='small'
        styles={{ header: headStyle }}
        style={cardStyle}
        title={
          <Flex align='center' gap={8}>
            <DollarOutlined style={{ color: token.colorPrimary, fontSize: 16 }} />
            <Typography.Text strong style={{ fontSize: 14 }}>
              Quantity Tier Auto-Pricing (Bulk Loose Discounts)
            </Typography.Text>
          </Flex>
        }
      >
        <Form.List name='price_tiers'>
          {(fields, { add, remove }) => (
            <>
              {fields.map(({ key, name, ...restField }) => (
                <Row gutter={[12, 8]} key={key} align='middle' style={{ marginBottom: 8 }}>
                  <Col xs={24} sm={9}>
                    <Form.Item
                      {...restField}
                      name={[name, 'unit_id']}
                      rules={[{ required: true, message: 'Unit is required' }]}
                      style={{ marginBottom: 0 }}
                    >
                      <Select
                        placeholder='Select unit'
                        options={productTierUnitOptions}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={10} sm={6}>
                    <Form.Item
                      {...restField}
                      name={[name, 'min_qty']}
                      rules={[{ required: true, message: 'Min qty required' }]}
                      style={{ marginBottom: 0 }}
                    >
                      <InputNumber
                        min={0.001}
                        precision={3}
                        placeholder='Min Qty (e.g. 5)'
                        style={{ width: '100%' }}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={10} sm={6}>
                    <Form.Item
                      {...restField}
                      name={[name, 'unit_price']}
                      rules={[{ required: true, message: 'Price required' }]}
                      style={{ marginBottom: 0 }}
                    >
                      <InputNumber
                        min={0}
                        precision={2}
                        prefix='৳'
                        placeholder='Tier Unit Price'
                        style={{ width: '100%' }}
                      />
                    </Form.Item>
                  </Col>
                  <Col xs={4} sm={3}>
                    <Space size={4}>
                      <Form.Item
                        {...restField}
                        name={[name, 'is_active']}
                        valuePropName='checked'
                        initialValue={true}
                        style={{ marginBottom: 0 }}
                      >
                        <Switch size='small' />
                      </Form.Item>
                      <Button
                        type='text'
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => remove(name)}
                      />
                    </Space>
                  </Col>
                </Row>
              ))}
              <Button
                type='dashed'
                icon={<PlusOutlined />}
                disabled={!baseUnitId}
                onClick={() =>
                  add({
                    unit_id: baseUnitId ? Number(baseUnitId) : undefined,
                    min_qty: 5,
                    unit_price: watchedBasePrice,
                    is_active: true,
                  })
                }
              >
                Add Quantity Price Tier
              </Button>
            </>
          )}
        </Form.List>
      </Card>

      {productType === 'COMBO' && (
        <Card
          size='small'
          styles={{ header: headStyle }}
          style={cardStyle}
          title={
            <Flex align='center' gap={8}>
              <AppstoreOutlined style={{ color: token.colorPrimary, fontSize: 16 }} />
              <Typography.Text strong style={{ fontSize: 14 }}>
                Combo / Bundle Components
              </Typography.Text>
            </Flex>
          }
        >
          <Form.List name='combo_items'>
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Row gutter={[12, 8]} key={key} align='middle' style={{ marginBottom: 8 }}>
                    <Col xs={24} sm={10}>
                      <Form.Item
                        {...restField}
                        name={[name, 'component_product_id']}
                        rules={[{ required: true, message: 'Product is required' }]}
                        style={{ marginBottom: 0 }}
                      >
                        <Select
                          showSearch
                          placeholder='Select component product'
                          optionFilterProp='label'
                          onChange={() => {
                            const comboList: IProductComboItem[] =
                              form.getFieldValue('combo_items') || [];
                            if (comboList[name]) {
                              comboList[name].component_variant_id = undefined;
                              form.setFieldsValue({ combo_items: [...comboList] });
                            }
                          }}
                          options={componentProducts.map((p) => ({
                            label: `${p.title} (${p.sku})`,
                            value: Number(p.id),
                          }))}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={14} sm={8}>
                      <Form.Item shouldUpdate noStyle>
                        {() => {
                          const selectedProdId = form.getFieldValue([
                            'combo_items',
                            name,
                            'component_product_id',
                          ]);
                          const variantsForComp = selectedProdId
                            ? productVariantMap.get(Number(selectedProdId)) || []
                            : [];
                          return (
                            <Form.Item
                              {...restField}
                              name={[name, 'component_variant_id']}
                              style={{ marginBottom: 0 }}
                            >
                              <Select
                                allowClear
                                disabled={variantsForComp.length === 0}
                                placeholder='Variant (if any)'
                                options={variantsForComp.map((v) => ({
                                  label: `${v.variant_name} (${v.sku})`,
                                  value: Number(v.id),
                                }))}
                              />
                            </Form.Item>
                          );
                        }}
                      </Form.Item>
                    </Col>
                    <Col xs={8} sm={4}>
                      <Form.Item
                        {...restField}
                        name={[name, 'quantity']}
                        initialValue={1}
                        rules={[{ required: true, message: 'Qty required' }]}
                        style={{ marginBottom: 0 }}
                      >
                        <InputNumber
                          min={0.001}
                          placeholder='Qty'
                          style={{ width: '100%' }}
                        />
                      </Form.Item>
                    </Col>
                    <Col xs={2} sm={2}>
                      <Button
                        type='text'
                        danger
                        icon={<DeleteOutlined />}
                        onClick={() => remove(name)}
                      />
                    </Col>
                  </Row>
                ))}
                <Button
                  type='dashed'
                  icon={<PlusOutlined />}
                  onClick={() => add({ quantity: 1 })}
                >
                  Add Combo Component
                </Button>
              </>
            )}
          </Form.List>
        </Card>
      )}

      <Card
        size='small'
        styles={{ header: headStyle }}
        style={cardStyle}
        title={
          <Flex align='center' gap={8}>
            <SafetyCertificateOutlined style={{ color: token.colorPrimary, fontSize: 16 }} />
            <Typography.Text strong style={{ fontSize: 14 }}>
              Warranty, POS & Options
            </Typography.Text>
          </Flex>
        }
      >
        <Row gutter={[16, 0]}>
          <FormInputSelect
            name='has_warranty'
            label='Has Warranty'
            xs={24}
            sm={12}
            md={12}
            lg={6}
            options={[
              { label: 'No', value: false },
              { label: 'Yes', value: true },
            ]}
          />
          <FormInputNumber
            name='warranty_days'
            label='Warranty Days'
            placeholder='0'
            min={0}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputSelect
            name='is_pos_favorite'
            label='POS Favorite'
            xs={24}
            sm={12}
            md={12}
            lg={6}
            options={[
              { label: 'No', value: false },
              { label: 'Yes', value: true },
            ]}
          />
          <FormInputNumber
            name='pos_display_order'
            label='POS Display Order'
            placeholder='0'
            min={0}
            xs={24}
            sm={12}
            md={12}
            lg={6}
          />
          <FormInputSelect
            name='has_variants'
            label='Has Variants'
            xs={24}
            sm={12}
            md={12}
            lg={6}
            options={[
              { label: 'No (Single Product)', value: false },
              { label: 'Yes (Multiple Variants)', value: true },
            ]}
          />
        </Row>
      </Card>

      <Card
        size='small'
        styles={{ header: headStyle }}
        style={cardStyle}
        title={
          <Flex align='center' gap={8}>
            <FileTextOutlined style={{ color: token.colorPrimary, fontSize: 16 }} />
            <Typography.Text strong style={{ fontSize: 14 }}>
              Descriptions
            </Typography.Text>
          </Flex>
        }
      >
        <Row gutter={[16, 0]}>
          <FormInputTextArea
            name='short_description'
            label='Short Description'
            placeholder='Brief summary for product listing'
            rows={2}
            md={24}
            lg={24}
          />
          <FormRichText
            name='description'
            label='Full Description'
            placeholder='Write detailed product specifications, highlights, and information...'
            md={24}
            lg={24}
          />
        </Row>
      </Card>

      {hasVariants && (
        <Form.List name='variants'>
          {(fields, { add, remove }) => (
            <Card
              size='small'
              styles={{ header: headStyle }}
              style={cardStyle}
              title={
                <Flex align='center' gap={8}>
                  <TagsOutlined style={{ color: token.colorPrimary, fontSize: 16 }} />
                  <Typography.Text strong style={{ fontSize: 14 }}>
                    Product Variants
                  </Typography.Text>
                  <Badge
                    count={fields.length}
                    showZero
                    style={{
                      backgroundColor:
                        fields.length > 0
                          ? token.colorPrimary
                          : token.colorTextQuaternary,
                    }}
                  />
                </Flex>
              }
              extra={
                fields.length > 0 ? (
                  <Button
                    type='primary'
                    ghost
                    size='small'
                    icon={<PlusOutlined />}
                    onClick={() => {
                      const basePrice = form.getFieldValue('base_price') || 0;
                      const mrpVal = form.getFieldValue('mrp') || 0;
                      const productSku = form.getFieldValue('sku') || 'SKU';
                      add({
                        variant_name: '',
                        sku: `${productSku}-V${fields.length + 1}`,
                        price: Number(basePrice),
                        mrp: Number(mrpVal),
                        wholesale_price: 0,
                        min_selling_price: 0,
                        is_active: true,
                        attributes_json: {},
                      });
                    }}
                  >
                    Add Variant
                  </Button>
                ) : (
                  <Typography.Text type='secondary' style={{ fontSize: 12 }}>
                    Set up pricing and SKU for each variant
                  </Typography.Text>
                )
              }
            >
              {attributes.length > 0 && (
                <div
                  style={{
                    marginBottom: 16,
                    padding: 12,
                    borderRadius: 8,
                    background: token.colorFillAlter,
                    border: `1px solid ${token.colorBorderSecondary}`,
                  }}
                >
                  <Flex justify='space-between' align='center' wrap='wrap' gap={8} style={{ marginBottom: 10 }}>
                    <Space>
                      <ThunderboltOutlined style={{ color: token.colorPrimary }} />
                      <Typography.Text strong style={{ fontSize: 13 }}>
                        Generate Variants from Attributes
                      </Typography.Text>
                      {categoryAttributeIds.length > 0 && (
                        <Tag color='geekblue' style={{ margin: 0, fontSize: 11 }}>
                          {showAllAttributes ? 'Showing All' : 'Category Defaults'}
                        </Tag>
                      )}
                    </Space>
                    <Space>
                      {categoryAttributeIds.length > 0 && (
                        <Button
                          size='small'
                          onClick={() => setShowAllAttributes((prev) => !prev)}
                        >
                          {showAllAttributes
                            ? 'Show Category Attributes Only'
                            : 'Show All Attributes'}
                        </Button>
                      )}
                      <Button
                        size='small'
                        type='primary'
                        onClick={handleGenerateMatrix}
                      >
                        Generate Variant Matrix
                      </Button>
                    </Space>
                  </Flex>
                  <Row gutter={[12, 8]}>
                    {displayedAttributes.map((attr) => (
                      <Col xs={24} sm={12} md={8} key={attr.id}>
                        <Flex align='center' gap={6}>
                          <Typography.Text type='secondary' style={{ fontSize: 12 }}>
                            {attr.name}
                          </Typography.Text>
                          <Tag style={{ fontSize: 10, lineHeight: '16px', margin: 0 }}>
                            {attr.type}
                          </Tag>
                        </Flex>
                        <Select
                          mode={attr.type === 'TEXT' ? 'tags' : 'multiple'}
                          allowClear
                          style={{ width: '100%', marginTop: 4 }}
                          placeholder={
                            attr.type === 'TEXT'
                              ? `Type or select ${attr.name}`
                              : `Select ${attr.name}`
                          }
                          value={selectedAttributeValues[attr.name] || []}
                          onChange={(vals) =>
                            setSelectedAttributeValues((prev) => ({
                              ...prev,
                              [attr.name]: vals,
                            }))
                          }
                          options={(attr.values || []).map((v) => ({
                            label:
                              attr.type === 'COLOR' && v.color_code ? (
                                <Space size={6}>
                                  <span
                                    style={{
                                      display: 'inline-block',
                                      width: 10,
                                      height: 10,
                                      borderRadius: '50%',
                                      backgroundColor: v.color_code,
                                      border: '1px solid rgba(0,0,0,0.2)',
                                    }}
                                  />
                                  <span>{v.value}</span>
                                </Space>
                              ) : (
                                v.value
                              ),
                            value: v.value,
                          }))}
                        />
                      </Col>
                    ))}
                  </Row>
                </div>
              )}

              {fields.length === 0 ? (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={
                    <Typography.Text type='secondary'>
                      No variants added yet. Click below to add your first variant.
                    </Typography.Text>
                  }
                  style={{ padding: '24px 0' }}
                >
                  <Button
                    type='primary'
                    ghost
                    icon={<PlusOutlined />}
                    onClick={() => {
                      const basePrice = form.getFieldValue('base_price') || 0;
                      const mrpVal = form.getFieldValue('mrp') || 0;
                      const productSku = form.getFieldValue('sku') || 'SKU';
                      add({
                        variant_name: '',
                        sku: `${productSku}-V1`,
                        price: Number(basePrice),
                        mrp: Number(mrpVal),
                        wholesale_price: 0,
                        min_selling_price: 0,
                        is_active: true,
                        attributes_json: {},
                      });
                    }}
                  >
                    Add First Variant
                  </Button>
                </Empty>
              ) : (
                <div>
                  <div
                    style={{
                      overflowX: 'auto',
                      borderRadius: 6,
                      border: `1px solid ${token.colorBorderSecondary}`,
                    }}
                  >
                    <div style={{ minWidth: 1480 }}>
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns:
                            '40px minmax(130px, 1.3fr) minmax(150px, 1.4fr) minmax(110px, 1.1fr) minmax(90px, 0.9fr) minmax(90px, 0.9fr) minmax(95px, 0.9fr) minmax(95px, 0.9fr) minmax(95px, 0.9fr) minmax(95px, 0.9fr) minmax(95px, 0.9fr) minmax(95px, 0.9fr) minmax(110px, 1fr) minmax(90px, 0.8fr) 40px',
                          gap: 8,
                          alignItems: 'center',
                          padding: '10px 12px',
                          backgroundColor: token.colorFillAlter,
                          borderBottom: `1px solid ${token.colorBorderSecondary}`,
                          fontSize: 12,
                          fontWeight: 600,
                          color: token.colorTextSecondary,
                          letterSpacing: '0.3px',
                        }}
                      >
                        <div style={{ textAlign: 'center' }}>#</div>
                        <div>Variant Name *</div>
                        <div>Attributes</div>
                        <div>SKU *</div>
                        <div>Short Code</div>
                        <div>Barcode</div>
                        <div>Purchase Price</div>
                        <div>Price *</div>
                        <div>MRP</div>
                        <div>Wholesale</div>
                        <div>Min Price</div>
                        <div>Special Price</div>
                        <div>Image Key/URL</div>
                        <div>Status</div>
                        <div style={{ textAlign: 'center' }}>Action</div>
                      </div>

                      {fields.map(({ key, name, ...restField }, index) => {
                        const rowAttrs =
                          (watchedVariants[index]?.attributes_json as
                            | Record<string, unknown>
                            | undefined) || {};
                        const attrEntries = Object.entries(rowAttrs).filter(
                          ([, val]) =>
                            val !== undefined &&
                            val !== null &&
                            String(val).trim() !== '',
                        );

                        return (
                        <div
                          key={key}
                          style={{
                            display: 'grid',
                            gridTemplateColumns:
                              '40px minmax(130px, 1.3fr) minmax(150px, 1.4fr) minmax(110px, 1.1fr) minmax(90px, 0.9fr) minmax(90px, 0.9fr) minmax(95px, 0.9fr) minmax(95px, 0.9fr) minmax(95px, 0.9fr) minmax(95px, 0.9fr) minmax(95px, 0.9fr) minmax(95px, 0.9fr) minmax(110px, 1fr) minmax(90px, 0.8fr) 40px',
                            gap: 8,
                            alignItems: 'center',
                            padding: '8px 12px',
                            borderBottom:
                              index < fields.length - 1
                                ? `1px solid ${token.colorBorderSecondary}`
                                : 'none',
                            background:
                              index % 2 === 0
                                ? token.colorBgContainer
                                : token.colorFillQuaternary,
                          }}
                        >
                          <Form.Item {...restField} name={[name, 'id']} hidden />
                          <Form.Item
                            {...restField}
                            name={[name, 'attributes_json']}
                            hidden
                          />

                          <div style={{ textAlign: 'center' }}>
                            <span
                              style={{
                                display: 'inline-block',
                                width: 22,
                                height: 22,
                                lineHeight: '22px',
                                borderRadius: '50%',
                                backgroundColor: token.colorFillSecondary,
                                fontSize: 11,
                                fontWeight: 600,
                                color: token.colorTextSecondary,
                              }}
                            >
                              {index + 1}
                            </span>
                          </div>

                          <div>
                            <Form.Item
                              {...restField}
                              name={[name, 'variant_name']}
                              rules={[
                                {
                                  required: true,
                                  message: 'Variant name is required',
                                },
                                { max: 255, message: 'Max 255 chars' },
                              ]}
                              style={{ marginBottom: 0 }}
                            >
                              <Input
                                placeholder='e.g. Red, XL, 500g'
                                prefix={
                                  <TagsOutlined
                                    style={{ color: token.colorTextQuaternary }}
                                  />
                                }
                              />
                            </Form.Item>
                          </div>

                          <div>
                            <Flex align='center' justify='space-between' gap={4}>
                              <Space wrap size={4} style={{ flex: 1 }}>
                                {attrEntries.length > 0 ? (
                                  attrEntries.map(([k, v]) => (
                                    <Tag
                                      key={k}
                                      color='blue'
                                      style={{ margin: 0, fontSize: 11 }}
                                    >
                                      {k}: {String(v)}
                                    </Tag>
                                  ))
                                ) : (
                                  <Typography.Text
                                    type='secondary'
                                    style={{ fontSize: 11 }}
                                  >
                                    None
                                  </Typography.Text>
                                )}
                              </Space>
                              {attributes.length > 0 && (
                                <Popover
                                  trigger='click'
                                  title='Edit Variant Attributes'
                                  content={
                                    <div style={{ width: 240 }}>
                                      {attributes.map((attr) => {
                                        const currentVal = rowAttrs[attr.name]
                                          ? String(rowAttrs[attr.name])
                                          : undefined;
                                        return (
                                          <div
                                            key={attr.id}
                                            style={{ marginBottom: 8 }}
                                          >
                                            <Typography.Text
                                              type='secondary'
                                              style={{
                                                fontSize: 11,
                                                display: 'block',
                                                marginBottom: 2,
                                              }}
                                            >
                                              {attr.name}
                                            </Typography.Text>
                                            {attr.type === 'TEXT' ? (
                                              <Input
                                                size='small'
                                                allowClear
                                                placeholder={`Enter ${attr.name}`}
                                                value={currentVal || ''}
                                                onChange={(e) =>
                                                  handleUpdateVariantAttribute(
                                                    index,
                                                    attr.name,
                                                    e.target.value,
                                                  )
                                                }
                                              />
                                            ) : (
                                              <Select
                                                size='small'
                                                allowClear
                                                style={{ width: '100%' }}
                                                placeholder={`Select ${attr.name}`}
                                                value={currentVal}
                                                onChange={(val) =>
                                                  handleUpdateVariantAttribute(
                                                    index,
                                                    attr.name,
                                                    val,
                                                  )
                                                }
                                                options={(attr.values || []).map(
                                                  (v) => ({
                                                    label: v.value,
                                                    value: v.value,
                                                  }),
                                                )}
                                              />
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  }
                                >
                                  <Tooltip title='Edit Attributes'>
                                    <Button
                                      type='text'
                                      size='small'
                                      icon={<EditOutlined />}
                                    />
                                  </Tooltip>
                                </Popover>
                              )}
                            </Flex>
                          </div>

                          <div>
                            <Form.Item
                              {...restField}
                              name={[name, 'sku']}
                              rules={[
                                {
                                  required: true,
                                  message: 'SKU is required',
                                },
                                { max: 100, message: 'Max 100 chars' },
                              ]}
                              style={{ marginBottom: 0 }}
                            >
                              <Input
                                placeholder='SKU-VAR-001'
                                prefix={
                                  <BarcodeOutlined
                                    style={{ color: token.colorTextQuaternary }}
                                  />
                                }
                              />
                            </Form.Item>
                          </div>

                          <div>
                            <Form.Item
                              {...restField}
                              name={[name, 'short_code']}
                              rules={[{ max: 50, message: 'Max 50 chars' }]}
                              style={{ marginBottom: 0 }}
                            >
                              <Input placeholder='Code' />
                            </Form.Item>
                          </div>

                          <div>
                            <Form.Item
                              {...restField}
                              name={[name, 'barcode']}
                              rules={[{ max: 100, message: 'Max 100 chars' }]}
                              style={{ marginBottom: 0 }}
                            >
                              <Input placeholder='Barcode' />
                            </Form.Item>
                          </div>

                          <div>
                            <Form.Item
                              {...restField}
                              name={[name, 'purchase_price']}
                              style={{ marginBottom: 0 }}
                            >
                              <InputNumber
                                min={0}
                                placeholder='0.00'
                                style={{ width: '100%' }}
                                prefix='৳'
                              />
                            </Form.Item>
                          </div>

                          <div>
                            <Form.Item
                              {...restField}
                              name={[name, 'price']}
                              rules={[
                                {
                                  required: true,
                                  message: 'Price is required',
                                },
                              ]}
                              style={{ marginBottom: 0 }}
                            >
                              <InputNumber
                                min={0}
                                placeholder='0.00'
                                style={{ width: '100%' }}
                                prefix='৳'
                              />
                            </Form.Item>
                          </div>

                          <div>
                            <Form.Item
                              {...restField}
                              name={[name, 'mrp']}
                              style={{ marginBottom: 0 }}
                            >
                              <InputNumber
                                min={0}
                                placeholder='0.00'
                                style={{ width: '100%' }}
                                prefix='৳'
                              />
                            </Form.Item>
                          </div>

                          <div>
                            <Form.Item
                              {...restField}
                              name={[name, 'wholesale_price']}
                              style={{ marginBottom: 0 }}
                            >
                              <InputNumber
                                min={0}
                                placeholder='0.00'
                                style={{ width: '100%' }}
                                prefix='৳'
                              />
                            </Form.Item>
                          </div>

                          <div>
                            <Form.Item
                              {...restField}
                              name={[name, 'min_selling_price']}
                              style={{ marginBottom: 0 }}
                            >
                              <InputNumber
                                min={0}
                                placeholder='0.00'
                                style={{ width: '100%' }}
                                prefix='৳'
                              />
                            </Form.Item>
                          </div>

                          <div>
                            <Form.Item
                              {...restField}
                              name={[name, 'special_price']}
                              style={{ marginBottom: 0 }}
                            >
                              <InputNumber
                                min={0}
                                placeholder='0.00'
                                style={{ width: '100%' }}
                                prefix='৳'
                              />
                            </Form.Item>
                          </div>

                          <div>
                            <Form.Item
                              {...restField}
                              name={[name, 'image_url']}
                              style={{ marginBottom: 0 }}
                            >
                              <Input placeholder='Image key/URL' />
                            </Form.Item>
                          </div>

                          <div>
                            <Form.Item
                              {...restField}
                              name={[name, 'is_active']}
                              initialValue={true}
                              style={{ marginBottom: 0 }}
                            >
                              <Select
                                style={{ width: '100%' }}
                                options={[
                                  {
                                    label: (
                                      <span
                                        style={{
                                          color: '#16a34a',
                                          fontWeight: 500,
                                        }}
                                      >
                                        ● Active
                                      </span>
                                    ),
                                    value: true,
                                  },
                                  {
                                    label: (
                                      <span
                                        style={{
                                          color: '#dc2626',
                                          fontWeight: 500,
                                        }}
                                      >
                                        ● Inactive
                                      </span>
                                    ),
                                    value: false,
                                  },
                                ]}
                              />
                            </Form.Item>
                          </div>

                          <div style={{ textAlign: 'center' }}>
                            <Tooltip title='Remove Variant'>
                              <Button
                                type='text'
                                danger
                                shape='circle'
                                icon={<DeleteOutlined />}
                                onClick={() => remove(name)}
                              />
                            </Tooltip>
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  </div>

                  <Button
                    type='dashed'
                    onClick={() => {
                      const basePrice = form.getFieldValue('base_price') || 0;
                      const mrpVal = form.getFieldValue('mrp') || 0;
                      const productSku = form.getFieldValue('sku') || 'SKU';
                      add({
                        variant_name: '',
                        sku: `${productSku}-V${fields.length + 1}`,
                        price: Number(basePrice),
                        mrp: Number(mrpVal),
                        wholesale_price: 0,
                        min_selling_price: 0,
                        is_active: true,
                        attributes_json: {},
                      });
                    }}
                    block
                    icon={<PlusOutlined />}
                    style={{
                      marginTop: 12,
                      height: 38,
                      borderRadius: 6,
                      fontWeight: 500,
                    }}
                  >
                    Add Another Variant
                  </Button>
                </div>
              )}
            </Card>
          )}
        </Form.List>
      )}

      <Card
        size='small'
        styles={{ header: headStyle }}
        style={cardStyle}
        title={
          <Flex align='center' gap={8}>
            <PictureOutlined style={{ color: token.colorPrimary, fontSize: 16 }} />
            <Typography.Text strong style={{ fontSize: 14 }}>
              Product Media & Images
            </Typography.Text>
          </Flex>
        }
      >
        <Row gutter={[16, 0]}>
          <FormFileUpload
            name='upload_thumbnail'
            label='Product Thumbnail (Primary Image)'
            maxCount={1}
            accept='image/*'
            span={24}
            md={8}
            lg={8}
          />
          <FormFileUpload
            name='upload_images'
            label='Gallery Images (Additional Angles)'
            maxCount={8}
            accept='image/*'
            span={24}
            md={16}
            lg={16}
          />
        </Row>
      </Card>

      <FromSubmit
        text={editMode ? 'Update Product' : 'Create Product'}
        loading={loading}
      />
    </Form>
  );
};

export default ProductInputs;
