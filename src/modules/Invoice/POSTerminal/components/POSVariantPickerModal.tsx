import { Button, Divider, Empty, Flex, List, Modal, Space, Switch, Tag, Typography } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import { CustomImage } from '../../../../common/components/Image';
import { useGetAttributeSelectQuery } from '../../../../common/SelectWithApi/SelectEndpoints';
import type { IProductVariant, IViewProduct } from '../../../Catalog/Product/types/productTypes';

type Props = {
  product: IViewProduct | null;
  onClose: () => void;
  onSelectVariant: (variant: IProductVariant) => void;
};

const POSVariantPickerModal = ({ product, onClose, onSelectVariant }: Props) => {
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string>>({});
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const { data: attributeData } = useGetAttributeSelectQuery(undefined, {
    skip: !product,
  });

  useEffect(() => {
    setSelectedFilters({});
    setInStockOnly(false);
  }, [product?.id]);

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

  const isNonStockCheckProduct =
    product?.product_type === 'SERVICE' || product?.product_type === 'COMBO';

  const attributeGroups = useMemo(() => {
    const groupMap = new Map<string, Set<string>>();
    (product?.variants || []).forEach((variant) => {
      Object.entries(variant.attributes_json || {}).forEach(([key, val]) => {
        const strVal = val !== undefined && val !== null ? String(val).trim() : '';
        if (!strVal) return;
        if (!groupMap.has(key)) {
          groupMap.set(key, new Set());
        }
        groupMap.get(key)?.add(strVal);
      });
    });
    return Array.from(groupMap.entries()).map(([name, values]) => ({
      name,
      values: Array.from(values),
    }));
  }, [product?.variants]);

  const baseVariants = useMemo(() => {
    const variants = product?.variants || [];
    if (!inStockOnly || isNonStockCheckProduct) return variants;
    return variants.filter(
      (v) => Number(v.stock_quantity ?? product?.stock_quantity ?? 0) > 0,
    );
  }, [product?.variants, product?.stock_quantity, inStockOnly, isNonStockCheckProduct]);

  const filteredVariants = useMemo(() => {
    const activeFilters = Object.entries(selectedFilters).filter(([, val]) => Boolean(val));
    if (activeFilters.length === 0) return baseVariants;
    return baseVariants.filter((variant) => {
      const attrs = variant.attributes_json || {};
      return activeFilters.every(
        ([key, val]) => String(attrs[key] ?? '').trim() === val,
      );
    });
  }, [baseVariants, selectedFilters]);

  const isOptionCompatible = (attrName: string, attrValue: string) => {
    const otherFilters = Object.entries(selectedFilters).filter(
      ([k, val]) => k !== attrName && Boolean(val),
    );
    return baseVariants.some((variant) => {
      const attrs = variant.attributes_json || {};
      if (String(attrs[attrName] ?? '').trim() !== attrValue) return false;
      return otherFilters.every(
        ([k, val]) => String(attrs[k] ?? '').trim() === val,
      );
    });
  };

  const handleToggleFilter = (attrName: string, attrValue: string) => {
    setSelectedFilters((prev) => {
      if (prev[attrName] === attrValue) {
        const next = { ...prev };
        delete next[attrName];
        return next;
      }
      return { ...prev, [attrName]: attrValue };
    });
  };

  return (
    <Modal
      open={Boolean(product)}
      onCancel={onClose}
      footer={null}
      title={
        <Flex justify='space-between' align='center' style={{ paddingRight: 28 }}>
          <span>{product ? `Select Variant — ${product.title}` : 'Select Variant'}</span>
          {!isNonStockCheckProduct && (
            <Space size={6}>
              <Typography.Text type='secondary' style={{ fontSize: 12, fontWeight: 400 }}>
                In-Stock Only
              </Typography.Text>
              <Switch size='small' checked={inStockOnly} onChange={setInStockOnly} />
            </Space>
          )}
        </Flex>
      }
      width={660}
      centered
    >
      {attributeGroups.length > 0 && (
        <div style={{ marginBottom: 12 }}>
          <Flex justify='space-between' align='center' style={{ marginBottom: 8 }}>
            <Typography.Text type='secondary' style={{ fontSize: 12 }}>
              Filter by Attributes
            </Typography.Text>
            {Object.keys(selectedFilters).length > 0 && (
              <Button
                type='link'
                size='small'
                onClick={() => setSelectedFilters({})}
                style={{ padding: 0 }}
              >
                Clear Filters
              </Button>
            )}
          </Flex>
          <Space direction='vertical' size={8} style={{ width: '100%' }}>
            {attributeGroups.map((group) => (
              <div key={group.name}>
                <Typography.Text strong style={{ fontSize: 12, marginRight: 8 }}>
                  {group.name}:
                </Typography.Text>
                <Space wrap size={6}>
                  {group.values.map((val) => {
                    const isSelected = selectedFilters[group.name] === val;
                    const compatible = isSelected || isOptionCompatible(group.name, val);
                    const colorCode = colorCodeMap.get(
                      `${group.name.trim().toLowerCase()}::${val.trim().toLowerCase()}`,
                    );
                    return (
                      <Button
                        key={val}
                        size='small'
                        disabled={!compatible}
                        type={isSelected ? 'primary' : 'default'}
                        onClick={() => handleToggleFilter(group.name, val)}
                      >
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
                            }}
                          />
                        )}
                        {val}
                      </Button>
                    );
                  })}
                </Space>
              </div>
            ))}
          </Space>
          <Divider style={{ margin: '12px 0' }} />
        </div>
      )}

      {filteredVariants.length === 0 ? (
        <Empty description='No matching variant found for selected attributes' />
      ) : (
        <List
          dataSource={filteredVariants}
          renderItem={(variant) => {
            const variantPrice = Number(
              variant.special_price ||
                variant.price ||
                variant.mrp ||
                product?.base_price ||
                0,
            );
            const variantStock = isNonStockCheckProduct
              ? 999999
              : Number(variant.stock_quantity ?? product?.stock_quantity ?? 0);
            const attrEntries = Object.entries(variant.attributes_json || {}).filter(
              ([, val]) => val !== undefined && val !== null && String(val).trim() !== '',
            );

            return (
              <List.Item
                actions={[
                  <Button
                    key='add'
                    type='primary'
                    size='small'
                    disabled={!isNonStockCheckProduct && variantStock <= 0}
                    onClick={() => onSelectVariant(variant)}
                  >
                    Add to Cart
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  avatar={
                    variant.image_url ? (
                      <CustomImage
                        src={variant.image_url}
                        alt={variant.variant_name}
                        width={44}
                        height={44}
                        style={{ objectFit: 'cover', borderRadius: 6 }}
                      />
                    ) : undefined
                  }
                  title={
                    <Space wrap size={6}>
                      <span>{variant.variant_name}</span>
                      {attrEntries.map(([k, v]) => {
                        const colorCode = colorCodeMap.get(
                          `${k.trim().toLowerCase()}::${String(v).trim().toLowerCase()}`,
                        );
                        return (
                          <Tag key={k} color='blue' style={{ margin: 0, fontSize: 11 }}>
                            {colorCode && (
                              <span
                                style={{
                                  display: 'inline-block',
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  backgroundColor: colorCode,
                                  border: '1px solid rgba(0,0,0,0.2)',
                                  marginRight: 5,
                                  verticalAlign: 'middle',
                                }}
                              />
                            )}
                            {k}: {String(v)}
                          </Tag>
                        );
                      })}
                    </Space>
                  }
                  description={
                    <Space size={8} wrap>
                      <span>SKU: {variant.sku || product?.sku}</span>
                      {isNonStockCheckProduct ? (
                        <Tag color='green' style={{ margin: 0 }}>
                          Available
                        </Tag>
                      ) : variantStock > 0 ? (
                        <Tag color='green' style={{ margin: 0 }}>
                          Stock: {variantStock}
                        </Tag>
                      ) : (
                        <Tag color='red' style={{ margin: 0 }}>
                          Out of Stock
                        </Tag>
                      )}
                    </Space>
                  }
                />
                <strong style={{ color: '#0958d9' }}>
                  ৳{variantPrice.toLocaleString()}
                </strong>
              </List.Item>
            );
          }}
        />
      )}
    </Modal>
  );
};

export default POSVariantPickerModal;
