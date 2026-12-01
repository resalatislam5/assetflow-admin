import { Form, Row, type FormInstance } from 'antd';
import {
  FormInputSelect,
  FormInputText,
} from '../../../../common/Form/FormIInput';
import FromSubmit from '../../../../common/Button/FromSubmit';
import type { ICreateUnit } from '../types/unitTypes';

type Props = {
  onFinish: (values: ICreateUnit) => void;
  loading: boolean;
  form: FormInstance<ICreateUnit>;
  editMode?: boolean;
};

const UnitInputs = ({ onFinish, loading, form, editMode }: Props) => {
  return (
    <Form<ICreateUnit>
      form={form}
      onFinish={onFinish}
      layout='vertical'
      initialValues={{ status: 'ACTIVE', allow_decimal: false }}
    >
      <Row gutter={[16, 0]}>
        <FormInputText
          name='name'
          label='Unit Name'
          placeholder='e.g. Pieces, Kilogram'
          required
          rules={[
            { whitespace: true, message: 'Unit name cannot be empty' },
            { max: 50, message: 'Unit name must be 50 characters or less' },
          ]}
          md={12}
        />
        <FormInputText
          name='code'
          label='Unit Code'
          placeholder='e.g. PCS, KG, BOX'
          required
          rules={[
            { whitespace: true, message: 'Unit code cannot be empty' },
            { max: 20, message: 'Unit code must be 20 characters or less' },
          ]}
          md={12}
        />
        <FormInputSelect
          name='allow_decimal'
          label='Allow Decimal Quantity'
          required
          allowClear={false}
          md={12}
          options={[
            { label: 'No', value: false },
            { label: 'Yes', value: true },
          ]}
        />
        <FormInputSelect
          name='status'
          label='Status'
          required
          allowClear={false}
          md={12}
          options={[
            { label: 'ACTIVE', value: 'ACTIVE' },
            { label: 'INACTIVE', value: 'INACTIVE' },
          ]}
        />
      </Row>
      <FromSubmit
        text={editMode ? 'Update Unit' : 'Create Unit'}
        loading={loading}
      />
    </Form>
  );
};

export default UnitInputs;
