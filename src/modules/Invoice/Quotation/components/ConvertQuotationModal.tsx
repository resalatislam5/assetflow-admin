import { Alert, Form, Modal, Row } from 'antd';
import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { FormInputSelect, FormInputTextArea } from '../../../../common/Form/FormIInput';
import { SelectBranch, SelectWarehouse } from '../../../../common/SelectWithApi';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { useConvertQuotationToInvoiceMutation } from '../api/quotationEndpoints';
import type { IConvertQuotationPayload, QuotationInvoiceType } from '../types/quotationTypes';

export interface IConvertQuotationTarget {
  id: number;
  quotation_number: string;
  branch_id?: number;
  warehouse_id?: number;
  invoice_type?: QuotationInvoiceType;
  notes?: string;
}

type Props = {
  open: boolean;
  quotation: IConvertQuotationTarget | null;
  onClose: () => void;
};

interface IConvertFormValues {
  branch_id?: number;
  warehouse_id?: number;
  invoice_type?: QuotationInvoiceType;
  notes?: string;
}

const ConvertQuotationModal = ({ open, quotation, onClose }: Props) => {
  const [form] = Form.useForm<IConvertFormValues>();
  const navigate = useNavigate();
  const { isBranch, selectedBranchId, isWarehouse, selectedWarehouseId } =
    useActiveLocation();
  const [convertQuotation, { isLoading }] =
    useConvertQuotationToInvoiceMutation();

  useEffect(() => {
    if (open && quotation) {
      form.setFieldsValue({
        branch_id:
          isBranch && selectedBranchId
            ? selectedBranchId
            : quotation.branch_id,
        warehouse_id:
          isWarehouse && selectedWarehouseId
            ? selectedWarehouseId
            : quotation.warehouse_id,
        invoice_type: quotation.invoice_type || 'WHOLESALE',
        notes: quotation.notes || '',
      });
    }
  }, [
    open,
    quotation,
    isBranch,
    selectedBranchId,
    isWarehouse,
    selectedWarehouseId,
    form,
  ]);

  const handleOk = async () => {
    if (!quotation) return;
    try {
      const values = await form.validateFields();
      const body: IConvertQuotationPayload = {
        branch_id:
          isBranch && selectedBranchId
            ? selectedBranchId
            : values.branch_id
              ? Number(values.branch_id)
              : undefined,
        warehouse_id:
          isWarehouse && selectedWarehouseId
            ? selectedWarehouseId
            : values.warehouse_id
              ? Number(values.warehouse_id)
              : undefined,
        invoice_type: values.invoice_type,
        notes: values.notes,
      };
      const res = await convertQuotation({ id: quotation.id, body }).unwrap();
      onClose();
      if (res?.data?.invoice_id) {
        navigate(`/invoices/${res.data.invoice_id}`);
      }
    } catch {
      return;
    }
  };

  return (
    <Modal
      open={open}
      title={
        quotation
          ? `Convert ${quotation.quotation_number} to Invoice`
          : 'Convert Quotation to Invoice'
      }
      okText='Convert to Invoice'
      confirmLoading={isLoading}
      onOk={() => void handleOk()}
      onCancel={onClose}
      destroyOnClose
    >
      <Alert
        type='info'
        showIcon
        style={{ marginBottom: 16 }}
        message='Creates an Unpaid / Pending Invoice, reserves warehouse stock, and posts the customer ledger.'
      />
      <Form form={form} layout='vertical'>
        <Row gutter={[12, 8]}>
          {!isBranch && (
            <SelectBranch
              name='branch_id'
              label='Branch'
              placeholder='Select branch'
              allowClear
              lg={12}
            />
          )}
          {!isWarehouse && (
            <SelectWarehouse
              name='warehouse_id'
              label='Warehouse'
              placeholder='Auto-assign or select warehouse'
              allowClear
              lg={12}
            />
          )}
          <FormInputSelect
            name='invoice_type'
            label='Invoice Type'
            options={[
              { label: 'Wholesale', value: 'WHOLESALE' },
              { label: 'POS', value: 'POS' },
            ]}
            lg={24}
          />
          <FormInputTextArea
            name='notes'
            label='Invoice Notes'
            placeholder='Optional notes for the converted invoice'
            rows={3}
            rules={[
              { max: 1000, message: 'Notes must not exceed 1000 characters' },
            ]}
            lg={24}
          />
        </Row>
      </Form>
    </Modal>
  );
};

export default ConvertQuotationModal;
