import { Form } from 'antd';
import { useNavigate } from 'react-router';
import { useCreateProductMutation } from '../api/productEndpoints';
import SingleContainer from '../../../../layout/components/SingleContainer';
import ProductInputs from '../components/ProductInputs';
import { buildProductFormData } from '../utils/productPayload';
import type { ICreateProduct } from '../types/productTypes';

const CreateProductPage = () => {
  const [form] = Form.useForm<ICreateProduct>();
  const navigate = useNavigate();
  const [createProduct, { isLoading }] = useCreateProductMutation();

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
