import { Col, Form, Row, Select, type FormInstance } from 'antd';
import {
  FormFileUpload,
  FormInputNumber,
  FormInputSelect,
  FormInputText,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import {
  TreeSelectCategory,
  useGetAttributeSelectQuery,
} from '../../../../common/SelectWithApi';
import FromSubmit from '../../../../common/Button/FromSubmit';
import type { ICreateCategory } from '../types/categoryTypes';

type Props = {
  onFinish: (values: ICreateCategory) => void;
  loading: boolean;
  form: FormInstance<ICreateCategory>;
  editMode?: boolean;
  excludeId?: string | number;
};

const CategoryInputs = ({
  onFinish,
  loading,
  form,
  editMode,
  excludeId,
}: Props) => {
  const { data: attributeData, isLoading: isAttrLoading } =
    useGetAttributeSelectQuery();

  return (
    <Form<ICreateCategory>
      form={form}
      onFinish={onFinish}
      layout='vertical'
      initialValues={{ status: 'ACTIVE', display_order: 0, attribute_ids: [] }}
    >
      <Row gutter={[16, 0]}>
        <FormInputText
          name='name'
          label='Category Name'
          placeholder='Enter category name'
          required
          rules={[{ max: 150, message: 'Category name must be 150 characters or less' }]}
          md={12}
        />
        <TreeSelectCategory
          name='parent_id'
          label='Parent Category'
          placeholder='Select parent category if subcategory'
          required={false}
          excludeId={excludeId}
          md={12}
        />
        <FormInputNumber
          name='display_order'
          label='Display Order'
          placeholder='0'
          min={0}
          md={12}
        />
        <FormInputSelect
          name='status'
          label='Status'
          md={12}
          options={[
            { label: 'ACTIVE', value: 'ACTIVE' },
            { label: 'INACTIVE', value: 'INACTIVE' },
          ]}
        />
        <Col xs={24} md={24}>
          <Form.Item
            name='attribute_ids'
            label='Default Variant Attributes'
          >
            <Select
              mode='multiple'
              allowClear
              loading={isAttrLoading}
              placeholder='Select default attributes for products in this category (e.g. Color, Size)'
              optionFilterProp='label'
              options={(attributeData?.data || []).map((attr) => ({
                label: `${attr.name} (${attr.type})`,
                value: Number(attr.id),
              }))}
            />
          </Form.Item>
        </Col>
        <FormInputTextArea
          name='description'
          label='Description'
          placeholder='Enter category description'
          md={24}
          lg={24}
        />
        <FormFileUpload
          name='image'
          label='Category Image'
          maxCount={1}
          accept='image/*'
          md={24}
          lg={24}
        />
      </Row>
      <FromSubmit
        text={editMode ? 'Update Category' : 'Create Category'}
        loading={loading}
      />
    </Form>
  );
};

export default CategoryInputs;
