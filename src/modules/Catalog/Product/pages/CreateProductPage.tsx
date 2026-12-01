import { Form, Result, Button } from 'antd';
import { useNavigate } from 'react-router';
import { useCreateProductMutation } from '../api/productEndpoints';
import useCheckPermission from '../../../../common/hooks/useCheckPermission';
import SingleContainer from '../../../../layout/components/SingleContainer';
import ProductInputs from '../components/ProductInputs';
import { buildProductFormData } from '../utils/productPayload';
import type { ICreateProduct } from '../types/productTypes';

const CreateProductPage = () => {
  const { can_create } = useCheckPermission('PRODUCT');
  const [form] = Form.useForm<ICreateProduct>();
  const navigate = useNavigate();
  const [createProduct, { isLoading }] = useCreateProductMutation();

  if (!can_create) {
    return (
      <Result
        status='403'
        title='403'
        subTitle='You do not have permission to create products.'
        extra={
          <Button type='primary' onClick={() => navigate('/catalog/products')}>
            Back to Products
          </Button>
        }
      />
    );
  }

  const onFinish = (values: ICreateProduct) => {
    const formData = buildProductFormData(values);

    createProduct(formData)
      .unwrap()
      .then(() => {
        form.resetFields();
        navigate('/catalog/products');
      });
  };

  return (
    <SingleContainer title='Create Product'>
      <ProductInputs form={form} onFinish={onFinish} loading={isLoading} />
    </SingleContainer>
  );
};

export default CreateProductPage;
