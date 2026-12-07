import { Col, Flex, InputNumber, Row, Typography } from 'antd';
import type { IDenominationItem } from '../types/cashDrawerTypes';

const { Text } = Typography;

const DEFAULT_DENOMINATIONS = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];

interface DenominationCalculatorProps {
  value: IDenominationItem[];
  onChange: (items: IDenominationItem[], total: number) => void;
}

const DenominationCalculator = ({ value, onChange }: DenominationCalculatorProps) => {
  const countMap = new Map<number, number>();
  for (const item of value) {
    countMap.set(item.denomination, item.count);
  }

  const handleCountChange = (denomination: number, count: number | null) => {
    const safeCount = Math.max(0, Math.floor(Number(count || 0)));
    const nextMap = new Map(countMap);
    nextMap.set(denomination, safeCount);

    const nextItems: IDenominationItem[] = DEFAULT_DENOMINATIONS.map((denom) => ({
      denomination: denom,
      count: nextMap.get(denom) ?? 0,
    })).filter((item) => item.count > 0);

    const total = nextItems.reduce(
      (sum, item) => sum + item.denomination * item.count,
      0,
    );
    onChange(nextItems, total);
  };

  return (
    <div
      style={{
        border: '1px solid #e2e8f0',
        borderRadius: 8,
        background: '#f8fafc',
        padding: 12,
      }}
    >
      <Row gutter={[12, 10]}>
        {DEFAULT_DENOMINATIONS.map((denom) => {
          const count = countMap.get(denom) ?? 0;
          const subtotal = denom * count;
          return (
            <Col xs={24} sm={12} key={denom}>
              <Flex
                align='center'
                justify='space-between'
                gap={10}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: 6,
                  padding: '6px 10px',
                }}
              >
                <Text strong style={{ minWidth: 52, fontSize: 13 }}>
                  ৳{denom}
                </Text>
                <InputNumber
                  min={0}
                  precision={0}
                  size='small'
                  value={count}
                  onChange={(val) => handleCountChange(denom, val)}
                  style={{ width: 84 }}
                />
                <Text
                  type='secondary'
                  style={{ minWidth: 72, textAlign: 'right', fontSize: 13 }}
                >
                  ৳{subtotal.toLocaleString()}
                </Text>
              </Flex>
            </Col>
          );
        })}
      </Row>
    </div>
  );
};

export default DenominationCalculator;
