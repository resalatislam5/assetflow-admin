import { Card, Form, Modal } from 'antd';
import { useEffect } from 'react';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { sanitizeFormData } from '../../../../common/utils/sanitizeFormData';
import { useCreateCustomerMutation } from '../../../Customer/api/customerEndpoints';
import CustomerInputs from '../../../Customer/components/CustomerInputs';
import type {
  ICreateCustomer,
  IViewCustomer,
} from '../../../Customer/types/customerTypes';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (customer: IViewCustomer) => void;
}

const POSQuickCustomerModal = ({ open, onClose, onCreated }: Props) => {
  const [form] = Form.useForm<ICreateCustomer>();
  const { isBranch, selectedBranchId } = useActiveLocation();
  const [createCustomer, { isLoading }] = useCreateCustomerMutation();

  useEffect(() => {
    if (open && isBranch && selectedBranchId) {
      form.setFieldValue('branch_id', selectedBranchId);
    }
  }, [form, isBranch, open, selectedBranchId]);

  const handleFinish = (values: ICreateCustomer) => {
    const payload: ICreateCustomer = {
      ...values,
      branch_id:
        isBranch && selectedBranchId
          ? selectedBranchId
          : values.branch_id,
    };
    const formData = sanitizeFormData(payload, {
      fileKeys: ['upload_avatar'],
    });

    void createCustomer(formData)
      .unwrap()
      .then((response) => {
        if (response.data) {
          onCreated(response.data);
          form.resetFields();
        }
      });
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      title='Create Customer'
      width={800}
      centered
      destroyOnClose
    >
      <Card className='modal-container'>
        <CustomerInputs
          form={form}
          onFinish={handleFinish}
          loading={isLoading}
        />
      </Card>
    </Modal>
  );
};

export default POSQuickCustomerModal;
