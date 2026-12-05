import { Form, Row, type FormInstance } from 'antd';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormInputEmail,
  FormInputMobile,
  FormInputSelect,
  FormInputText,
  FormInputTextArea,
} from '../../../../common/Form/FormIInput';
import { SelectUser } from '../../../../common/SelectWithApi/Select';
import type { ICreateBranch } from '../types/branchTypes';

type Props = {
  onFinish: (values: ICreateBranch) => void;
  form: FormInstance<ICreateBranch>;
  loading: boolean;
  editMode?: boolean;
};

const BranchInputs = ({ onFinish, form, loading, editMode }: Props) => {
  return (
    <Form
      onFinish={onFinish}
      form={form}
      layout='vertical'
      initialValues={{
        is_main_branch: false,
        is_active: true,
      }}
    >
      <Row gutter={[12, 12]}>
        <FormInputText
          name='name'
          label='Branch Name'
          placeholder='Enter branch name'
          required
          lg={12}
          rules={[
            {
              max: 150,
              message: 'Branch name must be at most 150 characters',
            },
          ]}
        />

        <FormInputText
          name='code'
          label='Branch Code'
          placeholder='e.g. BR-DHAKA-MAIN'
          required
          lg={12}
          rules={[
            {
              max: 47,
              message: 'Branch code must be at most 47 characters',
            },
          ]}
        />

        <FormInputMobile
          name='phone'
          label='Phone Number'
          required={false}
          lg={12}
          rules={[
            {
              max: 30,
              message: 'Phone number must be at most 30 characters',
            },
          ]}
        />

        <FormInputEmail
          name='email'
          label='Email Address'
          placeholder='e.g. branch@example.com'
          required={false}
          lg={12}
          rules={[
            {
              max: 100,
              message: 'Email address must be at most 100 characters',
            },
          ]}
        />

        <FormInputText
          name='city'
          label='City'
          placeholder='e.g. Dhaka'
          required={false}
          lg={12}
          rules={[
            {
              max: 100,
              message: 'City must be at most 100 characters',
            },
          ]}
        />

        <SelectUser
          name='manager_id'
          label='Branch Manager'
          placeholder='Select branch manager'
          required={false}
          allowClear
          lg={12}
        />

        <FormInputText
          name='invoice_prefix'
          label='Invoice Prefix'
          placeholder='e.g. DHK-INV'
          required={false}
          lg={12}
          rules={[
            {
              max: 30,
              message: 'Invoice prefix must be at most 30 characters',
            },
          ]}
        />

        <FormInputText
          name='tax_number'
          label='Tax / BIN Number'
          placeholder='e.g. BIN / VAT Registration No.'
          required={false}
          lg={12}
          rules={[
            {
              max: 100,
              message: 'Tax / BIN number must be at most 100 characters',
            },
          ]}
        />

        <FormInputSelect
          name='is_main_branch'
          label='Main Headquarters Branch'
          required
          lg={12}
          options={[
            { label: 'NO', value: false },
            { label: 'YES (Headquarters)', value: true },
          ]}
        />

        {editMode && (
          <FormInputSelect
            name='is_active'
            label='Status'
            required
            lg={12}
            options={[
              { label: 'ACTIVE', value: true },
              { label: 'INACTIVE', value: false },
            ]}
          />
        )}

        <FormInputTextArea
          name='address'
          label='Physical Address'
          placeholder='Enter physical address of this branch'
          required
          lg={24}
          rows={2}
        />

        <FormInputTextArea
          name='receipt_footer'
          label='POS Receipt Footer'
          placeholder='Optional message printed at the bottom of branch receipts'
          required={false}
          lg={24}
          rows={2}
          rules={[
            {
              max: 500,
              message: 'Receipt footer must be at most 500 characters',
            },
          ]}
        />
      </Row>

      <FromSubmit
        text={editMode ? 'Update Branch' : 'Create Branch'}
        loading={loading}
      />
    </Form>
  );
};

export default BranchInputs;
