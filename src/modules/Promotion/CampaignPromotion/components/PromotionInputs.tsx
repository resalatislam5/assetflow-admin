import { Form, Row, type FormInstance } from 'antd';
import dayjs from 'dayjs';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormInputDate,
  FormInputNumber,
  FormInputSelect,
  FormInputText,
} from '../../../../common/Form/FormIInput';
import type { ICreatePromotion } from '../types/promotionTypes';
import {
  useGetBrandSelectQuery,
  useGetCategorySelectQuery,
  useGetProductSelectQuery,
} from '../../../../common/SelectWithApi/SelectEndpoints';

type Props = {
  onFinish: (values: ICreatePromotion) => void;
  form: FormInstance<ICreatePromotion>;
  loading: boolean;
  editMode?: boolean;
};

const PROMO_TYPE_OPTIONS = [
  { value: 'CATEGORY_DISCOUNT', label: 'Category Discount' },
  { value: 'BRAND_DISCOUNT', label: 'Brand Discount' },
  { value: 'BUY_X_GET_Y', label: 'Buy X Get Y (BOGO / Quantity Reward)' },
  { value: 'BILL_TOTAL_DISCOUNT', label: 'Bill Total Discount' },
];

const STATUS_OPTIONS = [
  { value: true, label: 'Active' },
  { value: false, label: 'Inactive' },
];

const TARGET_TYPE_OPTIONS = [
  { value: 'PRODUCT', label: 'Selected Products' },
  { value: 'CATEGORY', label: 'Selected Categories' },
  { value: 'BRAND', label: 'Selected Brands' },
];

