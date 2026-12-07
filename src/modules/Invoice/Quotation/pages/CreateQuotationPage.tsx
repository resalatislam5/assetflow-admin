import { Form } from 'antd';
import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import SingleContainer from '../../../../layout/components/SingleContainer';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { useGetProductSelectQuery } from '../../../../common/SelectWithApi/SelectEndpoints';
import { useCreateQuotationMutation } from '../api/quotationEndpoints';
import QuotationInputs, { type IQuotationFormValues } from '../components/QuotationInputs';
import type { ICreateQuotationPayload } from '../types/quotationTypes';

const CreateQuotationPage = () => {
  const [form] = Form.useForm<IQuotationFormValues>();
  const navigate = useNavigate();
  const { isBranch, selectedBranchId, isWarehouse, selectedWarehouseId } =
    useActiveLocation();
  const [createQuotation, { isLoading }] = useCreateQuotationMutation();
  const { data: productData } = useGetProductSelectQuery();
  const products = productData?.data || [];

  useEffect(() => {
    if (selectedBranchId) {
      form.setFieldValue('branch_id', selectedBranchId);
    }
    if (selectedWarehouseId) {
      form.setFieldValue('warehouse_id', selectedWarehouseId);
    }
  }, [selectedBranchId, selectedWarehouseId, form]);

  const onFinish = async (values: IQuotationFormValues): Promise<boolean> => {
    const resolvedBranchId =
      isBranch && selectedBranchId
        ? selectedBranchId
        : values.branch_id
          ? Number(values.branch_id)
          : undefined;
    const resolvedWarehouseId =
      isWarehouse && selectedWarehouseId
        ? selectedWarehouseId
        : values.warehouse_id
          ? Number(values.warehouse_id)
          : undefined;

    const formattedItems = (values.items || []).map((item) => {
      const prod = products.find(
        (p) => String(p.id) === String(item.product_id),
      );
      return {
        warehouse_id: item.warehouse_id
          ? Number(item.warehouse_id)
          : resolvedWarehouseId,
        product_id: Number(item.product_id),
        variant_id: item.variant_id ? Number(item.variant_id) : undefined,
        unit_id: item.unit_id ? Number(item.unit_id) : undefined,
        product_title: item.product_title || prod?.title || 'Product',
        variant_name: item.variant_name || '',
        sku: item.sku || prod?.sku || 'SKU',
        unit_price: Number(item.unit_price),
        quantity: Number(item.quantity),
        discount_amount: Number(item.discount_amount || 0),
        tax_amount: Number(item.tax_amount || 0),
      };
    });

    const payload: ICreateQuotationPayload = {
      customer_id: Number(values.customer_id),
      branch_id: resolvedBranchId,
      warehouse_id: resolvedWarehouseId,
      quotation_date: values.quotation_date
        ? values.quotation_date.format('YYYY-MM-DD')
        : undefined,
      valid_until: values.valid_until.format('YYYY-MM-DD'),
      invoice_type: values.invoice_type,
      status: values.status,
      discount_amount: Number(values.discount_amount || 0),
      tax_amount: Number(values.tax_amount || 0),
      terms_and_conditions: values.terms_and_conditions,
      notes: values.notes,
      items: formattedItems,
    };

    try {
      const res = await createQuotation(payload).unwrap();
      form.resetFields();
      if (res?.data?.id) {
        navigate(`/invoices/quotations/${res.data.id}`);
      } else {
        navigate('/invoices/quotations');
      }
      return true;
    } catch {
      return false;
    }
  };

  return (
    <SingleContainer title='Create Quotation / Estimate'>
      <QuotationInputs form={form} onFinish={onFinish} loading={isLoading} />
    </SingleContainer>
  );
};

export default CreateQuotationPage;
