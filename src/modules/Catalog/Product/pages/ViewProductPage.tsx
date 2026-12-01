import { Button, Result } from 'antd';
import { useNavigate, useParams } from 'react-router';
import SingleContainer from '../../../../layout/components/SingleContainer';
import ViewProduct from '../components/ViewProduct';

const ViewProductPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  if (!id) {
    return (
      <Result
        status='404'
        title='404'
        subTitle='Product not found.'
        extra={
          <Button type='primary' onClick={() => navigate('/catalog/products')}>
            Back to Products
          </Button>
        }
      />
    );
  }

  return (
    <SingleContainer title='Product Details'>
      <ViewProduct id={id} />
    </SingleContainer>
  );
};

export default ViewProductPage;