const PromotionInputs = ({ onFinish, form, loading, editMode }: Props) => {
  const selectedType = Form.useWatch('promo_type', form);
  const targetType = Form.useWatch('target_type', form);
  const { data: categoryData } = useGetCategorySelectQuery();
  const { data: brandData } = useGetBrandSelectQuery();
  const { data: productData } = useGetProductSelectQuery();

  const targetOptions =
    targetType === 'CATEGORY'
      ? categoryData?.data?.map((category) => ({
          value: Number(category.id),
          label: category.name,
        })) || []
      : targetType === 'BRAND'
        ? brandData?.data?.map((brand) => ({
            value: Number(brand.id),
            label: brand.name,
          })) || []
        : productData?.data?.map((product) => ({
            value: Number(product.id),
            label: `${product.title} (${product.sku})`,
          })) || [];

  return (
    <Form
      onFinish={onFinish}
      form={form}
      layout='vertical'
      onValuesChange={(changedValues: Partial<ICreatePromotion>) => {
        if (changedValues.promo_type) {
          const nextTargetType =
            changedValues.promo_type === 'CATEGORY_DISCOUNT'
              ? 'CATEGORY'
              : changedValues.promo_type === 'BRAND_DISCOUNT'
                ? 'BRAND'
                : changedValues.promo_type === 'BILL_TOTAL_DISCOUNT'
                  ? 'BILL_TOTAL'
                  : 'PRODUCT';
          form.setFieldsValue({
            target_type: nextTargetType,
            target_ids: [],
            buy_quantity: 1,
            get_quantity: 1,
            discount_percentage: undefined,
            discount_amount: undefined,
          });
        } else if (changedValues.target_type) {
          form.setFieldsValue({ target_ids: [] });
        }
      }}
      initialValues={{
        promo_type: 'BILL_TOTAL_DISCOUNT',
        target_type: 'BILL_TOTAL',
        target_ids: [],
        buy_quantity: 1,
        get_quantity: 1,
        min_spend_amount: 0,
        is_active: true,
      }}
    >
      <Row gutter={[12, 12]}>
        <FormInputText
          name='name'
          label='Promotion / Campaign Name'
          placeholder='e.g. End of Season Mega Clearance'
          required
          rules={[
            { min: 3, max: 150, message: 'Campaign name must be 3 to 150 characters' },
          ]}
          md={12}
          lg={12}
          xs={24}
        />

        <FormInputSelect
          name='promo_type'
          label='Promotion Strategy Type'
          required
          options={PROMO_TYPE_OPTIONS}
          rules={[
            {
              validator: (_, value) => {
                if (value) return Promise.resolve();
                return Promise.reject(
                  new Error('Select a promotion strategy'),
                );
              },
            },
          ]}
          md={12}
          lg={12}
          xs={24}
        />

        {selectedType === 'BUY_X_GET_Y' && (
          <FormInputSelect
            name='target_type'
            label='Eligible Target Type'
            required
            options={TARGET_TYPE_OPTIONS}
            md={12}
            lg={6}
            xs={24}
          />
        )}

        {targetType !== 'BILL_TOTAL' && (
          <FormInputSelect
            name='target_ids'
            label={
              targetType === 'CATEGORY'
                ? 'Eligible Categories'
                : targetType === 'BRAND'
                  ? 'Eligible Brands'
                  : 'Eligible Products'
            }
            required
            mode='multiple'
            showSearch
            optionFilterProp='label'
            options={targetOptions}
            placeholder='Select one or more eligible targets'
            md={12}
            lg={12}
            xs={24}
          />
        )}

        {selectedType === 'BUY_X_GET_Y' ? (
          <>
            <FormInputNumber
              name='buy_quantity'
              label='Required Purchase Quantity (Buy X)'
              required
              min={1}
              precision={0}
              placeholder='e.g. 2'
              md={12}
              lg={6}
              xs={24}
            />
            <FormInputNumber
              name='get_quantity'
              label='Complimentary Free Quantity (Get Y)'
              required
              min={1}
              precision={0}
              placeholder='e.g. 1'
              md={12}
              lg={6}
              xs={24}
            />
          </>
        ) : (
          <>
            <FormInputNumber
              name='discount_percentage'
              label='Discount Percentage (%)'
              min={0.01}
              max={100}
              dependencies={['discount_amount']}
              rules={[
                {
                  validator: (_, value) => {
                    if (
                      !value &&
                      !form.getFieldValue('discount_amount')
                    ) {
                      return Promise.reject(
                        new Error('Enter a percentage or fixed discount'),
                      );
                    }
                    if (value && form.getFieldValue('discount_amount')) {
                      return Promise.reject(
                        new Error('Use either a percentage or fixed discount'),
                      );
                    }
                    return Promise.resolve();
                  },
                },
              ]}
              placeholder='e.g. 15 for 15%'
              md={12}
              lg={6}
              xs={24}
            />
            <FormInputNumber
              name='discount_amount'
              label='Fixed Discount Amount (BDT )'
              min={0.01}
              dependencies={['discount_percentage']}
              rules={[
                {
                  validator: (_, value) => {
                    if (
                      !value &&
                      !form.getFieldValue('discount_percentage')
                    ) {
                      return Promise.reject(
                        new Error('Enter a percentage or fixed discount'),
                      );
                    }
                    if (value && form.getFieldValue('discount_percentage')) {
                      return Promise.reject(
                        new Error('Use either a percentage or fixed discount'),
                      );
                    }
                    return Promise.resolve();
                  },
                },
              ]}
              placeholder='e.g. 200'
              md={12}
              lg={6}
              xs={24}
            />
          </>
        )}

        <FormInputNumber
          name='min_spend_amount'
          label='Minimum Spend Amount (BDT )'
          min={0}
          placeholder='e.g. 1000'
          md={12}
          lg={6}
          xs={24}
        />

        <FormInputSelect
          name='is_active'
          label='Status'
          required
          options={STATUS_OPTIONS}
          md={12}
          lg={6}
          xs={24}
        />

        <FormInputDate
          name='start_date'
          label='Campaign Start Date'
          placeholder='Select start date'
          required
          md={12}
          lg={12}
          xs={24}
        />

        <FormInputDate
          name='end_date'
          label='Campaign End Date'
          placeholder='Select end date'
          required
          dependencies={['start_date']}
          rules={[
            {
              validator: (_, value) => {
                const startDate = form.getFieldValue('start_date');
                if (
                  !startDate ||
                  !value ||
                  !dayjs(value).isBefore(dayjs(startDate), 'day')
                ) {
                  return Promise.resolve();
                }
                return Promise.reject(
                  new Error('End date must be on or after start date'),
                );
              },
            },
          ]}
          md={12}
          lg={12}
          xs={24}
        />
      </Row>

      <div style={{ marginTop: 16 }}>
        <FromSubmit
          text={editMode ? 'Update Campaign' : 'Create Campaign'}
          loading={loading}
        />
      </div>
    </Form>
  );
};

export default PromotionInputs;
