import { Alert, Button, Collapse, Flex, Form, Input, InputNumber, Modal } from 'antd';
import { useState } from 'react';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { SelectAccount } from '../../../../common/SelectWithApi';
import { useOpenCashDrawerMutation } from '../api/cashDrawerEndpoints';
import type { IDenominationItem, IOpenCashDrawerPayload } from '../types/cashDrawerTypes';
import DenominationCalculator from './DenominationCalculator';

interface OpenCashDrawerModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const OpenCashDrawerModal = ({ open, onClose, onSuccess }: OpenCashDrawerModalProps) => {
  const [form] = Form.useForm<IOpenCashDrawerPayload>();
  const [denominations, setDenominations] = useState<IDenominationItem[]>([]);
  const [openCashDrawer, { isLoading }] = useOpenCashDrawerMutation();
  const { isBranch, isWarehouse } = useActiveLocation();
  const canSubmit = isBranch && !isWarehouse;

  const handleDenominationChange = (items: IDenominationItem[], total: number) => {
    setDenominations(items);
    form.setFieldValue('opening_cash', total);
  };

  const handleFinish = async (values: IOpenCashDrawerPayload) => {
    const payload: IOpenCashDrawerPayload = {
      account_id: Number(values.account_id),
      opening_cash: Number(values.opening_cash || 0),
      opening_denominations: denominations.length > 0 ? denominations : null,
      opening_notes: values.opening_notes?.trim() || null,
    };

    try {
      await openCashDrawer(payload).unwrap();
      form.resetFields();
      setDenominations([]);
      onClose();
      onSuccess?.();
    } catch {
      return;
    }
  };

  return (
    <Modal
      open={open}
      onCancel={() => {
        form.resetFields();
        setDenominations([]);
        onClose();
      }}
      title='Open Cash Drawer'
      footer={null}
      width={620}
      destroyOnClose
    >
      <Form
        form={form}
        layout='vertical'
        onFinish={handleFinish}
        initialValues={{ opening_cash: 0 }}
        style={{ marginTop: 12 }}
      >
        {isWarehouse && (
          <Alert
            type='error'
            showIcon
            style={{ marginBottom: 16 }}
            message='Cash drawer is not available in Warehouse scope. Please switch to a Branch.'
          />
        )}
        {!isWarehouse && !isBranch && (
          <Alert
            type='warning'
            showIcon
            style={{ marginBottom: 16 }}
            message='Please select a specific Branch from the top navbar before opening a cash drawer.'
          />
        )}
        <SelectAccount
          name='account_id'
          label='Cash Account'
          accountType='CASH'
          lg={24}
          required
          rules={[{ required: true, message: 'Please select a cash account' }]}
        />

        <Form.Item
          name='opening_cash'
          label='Opening Cash Float'
          rules={[
            { required: true, message: 'Opening cash is required' },
            { type: 'number', min: 0, message: 'Opening cash cannot be negative' },
          ]}
        >
          <InputNumber
            style={{ width: '100%' }}
            min={0}
            precision={2}
            prefix='৳'
            placeholder='Enter opening float amount'
          />
        </Form.Item>

        <Collapse
          ghost
          size='small'
          style={{ marginBottom: 16 }}
          items={[
            {
              key: 'denomination',
              label: 'Count Notes & Coins (Optional)',
              children: (
                <DenominationCalculator
                  value={denominations}
                  onChange={handleDenominationChange}
                />
              ),
            },
          ]}
        />

        <Form.Item
          name='opening_notes'
          label='Opening Notes'
          rules={[{ max: 500, message: 'Opening notes cannot exceed 500 characters' }]}
        >
          <Input.TextArea rows={2} placeholder='Optional shift start notes' maxLength={500} />
        </Form.Item>

        <Flex justify='end' gap={10} style={{ marginTop: 16 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            type='primary'
            htmlType='submit'
            loading={isLoading}
            disabled={!canSubmit}
          >
            Open Drawer
          </Button>
        </Flex>
      </Form>
    </Modal>
  );
};

export default OpenCashDrawerModal;
