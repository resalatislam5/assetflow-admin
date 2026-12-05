import { Col, Form, Row, Select, type FormInstance } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo } from 'react';
import {
  FormFileUpload,
  FormInputDate,
  FormInputNumber,
  FormInputText,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import {
  PaymentMethodWithAccount,
  SelectBranch,
  SelectSupplier,
} from '../../../../common/SelectWithApi';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import FromSubmit from '../../../../common/Button/FromSubmit';
import { useGetPurchaseListQuery } from '../../PurchaseInvoice/api/purchaseEndpoints';
import type { ICreateSupplierPayment } from '../types/supplierPaymentTypes';

type Props = {
  onFinish: (values: ICreateSupplierPayment) => void;
  loading: boolean;
  form: FormInstance<ICreateSupplierPayment>;
  initialSupplierId?: number | string;
  initialPurchaseId?: number | string;
  initialAmount?: number;
};

const SupplierPaymentInputs = ({
  onFinish,
  loading,
  form,
  initialSupplierId,
  initialPurchaseId,
  initialAmount,
}: Props) => {
  const { isBranch } = useActiveLocation();
  const selectedSupplierId = Form.useWatch('supplier_id', form);
  const selectedPurchaseId = Form.useWatch('purchase_id', form);

  const { data: purchaseListRes, isLoading: isPurchasesLoading } =
    useGetPurchaseListQuery(
      {
        supplier_id: selectedSupplierId,
        limit: 100,
      },
      { skip: !selectedSupplierId },
    );

  const duePurchases = useMemo(() => {
    return (
      purchaseListRes?.data?.filter(
        (p) =>
          Number(p.due_amount || 0) > 0 &&
          p.status !== 'CANCELLED' &&
          p.status !== 'RETURNED',
      ) || []
    );
  }, [purchaseListRes]);

  const selectedPurchase = useMemo(() => {
    if (!selectedPurchaseId) return undefined;
    return duePurchases.find(
      (p) => String(p.id) === String(selectedPurchaseId),
    );
  }, [selectedPurchaseId, duePurchases]);

  useEffect(() => {
    if (
      initialPurchaseId &&
      selectedPurchase?.branch_id &&
      !isBranch &&
      !form.getFieldValue('branch_id')
    ) {
      form.setFieldValue('branch_id', selectedPurchase.branch_id);
    }
  }, [initialPurchaseId, selectedPurchase, isBranch, form]);

  const maxPayable = selectedPurchase
    ? Number(selectedPurchase.due_amount)
    : undefined;

  return (
    <Form<ICreateSupplierPayment>
      form={form}
      onFinish={onFinish}
      layout='vertical'
      initialValues={{
        payment_date: dayjs(),
        supplier_id: initialSupplierId,
        purchase_id: initialPurchaseId,
        amount: initialAmount,
      }}
    >
      <Row gutter={[16, 0]}>
        <SelectSupplier
          name='supplier_id'
          label='Payable Supplier'
          required
          onChange={() => {
            form.setFieldValue('purchase_id', undefined);
          }}
          md={12}
        />
        <Col xs={24} md={12}>
          <Form.Item
            name='purchase_id'
            label='Target Purchase Invoice (Optional)'
            help={
              selectedPurchase
                ? `Invoice Total: ৳${selectedPurchase.grand_total} | Due Amount: ৳${selectedPurchase.due_amount}`
                : undefined
            }
          >
            <Select
              showSearch
              allowClear
              placeholder={
                !selectedSupplierId
                  ? 'Select supplier first'
                  : duePurchases.length === 0
                    ? 'No due invoices for this supplier'
                    : 'Select purchase invoice to pay'
              }
              disabled={!selectedSupplierId || duePurchases.length === 0}
              loading={isPurchasesLoading}
              filterOption={(input, option) =>
                (option?.label ?? '')
                  .toString()
                  .toLowerCase()
                  .includes(input.toLowerCase())
              }
              options={duePurchases.map((p) => ({
                label: `${p.purchase_number} (Due: ৳${p.due_amount})`,
                value: p.id,
              }))}
              onChange={(purchaseId) => {
                if (purchaseId) {
                  const target = duePurchases.find(
                    (p) => String(p.id) === String(purchaseId),
                  );
                  if (target) {
                    form.setFieldValue('amount', Number(target.due_amount));
                    if (target.branch_id && !form.getFieldValue('branch_id')) {
                      form.setFieldValue('branch_id', target.branch_id);
                    }
                  }
                }
              }}
            />
          </Form.Item>
        </Col>
        {!isBranch && (
          <SelectBranch name='branch_id' label='Branch (Optional)' md={24} />
        )}
        <PaymentMethodWithAccount
          form={form}
          methodName='payment_method'
          methodLabel='Payment Method'
          accountName='account_id'
          accountLabel='Disbursement Account'
          includeExtendedMethods
          allowedMethods={['CASH', 'BANK', 'MOBILE_BANKING', 'CHEQUE', 'OTHER']}
          required
          methodMd={12}
          accountMd={12}
          accountLg={12}
          methodLg={12}
        />
        <FormInputNumber
          name='amount'
          label={
            maxPayable !== undefined
              ? `Payment Amount (৳) — Max: ৳${maxPayable}`
              : 'Payment Amount (৳)'
          }
          placeholder='0.00'
          min={0.01}
          precision={2}
          required
          rules={[
            { required: true, message: 'Please enter payment amount' },
            ...(maxPayable !== undefined
              ? [
                  {
                    validator: (_: unknown, val: number) => {
                      if (val && val > maxPayable) {
                        return Promise.reject(
                          new Error(
                            `Amount cannot exceed invoice due amount of ৳${maxPayable}`,
                          ),
                        );
                      }
                      return Promise.resolve();
                    },
                  },
                ]
              : []),
          ]}
          md={12}
        />
        <FormInputDate
          name='payment_date'
          label='Payment Date'
          required
          md={12}
        />
        <FormInputText
          name='reference'
          label='Reference / Txn ID / Cheque No'
          placeholder='e.g. Bank slip or bKash TrxID'
          rules={[{ max: 150, message: 'Reference cannot exceed 150 characters' }]}
          md={12}
        />
        <FormFileUpload
          name='image'
          label='Voucher / Receipt Attachment'
          accept='image/*,application/pdf'
          maxCount={1}
          span={24}
          md={12}
          lg={12}
        />
        <FormInputTextArea
          name='notes'
          label='Payment Remarks / Description'
          placeholder='Enter payment purpose or notes'
          rows={2}
          lg={24}
          md={24}
        />
        <FromSubmit text='Disburse Payment' loading={loading} />
      </Row>
    </Form>
  );
};

export default SupplierPaymentInputs;
