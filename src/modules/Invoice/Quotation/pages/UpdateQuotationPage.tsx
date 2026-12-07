import { Alert, Button, Card, Form, Spin } from 'antd';
import dayjs from 'dayjs';
import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router';
import SingleContainer from '../../../../layout/components/SingleContainer';
import { useActiveLocation } from '../../../../common/hooks/useActiveLocation';
import { useGetProductSelectQuery } from '../../../../common/SelectWithApi/SelectEndpoints';
import {
  useGetSingleQuotationQuery,
  useUpdateQuotationMutation,
} from '../api/quotationEndpoints';
import QuotationInputs, { type IQuotationFormValues } from '../components/QuotationInputs';
import type { IUpdateQuotationPayload } from '../types/quotationTypes';

const UpdateQuotationPage = () => {
  const { id } = useParams<{ id: string }>();
  const [form] = Form.useForm<IQuotationFormValues>();
  const navigate = useNavigate();
  const { isBranch, selectedBranchId, isWarehouse, selectedWarehouseId } =
    useActiveLocation();

  const { data: quotationRes, isLoading: isFetching } =
    useGetSingleQuotationQuery(id || '', { skip: !id });
  const [updateQuotation, { isLoading: isUpdating }] =
    useUpdateQuotationMutation();
  const { data: productData } = useGetProductSelectQuery();
  const products = productData?.data || [];

  const quotation = quotationRes?.data;

  useEffect(() => {
    if (!quotation) return;
    form.setFieldsValue({
      customer_id: Number(quotation.customer_id),
      branch_id: quotation.branch_id ? Number(quotation.branch_id) : undefined,
      warehouse_id: quotation.warehouse_id
        ? Number(quotation.warehouse_id)
        : undefined,
      quotation_date: dayjs(quotation.quotation_date),
      valid_until: dayjs(quotation.valid_until),
      invoice_type: quotation.invoice_type,
      status: quotation.status === 'SENT' ? 'SENT' : 'DRAFT',
      discount_amount: Number(quotation.discount_amount || 0),
      tax_amount: Number(quotation.tax_amount || 0),
      terms_and_conditions: quotation.terms_and_conditions || '',
      notes: quotation.notes || '',
      items: (quotation.items || []).map((item) => ({
        warehouse_id: item.warehouse_id ? Number(item.warehouse_id) : undefined,
        product_id: Number(item.product_id),
        variant_id: item.variant_id ? Number(item.variant_id) : undefined,
        unit_id: item.unit_id ? Number(item.unit_id) : undefined,
        product_title: item.product_title,
        variant_name: item.variant_name || '',
        sku: item.sku,
        unit_price: Number(item.unit_price),
        quantity: Number(item.quantity),
        discount_amount: Number(item.discount_amount || 0),
        tax_amount: Number(item.tax_amount || 0),
      })),
    });
  }, [quotation, form]);

  if (isFetching) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 0' }}>
        <Spin size='large' />
      </div>
    );
  }

  if (!quotation) {
    return (
      <Card style={{ textAlign: 'center', padding: '40px 0' }}>
        <h3>Quotation not found</h3>
      </Card>
    );
  }

  if (quotation.status === 'CONVERTED') {
    return (
      <SingleContainer title={`Edit Quotation ${quotation.quotation_number}`}>
        <Alert
          type='warning'
          showIcon
          message='Converted quotations cannot be modified'
          description='This quotation has already been converted into an invoice and is locked for editing.'
          action={
            <Button
              type='primary'
              onClick={() => navigate(`/invoices/quotations/${quotation.id}`)}
            >
              View Quotation
            </Button>
          }
        />
      </SingleContainer>
    );
  }

  const onFinish = async (values: IQuotationFormValues): Promise<boolean> => {
    if (!id) return false;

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

    const payload: IUpdateQuotationPayload = {
      customer_id: Number(values.customer_id),
      branch_id: resolvedBranchId,
      warehouse_id: resolvedWarehouseId,
      quotation_date: values.quotation_date
        ? values.quotation_date.format('YYYY-MM-DD')
        : undefined,
      valid_until: values.valid_until.format('YYYY-MM-DD'),
      invoice_type: values.invoice_type,
      discount_amount: Number(values.discount_amount || 0),
      tax_amount: Number(values.tax_amount || 0),
      terms_and_conditions: values.terms_and_conditions,
      notes: values.notes,
      items: formattedItems,
    };

    try {
      await updateQuotation({ id, body: payload }).unwrap();
      navigate(`/invoices/quotations/${id}`);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <SingleContainer title={`Edit Quotation ${quotation.quotation_number}`}>
      <QuotationInputs
        form={form}
        onFinish={onFinish}
        loading={isUpdating}
        editMode
      />
    </SingleContainer>
  );
};

export default UpdateQuotationPage;
