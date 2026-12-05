import { Col, Form, Row, Switch, type FormInstance } from 'antd';
import { useWatch } from 'antd/es/form/Form';
import { useAppSelector } from '../../../../app/hooks/hooks';
import FromSubmit from '../../../../common/Button/FromSubmit';
import {
  FormInputNumber,
  FormInputSelect,
  FormInputText,
} from '../../../../common/Form/FormIInput';
import {
  SelectBranch,
  TreeSelectAccountHead,
} from '../../../../common/SelectWithApi/Select';
import {
  ACCOUNT_STATUS_OPTIONS,
  ACCOUNT_TYPE_OPTIONS,
  type AccountType,
  type ICreateAccount,
} from '../types/accountTypes';

type Props = {
  onFinish: (arg: ICreateAccount) => void;
  form: FormInstance<ICreateAccount>;
  loading: boolean;
  editMode?: boolean;
};

const AccountInputs = ({ onFinish, form, loading, editMode }: Props) => {
  const user = useAppSelector((state) => state.auth.user);
  const isGlobalAdmin =
    user?.data_scope === 'ALL' || Boolean(user?.is_super_admin);
  const account_type = useWatch<AccountType>('account_type', form);
  const is_global = useWatch<boolean>('is_global', form);

  return (
    <Form
      onFinish={onFinish}
      form={form}
      layout='vertical'
      initialValues={{
        account_type: 'CASH',
        opening_balance: 0,
        status: 'ACTIVE',
        is_global: false,
      }}
    >
      <Row gutter={[12, 12]}>
        <FormInputSelect
          name='account_type'
          label='Account Type'
          lg={12}
          options={ACCOUNT_TYPE_OPTIONS}
          required
          onChange={(val) => {
            if (val === 'CASH') {
              form.setFieldsValue({
                account_number: undefined,
                bank_name: undefined,
                branch_name: undefined,
              });
            } else if (val === 'MOBILE_BANKING') {
              form.setFieldsValue({
                bank_name: undefined,
                branch_name: undefined,
              });
            }
          }}
        />

        <FormInputText
          lg={12}
          name='name'
          label='Account Name'
          placeholder='e.g. Main Cash Drawer / City Bank'
          required
          rules={[
            {
              max: 150,
              message: 'Account name must not exceed 150 characters',
            },
          ]}
        />

        <TreeSelectAccountHead
          lg={12}
          name='head_id'
          label='Account Head'
          placeholder='Auto-select by account type'
          allowClear
        />

        {(account_type === 'BANK' || account_type === 'MOBILE_BANKING') && (
          <FormInputText
            lg={12}
            name='account_number'
            label={account_type === 'BANK' ? 'Account Number' : 'Mobile Number'}
            placeholder={
              account_type === 'BANK'
                ? 'e.g. 1102938475001'
                : 'e.g. 01711223344'
            }
            required
            rules={[
              {
                max: 100,
                message: 'Account number must not exceed 100 characters',
              },
            ]}
          />
        )}

        {account_type === 'BANK' && (
          <>
            <FormInputText
              lg={12}
              name='bank_name'
              label='Bank Name'
              placeholder='e.g. City Bank Ltd'
              required
              rules={[
                {
                  max: 150,
                  message: 'Bank name must not exceed 150 characters',
                },
              ]}
            />
            <FormInputText
              lg={12}
              name='branch_name'
              label='Bank Branch Name'
              placeholder='e.g. Gulshan Branch'
              rules={[
                {
                  max: 150,
                  message: 'Branch name must not exceed 150 characters',
                },
              ]}
            />
          </>
        )}

        {isGlobalAdmin && (
          <>
            <Col xs={24} lg={12}>
              <Form.Item
                name='is_global'
                label='Global Account (All Branches)'
                valuePropName='checked'
              >
                <Switch
                  onChange={(checked) => {
                    if (checked) {
                      form.setFieldValue('branch_id', undefined);
                    }
                  }}
                />
              </Form.Item>
            </Col>
            {!is_global && (
              <SelectBranch
                lg={12}
                name='branch_id'
                label='Assigned Branch'
                placeholder='Select branch (optional)'
                allowClear
              />
            )}
          </>
        )}

        {!editMode && (
          <FormInputNumber
            lg={12}
            name='opening_balance'
            label='Opening Balance'
            placeholder='0.00'
            min={0}
          />
        )}

        {editMode && (
          <FormInputSelect
            name='status'
            label='Status'
            lg={12}
            options={ACCOUNT_STATUS_OPTIONS}
            required
          />
        )}
      </Row>
      <FromSubmit
        text={editMode ? 'Update Account' : 'Create Account'}
        loading={loading}
      />
    </Form>
  );
};

export default AccountInputs;
