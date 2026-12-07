import { Button, Flex, Form, Input, InputNumber, Modal, Radio } from 'antd';
import { useAddCashDrawerMovementMutation } from '../api/cashDrawerEndpoints';
import type { ICashDrawerMovementPayload } from '../types/cashDrawerTypes';

interface CashDrawerMovementModalProps {
  open: boolean;
  sessionId: number | null;
  sessionNumber?: string;
  onClose: () => void;
  onSuccess?: () => void;
}

const CashDrawerMovementModal = ({
  open,
  sessionId,
  sessionNumber,
  onClose,
  onSuccess,
}: CashDrawerMovementModalProps) => {
  const [form] = Form.useForm<ICashDrawerMovementPayload>();
  const [addMovement, { isLoading }] = useAddCashDrawerMovementMutation();

  const handleFinish = async (values: ICashDrawerMovementPayload) => {
    if (!sessionId) return;

    try {
      await addMovement({
        id: sessionId,
        body: {
          type: values.type,
          amount: Number(values.amount),
          reason: values.reason.trim(),
          notes: values.notes?.trim() || null,
        },
      }).unwrap();
      form.resetFields();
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
        onClose();
      }}
      title={`Cash In / Out${sessionNumber ? ` — ${sessionNumber}` : ''}`}
      footer={null}
      width={500}
      destroyOnClose
    >
      <Form
        form={form}
        layout='vertical'
        onFinish={handleFinish}
        initialValues={{ type: 'CASH_IN' }}
        style={{ marginTop: 12 }}
      >
        <Form.Item
          name='type'
          label='Movement Type'
          rules={[{ required: true, message: 'Please select movement type' }]}
        >
          <Radio.Group buttonStyle='solid'>
            <Radio.Button value='CASH_IN'>Cash In (Pay In)</Radio.Button>
            <Radio.Button value='CASH_OUT'>Cash Out (Safe Drop)</Radio.Button>
          </Radio.Group>
        </Form.Item>

        <Form.Item
          name='amount'
          label='Amount'
          rules={[
            { required: true, message: 'Amount is required' },
            {
              type: 'number',
              min: 0.01,
              message: 'Amount must be greater than zero',
            },
          ]}
        >
          <InputNumber
            style={{ width: '100%' }}
            min={0.01}
            precision={2}
            prefix='৳'
            placeholder='Enter amount'
          />
        </Form.Item>

        <Form.Item
          name='reason'
          label='Reason'
          rules={[
            { required: true, message: 'Reason is required' },
            { max: 150, message: 'Reason cannot exceed 150 characters' },
          ]}
        >
          <Input placeholder='e.g. Change float top-up or Safe drop' maxLength={150} />
        </Form.Item>

        <Form.Item
          name='notes'
          label='Notes'
          rules={[{ max: 500, message: 'Notes cannot exceed 500 characters' }]}
        >
          <Input.TextArea rows={2} placeholder='Optional details' maxLength={500} />
        </Form.Item>

        <Flex justify='end' gap={10} style={{ marginTop: 16 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type='primary' htmlType='submit' loading={isLoading}>
            Record Movement
          </Button>
        </Flex>
      </Form>
    </Modal>
  );
};

export default CashDrawerMovementModal;
