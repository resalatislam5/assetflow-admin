import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import {
  Button,
  Col,
  ColorPicker,
  Form,
  Input,
  InputNumber,
  Row,
  Space,
  Typography,
  type FormInstance,
} from 'antd';
import { useEffect } from 'react';
import {
  FormInputSelect,
  FormInputText,
} from '../../../../common/Form/FormIInput';
import FromSubmit from '../../../../common/Button/FromSubmit';
import type { IAttributeValue, ICreateAttribute } from '../types/attributeTypes';

type Props = {
  onFinish: (values: ICreateAttribute) => void;
  loading: boolean;
  form: FormInstance<ICreateAttribute>;
  editMode?: boolean;
};

const HEX_COLOR_REGEX = /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})$/;

const AttributeInputs = ({ onFinish, loading, form, editMode }: Props) => {
  const attrType = Form.useWatch('type', form);
  const watchedValues = Form.useWatch('values', form) || [];

  useEffect(() => {
    if (!attrType) return;
    const currentValues: IAttributeValue[] = form.getFieldValue('values') || [];
    if (!currentValues.length) return;
    if (attrType === 'COLOR') {
      const needsInit = currentValues.some((v) => v && !v.color_code);
      if (needsInit) {
        form.setFieldsValue({
          values: currentValues.map((v) =>
            v ? { ...v, color_code: v.color_code || '#1677ff' } : v,
          ),
        });
      }
    } else {
      const hasColorCodes = currentValues.some((v) => Boolean(v?.color_code));
      if (hasColorCodes) {
        form.setFieldsValue({
          values: currentValues.map((v) =>
            v ? { ...v, color_code: undefined } : v,
          ),
        });
      }
    }
  }, [attrType, form]);

  return (
    <Form<ICreateAttribute>
      form={form}
      onFinish={onFinish}
      layout='vertical'
      initialValues={{ type: 'SELECT', values: [{ value: '', display_order: 0 }] }}
    >
      <Row gutter={[16, 0]}>
        <FormInputText
          name='name'
          label='Attribute Name'
          placeholder='e.g. Color, Size, Storage'
          required
          rules={[
            { whitespace: true, message: 'Attribute name cannot be empty' },
            { max: 100, message: 'Attribute name must be 100 characters or less' },
          ]}
          md={12}
        />
        <FormInputSelect
          name='type'
          label='Input Type'
          required
          md={12}
          options={[
            { label: 'Select', value: 'SELECT' },
            { label: 'Color', value: 'COLOR' },
            { label: 'Radio', value: 'RADIO' },
            { label: 'Text', value: 'TEXT' },
          ]}
        />
        <Col span={24}>
          <Typography.Text strong style={{ display: 'block', marginBottom: 8 }}>
            {attrType === 'TEXT'
              ? 'Suggested Values (Optional for Text Type)'
              : 'Attribute Values'}
          </Typography.Text>
          <Form.List
            name='values'
            rules={[
              {
                validator: async (_, valList: IAttributeValue[] | undefined) => {
                  const currentType = form.getFieldValue('type') || 'SELECT';
                  if (currentType === 'TEXT') return;
                  const nonEmpty = (valList || []).filter((v) =>
                    Boolean(v?.value?.trim()),
                  );
                  if (nonEmpty.length === 0) {
                    return Promise.reject(
                      new Error(
                        'At least one attribute value is required for this attribute type',
                      ),
                    );
                  }
                },
              },
            ]}
          >
            {(fields, { add, remove }, { errors }) => (
              <>
                {fields.map(({ key, name, ...restField }, idx) => (
                  <Space
                    key={key}
                    style={{ display: 'flex', marginBottom: 8 }}
                    align='baseline'
                  >
                    <Form.Item {...restField} name={[name, 'id']} hidden />
                    <Form.Item
                      {...restField}
                      name={[name, 'value']}
                      rules={[
                        { required: attrType !== 'TEXT', message: 'Value is required' },
                        ...(attrType !== 'TEXT'
                          ? [{ whitespace: true, message: 'Value cannot be empty' }]
                          : []),
                        { max: 150, message: 'Max 150 chars' },
                        {
                          validator: (_, val: string) => {
                            const normalized = String(val || '').trim().toLowerCase();
                            if (!normalized) return Promise.resolve();
                            const duplicates = watchedValues.filter(
                              (item, itemIdx) =>
                                itemIdx !== idx &&
                                String(item?.value || '').trim().toLowerCase() ===
                                  normalized,
                            );
                            if (duplicates.length > 0) {
                              return Promise.reject(
                                new Error('Duplicate value is not allowed'),
                              );
                            }
                            return Promise.resolve();
                          },
                        },
                      ]}
                      style={{ marginBottom: 0, width: 240 }}
                    >
                      <Input placeholder='e.g. Red, XL, 128GB' />
                    </Form.Item>
                    {attrType === 'COLOR' && (
                      <Space size={6} align='center'>
                        <ColorPicker
                          size='small'
                          value={watchedValues[idx]?.color_code || '#1677ff'}
                          onChange={(color) => {
                            const nextValues = [...(form.getFieldValue('values') || [])];
                            if (nextValues[idx]) {
                              nextValues[idx] = {
                                ...nextValues[idx],
                                color_code: color.toHexString(),
                              };
                              form.setFieldsValue({ values: nextValues });
                            }
                          }}
                        />
                        <Form.Item
                          {...restField}
                          name={[name, 'color_code']}
                          rules={[
                            {
                              pattern: HEX_COLOR_REGEX,
                              message: 'Use valid hex e.g. #FF0000',
                            },
                          ]}
                          style={{ marginBottom: 0, width: 115 }}
                        >
                          <Input placeholder='#FF0000' maxLength={20} />
                        </Form.Item>
                      </Space>
                    )}
                    <Form.Item
                      {...restField}
                      name={[name, 'display_order']}
                      initialValue={idx}
                      style={{ marginBottom: 0, width: 100 }}
                    >
                      <InputNumber
                        min={0}
                        precision={0}
                        placeholder='Order'
                        style={{ width: '100%' }}
                      />
                    </Form.Item>
                    <Button
                      type='text'
                      danger
                      disabled={attrType !== 'TEXT' && fields.length <= 1}
                      icon={<DeleteOutlined />}
                      onClick={() => remove(name)}
                    />
                  </Space>
                ))}
                <Form.ErrorList errors={errors} />
                <Button
                  type='dashed'
                  onClick={() =>
                    add({
                      value: '',
                      color_code: attrType === 'COLOR' ? '#1677ff' : undefined,
                      display_order: fields.length,
                    })
                  }
                  block
                  icon={<PlusOutlined />}
                  style={{ marginBottom: 16 }}
                >
                  Add Value
                </Button>
              </>
            )}
          </Form.List>
        </Col>
      </Row>
      <FromSubmit
        text={editMode ? 'Update Attribute' : 'Create Attribute'}
        loading={loading}
      />
    </Form>
  );
};

export default AttributeInputs;
